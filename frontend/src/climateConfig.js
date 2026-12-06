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
