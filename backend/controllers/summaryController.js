const { getCachedEpwText } = require('../utils/epwCache');
const { getWetBulbTemperatures } = require('../utils/wetBulb');

// GET /api/epw/summary/:filename - Return weather summary
exports.getEpwSummary = async (req, res) => {
    console.log('Starting EPW summary calculation...');
    const epwDriveUrl = req.epwDriveUrl;
    if (!epwDriveUrl) {
        return res.status(404).json({ error: 'EPW file not found for district' });
    }
    let data;
    try {
        data = await getCachedEpwText(epwDriveUrl);
    } catch (err) {
        console.error('Error downloading EPW file:', err);
        return res.status(404).json({ error: 'EPW file could not be downloaded' });
    }
    console.log('Successfully downloaded EPW file');
    const lines = data.split(/\r?\n/).filter(Boolean);
    if (lines.length <= 8) {
        console.error('Invalid EPW file: insufficient data lines');
        return res.status(400).json({ error: 'Invalid EPW file' });
    }

    console.log('Processing header data...');
    const dataLines = lines.slice(8);
    const dbt = [], rh = [], dpt = [], ghr = [], dnr = [], dhr = [], ghi = [], dni = [];

    // Extract values from data lines
    console.log('Extracting hourly data...');
    for (const line of dataLines) {
        const cols = line.split(',');
        if (cols.length < 22) continue;
        dbt.push(parseFloat(cols[6]));   // Dry bulb temperature (°C)
        dpt.push(parseFloat(cols[7]));   // Dew point temperature (°C)
        rh.push(parseFloat(cols[8]));    // Relative humidity (%)
        ghr.push(parseFloat(cols[13]));  // Global horizontal radiation (Wh/m2)
        dnr.push(parseFloat(cols[14]));  // Direct normal radiation (Wh/m2)
        dhr.push(parseFloat(cols[15]));  // Diffuse horizontal radiation (Wh/m2)
        dni.push(parseFloat(cols[16]));  // Direct normal illuminance (lux)
        ghi.push(parseFloat(cols[17]));  // Global horizontal illuminance (lux)
    }
    console.log(`Extracted ${dbt.length} hours of data`);
   
    let wbt;
    try {
        const elevation = Number.parseFloat(lines[0].split(',')[9]);
        wbt = getWetBulbTemperatures(dbt, rh, elevation);
    } catch (error) {
        console.error('Error calculating wet bulb temperatures:', error);
        return res.status(500).json({ error: 'Failed to calculate wet bulb temperatures' });
    }

    console.log('Calculating monthly summaries...');
    const monthLengths = [744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744];
    let start = 0;
    const summary = monthLengths.map((length, i) => {
        console.log(`Processing month ${i + 1}...`);
        const end = start + length;
        const slice = arr => arr.slice(start, end);
        const avg = arr => arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2)) : null;
        const max = arr => arr.length ? Number(Math.max(...arr).toFixed(2)) : null;
        const min = arr => arr.length ? Number(Math.min(...arr).toFixed(2)) : null;
        const avgNonZero = arr => {
            const nonZero = arr.filter(v => v !== 0);
            return nonZero.length ? Number((nonZero.reduce((a, b) => a + b, 0) / nonZero.length).toFixed(2)) : null;
        };

        const monthlyWetBulb = slice(wbt);
        const result = {
            month: i + 1,
            dbt_avg: avg(slice(dbt)),
            dbt_max: max(slice(dbt)),
            dbt_min: min(slice(dbt)),
            dpt_avg: avg(slice(dpt)),
            rh_avg: avg(slice(rh)),
            wbt_avg: avg(monthlyWetBulb),
            wet_bulb_depression_avg: avg(slice(dbt).map((val, idx) => val - monthlyWetBulb[idx])),
            ghi_avg:avg(slice(ghi)),
            dni_avg:avg(slice(dni)),
            ghr_avg: avgNonZero(slice(ghr)), 
            dnr_avg: avgNonZero(slice(dnr)), 
            dhr_avg: avgNonZero(slice(dhr)),
            ghr_max: max(slice(ghr)),
            dnr_max: max(slice(dnr)),
            dhr_max: max(slice(dhr)),
            ghi_max: max(slice(ghi)),
            dni_max: max(slice(dni)),
        };

        start = end;
        return result;
    });

    console.log('Summary calculation complete. Sending response...');
    res.json({ filename: req.params.filename, summary });
};
