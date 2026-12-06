const { resolve } = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: resolve(__dirname, '../../.env') });

const DEFAULT_MODEL = 'openai/gpt-oss-20b';
const model = process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL;
const providerUrl = 'https://api.groq.com/openai/v1/chat/completions';
const messages = {
    ready: 'Nimbus is ready.',
    missing_key: 'Nimbus is napping. Set GROQ_API_KEY in the server environment or local .env.',
    invalid_key: 'Nimbus is napping. Groq rejected GROQ_API_KEY. Check or replace it on the server.',
    model_unavailable: 'Nimbus’s Groq model is unavailable for this project. Check GROQ_MODEL and model permissions.',
    rate_limited: 'Nimbus is taking a breather. Groq has reached its rate limit. Try again shortly.',
    unreachable: 'Nimbus could not reach Groq. Check the server network connection and try again.',
    provider_error: 'Groq could not complete the request. Try again shortly.',
};

class GroqError extends Error {
    constructor(code) {
        super(messages[code]);
        this.code = code;
    }
}

let cachedHealth;
let pendingProbe;

function recordHealth(code) {
    const checkedAt = new Date().toISOString();
    const status = { ok: code === 'ready', code, message: messages[code], model, checkedAt };
    cachedHealth = { status, expires: Date.now() + (status.ok ? 300_000 : 30_000) };
    return status;
}

function getApiKey() {
    const key = process.env.GROQ_API_KEY?.trim();
    return key && key !== 'your_groq_api_key_here' ? key : null;
}

async function completeGroq(chatMessages, { maxTokens = 768, timeout = 14_000, schema } = {}) {
    const key = getApiKey();
    if (!key) throw new GroqError('missing_key');

    let response;
    try {
        response = await fetch(providerUrl, {
            method: 'POST',
            headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model,
                messages: chatMessages,
                temperature: 0.2,
                max_completion_tokens: maxTokens,
                ...(model.startsWith('openai/gpt-oss-') ? { reasoning_effort: 'low', include_reasoning: false } : {}),
                ...(schema ? {
                    response_format: model.startsWith('openai/gpt-oss-')
                        ? { type: 'json_schema', json_schema: { name: 'nimbus_answer', strict: true, schema } }
                        : { type: 'json_object' },
                } : {}),
            }),
            signal: AbortSignal.timeout(timeout),
        });
    } catch {
        recordHealth('unreachable');
        throw new GroqError('unreachable');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        const code = response.status === 401 ? 'invalid_key'
            : response.status === 403 || response.status === 404 || /model_(?:not_found|decommissioned)/.test(data?.error?.code || '') ? 'model_unavailable'
            : response.status === 429 ? 'rate_limited'
            : 'provider_error';
        recordHealth(code);
        throw new GroqError(code);
    }
    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) {
        recordHealth('provider_error');
        throw new GroqError('provider_error');
    }
    recordHealth('ready');
    return answer.trim();
}

function checkGroq() {
    if (!getApiKey()) return Promise.resolve(recordHealth('missing_key'));
    if (cachedHealth && cachedHealth.status.code !== 'missing_key' && Date.now() < cachedHealth.expires) {
        return Promise.resolve(cachedHealth.status);
    }
    if (!pendingProbe) {
        pendingProbe = completeGroq([{ role: 'user', content: 'Reply with only OK.' }], { maxTokens: 128, timeout: 5_000 })
            .then(() => cachedHealth.status)
            .catch((error) => recordHealth(error instanceof GroqError ? error.code : 'provider_error'))
            .finally(() => { pendingProbe = null; });
    }
    return pendingProbe;
}

module.exports = { checkGroq, completeGroq, getApiKey, GroqError };
