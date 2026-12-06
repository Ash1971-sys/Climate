const { getCachedEpwText } = require('../utils/epwCache');
const { getWetBulbTemperatures } = require('../utils/wetBulb');

// GET /api/epw/temperature-monthwise/:filename - Return monthwise temperature arrays for plotting
exports.getTemperatureMonthwise = async (req, res) => {
    console.log('Starting temperature calculations...');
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

    const dataLines = lines.slice(8);
    const dbt = [], dpt = [], rh = [];

    console.log('Extracting hourly data...');
    for (const line of dataLines) {
        const cols = line.split(',');
        if (cols.length < 22) continue;
        dbt.push(parseFloat(cols[6]));   // Dry bulb temperature (°C)
        dpt.push(parseFloat(cols[7]));   // Dew point temperature (°C)
        rh.push(parseFloat(cols[8]));    // Relative humidity (%)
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

    // Month slicing
    console.log('Processing monthly data...');
    const monthLengths = [744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744];
    let start = 0;
    const dbtMonth = [], wbtMonth = [], dptMonth = [];
    for (let m = 0; m < 12; m++) {
        console.log(`Processing month ${m + 1}...`);
        const end = start + monthLengths[m];
        dbtMonth.push(dbt.slice(start, end));
        wbtMonth.push(wbt.slice(start, end));
        dptMonth.push(dpt.slice(start, end));
        start = end;
    }

    console.log('Temperature calculations complete. Sending response...');
    res.json({ dbt: dbtMonth, wbt: wbtMonth, dpt: dptMonth });
};
