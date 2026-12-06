import { useEffect, useId, useRef, useState } from 'react';
import './Nimbus.css';

const apiBase = import.meta.env.VITE_API_URL ?? '';
const panelNetworkError = 'Nimbus could not reach the project backend. Check the connection and try again.';
const initialStatus = { code: 'checking', message: 'Checking Groq connection…' };

function CloudFace({ mood }) {
  return (
    <span className="nimbus-cloud" data-mood={mood} aria-hidden="true">
      <span className="nimbus-cloud-face">
        <span className="nimbus-eye" />
        <span className="nimbus-eye" />
        <span className="nimbus-cheek nimbus-cheek-left" />
        <span className="nimbus-cheek nimbus-cheek-right" />
        <span className="nimbus-mouth" />
      </span>
    </span>
  );
}

async function loadStatus(signal) {
  const response = await fetch(`${apiBase}/api/nimbus/health`, { signal, cache: 'no-store' });
  const status = await response.json();
  if (typeof status?.code !== 'string' || typeof status.message !== 'string') {
    throw new Error(panelNetworkError);
  }
  return status;
}

function quickQuestions(district) {
  if (!district) return [
    ['Explore climate zones', 'What climate classifications are in the district explorer?'],
    ['What is an EPW file?', 'What is an EPW file and how can I download it?'],
    ['Read the comfort chart', 'How do I use the psychrometric chart to explore passive design?'],
  ];
  return [
    ['Design temperatures', `What are the peak cooling and 99.6% heating design temperatures in ${district}?`],
    ['Passive strategies', `Which passive design strategies are worth evaluating in ${district}, given its climate class?`],
    ['Hourly weather', `What do the typical-year hourly temperature and humidity ranges look like for ${district} in July?`],
  ];
}

