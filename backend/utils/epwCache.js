const axios = require('axios');

const MAX_ENTRIES = 50;
const epwCache = new Map();
const inflight = new Map();

/**
 * Fetch and LRU-cache raw EPW file contents by Google Drive URL, deduplicating concurrent requests.
 */
async function getCachedEpwText(epwDriveUrl) {
  if (epwCache.has(epwDriveUrl)) {
    const cached = epwCache.get(epwDriveUrl);
    // Refresh LRU order
    epwCache.delete(epwDriveUrl);
    epwCache.set(epwDriveUrl, cached);
    return cached;
  }

  if (inflight.has(epwDriveUrl)) {
    return inflight.get(epwDriveUrl);
  }

  const promise = axios
    .get(epwDriveUrl, { timeout: 15000 })
    .then((response) => {
      const text = response.data;
      if (epwCache.size >= MAX_ENTRIES) {
        const oldestKey = epwCache.keys().next().value;
        epwCache.delete(oldestKey);
      }
      epwCache.set(epwDriveUrl, text);
      inflight.delete(epwDriveUrl);
      return text;
    })
    .catch((err) => {
      inflight.delete(epwDriveUrl);
      throw err;
    });

  inflight.set(epwDriveUrl, promise);
  return promise;
}

module.exports = { getCachedEpwText };
