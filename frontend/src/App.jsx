import React, { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ResponsiveIndiaMap from './ResponsiveIndiaMap';
import VerticalNavbar from './VerticalNavbar';
import { ThemeProvider } from './ThemeContext';
import Icon from './components/Icon';
import { prefetchDistrictTelemetry } from './workers/climateClient';

const DistrictStudioDrawer = lazy(() => import('./components/DistrictStudioDrawer'));
const HowToUse = lazy(() => import('./HowToUse'));
const About = lazy(() => import('./About'));

const VAR_SHORT_FORM = {
  dryBulb: 'DBT',
  wetBulb: 'MCWB',
  meanCoincidentDryBulb: 'MCDB',
  mcwb: 'MCWB',
  mcdb: 'MCDB',
  wb: 'MCWB',
  dbt: 'DBT',
  wetbulb: 'MCWB',
  drybulb: 'DBT',
  meancoincidentdrybulb: 'MCDB',
};

const QUICK_REGIONS = [
  { label: 'All India', district: null, state: null },
  { label: 'Kota', district: 'Kota', state: 'Rajasthan' },
  { label: 'Jaipur', district: 'Jaipur', state: 'Rajasthan' },
  { label: 'Pune', district: 'Pune', state: 'Maharashtra' },
  { label: 'Leh', district: 'Leh', state: 'Ladakh' },
  { label: 'Mumbai', district: 'Mumbai', state: 'Maharashtra' },
  { label: 'Delhi', district: 'New Delhi', state: 'Delhi' },
];

const FEATURED_DISTRICTS = [
  { district: 'Kota', state: 'Rajasthan', regime: 'Hot-dry', tag: 'High Cooling Load', pct: 92, barClass: 'from-solar-amber to-alert-coral dark:from-warm-amber dark:to-soft-coral', badgeClass: 'bg-light-coral-container dark:bg-dark-coral-container text-light-on-coral-container dark:text-dark-on-coral-container' },
  { district: 'New Delhi', state: 'Delhi', regime: 'Composite-dry', tag: 'Seasonal Swing', pct: 84, barClass: 'from-solar-amber to-alert-coral dark:from-warm-amber dark:to-soft-coral', badgeClass: 'bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container' },
  { district: 'Jaipur', state: 'Rajasthan', regime: 'Composite-dry', tag: 'Evaporative Fit', pct: 79, barClass: 'from-solar-amber to-warm-amber', badgeClass: 'bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container' },
  { district: 'Pune', state: 'Maharashtra', regime: 'Temperate', tag: 'Natural Ventilation', pct: 68, barClass: 'from-monsoon-teal to-hydro-blue dark:from-luminous-aqua dark:to-sky-cyan', badgeClass: 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container' },
  { district: 'Leh', state: 'Ladakh', regime: 'Cold', tag: 'Passive Solar Heating', pct: 58, barClass: 'from-hydro-blue to-sky-cyan', badgeClass: 'bg-light-blue-container dark:bg-dark-blue-container text-light-on-blue-container dark:text-dark-on-blue-container' },
];

function DesignConditionTable({ title, rows }) {
  if (!rows) return null;
  const percentages = Object.keys(rows);
  if (!percentages.length) return null;
  const varKeys = Object.keys(rows[percentages[0]]);

  return (
    <div className="mb-3">
      <div className="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
        {title}
      </div>
      <div className="w-full overflow-x-auto rounded-md border border-light-outline dark:border-dark-outline">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-light-surface-container dark:bg-dark-surface-container border-b border-light-outline dark:border-dark-outline">
              <th className="py-1.5 px-2.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Var
              </th>
              {percentages.map((percentage) => (
                <th
                  key={percentage}
                  className="py-1.5 px-2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {percentage}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
            {varKeys.map((varKey) => (
              <tr key={varKey} className="hover:bg-light-surface-container/60 dark:hover:bg-dark-surface-container/60">
                <td className="py-1.5 px-2.5 font-title text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  {VAR_SHORT_FORM[varKey.toLowerCase()] || varKey}
                </td>
                {percentages.map((percentage) => (
                  <td
                    key={percentage}
                    className="py-1.5 px-2 font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums"
                  >
                    {rows[percentage][varKey]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DashboardShell() {
  const [activeRegionLabel, setActiveRegionLabel] = useState('All India');
  const [pinnedDistrict, setPinnedDistrict] = useState(null);
  const [hoveredDistrict, setHoveredDistrict] = useState(null);
  const [hoveredState, setHoveredState] = useState(null);
  const [designConditions, setDesignConditions] = useState(null);
  const [degreeDays, setDegreeDays] = useState(null);
  const [loadingConditions, setLoadingConditions] = useState(false);
  const [districtList, setDistrictList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [studio, setStudio] = useState({ visible: false, district: '', stateName: '', initialView: '2d' });
  const hoverAbortRef = useRef(null);

  const fetchDesignConditions = useCallback((districtName, stateName) => {
    if (hoverAbortRef.current) {
      hoverAbortRef.current.abort();
      hoverAbortRef.current = null;
    }
    if (!districtName || !stateName) {
      setDesignConditions(null);
      setDegreeDays(null);
      setLoadingConditions(false);
      return;
    }

    const controller = new AbortController();
    hoverAbortRef.current = controller;
    setLoadingConditions(true);
    const baseUrl = import.meta.env.VITE_API_URL ?? '';
    fetch(
      `${baseUrl}/api/epw/design-conditions/${encodeURIComponent(districtName.trim().toLowerCase())}/${encodeURIComponent(stateName.trim().toLowerCase())}`,
      { signal: controller.signal }
    )
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setDesignConditions(data.designConditions);
        setDegreeDays(data.degreeDays || null);
        setLoadingConditions(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setDesignConditions(null);
        setDegreeDays(null);
        setLoadingConditions(false);
      });
  }, []);

  const openDistrictStudio = useCallback((district, stateName = '', initialView = '2d') => {
    setStudio({ visible: true, district, stateName, initialView });
  }, []);

  const handleDistrictClick = useCallback((district, state) => {
    if (district && state) {
      setPinnedDistrict({ district, state });
      setActiveRegionLabel(district);
      fetchDesignConditions(district, state);
    }
    openDistrictStudio(district, state || '', '2d');
  }, [fetchDesignConditions, openDistrictStudio]);

  const handleDistrictHover = useCallback((districtName, stateName) => {
    if (districtName && stateName) {
      setHoveredDistrict(districtName);
      setHoveredState(stateName);
      fetchDesignConditions(districtName, stateName);
      prefetchDistrictTelemetry(districtName, stateName);
    } else if (pinnedDistrict) {
      setHoveredDistrict(pinnedDistrict.district);
      setHoveredState(pinnedDistrict.state);
      fetchDesignConditions(pinnedDistrict.district, pinnedDistrict.state);
    } else {
      setHoveredDistrict(null);
      setHoveredState(null);
      fetchDesignConditions(null, null);
    }
  }, [fetchDesignConditions, pinnedDistrict]);

  const handleSelectRegion = useCallback((region) => {
    setActiveRegionLabel(region.label);
    if (!region.district) {
      setPinnedDistrict(null);
      setHoveredDistrict(null);
      setHoveredState(null);
      fetchDesignConditions(null, null);
      return;
    }
    setPinnedDistrict({ district: region.district, state: region.state });
    setHoveredDistrict(region.district);
    setHoveredState(region.state);
    fetchDesignConditions(region.district, region.state);
  }, [fetchDesignConditions]);

  const handleQuickExport = useCallback(() => {
    const target = hoveredDistrict || pinnedDistrict?.district || 'Jaipur';
    const st = hoveredState || pinnedDistrict?.state || 'Rajasthan';
    openDistrictStudio(target, st, 'download');
  }, [hoveredDistrict, hoveredState, pinnedDistrict, openDistrictStudio]);

  useEffect(() => {
    const warm = () => {
      import('./components/DistrictStudioDrawer').catch(() => {});
      import('./components/District2DPlots').catch(() => {});
    };
    const timer = typeof requestIdleCallback === 'function'
      ? requestIdleCallback(warm, { timeout: 1500 })
      : setTimeout(warm, 800);
    return () => {
      if (hoverAbortRef.current) hoverAbortRef.current.abort();
      if (typeof cancelIdleCallback === 'function') cancelIdleCallback(timer);
      else clearTimeout(timer);
    };
  }, []);

  const activeDisplayDistrict = hoveredDistrict || pinnedDistrict?.district || null;
  const activeDisplayState = hoveredState || pinnedDistrict?.state || null;

  const filteredDistricts = searchQuery.trim()
    ? districtList
        .filter((d) => `${d.district} ${d.state}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
        .slice(0, 6)
    : [];

  const coolingPeak = designConditions?.Cooling?.Peak?.dryBulb;
  const cooling04 = designConditions?.Cooling?.['0.40%']?.dryBulb;
  const heating996 = designConditions?.Heating?.['99.60%']?.dryBulb;
  const heating990 = designConditions?.Heating?.['99.00%']?.dryBulb;
  const evapPeak = designConditions?.Evaporation?.Peak?.wetBulb;
  const evapMcdb = designConditions?.Evaporation?.Peak?.meanCoincidentDryBulb;
  const cddVal = degreeDays?.CDD;
  const hddVal = degreeDays?.HDD;

  return (
    <>
      <VerticalNavbar
        quickRegions={QUICK_REGIONS}
        activeRegion={activeRegionLabel}
        onSelectRegion={handleSelectRegion}
        onQuickExport={handleQuickExport}
      />

      <main className="flex flex-col gap-gutter-lg fade-in-up">
        {/* Hero KPI Summary Row (4 Equal Bento Cards) */}
        <section aria-label="Key Climate Indicators" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Icon name="thermostat" className="w-4 h-4 text-solar-amber dark:text-warm-amber" />
                <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                  Cooling Peak DBT
                </h2>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeDisplayDistrict || '723 Districts'}
              </span>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {coolingPeak !== undefined && coolingPeak !== null ? `${coolingPeak}°C` : '44.0°C'}
                </p>
                <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container font-label text-label-sm tabular-nums whitespace-nowrap">
                  {cooling04 !== undefined && cooling04 !== null ? `0.4% · ${cooling04}°C` : 'Peak Design Dry Bulb'}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {activeDisplayDistrict ? 'District thermal peak' : 'Select state or pin'}
                </span>
              </div>
              <svg width="84" height="36" viewBox="0 0 96 36" fill="none" aria-hidden="true" className="shrink-0">
                <defs>
                  <linearGradient id="tempSparkGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M2 28 C16 26, 24 18, 36 20 C48 22, 58 10, 72 12 C82 13, 88 6, 94 4 L94 34 L2 34 Z" fill="url(#tempSparkGrad)" />
                <path d="M2 28 C16 26, 24 18, 36 20 C48 22, 58 10, 72 12 C82 13, 88 6, 94 4" className="stroke-solar-amber dark:stroke-warm-amber" strokeWidth="2" strokeLinecap="round" />
                <circle cx="94" cy="4" r="2.5" className="fill-solar-amber dark:fill-warm-amber" />
              </svg>
            </div>
          </article>

          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <header className="flex items-center gap-2">
              <Icon name="ac_unit" className="w-4 h-4 text-hydro-blue dark:text-sky-cyan" />
              <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                Heating 99.6% DBT
              </h2>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {heating996 !== undefined && heating996 !== null ? `${heating996}°C` : '8.4°C'}
                </p>
                <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-light-blue-container dark:bg-dark-blue-container text-light-on-blue-container dark:text-dark-on-blue-container font-label text-label-sm whitespace-nowrap">
                  {heating990 !== undefined && heating990 !== null ? `99.0% · ${heating990}°C` : 'Winter Design Floor'}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {hddVal !== null && hddVal !== undefined ? `HDD (18°C): ${hddVal}` : 'Sub-threshold winter load'}
                </span>
              </div>
              <svg width="80" height="36" viewBox="0 0 88 36" fill="none" aria-hidden="true" className="shrink-0">
                <rect x="2" y="20" width="8" height="14" rx="2.5" fillOpacity="0.35" className="fill-hydro-blue dark:fill-sky-cyan" />
                <rect x="14" y="14" width="8" height="20" rx="2.5" fillOpacity="0.45" className="fill-hydro-blue dark:fill-sky-cyan" />
                <rect x="26" y="24" width="8" height="10" rx="2.5" fillOpacity="0.35" className="fill-hydro-blue dark:fill-sky-cyan" />
                <rect x="38" y="8" width="8" height="26" rx="2.5" fillOpacity="0.7" className="fill-hydro-blue dark:fill-sky-cyan" />
                <rect x="50" y="12" width="8" height="22" rx="2.5" fillOpacity="0.6" className="fill-hydro-blue dark:fill-sky-cyan" />
                <rect x="62" y="4" width="8" height="30" rx="2.5" fillOpacity="0.85" className="fill-hydro-blue dark:fill-sky-cyan" />
                <rect x="74" y="9" width="8" height="25" rx="2.5" fillOpacity="0.75" className="fill-hydro-blue dark:fill-sky-cyan" />
              </svg>
            </div>
          </article>

          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <header className="flex items-center gap-2">
              <Icon name="air" className="w-4 h-4 text-monsoon-teal dark:text-luminous-aqua" />
              <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                Evaporation Peak WB
              </h2>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {evapPeak !== undefined && evapPeak !== null ? `${evapPeak}°C` : '28.4°C'}
                </p>
                <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm whitespace-nowrap">
                  {evapMcdb !== undefined && evapMcdb !== null ? `MCDB · ${evapMcdb}°C` : 'Passive Evaporative Fit'}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Psychrometric wet-bulb cap
                </span>
              </div>
              <svg width="72" height="42" viewBox="0 0 72 42" fill="none" aria-hidden="true" className="shrink-0">
                <path d="M8 36 A 28 28 0 0 1 64 36" className="stroke-light-outline dark:stroke-dark-surface-container" strokeWidth="6" strokeLinecap="round" />
                <path d="M8 36 A 28 28 0 0 1 48 11" className="stroke-monsoon-teal dark:stroke-luminous-aqua" strokeWidth="6" strokeLinecap="round" />
                <text x="36" y="34" textAnchor="middle" className="font-mono fill-light-on-surface dark:fill-dark-on-surface" fontSize="11" fontWeight="600">
                  6 ZONES
                </text>
              </svg>
            </div>
          </article>

          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <header className="flex items-center gap-2">
              <Icon name="local_fire_department" className="w-4 h-4 text-alert-coral dark:text-soft-coral" />
              <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                Cooling Degree Days
              </h2>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {cddVal !== null && cddVal !== undefined ? cddVal : '2,890'}
                </p>
                <span className="inline-flex w-fit items-center px-2 py-0.5 rounded-full bg-light-coral-container dark:bg-dark-coral-container text-light-on-coral-container dark:text-dark-on-coral-container font-label text-label-sm whitespace-nowrap">
                  18°C Base
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  2D &amp; 3D WebGL Ready
                </span>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-light-coral-container dark:bg-dark-coral-container text-light-on-coral-container dark:text-dark-on-coral-container font-mono text-mono-sm tabular-nums">
                  <Icon name="trending_up" className="w-3.5 h-3.5" />
                  <span>8,760h</span>
                </div>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Annual TMY
                </span>
              </div>
            </div>
          </article>
        </section>

        {/* Main Bento Analytics Grid (District Map + Design Conditions Panel) */}
        <section aria-label="Interactive District Map and Telemetry" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <article className="lg:col-span-7 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 sm:p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-200 relative">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                  India Climate Drill-Down Map
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                  Click any State to load its districts lazily, or click a station pin for 2D &amp; 3D Studio
                </p>
              </div>

              {/* Search across 723 Districts */}
              <div className="relative w-full sm:w-60">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search district (e.g. Kota, Leh)..."
                  aria-label="Search district"
                  className="w-full px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
                />
                {filteredDistricts.length > 0 && (
                  <div className="absolute right-0 mt-1.5 w-full rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline shadow-lg z-30 overflow-hidden">
                    {filteredDistricts.map((item) => (
                      <button
                        key={`${item.district}-${item.state}`}
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          handleDistrictClick(item.district, item.state);
                        }}
                        className="w-full text-left px-3 py-2 bg-transparent hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="font-title text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          {item.district}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {item.state}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </header>

            <ResponsiveIndiaMap
              onDistrictClick={handleDistrictClick}
              onDistrictHover={handleDistrictHover}
              onDistrictsLoaded={setDistrictList}
            />
          </article>

          {/* Right Card (5 cols): District Design Conditions Panel */}
          <article className="lg:col-span-5 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 sm:p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <div>
              <header className="flex flex-wrap items-center justify-between gap-gutter-sm mb-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                    District Design Conditions
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                    {activeDisplayDistrict
                      ? `${activeDisplayDistrict}${activeDisplayState ? `, ${activeDisplayState}` : ''}`
                      : 'Awaiting district or station pin'}
                  </p>
                </div>
                {activeDisplayDistrict && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openDistrictStudio(activeDisplayDistrict, activeDisplayState || '', '2d')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer transition-opacity hover:opacity-90"
                    >
                      <span>2D Studio</span>
                      <Icon name="open_in_new" className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openDistrictStudio(activeDisplayDistrict, activeDisplayState || '', '3d')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-sm cursor-pointer hover:opacity-90"
                    >
                      <Icon name="view_in_ar" className="w-3.5 h-3.5" />
                      <span>3D WebGL</span>
                    </button>
                  </div>
                )}
              </header>

              {activeDisplayDistrict ? (
                loadingConditions && !designConditions ? (
                  <div className="flex flex-col gap-3 py-6">
                    <div className="h-24 rounded-md skeleton-shimmer" />
                    <div className="h-28 rounded-md skeleton-shimmer" />
                  </div>
                ) : designConditions ? (
                  <div className="fade-in-up">
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {cddVal !== null && cddVal !== undefined && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container font-mono text-mono-sm tabular-nums">
                          CDD (18°C): {cddVal}
                        </span>
                      )}
                      {hddVal !== null && hddVal !== undefined && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-blue-container dark:bg-dark-blue-container text-light-on-blue-container dark:text-dark-on-blue-container font-mono text-mono-sm tabular-nums">
                          HDD (18°C): {hddVal}
                        </span>
                      )}
                    </div>

                    <DesignConditionTable title="Heating (°C)" rows={designConditions.Heating} />
                    <DesignConditionTable title="Cooling (°C)" rows={designConditions.Cooling} />
                    <DesignConditionTable title="Evaporation (°C)" rows={designConditions.Evaporation} />
                  </div>
                ) : (
                  <div className="py-12 px-4 text-center rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline">
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                      Design condition table is unavailable for {activeDisplayDistrict}. Open the 2D/3D Studio above to inspect hourly EPW weather telemetry.
                    </p>
                  </div>
                )
              ) : (
                <div className="py-16 px-5 text-center rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline flex flex-col items-center justify-center gap-2">
                  <Icon name="travel_explore" className="w-8 h-8 text-monsoon-teal dark:text-luminous-aqua" />
                  <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    Drill Down Into Any District
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs m-0">
                    Click a state on the map, click a station pin, or choose a quick preset above to launch interactive 2D ECharts &amp; 3D WebGL telemetry.
                  </p>
                </div>
              )}
            </div>
          </article>
        </section>

        {/* Bottom Insights Row */}
        <section aria-label="Regional Intensity and Quick Benchmark Stations" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <article className="lg:col-span-6 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                  Regional Thermal &amp; Moisture Corridors
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                  Click any corridor to load its live backend design conditions
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums whitespace-nowrap">
                5 CORRIDORS
              </span>
            </header>

            <div className="flex flex-col gap-3">
              {FEATURED_DISTRICTS.map((item) => (
                <button
                  key={item.district}
                  type="button"
                  onClick={() =>
                    handleSelectRegion({
                      label: item.district === 'New Delhi' ? 'Delhi' : item.district,
                      district: item.district,
                      state: item.state,
                    })
                  }
                  className="w-full text-left bg-transparent p-0 flex flex-col gap-1.5 cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                      {item.district}, {item.state}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {item.regime} · {item.tag}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${item.barClass}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </article>

          <article className="lg:col-span-6 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                  Quick-Launch District 2D / 3D Studio
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                  Click any station row to launch the District Telemetry Drawer
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                2D + 3D
              </span>
            </header>

            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline dark:border-dark-outline">
                    <th className="py-2 pr-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      District
                    </th>
                    <th className="py-2 px-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Climate Zone
                    </th>
                    <th className="py-2 px-3 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Focus
                    </th>
                    <th className="py-2 pl-3 text-right font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Studio
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                  {FEATURED_DISTRICTS.map((item) => (
                    <tr
                      key={item.district}
                      onMouseEnter={() => prefetchDistrictTelemetry(item.district, item.state)}
                      onClick={() => handleDistrictClick(item.district, item.state)}
                      className="cursor-pointer transition-colors duration-150 hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                    >
                      <td className="py-2.5 pr-3 font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {item.district}
                      </td>
                      <td className="py-2.5 px-3 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.regime}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${item.badgeClass}`}>
                          {item.tag}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-mono-sm text-light-primary dark:text-dark-primary">
                        2D / 3D →
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </main>

      {studio.visible && (
        <Suspense fallback={null}>
          <DistrictStudioDrawer
            visible={studio.visible}
            district={studio.district}
            stateName={studio.stateName}
            initialView={studio.initialView}
            onClose={() => setStudio((prev) => ({ ...prev, visible: false }))}
          />
        </Suspense>
      )}
    </>
  );
}

function PageFallback() {
  return <div className="rounded-lg h-[420px] skeleton-shimmer" />;
}

function App() {
  return (
    <ThemeProvider>
      <Router>
        <div className="min-h-screen w-full max-w-[1440px] mx-auto px-4 sm:px-page-margin py-5 flex flex-col gap-gutter-lg">
          <Routes>
            <Route path="/" element={<DashboardShell />} />
            <Route
              path="/how-to-use"
              element={
                <>
                  <VerticalNavbar />
                  <Suspense fallback={<PageFallback />}>
                    <HowToUse />
                  </Suspense>
                </>
              }
            />
            <Route
              path="/about"
              element={
                <>
                  <VerticalNavbar />
                  <Suspense fallback={<PageFallback />}>
                    <About />
                  </Suspense>
                </>
              }
            />
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
