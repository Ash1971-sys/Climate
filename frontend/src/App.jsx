import React, { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ResponsiveIndiaMap from './ResponsiveIndiaMap';
import VerticalNavbar from './VerticalNavbar';
import { ThemeProvider } from './ThemeContext';
import Icon from './components/Icon';
import DistrictSearch from './components/DistrictSearch';
import Nimbus from './components/Nimbus';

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

function DistrictMetrics({ conditions, degreeDays }) {
  const metrics = [
    ['Peak cooling dry bulb', conditions.Cooling?.Peak?.dryBulb, '°C'],
    ['99.6% heating dry bulb', conditions.Heating?.['99.60%']?.dryBulb, '°C'],
    ['Peak evaporation wet bulb', conditions.Evaporation?.Peak?.wetBulb, '°C'],
    ['Cooling degree days (18°C)', degreeDays?.CDD, ''],
  ];

  return (
    <dl className="grid grid-cols-2 gap-2 mb-4">
      {metrics.map(([label, value, unit]) => (
        <div key={label} className="min-w-0 rounded-xl bg-light-surface-container dark:bg-dark-surface-container p-3">
          <dt className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{label}</dt>
          <dd className="mt-1 font-mono text-lg tabular-nums">{value == null ? '—' : `${value}${unit}`}</dd>
        </div>
      ))}
    </dl>
  );
}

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

function DashboardShell({ onNimbusDistrictChange }) {
  const [activeRegionLabel, setActiveRegionLabel] = useState('All India');
  const [pinnedDistrict, setPinnedDistrict] = useState(null);
  const [hoveredDistrict, setHoveredDistrict] = useState(null);
  const [conditions, setConditions] = useState(null);
  const [districtList, setDistrictList] = useState([]);
  const [studio, setStudio] = useState(null);
  const conditionsCache = useRef(new Map());
  const activeDistrict = hoveredDistrict || pinnedDistrict;
  const activeDisplayDistrict = activeDistrict?.district;
  const activeDisplayState = activeDistrict?.state;
  const activeKey = activeDisplayDistrict && activeDisplayState
    ? `${encodeURIComponent(activeDisplayDistrict.trim().toLowerCase())}/${encodeURIComponent(activeDisplayState.trim().toLowerCase())}`
    : null;
  const activeConditions = conditions?.key === activeKey ? conditions : null;
  const designConditions = activeConditions?.data?.designConditions;
  const degreeDays = activeConditions?.data?.degreeDays;
  const loadingConditions = activeKey && !activeConditions;
  const isHovering = Boolean(hoveredDistrict);
  const nimbusName = studio?.district ?? pinnedDistrict?.district;
  const nimbusState = studio?.stateName || pinnedDistrict?.state;

  useEffect(() => {
    onNimbusDistrictChange(nimbusName ? { district: nimbusName, state: nimbusState } : null);
  }, [nimbusName, nimbusState, onNimbusDistrictChange]);

  useEffect(() => {
    if (!activeKey) return undefined;
    const cache = conditionsCache.current;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      if (cache.has(activeKey)) {
        setConditions({ key: activeKey, data: cache.get(activeKey) });
        return;
      }
      const baseUrl = import.meta.env.VITE_API_URL ?? '';
      try {
        const response = await fetch(`${baseUrl}/api/epw/design-conditions/${activeKey}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (cache.size >= 60) cache.delete(cache.keys().next().value);
        cache.set(activeKey, data);
        setConditions({ key: activeKey, data });
      } catch {
        if (!controller.signal.aborted) setConditions({ key: activeKey, data: null });
      }
    }, isHovering ? 180 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [activeKey, isHovering]);

  const openDistrictStudio = useCallback((district, stateName = '', initialView = '2d') => {
    if (initialView === '2d') import('./components/District2DPlots').catch(() => {});
    if (initialView === '3d') import('./components/District3DPlots').catch(() => {});
    setStudio({ district, stateName, initialView });
  }, []);

  const closeDistrictStudio = useCallback(() => setStudio(null), []);

  const handleDistrictClick = useCallback((district, state) => {
    if (district && state) {
      setPinnedDistrict({ district, state });
      setHoveredDistrict(null);
      setActiveRegionLabel(district);
    }
    openDistrictStudio(district, state || '', '2d');
  }, [openDistrictStudio]);

  const handleDistrictHover = useCallback((district, state) => {
    setHoveredDistrict(district && state ? { district, state } : null);
  }, []);

  const handleSelectRegion = useCallback((region) => {
    setActiveRegionLabel(region.label);
    setHoveredDistrict(null);
    setPinnedDistrict(region.district ? region : null);
  }, []);

  const handleQuickExport = () => {
    openDistrictStudio(activeDisplayDistrict || 'Jaipur', activeDisplayState || 'Rajasthan', 'download');
  };

  return (
    <>
      <VerticalNavbar
        quickRegions={QUICK_REGIONS}
        activeRegion={activeRegionLabel}
        onSelectRegion={handleSelectRegion}
        onQuickExport={handleQuickExport}
      />

      <main className="flex flex-col gap-gutter-lg">
        <header className="explorer-intro rounded-2xl border border-light-outline dark:border-dark-outline px-5 py-6 sm:px-8 sm:py-8">
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg font-bold mb-2">India Climate Explorer</h1>
          <p className="max-w-xl text-body-md sm:text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Explore district climate zones, building design conditions, and a full year of hourly weather data.
          </p>
        </header>

        <section aria-label="Interactive District Map and Telemetry" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <article className="lg:col-span-7 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 sm:p-6 flex flex-col gap-gutter-md transition-colors duration-200 relative">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-lg font-semibold">District map</h2>
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Select a state to see its districts.
                </p>
              </div>
              <DistrictSearch districts={districtList} onSelect={handleDistrictClick} />
            </header>

            <ResponsiveIndiaMap
              onDistrictClick={handleDistrictClick}
              onDistrictHover={handleDistrictHover}
              onDistrictsLoaded={setDistrictList}
            />
          </article>

          {/* Right Card (5 cols): Design conditions Panel */}
          <article className="lg:col-span-5 bento-card h-full rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 sm:p-6 flex flex-col justify-between gap-gutter-md transition-colors duration-200">
            <div>
              <header className="flex flex-wrap items-center justify-between gap-gutter-sm mb-3">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                    Design conditions
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
                    {activeDisplayDistrict
                      ? `${activeDisplayDistrict}${activeDisplayState ? `, ${activeDisplayState}` : ''}`
                      : 'Select a district to load its data'}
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
                    <DistrictMetrics conditions={designConditions} degreeDays={degreeDays} />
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
                    Explore a district
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs m-0">
                    Use the map or search to see district design temperatures and open the weather charts.
                  </p>
                </div>
              )}
            </div>
          </article>
        </section>

        <section aria-labelledby="featured-districts" className="bento-card rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 sm:p-6">
          <h2 id="featured-districts" className="font-headline text-headline-lg font-semibold mb-3">Featured districts</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {QUICK_REGIONS.filter(({ district }) => district).map(({ district, state }) => (
              <button
                key={district}
                type="button"
                onClick={() => handleDistrictClick(district, state)}
                className="group flex items-center justify-between gap-2 rounded-xl border border-light-outline dark:border-dark-outline px-3 py-2.5 text-left cursor-pointer hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline-2 outline-light-primary dark:outline-dark-primary"
              >
                <span>
                  <span className="block text-title-sm font-semibold">{district}</span>
                  <span className="block text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{state}</span>
                </span>
                <Icon name="open_in_new" className="w-4 h-4 shrink-0 text-light-primary dark:text-dark-primary" />
              </button>
            ))}
          </div>
        </section>
      </main>

      {studio && (
        <Suspense fallback={<div role="status" className="fixed bottom-5 right-5 z-50 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline px-4 py-3 shadow-lg">Opening district studio…</div>}>
          <DistrictStudioDrawer
            visible
            district={studio.district}
            stateName={studio.stateName}
            initialView={studio.initialView}
            onClose={closeDistrictStudio}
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
  const [nimbusDistrict, setNimbusDistrict] = useState(null);
  return (
    <ThemeProvider>
      <Router>
        <div className="min-h-screen w-full max-w-[1440px] mx-auto px-4 sm:px-page-margin py-5 flex flex-col gap-gutter-lg">
          <Routes>
            <Route path="/" element={<DashboardShell onNimbusDistrictChange={setNimbusDistrict} />} />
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
        <Nimbus district={nimbusDistrict} />
      </Router>
    </ThemeProvider>
  );
}

export default App;
