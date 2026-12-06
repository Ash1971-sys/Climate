const { findEpwFile } = require('../middlewares/epwMiddleware');
const { getCachedEpwText } = require('../utils/epwCache');

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const metrics = [
    { label: 'Dry-bulb temperature, °C', index: 6, min: -70, missing: 99.9, terms: /\b(temperature|temp|thermal|dry.bulb|dbt|hottest|coldest|heatmap)\b/i },
    { label: 'Dew point, °C', index: 7, min: -70, missing: 99.9, terms: /\bdew.point\b/i },
    { label: 'Relative humidity, %', index: 8, min: 0, missing: 101, terms: /\b(humidity|humid|rh)\b/i },
    { label: 'Global horizontal radiation, Wh/m²', index: 13, min: 0, missing: 9999, terms: /\b(solar|radiation|ghi|ghr|irradiance)\b/i },
    { label: 'Direct normal radiation, Wh/m²', index: 14, min: 0, missing: 9999, terms: /\b(solar|radiation|dni|dnr|direct normal|irradiance)\b/i },
    { label: 'Diffuse horizontal radiation, Wh/m²', index: 15, min: 0, missing: 9999, terms: /\b(solar|radiation|dhi|dhr|diffuse|irradiance)\b/i },
    { label: 'Wind speed, m/s', index: 21, min: 0, missing: 999, terms: /\b(wind|windy|velocity)\b/i },
    { label: 'Liquid precipitation depth, mm', index: 33, min: 0, missing: 999, terms: /\b(rain|rainfall|precipitation)\b/i },
];
const monthPattern = new RegExp(`\\b(${months.join('|')})\\b`, 'gi');

function getPeriod(query) {
    const matches = [...query.matchAll(monthPattern)].filter(({ 0: month, index }) =>
        month.toLowerCase() !== 'may' || !/^may\s+(i|we|you|it|they)\b/i.test(query.slice(index)),
    );
    const month = matches.length === 1
        ? months.findIndex((name) => name.toLowerCase() === matches[0][0].toLowerCase()) + 1
        : null;
    const day = matches.length === 1
        ? Number(query.slice(matches[0].index + matches[0][0].length).match(/^\s+(\d{1,2})(?:st|nd|rd|th)?\b/)?.[1]) || null
        : null;
    const hourText = query.match(/\bat\s+(\d{1,2}):00\b/i)?.[1];
    const hour = hourText !== undefined && Number(hourText) <= 24 ? Number(hourText) || 24 : null;
    return { month, day, hour };
}

function summarizeEpw(text, selectedMetrics, { month, day, hour }) {
    const lines = text.trim().split(/\r?\n/);
    if (!/^LOCATION,/i.test(lines[0]) || lines.length < 9) return null;
    const buckets = new Map();
    for (const line of lines.slice(8)) {
        const cols = line.split(',');
        const rowMonth = Number(cols[1]);
        const rowDay = Number(cols[2]);
        const rowHour = Number(cols[3]);
        if (rowMonth < 1 || rowMonth > 12 || rowHour < 1 || rowHour > 24 || !Number.isInteger(rowMonth) || !Number.isInteger(rowHour)) continue;
        if ((month && rowMonth !== month) || (day && rowDay !== day) || (hour && rowHour !== hour)) continue;
        if (!buckets.has(rowMonth)) buckets.set(rowMonth, selectedMetrics.map(() => ({ min: Infinity, max: -Infinity, sum: 0, count: 0 })));
        const samples = buckets.get(rowMonth);
        selectedMetrics.forEach(({ index, min, missing }, i) => {
            const raw = cols[index]?.trim();
            const value = raw ? Number(raw) : NaN;
            if (!Number.isFinite(value) || value < min || value >= missing) return;
            const sample = samples[i];
            sample.min = Math.min(sample.min, value);
            sample.max = Math.max(sample.max, value);
            sample.sum += value;
            sample.count++;
        });
    }
    return selectedMetrics.map(({ label }, index) => {
        const rows = [];
        for (const [rowMonth, samples] of buckets) {
            const { count, min, max, sum } = samples[index];
            if (count) rows.push(`${months[rowMonth - 1]}: ${min}/${Number((sum / count).toFixed(2))}/${max} (${count})`);
        }
        return `${label}: ${rows.length ? rows.join('; ') : 'no valid records'}`;
    }).join('\n');
}

async function retrieveWeather(district, query) {
    const selectedMetrics = metrics.filter(({ terms }) => terms.test(query));
    const wantsWeather = /\b(epw|weather|hourly|monthly|typical year)\b/i.test(query);
    const wantsDesign = /\b(design conditions?|degree days?|design percentile|cooling peak|heating percentile)\b/i.test(query);
    const wantsLive = /\b(forecast|right now|today|tomorrow|currently outside|real.time)\b/i.test(query);
    if (wantsLive || (!selectedMetrics.length && !wantsWeather) || (wantsDesign && !wantsWeather)) return null;

    const file = findEpwFile(district);
    if (!file) return { unavailable: 'The project has no EPW mapping for this selection.' };
    try {
        const epw = await getCachedEpwText(file.url);
        const period = getPeriod(query);
        const measures = selectedMetrics.length ? selectedMetrics : [metrics[0], metrics[2]];
        const result = summarizeEpw(epw, measures, period);
        if (!result) return { unavailable: 'The district EPW file could not be read.' };
        return {
            title: `${district} typical-year EPW`,
            href: `/api/epw/download/district/${encodeURIComponent(district)}`,
            text: `Calculated from the district EPW hourly records. ${period.day ? `Day ${period.day} of the selected month. ` : ''}${period.hour ? `Local EPW hour ending ${period.hour}:00. ` : ''}Each entry lists hourly minimum/mean/maximum and valid sample count in parentheses. This is a typical year, not current conditions.\n${result}`,
        };
    } catch {
        return { unavailable: 'The district EPW file is temporarily unavailable.' };
    }
}

module.exports = { retrieveWeather };
