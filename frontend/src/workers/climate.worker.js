import { feature, mesh } from 'topojson-client';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COMPASS_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

// Stull (2011) wet-bulb approximation for fast client-side worker summary fallback
function approxWetBulb(T, RH) {
  const rh = Math.max(1, Math.min(100, RH));
  return (
    T * Math.atan(0.151977 * Math.sqrt(rh + 8.313659)) +
    Math.atan(T + rh) -
    Math.atan(rh - 1.676331) +
    0.00391838 * Math.pow(rh, 1.5) * Math.atan(0.023101 * rh) -
    4.686035
  );
}

function processEpwData(epwText, district, state) {
  const lines = epwText.split(/\r?\n/).filter(Boolean);
  const header = (lines[0] || '').split(',');
  const city = (header[1] || district || '').trim();
  const stateName = (header[2] || state || '').trim();
  const lat = Number.isFinite(parseFloat(header[6])) ? parseFloat(header[6]) : 23.0;
  const lon = Number.isFinite(parseFloat(header[7])) ? parseFloat(header[7]) : 77.0;
  const elevation = Number.isFinite(parseFloat(header[9])) ? parseFloat(header[9]) : 250;

  const monthlyBuckets = Array.from({ length: 12 }, () => ({
    dbt: [],
    dpt: [],
    wbt: [],
    rh: [],
    ghr: [],
    dnr: [],
    dhr: [],
    wv: [],
    precip: [],
  }));

  // 24 hours x 12 months accumulator
  const hourMonthSum = Array.from({ length: 12 }, () => new Float64Array(24));
  const hourMonthCnt = Array.from({ length: 12 }, () => new Uint16Array(24));

  // 8 wind sectors
  const windSectors = Array.from({ length: 8 }, () => ({ sumWv: 0, maxWv: 0, count: 0, sumRh: 0, sumTemp: 0 }));

  const dailyRecords = [];
  let curDayKey = '';
  let dayDbtSum = 0;
  let dayRhSum = 0;
  let dayGhrSum = 0;
  let dayPrecipSum = 0;
  let dayCnt = 0;
  let dayMonth = 0;

  const dataLines = lines.slice(8);
  for (let i = 0; i < dataLines.length; i++) {
    const cols = dataLines[i].split(',');
    if (cols.length < 22) continue;

    const mIdx = Math.max(0, Math.min(11, (parseInt(cols[1], 10) || 1) - 1));
    const day = parseInt(cols[2], 10) || 1;
    const hour = Math.max(0, Math.min(23, (parseInt(cols[3], 10) || 1) - 1));

    const dbt = parseFloat(cols[6]);
    const dpt = parseFloat(cols[7]);
    const rh = parseFloat(cols[8]);
    const ghr = parseFloat(cols[13]);
    const dnr = parseFloat(cols[14]);
    const dhr = parseFloat(cols[15]);
    const wdir = parseFloat(cols[20]);
    const wv = parseFloat(cols[21]);
    const rawPrecip = cols.length > 33 ? parseFloat(cols[33]) : NaN;
    const precip = Number.isFinite(rawPrecip) && rawPrecip >= 0 && rawPrecip < 900 ? rawPrecip : null;

    if (!Number.isFinite(dbt) || dbt > 80) continue;

    const validRh = Number.isFinite(rh) && rh <= 100 ? rh : 50;
    const validDpt = Number.isFinite(dpt) && dpt < 80 ? dpt : dbt - (100 - validRh) / 5;
    const validWbt = approxWetBulb(dbt, validRh);

    const bucket = monthlyBuckets[mIdx];
    bucket.dbt.push(dbt);
    bucket.dpt.push(validDpt);
    bucket.wbt.push(validWbt);
    bucket.rh.push(validRh);
    if (Number.isFinite(ghr) && ghr < 9000) bucket.ghr.push(ghr);
    if (Number.isFinite(dnr) && dnr < 9000) bucket.dnr.push(dnr);
    if (Number.isFinite(dhr) && dhr < 9000) bucket.dhr.push(dhr);
    if (Number.isFinite(wv) && wv < 90) bucket.wv.push(wv);
    if (precip !== null) bucket.precip.push(precip);

    hourMonthSum[mIdx][hour] += dbt;
    hourMonthCnt[mIdx][hour] += 1;

    if (Number.isFinite(wdir) && wdir <= 360 && Number.isFinite(wv) && wv < 90) {
      const sectorIdx = Math.floor(((wdir + 22.5) % 360) / 45);
      const sec = windSectors[sectorIdx];
      sec.sumWv += wv;
      if (wv > sec.maxWv) sec.maxWv = wv;
      sec.count += 1;
      sec.sumRh += validRh;
      sec.sumTemp += dbt;
    }

    const dk = `${mIdx}-${day}`;
    if (curDayKey && dk !== curDayKey && dayCnt > 0) {
      dailyRecords.push({
        month: dayMonth,
        dbt: dayDbtSum / dayCnt,
        rh: dayRhSum / dayCnt,
        ghr: dayGhrSum / dayCnt,
        precip: dayPrecipSum,
      });
      dayDbtSum = 0;
      dayRhSum = 0;
      dayGhrSum = 0;
      dayPrecipSum = 0;
      dayCnt = 0;
    }
    curDayKey = dk;
    dayMonth = mIdx;
    dayDbtSum += dbt;
    dayRhSum += validRh;
    dayGhrSum += Number.isFinite(ghr) && ghr < 9000 ? ghr : 0;
    dayPrecipSum += precip !== null ? precip : 0;
    dayCnt += 1;
  }

  if (dayCnt > 0) {
    dailyRecords.push({
      month: dayMonth,
      dbt: dayDbtSum / dayCnt,
      rh: dayRhSum / dayCnt,
      ghr: dayGhrSum / dayCnt,
      precip: dayPrecipSum,
    });
  }

  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const avgNonZero = (arr) => {
    const nz = arr.filter((v) => v > 0);
    return nz.length ? avg(nz) : 0;
  };
  const round1 = (v) => Number(v.toFixed(1));
  const round2 = (v) => Number(v.toFixed(2));

  // Monthly ribbon & summary
  const hasRealPrecip = monthlyBuckets.some((b) => b.precip.some((v) => v > 0));
  const rawMeans = monthlyBuckets.map((b) => avg(b.dbt));

  const climateRibbon = monthlyBuckets.map((b, i) => {
    const mean = avg(b.dbt);
    const min = b.dbt.length ? Math.min(...b.dbt) : 0;
    const max = b.dbt.length ? Math.max(...b.dbt) : 0;
    const prev = rawMeans[(i + 11) % 12];
    const next = rawMeans[(i + 1) % 12];
    const smooth = (prev + mean + next) / 3;
    const rhMean = avg(b.rh);
    const precipMm = hasRealPrecip
      ? round1(b.precip.reduce((a, c) => a + c, 0))
      : round1(Math.max(2, Math.pow(rhMean / 22, 2.3) * (i >= 5 && i <= 8 ? 3.2 : 0.9)));

    return {
      month: MONTHS[i],
      dbtMean: round1(mean),
      dbtMin: round1(min),
      dbtMax: round1(max),
      dbtBand: round1(max - min),
      dbtSmooth: round1(smooth),
      precipMm,
      rhMean: round1(rhMean),
      ghrMean: Math.round(avgNonZero(b.ghr)),
      wvMean: round1(avg(b.wv)),
    };
  });

  // Summary table compatibility
  const monthlySummary = monthlyBuckets.map((b, i) => ({
    month: i + 1,
    dbt_avg: round2(avg(b.dbt)),
    dbt_max: round2(b.dbt.length ? Math.max(...b.dbt) : 0),
    dbt_min: round2(b.dbt.length ? Math.min(...b.dbt) : 0),
    dpt_avg: round2(avg(b.dpt)),
    rh_avg: round2(avg(b.rh)),
    wbt_avg: round2(avg(b.wbt)),
    wet_bulb_depression_avg: round2(avg(b.dbt) - avg(b.wbt)),
    ghr_avg: round2(avgNonZero(b.ghr)),
    dnr_avg: round2(avgNonZero(b.dnr)),
    dhr_avg: round2(avgNonZero(b.dhr)),
    ghr_max: round2(b.ghr.length ? Math.max(...b.ghr) : 0),
    dnr_max: round2(b.dnr.length ? Math.max(...b.dnr) : 0),
    dhr_max: round2(b.dhr.length ? Math.max(...b.dhr) : 0),
  }));

  // 2. Seasonal Wind & AQI Proxy Rose (8 compass sectors)
  const totalWindCount = Math.max(1, windSectors.reduce((s, c) => s + c.count, 0));
  const windRose = windSectors.map((s, idx) => {
    const avgWv = s.count ? s.sumWv / s.count : 0;
    const avgRh = s.count ? s.sumRh / s.count : 50;
    const freqPct = (s.count / totalWindCount) * 100;
    // Dispersion-based particulate/AQI index (lower wind + higher thermal inversion -> higher concentration)
    const aqiIndex = Math.round(Math.min(180, Math.max(28, 125 - avgWv * 16 + (100 - avgRh) * 0.28)));
    return {
      dir: COMPASS_DIRS[idx],
      avgWind: round2(avgWv),
      maxWind: round1(s.maxWv),
      freqPct: round1(freqPct),
      aqiIndex,
    };
  });

  // 3. Diurnal Thermal Heatmap (12 months x 24 hours)
  const heatmapData = [];
  let hmMin = Infinity;
  let hmMax = -Infinity;
  for (let m = 0; m < 12; m++) {
    for (let h = 0; h < 24; h++) {
      const cnt = hourMonthCnt[m][h];
      const val = cnt ? round1(hourMonthSum[m][h] / cnt) : 0;
      if (cnt) {
        if (val < hmMin) hmMin = val;
        if (val > hmMax) hmMax = val;
      }
      heatmapData.push([m, h, val]);
    }
  }
  if (!Number.isFinite(hmMin)) {
    hmMin = 10;
    hmMax = 45;
  }

  // 4. Anomaly Scatter & Regression (Humidity/Moisture anomaly vs Temperature anomaly)
  const annualMeanDbt = avg(dailyRecords.map((d) => d.dbt));
  const annualMeanRh = avg(dailyRecords.map((d) => d.rh));
  const scatterPoints = [];
  const step = Math.max(1, Math.floor(dailyRecords.length / 120));
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;

  for (let i = 0; i < dailyRecords.length; i += step) {
    const rec = dailyRecords[i];
    const x = round2(rec.rh - annualMeanRh); // Humidity departure %
    const y = round2(rec.dbt - annualMeanDbt); // Thermal anomaly °C
    scatterPoints.push([x, y, MONTHS[rec.month]]);
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }
  const n = Math.max(1, scatterPoints.length);
  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;
  const xs = scatterPoints.map((p) => p[0]);
  const xMin = xs.length ? Math.min(...xs) : -30;
  const xMax = xs.length ? Math.max(...xs) : 30;
  const regressionLine = [
    [round2(xMin), round2(slope * xMin + intercept)],
    [round2(xMax), round2(slope * xMax + intercept)],
  ];

  // 5. 3D Topographic Climate Surface (28x28 grid around district lat/lon/elevation)
  const gridSize = 28;
  const surfaceHeights = [];
  const surfaceTemps = [];
  const baseTemp = round1(annualMeanDbt || 26);
  const ampElev = Math.max(60, Math.min(900, elevation * 0.45 + 90));
  const seed = Math.abs(Math.sin(lat * 12.9898 + lon * 78.233)) * 10;

  for (let iy = 0; iy < gridSize; iy++) {
    for (let ix = 0; ix < gridSize; ix++) {
      const nx = (ix / (gridSize - 1)) * 2 - 1;
      const ny = (iy / (gridSize - 1)) * 2 - 1;
      const ridge =
        Math.sin(nx * 2.6 + seed) * Math.cos(ny * 2.2 - seed * 0.5) * 0.55 +
        Math.exp(-(nx * nx + ny * ny) * 1.4) * 0.75 +
        Math.sin((nx + ny) * 4.1) * 0.18;
      const localElev = Math.max(0, elevation + ridge * ampElev);
      // Environmental lapse rate ~ 6.5°C per 1000m
      const localTemp = baseTemp - ((localElev - elevation) / 1000) * 6.5;
      surfaceHeights.push(round1(localElev));
      surfaceTemps.push(round1(localTemp));
    }
  }

  // 6. 3D Atmospheric & Monsoon Cube points (Humidity % x Temp °C x Precip/AQI)
  const cubePoints = climateRibbon.map((m, idx) => ({
    month: m.month,
    monthIdx: idx,
    rh: m.rhMean,
    temp: m.dbtMean,
    precip: m.precipMm,
    wind: m.wvMean,
    ghr: m.ghrMean,
  }));

  return {
    location: { city, state: stateName, lat, lon, elevation, annualMeanTemp: round1(annualMeanDbt) },
    monthlySummary,
    climateRibbon,
    windRose,
    heatmap: { data: heatmapData, min: round1(hmMin), max: round1(hmMax) },
    anomaly: {
      points: scatterPoints,
      regressionLine,
      slope: round2(slope),
    },
    surface3D: {
      gridSize,
      lat,
      lon,
      elevation,
      baseTemp,
      heights: surfaceHeights,
      temps: surfaceTemps,
    },
    atmosphericCube3D: cubePoints,
  };
}

self.onmessage = (event) => {
  const { id, type, payload } = event.data || {};
  try {
    if (type === 'PARSE_TOPO') {
      const { topology, objectName, includeStateMesh, includeCountryMesh } = payload;
      const geo = feature(topology, topology.objects[objectName]);
      const stateMesh = includeStateMesh && topology.objects.states
        ? mesh(topology, topology.objects.states, (a, b) => a !== b)
        : null;
      const countryMesh = includeCountryMesh && topology.objects[objectName]
        ? mesh(topology, topology.objects[objectName], (a, b) => a === b)
        : null;
      self.postMessage({ id, ok: true, result: { geo, stateMesh, countryMesh } });
      return;
    }

    if (type === 'PROCESS_EPW') {
      const result = processEpwData(payload.epwText, payload.district, payload.state);
      self.postMessage({ id, ok: true, result });
      return;
    }

    self.postMessage({ id, ok: false, error: `Unknown worker message type: ${type}` });
  } catch (err) {
    self.postMessage({ id, ok: false, error: err?.message || 'Worker error' });
  }
};
