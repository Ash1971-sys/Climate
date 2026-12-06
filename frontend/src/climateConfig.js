export const CLIMATE_COLORS = {
  Hot_dry: '#E11D48',
  Hot_humid: '#9F1239',
  Composite_1: '#F59E0B',
  Composite_2: '#D97706',
  Temperate: '#0D9488',
  Cold: '#0284C7',
  '': '#CBD5E1',
};

export const LEGEND_LABELS = {
  Hot_dry: 'Hot-dry',
  Hot_humid: 'Hot-humid',
  Composite_1: 'Composite-dry',
  Composite_2: 'Composite-humid',
  Temperate: 'Temperate',
  Cold: 'Cold',
};

export const FEATURED_PINS = [
  { district: 'Leh', state: 'Ladakh', lon: 77.5771, lat: 34.1526, color: '#0284C7' },
  { district: 'New Delhi', state: 'Delhi', lon: 77.209, lat: 28.6139, color: '#F59E0B' },
  { district: 'Jaipur', state: 'Rajasthan', lon: 75.7873, lat: 26.9124, color: '#D97706' },
  { district: 'Kota', state: 'Rajasthan', lon: 75.8648, lat: 25.2138, color: '#E11D48' },
  { district: 'Mumbai', state: 'Maharashtra', lon: 72.8777, lat: 19.076, color: '#9F1239' },
  { district: 'Pune', state: 'Maharashtra', lon: 73.8567, lat: 18.5204, color: '#0D9488' },
  { district: 'Chennai', state: 'Tamil Nadu', lon: 80.2707, lat: 13.0827, color: '#9F1239' },
];

export function slugifyState(name) {
  return (name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Normalize a district GeoJSON feature's district/state pair and resolve its climate fill color.
 */
export function getDistrictClimateColor(districtFeature, climateTypes = {}) {
  const props = districtFeature?.properties || {};
  const district = (props.district || '').trim().toLowerCase();
  const state = (props.st_nm || '').trim().toLowerCase();
  const climate = climateTypes[`${district}|${state}`] || '';
  return CLIMATE_COLORS[climate] || CLIMATE_COLORS[''];
}

/**
 * Resolve dominant climate zone color for a state from the district->climate map.
 */
export function getStateDominantColor(stateName, climateTypes = {}) {
  const normState = (stateName || '').trim().toLowerCase();
  if (!normState) return CLIMATE_COLORS[''];
  const counts = {};
  for (const [key, zone] of Object.entries(climateTypes)) {
    const [, st] = key.split('|');
    if (st === normState && zone) {
      counts[zone] = (counts[zone] || 0) + 1;
    }
  }
  let topZone = '';
  let maxCount = 0;
  for (const [zone, count] of Object.entries(counts)) {
    if (count > maxCount) {
      maxCount = count;
      topZone = zone;
    }
  }
  return CLIMATE_COLORS[topZone] || CLIMATE_COLORS[''];
}