export default function Nimbus({ district }) {
  const panelId = useId();
  const titleId = useId();
  const launcher = useRef(null);
  const input = useRef(null);
  const feed = useRef(null);
  const activeRequest = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState(initialStatus);
  const [statusAttempt, setStatusAttempt] = useState(0);
  const [threads, setThreads] = useState({});
  const [draft, setDraft] = useState('');
  const [pendingThread, setPendingThread] = useState(null);
  const [nudge, setNudge] = useState('');
  const districtName = district?.district;
  const thread = districtName ? `${districtName}|${district.state ?? ''}` : 'all-india';
  const chat = threads[thread] ?? [];
  const isThinking = pendingThread === thread;
  const justSelected = Boolean(districtName && nudge === thread);
  const showNudge = !isOpen && justSelected;
  const lastMessage = chat.at(-1);
  const hasAnswer = lastMessage?.role === 'assistant' && !lastMessage.error;
  const mood = pendingThread ? 'thinking' : (justSelected || hasAnswer ? 'happy' : 'idle');

  useEffect(() => {
    if (!districtName) return undefined;
    setNudge(thread);
    const timeout = setTimeout(() => setNudge(''), 5500);
    return () => clearTimeout(timeout);
  }, [districtName, thread]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const controller = new AbortController();
    async function refresh() {
      try {
        const next = await loadStatus(AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]));
        if (!controller.signal.aborted) setStatus(next);
      } catch {
        if (!controller.signal.aborted) setStatus({ code: 'unreachable', message: panelNetworkError });
      }
    }
    refresh();
    const timer = setInterval(refresh, 300_000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [isOpen, statusAttempt]);

  useEffect(() => {
    if (isOpen) input.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [isOpen, chat.length, isThinking]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  function closePanel() {
    setIsOpen(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }

  function append(message) {
    setThreads((previous) => ({ ...previous, [thread]: [...(previous[thread] ?? []).slice(-23), message] }));
  }

  async function send(question) {
    const query = question.trim();
    if (!query || activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setDraft('');
    setPendingThread(thread);
    append({ role: 'user', content: query });

    try {
      const response = await fetch(`${apiBase}/api/nimbus/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          selected_district: district,
          chat_history: chat.filter(({ error }) => !error).slice(-8).map(({ role, content }) => ({ role, content })),
        }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(35_000)]),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.status) setStatus(result.status);
        append({ role: 'assistant', content: result.message || panelNetworkError, error: true });
      } else {
        setStatus({ code: 'ready', message: 'Groq connected' });
        append({ role: 'assistant', content: result.answer, sources: result.sources });
      }
    } catch {
      if (!controller.signal.aborted) {
        setStatus({ code: 'unreachable', message: panelNetworkError });
        append({ role: 'assistant', content: panelNetworkError, error: true });
      }
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPendingThread(null);
    }
  }

  const ready = status.code === 'ready';
  const checking = status.code === 'checking';
  const blocked = ['missing_key', 'invalid_key', 'model_unavailable'].includes(status.code);
  const busy = pendingThread !== null;

  return (
    <div className="nimbus-widget" onKeyDown={(event) => {
      if (isOpen && event.key === 'Escape') {
        event.stopPropagation();
        closePanel();
      }
    }}>
      {isOpen && (
        <section className="nimbus-panel" id={panelId} role="dialog" aria-labelledby={titleId}>
          <header className="nimbus-panel-header">
            <div className="nimbus-panel-avatar"><CloudFace mood={mood} /></div>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="font-bold">Nimbus</h2>
              <p className="nimbus-location">{districtName ? `${districtName}, ${district.state}` : 'India Climate Explorer'}</p>
              <div className="nimbus-status" role="status" title={status.message}>
                <span className="nimbus-status-dot" data-state={status.code} aria-hidden="true" />
                <span>{ready ? 'Groq connected' : checking ? 'Checking Groq' : 'Groq unavailable'}</span>
              </div>
            </div>
            <button type="button" className="nimbus-minimize" aria-label="Minimize Nimbus" onClick={closePanel}>−</button>
          </header>

          {!ready && !checking && (
            <div className="nimbus-diagnostic">
              <p>{status.message}</p>
              <button type="button" onClick={() => { setStatus(initialStatus); setStatusAttempt((attempt) => attempt + 1); }}>
                Check again
              </button>
            </div>
          )}

          <div className="nimbus-feed" ref={feed} role="log" aria-label="Nimbus conversation" aria-live="polite">
            {chat.length === 0 && (
              <p className="nimbus-intro">
                {districtName ? `Ask me about ${districtName}’s climate data or what its design conditions can tell you.`
                  : 'Pick a district on the map to ask about its design conditions, or ask about the project’s climate data.'}
              </p>
            )}
            {chat.map((message, index) => (
              <div key={index} className="nimbus-message" data-role={message.role} data-error={Boolean(message.error)}>
                <span className="sr-only">{message.role === 'user' ? 'You' : 'Nimbus'}</span>
                <p>{message.content}</p>
                {message.sources?.length > 0 && (
                  <ul className="nimbus-sources" aria-label="Answer sources">
                    {message.sources.map(({ id, title, href }) => (
                      <li key={id}>
                        <a href={href.startsWith('/api/') ? `${apiBase}${href}` : href} target="_blank" rel="noreferrer">
                          [{id}] {title}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {isThinking && <p className="nimbus-progress">Checking project data…</p>}
          </div>

          <div className="nimbus-quick" aria-label="Suggested questions">
            {quickQuestions(districtName).map(([label, question]) => (
              <button key={label} type="button" disabled={busy || blocked} onClick={() => send(question)}>{label}</button>
            ))}
          </div>
          <form className="nimbus-form" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
            <input ref={input} aria-label="Ask Nimbus" placeholder="Ask Nimbus…" maxLength={1200}
              value={draft} onChange={(event) => setDraft(event.target.value)} />
            <button type="submit" disabled={busy || blocked || !draft.trim()}>Send</button>
          </form>
        </section>
      )}

      {showNudge && (
        <button type="button" className="nimbus-nudge" onClick={() => setIsOpen(true)}>
          Spotted {districtName}! Want to explore its design conditions or passive strategies?
        </button>
      )}
      <button type="button" className="nimbus-launcher" ref={launcher}
        aria-label={isOpen ? 'Minimize Nimbus chat' : 'Open Nimbus chat'}
        aria-expanded={isOpen} aria-controls={isOpen ? panelId : undefined}
        onClick={() => { if (isOpen) closePanel(); else setIsOpen(true); }}>
        <CloudFace mood={mood} />
      </button>
    </div>
  );
}
