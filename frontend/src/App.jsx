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
import './VerticalNavbar.css';
import HowToUse from './HowToUse';
import About from './About';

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

function DesignConditionTable({ title, rows }) {
  if (!rows) return null;
  const percentages = Object.keys(rows);
  if (!percentages.length) return null;
  const varKeys = Object.keys(rows[percentages[0]]);

  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          fontSize: 13,
          fontWeight: 700,
          color: '#1e293b',
          marginBottom: 6,
          letterSpacing: '0.01em',
        }}
      >
        {title}
      </div>
      <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid #e2e8f0' }}>
        <table className="table table-sm mb-0" style={{ width: '100%', fontSize: 12 }}>
          <thead>
            <tr style={{ background: '#f8fafc' }}>
              <th style={{ padding: '6px 8px', color: '#475569', fontWeight: 600 }}>Var</th>
              {percentages.map((percentage) => (
                <th key={percentage} style={{ padding: '6px 8px', color: '#475569', fontWeight: 600 }}>
                  {percentage}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {varKeys.map((varKey) => (
              <tr key={varKey}>
                <td style={{ padding: '5px 8px', fontWeight: 600, color: '#0f172a' }}>
                  {VAR_SHORT_FORM[varKey.toLowerCase()] || varKey}
                </td>
                {percentages.map((percentage) => (
                  <td key={percentage} style={{ padding: '5px 8px', color: '#334155' }}>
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

function MainAppContent() {
  const [popup, setPopup] = useState({ visible: false, loading: false, district: '', summary: null });
  const [activeTab, setActiveTab] = useState('summary');
  const [activeSubTab, setActiveSubTab] = useState('temperature');
  const [hoveredDistrict, setHoveredDistrict] = useState(null);
  const [designConditions, setDesignConditions] = useState(null);
  const [degreeDays, setDegreeDays] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 576);
  const [isTablet, setIsTablet] = useState(window.innerWidth < 992);
  const hoverAbortRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 576);
      setIsTablet(window.innerWidth < 992);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  const handleDistrictClick = useCallback((district) => {
    const baseUrl = import.meta.env.VITE_API_URL ?? '';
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

  const handleDistrictHover = useCallback((districtName, stateName) => {
    if (hoverAbortRef.current) {
      hoverAbortRef.current.abort();
      hoverAbortRef.current = null;
    }

    setHoveredDistrict(districtName);
    if (districtName && stateName) {
      const controller = new AbortController();
      hoverAbortRef.current = controller;
      const baseUrl = import.meta.env.VITE_API_URL ?? '';
      const normDistrict = districtName.trim().toLowerCase();
      const normState = stateName.trim().toLowerCase();

      fetch(
        `${baseUrl}/api/epw/design-conditions/${encodeURIComponent(normDistrict)}/${encodeURIComponent(normState)}`,
        { signal: controller.signal }
      )
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data) => {
          setDesignConditions(data.designConditions);
          setDegreeDays(data.degreeDays || null);
        })
        .catch((err) => {
          if (err.name === 'AbortError') return;
          setDesignConditions(null);
          setDegreeDays(null);
        });
    } else {
      setDesignConditions(null);
      setDegreeDays(null);
    }
  }, []);

  const subtabs = [
    { id: 'temperature', label: 'Temperature Range' },
    { id: 'radiation', label: 'Radiation Range' },
    { id: 'wind', label: 'Air Velocity Range' },
    { id: 'ground', label: 'Ground Temperature' },
    { id: 'hourlycolormap', label: 'Hourly Heatmap' },
    { id: 'bioclimatic', label: 'Bioclimatic Chart' },
  ];

  return (
    <div className="page-shell fade-in-up">
      {/* Header */}
      <header className="text-center mb-3">
        <h1
          style={{
            fontSize: isMobile ? 24 : 32,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            margin: '0 0 4px 0',
            color: '#0f172a',
          }}
        >
          Indian Climate Analysis
        </h1>
        <p style={{ margin: 0, fontSize: isMobile ? 13 : 14.5, color: '#64748b' }}>
          Hover over a district to inspect design conditions · Click any district for full analytics & exports
        </p>
      </header>

      {/* Main Dashboard Grid */}
      <div
        className="main-flex-container"
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: isMobile || isTablet ? '1fr' : 'minmax(0, 1.3fr) minmax(320px, 380px)',
          gap: 20,
          alignItems: 'stretch',
        }}
      >
        {/* Map Card (Compact size) */}
        <div
          style={{
            position: 'relative',
            background: '#ffffff',
            borderRadius: 16,
            border: '1px solid #e2e8f0',
            boxShadow: '0 6px 24px rgba(15, 23, 42, 0.05)',
            padding: isMobile ? '12px 8px' : '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: isMobile ? 'auto' : 460,
          }}
        >
          <ResponsiveIndiaMap
            onDistrictClick={handleDistrictClick}
            onDistrictHover={isMobile ? undefined : handleDistrictHover}
          />
          {!isMobile && (
            <div
              id="tooltip"
              style={{
                position: 'absolute',
                display: 'none',
                pointerEvents: 'none',
                background: 'rgba(15, 23, 42, 0.92)',
                color: '#ffffff',
                padding: '6px 10px',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 600,
                boxShadow: '0 6px 16px rgba(15, 23, 42, 0.2)',
                zIndex: 20,
                whiteSpace: 'nowrap',
              }}
            />
          )}
        </div>

        {/* Right Side Panel: Design Conditions */}
        {!isMobile && (
          <aside
            className="design-conditions-panel"
            style={{
              background: '#ffffff',
              borderRadius: 16,
              border: '1px solid #e2e8f0',
              boxShadow: '0 6px 24px rgba(15, 23, 42, 0.05)',
              padding: '20px 18px',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 460,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Design Conditions
              </h2>
              {hoveredDistrict && (
                <span className="badge rounded-pill bg-primary-subtle text-primary fw-semibold">
                  {hoveredDistrict}
                </span>
              )}
            </div>

            {hoveredDistrict ? (
              designConditions ? (
                <div className="fade-in-up" style={{ flex: 1 }}>
                  {degreeDays && (degreeDays.CDD !== null || degreeDays.HDD !== null) && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: 10,
                        marginBottom: 14,
                        flexWrap: 'wrap',
                      }}
                    >
                      {degreeDays.CDD !== null && (
                        <span
                          style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          CDD (18°C): {degreeDays.CDD}
                        </span>
                      )}
                      {degreeDays.HDD !== null && (
                        <span
                          style={{
                            background: '#dbeafe',
                            color: '#1e40af',
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          HDD (18°C): {degreeDays.HDD}
                        </span>
                      )}
                    </div>
                  )}

                  <DesignConditionTable title="Heating (°C)" rows={designConditions.Heating} />
                  <DesignConditionTable title="Cooling (°C)" rows={designConditions.Cooling} />
                  <DesignConditionTable title="Evaporation (°C)" rows={designConditions.Evaporation} />
                </div>
              ) : (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#64748b',
                    fontSize: 13.5,
                    gap: 10,
                  }}
                >
                  <div className="spinner-border spinner-border-sm text-primary" role="status" />
                  <span>Loading conditions for {hoveredDistrict}...</span>
                </div>
              )
            ) : (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  color: '#64748b',
                  padding: '24px 12px',
                  background: '#f8fafc',
                  borderRadius: 12,
                  border: '1px dashed #cbd5e1',
                }}
              >
                <div style={{ fontSize: 28, marginBottom: 8 }}>🗺️</div>
                <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                  Explore Any District
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.5 }}>
                  Move your cursor across the map to preview heating, cooling, evaporation, and degree-day values.
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Modal Popup */}
      {popup.visible && (
        <div
          className="modal-backdrop-smooth"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.42)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: isMobile ? 0 : '24px',
          }}
          onClick={() => setPopup((prev) => ({ ...prev, visible: false }))}
        >
          <div
            className="modal-panel-smooth"
            style={{
              background: '#ffffff',
              borderRadius: isMobile ? 0 : 16,
              width: isMobile ? '100vw' : '96%',
              maxWidth: isMobile ? '100vw' : 1220,
              maxHeight: isMobile ? '100vh' : '90vh',
              minHeight: isMobile ? '100vh' : undefined,
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.24)',
              position: 'relative',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              fontSize: isMobile ? 14 : 15,
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Tabs */}
            <div
              style={{
                borderBottom: '1px solid #e2e8f0',
                padding: isMobile ? '8px 44px 8px 12px' : '0 56px 0 24px',
                display: 'flex',
                gap: isMobile ? 6 : 18,
                userSelect: 'none',
                flexWrap: 'wrap',
                alignItems: 'center',
                background: '#f8fafc',
              }}
            >
              {[
                { id: 'summary', label: 'Weather File Summary' },
                { id: 'range', label: 'Range Plots' },
                { id: 'download', label: 'Download' },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: isMobile ? '10px 10px' : '15px 10px',
                      cursor: 'pointer',
                      color: isActive ? '#1d4ed8' : '#64748b',
                      border: 'none',
                      borderBottom: `2.5px solid ${isActive ? '#1d4ed8' : 'transparent'}`,
                      transition: 'color 0.18s ease, border-color 0.18s ease',
                      fontWeight: isActive ? 700 : 500,
                      background: 'transparent',
                      fontSize: isMobile ? 13.5 : 14.5,
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Close Button */}
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setPopup((prev) => ({ ...prev, visible: false }))}
              style={{
                position: 'absolute',
                right: 14,
                top: 10,
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
                cursor: 'pointer',
                width: 34,
                height: 34,
                borderRadius: 9,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#475569',
                zIndex: 10,
                transition: 'background-color 0.18s ease, color 0.18s ease',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M12.5 3.5L3.5 12.5M3.5 3.5L12.5 12.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
              </svg>
            </button>

            {/* Body */}
            <div
              style={{
                padding: isMobile ? 8 : 0,
                overflowY: 'auto',
                flex: 1,
                minHeight: 0,
              }}
            >
              {popup.loading ? (
                <div
                  className="d-flex flex-column align-items-center justify-content-center gap-3"
                  style={{ minHeight: 320, padding: '40px 20px' }}
                >
                  <div className="spinner-border text-primary" role="status" />
                  <div className="text-secondary fw-medium">
                    Loading weather data for {popup.district}...
                  </div>
                </div>
              ) : !popup.summary ? (
                <div
                  className="d-flex flex-column align-items-center justify-content-center"
                  style={{ minHeight: 300, padding: '40px 20px' }}
                >
                  <h3 className="text-danger mb-2" style={{ fontWeight: 600, fontSize: '1.35rem' }}>
                    Weather data not available for {popup.district}.
                  </h3>
                  <p className="text-muted small mb-0">
                    Please try selecting a neighboring district on the map.
                  </p>
                </div>
              ) : activeTab === 'summary' ? (
                <SummaryTable summary={popup.summary} district={popup.district} />
              ) : activeTab === 'range' ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      borderBottom: '1px solid #e2e8f0',
                      marginBottom: 16,
                      padding: '10px 18px',
                      overflowX: 'auto',
                      background: '#ffffff',
                    }}
                  >
                    {subtabs.map((sub) => {
                      const active = activeSubTab === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setActiveSubTab(sub.id)}
                          style={{
                            padding: '7px 14px',
                            borderRadius: 999,
                            border: active ? '1px solid #1d4ed8' : '1px solid #e2e8f0',
                            background: active ? '#eff6ff' : '#ffffff',
                            color: active ? '#1d4ed8' : '#475569',
                            fontWeight: 600,
                            fontSize: 13,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            transition: 'all 0.16s ease',
                          }}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', padding: '4px 0 12px 0' }}>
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
    </div>
  );
}

function App() {
  return (
    <Router>
      <VerticalNavbar />
      <Routes>
        <Route path="/" element={<MainAppContent />} />
        <Route path="/how-to-use" element={<HowToUse />} />
        <Route path="/about" element={<About />} />
      </Routes>
    </Router>
  );
}

export default App;
