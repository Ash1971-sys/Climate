const fetch = require('node-fetch');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');
const { getCachedEpwText } = require('../utils/epwCache');

// GET /api/epw/:filename - Return raw EPW file content (cached & gzipped)
exports.getEpwFile = async (req, res) => {
    const epwDriveUrl = req.epwDriveUrl;
    if (!epwDriveUrl) {
        return res.status(404).json({ error: 'EPW file not found for district' });
    }
    let data;
    try {
        data = await getCachedEpwText(epwDriveUrl);
    } catch (err) {
        return res.status(404).json({ error: 'EPW file could not be downloaded' });
    }

    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.vary('Accept-Encoding');
    const payload = JSON.stringify({ filename: req.params.filename, data });
    const acceptEncoding = req.headers['accept-encoding'] || '';
    if (acceptEncoding.includes('gzip')) {
        zlib.gzip(payload, (err, compressed) => {
            if (err) {
                res.setHeader('Content-Type', 'application/json');
                return res.send(payload);
            }
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Encoding', 'gzip');
            return res.send(compressed);
        });
        return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.send(payload);
};

exports.downloadWeatherFile = async (req, res) => {
    const { url, filename } = req.weatherDownload;
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
            return res.status(404).json({ error: 'Weather file could not be downloaded' });
        }
        res.attachment(filename);
        await pipeline(response.body, res);
    } catch {
        if (!res.headersSent && !res.destroyed) {
            res.status(404).json({ error: 'Weather file could not be downloaded' });
        }
    }
};
