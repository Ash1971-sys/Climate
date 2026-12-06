import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import SummaryTable from './SummaryTable';
import ResponsiveIndiaMap from './ResponsiveIndiaMap';
import TemperatureViolinPlot from './TemperatureViolinPlot';
import RadiationViolinPlot from './RadiationViolinPlot';
import WindVelocityViolinPlot from './WindVelocityViolinPlot';
import GroundTemperatureLinePlot from './GroundTemperatureLinePlot';
import HourlyColormapPlot from './HourlyColormapPlot';
import BioclimaticChart from './BioclimaticChart';
import DownloadTab from './DownloadTab';
import VerticalNavbar from './VerticalNavbar';
import HowToUse from './HowToUse';
import About from './About';
import { ThemeProvider } from './ThemeContext';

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
  { label: 'Mumbai', district: 'Mumbai', state: 'Maharashtra' },
  { label: 'Delhi', district: 'New Delhi', state: 'Delhi' },
  { label: 'Chennai', district: 'Chennai', state: 'Tamil Nadu' },
];

const FEATURED_DISTRICTS = [
  { district: 'Kota', state: 'Rajasthan', regime: 'Hot-dry', tag: 'High Cooling Load', pct: 92, barClass: 'from-solar-amber to-alert-coral dark:from-warm-amber dark:to-soft-coral', badgeClass: 'bg-light-coral-container dark:bg-dark-coral-container text-light-on-coral-container dark:text-dark-on-coral-container' },
  { district: 'New Delhi', state: 'Delhi', regime: 'Composite-dry', tag: 'Seasonal Swing', pct: 84, barClass: 'from-solar-amber to-alert-coral dark:from-warm-amber dark:to-soft-coral', badgeClass: 'bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container' },
  { district: 'Jaipur', state: 'Rajasthan', regime: 'Composite-dry', tag: 'Evaporative Fit', pct: 79, barClass: 'from-solar-amber to-warm-amber', badgeClass: 'bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container' },
  { district: 'Mumbai', state: 'Maharashtra', regime: 'Hot-humid', tag: 'Ventilation Priority', pct: 74, barClass: 'from-monsoon-teal to-hydro-blue dark:from-luminous-aqua dark:to-sky-cyan', badgeClass: 'bg-light-blue-container dark:bg-dark-blue-container text-light-on-blue-container dark:text-dark-on-blue-container' },
  { district: 'Chennai', state: 'Tamil Nadu', regime: 'Hot-humid', tag: 'Shading & Airflow', pct: 70, barClass: 'from-monsoon-teal to-hydro-blue dark:from-luminous-aqua dark:to-sky-cyan', badgeClass: 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container' },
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
  const [popup, setPopup] = useState({ visible: false, loading: false, district: '', summary: null });
  const [activeTab, setActiveTab] = useState('summary');
  const [activeSubTab, setActiveSubTab] = useState('temperature');
  const hoverAbortRef = useRef(null);

  useEffect(() => {
    if (!popup.visible) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPopup((prev) => ({ ...prev, visible: false }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [popup.visible]);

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

  const openDistrictModal = useCallback((district, initialTab = 'summary') => {
    const baseUrl = import.meta.env.VITE_API_URL ?? '';
    setActiveTab(initialTab);
    setPopup({ visible: true, loading: true, district, summary: null });
    fetch(`${baseUrl}/api/epw/summary/district/${encodeURIComponent(district)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Not found');
        const data = await res.json();
        if (!data.summary) throw new Error('No summary');
        setPopup({ visible: true, loading: false, district, summary: data.summary });
      })
      .catch(() => {
        setPopup({ visible: true, loading: false, district, summary: null });
      });
  }, []);

  const handleDistrictClick = useCallback((district, state) => {
    if (district && state) {
      setPinnedDistrict({ district, state });
      setActiveRegionLabel(district);
      fetchDesignConditions(district, state);
    }
    openDistrictModal(district, 'summary');
  }, [fetchDesignConditions, openDistrictModal]);

  const handleDistrictHover = useCallback((districtName, stateName) => {
    if (districtName && stateName) {
      setHoveredDistrict(districtName);
      setHoveredState(stateName);
      fetchDesignConditions(districtName, stateName);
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
    openDistrictModal(target, 'download');
  }, [hoveredDistrict, pinnedDistrict, openDistrictModal]);

  const activeDisplayDistrict = hoveredDistrict || pinnedDistrict?.district || null;
  const activeDisplayState = hoveredState || pinnedDistrict?.state || null;

  const filteredDistricts = searchQuery.trim()
    ? districtList
        .filter((d) =>
          `${d.district} ${d.state}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
        )
        .slice(0, 6)
    : [];

  // Derive live KPI metrics from active district design conditions or national summary defaults
  const coolingPeak = designConditions?.Cooling?.Peak?.dryBulb;
  const cooling04 = designConditions?.Cooling?.['0.40%']?.dryBulb;
  const heating996 = designConditions?.Heating?.['99.60%']?.dryBulb;
  const heating990 = designConditions?.Heating?.['99.00%']?.dryBulb;
  const evapPeak = designConditions?.Evaporation?.Peak?.wetBulb;
  const evapMcdb = designConditions?.Evaporation?.Peak?.meanCoincidentDryBulb;
  const cddVal = degreeDays?.CDD;
  const hddVal = degreeDays?.HDD;

  const subtabs = [
    { id: 'temperature', label: 'Temperature Range' },
    { id: 'radiation', label: 'Radiation Range' },
    { id: 'wind', label: 'Air Velocity Range' },
    { id: 'ground', label: 'Ground Temperature' },
    { id: 'hourlycolormap', label: 'Hourly Heatmap' },
    { id: 'bioclimatic', label: 'Bioclimatic Chart' },
  ];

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
          {/* Card 1: Cooling Peak DBT */}
          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-headline-md text-solar-amber dark:text-warm-amber" aria-hidden="true">
                  thermostat
                </span>
                <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                  Cooling Peak DBT
                </h2>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {activeDisplayDistrict || '700+ Districts'}
              </span>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {coolingPeak !== undefined && coolingPeak !== null ? `${coolingPeak}°C` : '44.0°C'}
                </p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container font-label text-label-sm tabular-nums whitespace-nowrap">
                    {cooling04 !== undefined && cooling04 !== null ? `0.4% · ${cooling04}°C` : 'Peak Design Dry Bulb'}
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {activeDisplayDistrict ? 'District thermal peak' : 'Hover map for district'}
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

          {/* Card 2: Heating Design Temp */}
          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch">
            <header className="flex items-center gap-2">
              <span className="material-symbols-outlined text-headline-md text-hydro-blue dark:text-sky-cyan" aria-hidden="true">
                ac_unit
              </span>
              <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                Heating 99.6% DBT
              </h2>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {heating996 !== undefined && heating996 !== null ? `${heating996}°C` : '8.4°C'}
                </p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-blue-container dark:bg-dark-blue-container text-light-on-blue-container dark:text-dark-on-blue-container font-label text-label-sm whitespace-nowrap">
                    {heating990 !== undefined && heating990 !== null ? `99.0% · ${heating990}°C` : 'Winter Design Floor'}
                  </span>
                </div>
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
                <rect x="62" y="4" width="8" height="30" rx="2.5" className="fill-hydro-blue dark:fill-sky-cyan" />
                <rect x="74" y="9" width="8" height="25" rx="2.5" fillOpacity="0.85" className="fill-hydro-blue dark:fill-sky-cyan" />
              </svg>
            </div>
          </article>

          {/* Card 3: Evaporation & Moisture */}
          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch">
            <header className="flex items-center gap-2">
              <span className="material-symbols-outlined text-headline-md text-monsoon-teal dark:text-luminous-aqua" aria-hidden="true">
                air
              </span>
              <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                Evaporation Peak WB
              </h2>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {evapPeak !== undefined && evapPeak !== null ? `${evapPeak}°C` : '28.4°C'}
                </p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm whitespace-nowrap">
                    {evapMcdb !== undefined && evapMcdb !== null ? `MCDB · ${evapMcdb}°C` : 'Passive Evaporative Fit'}
                  </span>
                </div>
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

          {/* Card 4: Cooling Degree Days */}
          <article className="bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch">
            <header className="flex items-center gap-2">
              <span className="material-symbols-outlined text-headline-md text-alert-coral dark:text-soft-coral" aria-hidden="true">
                local_fire_department
              </span>
              <h2 className="font-title text-title-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                Cooling Degree Days
              </h2>
            </header>
            <div className="flex items-end justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-mono-metric text-light-on-surface dark:text-dark-on-surface tabular-nums m-0">
                  {cddVal !== null && cddVal !== undefined ? cddVal : '2,890'}
                </p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-coral-container dark:bg-dark-coral-container text-light-on-coral-container dark:text-dark-on-coral-container font-label text-label-sm whitespace-nowrap">
                    18°C Base
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  EPW · BINM · CSV ready
                </span>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-light-coral-container dark:bg-dark-coral-container text-light-on-coral-container dark:text-dark-on-coral-container font-mono text-mono-sm tabular-nums">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">trending_up</span>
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
          {/* Left Card (7 cols): Interactive District Map */}
          <article className="lg:col-span-7 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 sm:p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch relative">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                  India District Climate Explorer
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                  Hover any district to inspect design conditions · Click to open full charts & weather downloads
                </p>
              </div>

              {/* Quick District Search */}
              <div className="relative w-full sm:w-60">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search district..."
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

            <div className="relative w-full">
              <ResponsiveIndiaMap
                onDistrictClick={handleDistrictClick}
                onDistrictHover={handleDistrictHover}
                onDistrictsLoaded={setDistrictList}
              />
              <div
                id="tooltip"
                className="glass-tooltip hidden absolute pointer-events-none rounded-md border border-light-outline dark:border-dark-outline px-3 py-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface z-20 whitespace-nowrap"
              />
            </div>
          </article>

          {/* Right Card (5 cols): District Design Conditions Panel */}
          <article className="lg:col-span-5 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 sm:p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch">
            <div>
              <header className="flex items-center justify-between gap-gutter-sm mb-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                    District Design Conditions
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                    {activeDisplayDistrict
                      ? `${activeDisplayDistrict}${activeDisplayState ? `, ${activeDisplayState}` : ''}`
                      : 'Awaiting district selection'}
                  </p>
                </div>
                {activeDisplayDistrict && (
                  <button
                    type="button"
                    onClick={() => openDistrictModal(activeDisplayDistrict, 'summary')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm cursor-pointer transition-opacity hover:opacity-90"
                  >
                    <span>Open Analytics</span>
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      open_in_new
                    </span>
                  </button>
                )}
              </header>

              {activeDisplayDistrict ? (
                loadingConditions && !designConditions ? (
                  <div className="py-16 flex flex-col items-center justify-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <div className="spinner-border spinner-border-sm text-info" role="status" />
                    <span className="font-body text-body-sm">
                      Fetching design conditions for {activeDisplayDistrict}...
                    </span>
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
                      Design condition table is unavailable for {activeDisplayDistrict}. Click the district on the map to check hourly EPW summary & downloads.
                    </p>
                  </div>
                )
              ) : (
                <div className="py-16 px-5 text-center rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline flex flex-col items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-3xl text-monsoon-teal dark:text-luminous-aqua" aria-hidden="true">
                    travel_explore
                  </span>
                  <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    Hover or Select a District
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs m-0">
                    Move across the India map or pick a city preset above to inspect heating, cooling, evaporation, and degree-day telemetry.
                  </p>
                </div>
              )}
            </div>
          </article>
        </section>

        {/* Bottom Insights Row (2 Equal Cards) */}
        <section aria-label="Regional Intensity and Quick Benchmark Stations" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Left Card (6 cols): Regional Thermal & Coastal Regimes */}
          <article className="lg:col-span-6 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch">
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

          {/* Right Card (6 cols): Interactive Station Benchmark Table */}
          <article className="lg:col-span-6 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-theme-switch">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                  Quick-Launch District Analytics
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                  Select any station row to launch full plots, psychrometry & EPW exports
                </p>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                EPW READY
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
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline dark:divide-dark-outline">
                  {FEATURED_DISTRICTS.map((item) => (
                    <tr
                      key={item.district}
                      onClick={() => handleDistrictClick(item.district, item.state)}
                      className="cursor-pointer transition-colors duration-state-change hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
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
                        Inspect →
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </main>

      {/* Full District Analytics Modal */}
      {popup.visible && (
        <div
          className="modal-backdrop-smooth fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-0 sm:p-5"
          onClick={() => setPopup((prev) => ({ ...prev, visible: false }))}
        >
          <div
            className="modal-panel-smooth bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline sm:rounded-lg w-full max-w-[1220px] max-h-screen sm:max-h-[90vh] min-h-screen sm:min-h-0 flex flex-col overflow-hidden shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Tabs */}
            <div className="border-b border-light-outline dark:border-dark-outline px-4 sm:px-6 pr-14 flex flex-wrap items-center justify-between gap-2 bg-light-surface-container dark:bg-dark-surface-container">
              <div className="flex flex-wrap items-center gap-2 sm:gap-5">
                {[
                  { id: 'summary', label: 'Weather File Summary' },
                  { id: 'range', label: 'Range Plots & Psychrometry' },
                  { id: 'download', label: 'Download Datasets' },
                ].map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-3.5 px-2 font-label text-label-md border-b-2 transition-colors cursor-pointer bg-transparent ${
                        isActive
                          ? 'text-light-primary dark:text-dark-primary border-light-primary dark:border-dark-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant border-transparent hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-mono-sm">
                {popup.district}
              </span>
            </div>

            {/* Close Button */}
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setPopup((prev) => ({ ...prev, visible: false }))}
              className="absolute right-3 top-2.5 w-8 h-8 rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer z-10"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>

            {/* Modal Content */}
            <div className="overflow-y-auto flex-1 p-3 sm:p-4 bg-white text-slate-900">
              {popup.loading ? (
                <div className="flex flex-col items-center justify-center gap-3 min-h-[320px]">
                  <div className="spinner-border text-info" role="status" />
                  <span className="font-body text-body-md text-slate-600">
                    Loading weather telemetry for {popup.district}...
                  </span>
                </div>
              ) : !popup.summary ? (
                <div className="flex flex-col items-center justify-center min-h-[280px] text-center p-6">
                  <h3 className="text-danger font-headline text-headline-md mb-2">
                    Weather data not available for {popup.district}.
                  </h3>
                  <p className="text-slate-500 font-body text-body-sm m-0">
                    Please select a nearby district on the map.
                  </p>
                </div>
              ) : activeTab === 'summary' ? (
                <SummaryTable summary={popup.summary} district={popup.district} />
              ) : activeTab === 'range' ? (
                <>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4 overflow-x-auto">
                    {subtabs.map((sub) => {
                      const active = activeSubTab === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setActiveSubTab(sub.id)}
                          className={`px-3.5 py-1.5 rounded-full font-label text-label-md whitespace-nowrap cursor-pointer border transition-colors ${
                            active
                              ? 'bg-teal-50 text-teal-800 border-teal-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-col pb-3">
                    {activeSubTab === 'temperature' ? (
                      <TemperatureViolinPlot district={popup.district} />
                    ) : activeSubTab === 'radiation' ? (
                      <RadiationViolinPlot district={popup.district} />
                    ) : activeSubTab === 'wind' ? (
                      <WindVelocityViolinPlot district={popup.district} />
                    ) : activeSubTab === 'ground' ? (
                      <GroundTemperatureLinePlot district={popup.district} />
                    ) : activeSubTab === 'hourlycolormap' ? (
                      <HourlyColormapPlot district={popup.district} />
                    ) : (
                      <BioclimaticChart district={popup.district} />
                    )}
                  </div>
                </>
              ) : (
                <DownloadTab district={popup.district} />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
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
                  <HowToUse />
                </>
              }
            />
            <Route
              path="/about"
              element={
                <>
                  <VerticalNavbar />
                  <About />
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
