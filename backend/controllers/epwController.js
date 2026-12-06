const fetch = require('node-fetch');
const zlib = require('zlib');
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

// Use the generated mapping files for file IDs
const epwFileIds = require('../file_mappings/epwFileIds.json');
const csvFileIds = require('../file_mappings/csvFileIds.json');
const binFileIds = require('../file_mappings/binFileIds.json');

function getDriveDownloadUrl(fileId) {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

// Download EPW file for a given district from Google Drive
exports.downloadEpwFile = async (req, res) => {
  const district = req.params.district;
  const fileId = epwFileIds[district];
  if (!fileId) {
    return res.status(404).json({ error: 'EPW file not found for this district' });
  }
  const downloadUrl = getDriveDownloadUrl(fileId);
  try {
    const response = await fetch(downloadUrl);
    if (!response.ok) throw new Error('Download failed');
    res.setHeader('Content-Disposition', `attachment; filename="${district}.epw"`);
    response.body.pipe(res);
  } catch (err) {
    res.status(404).json({ error: 'EPW file not found or could not be downloaded' });
  }
};

// Download CSV file for a given district from Google Drive
exports.downloadCsvFile = async (req, res) => {
  const district = req.params.district;
  const fileId = csvFileIds[district];
  if (!fileId) {
    return res.status(404).json({ error: 'CSV file not found for this district' });
  }
  const downloadUrl = getDriveDownloadUrl(fileId);
  try {
    const response = await fetch(downloadUrl);
    if (!response.ok) throw new Error('Download failed');
    res.setHeader('Content-Disposition', `attachment; filename="${district}.csv"`);
    response.body.pipe(res);
  } catch (err) {
    res.status(404).json({ error: 'CSV file not found or could not be downloaded' });
  }
};

// Download BIN file for a given district from Google Drive
exports.downloadBinFile = async (req, res) => {
  const district = req.params.district;
  const fileId = binFileIds[district];
  if (!fileId) {
    return res.status(404).json({ error: 'BIN file not found for this district' });
  }
  const downloadUrl = getDriveDownloadUrl(fileId);
  try {
    const response = await fetch(downloadUrl);
    if (!response.ok) throw new Error('Download failed');
    res.setHeader('Content-Disposition', `attachment; filename="${district}.bin"`);
    response.body.pipe(res);
  } catch (err) {
    res.status(404).json({ error: 'BIN file not found or could not be downloaded' });
  }
};






