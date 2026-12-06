const { getCachedEpwText } = require('../utils/epwCache');
const { getWetBulbTemperatures } = require('../utils/wetBulb');

exports.getHourlyColormap = async (req, res) => {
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
  const lines = data.split(/\r?\n/).filter(Boolean);
  if (lines.length <= 8) {
    return res.status(400).json({ error: 'Invalid EPW file' });
  }
  const dataLines = lines.slice(8);

  // Extract raw data arrays for DBT, DPT, RH
  const dbt = [], dpt = [], rh = [];
  for (const line of dataLines) {
    const cols = line.split(',');
    if (cols.length < 22) continue;
    dbt.push(parseFloat(cols[6]));   // Dry bulb temperature (°C)
    dpt.push(parseFloat(cols[7]));   // Dew point temperature (°C)
    rh.push(parseFloat(cols[8]));    // Relative humidity (%)
  }

  let wbt;
  try {
      const elevation = Number.parseFloat(lines[0].split(',')[9]);
      wbt = getWetBulbTemperatures(dbt, rh, elevation);
  } catch (error) {
      console.error('Error calculating wet bulb temperatures:', error);
      return res.status(500).json({ error: 'Failed to calculate wet bulb temperatures' });
  }

  // Build 24x365 arrays for all types
  const dbt_array = Array(24).fill(null).map(() => []);
  const wbt_array = Array(24).fill(null).map(() => []);
  const dpt_array = Array(24).fill(null).map(() => []);
  const rh_array = Array(24).fill(null).map(() => []);

  for (let hour = 0; hour < 24; hour++) {
    let currentIdx = hour;
    for (let day = 0; day < 365; day++) {
      dbt_array[hour].push(dbt[currentIdx]);
      wbt_array[hour].push(wbt[currentIdx]);
      dpt_array[hour].push(dpt[currentIdx]);
      rh_array[hour].push(rh[currentIdx]);
      currentIdx += 24;
    }
  }

  res.json({ dbt_array, wbt_array, dpt_array, rh_array });
};
