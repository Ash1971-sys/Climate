let workerInstance = null;
let msgCounter = 0;
const pending = new Map();

const MAX_CACHE = 25;
const telemetryCache = new Map();
const inflightTelemetry = new Map();

function getWorker() {
  if (!workerInstance) {
    workerInstance = new Worker(new URL('./climate.worker.js', import.meta.url), {
      type: 'module',
    });
    workerInstance.onmessage = (event) => {
      const { id, ok, result, error } = event.data || {};
      const entry = pending.get(id);
      if (!entry) return;
      pending.delete(id);
      if (ok) entry.resolve(result);
      else entry.reject(new Error(error || 'Worker task failed'));
    };
    workerInstance.onerror = (err) => {
      for (const [, entry] of pending) {
        entry.reject(err);
      }
      pending.clear();
    };
  }
  return workerInstance;
}

export function runWorkerTask(type, payload) {
  const id = ++msgCounter;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, type, payload });
  });
}

function cacheKey(district) {
  return (district || '').trim().toLowerCase();
}

export function getCachedTelemetry(district) {
  const key = cacheKey(district);
  if (!key || !telemetryCache.has(key)) return null;
  const val = telemetryCache.get(key);
  telemetryCache.delete(key);
  telemetryCache.set(key, val);
  return val;
}

export async function getDistrictTelemetry(district, stateName = '') {
  const key = cacheKey(district);
  const cached = getCachedTelemetry(district);
  if (cached) return cached;

  if (inflightTelemetry.has(key)) {
    return inflightTelemetry.get(key);
  }

  const baseUrl = import.meta.env.VITE_API_URL ?? '';
  const promise = fetch(`${baseUrl}/api/epw/district/${encodeURIComponent(district)}`)
    .then(async (res) => {
      if (!res.ok) throw new Error('EPW weather telemetry unavailable for this district');
      const json = await res.json();
      if (!json?.data) throw new Error('Empty EPW dataset');
      return runWorkerTask('PROCESS_EPW', {
        epwText: json.data,
        district,
        state: stateName,
      });
    })
    .then((result) => {
      if (telemetryCache.size >= MAX_CACHE) {
        const oldest = telemetryCache.keys().next().value;
        telemetryCache.delete(oldest);
      }
      telemetryCache.set(key, result);
      inflightTelemetry.delete(key);
      return result;
    })
    .catch((err) => {
      inflightTelemetry.delete(key);
      throw err;
    });

  inflightTelemetry.set(key, promise);
  return promise;
}

export function prefetchDistrictTelemetry(district, stateName = '') {
  if (!district) return;
  const key = cacheKey(district);
  if (telemetryCache.has(key) || inflightTelemetry.has(key)) return;
  getDistrictTelemetry(district, stateName).catch(() => {});
}

/**
 * Yield to the browser main thread between heavy chart/DOM updates to protect INP.
 */
export function yieldToMain() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}
