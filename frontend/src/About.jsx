import React, { useState } from 'react';

export default function About() {
  const [activeTab, setActiveTab] = useState('overview');

  const features = [
    {
      icon: '🌍',
      title: 'Comprehensive Coverage',
      description: 'All-India coverage spanning 700+ districts with curated hourly meteorological and climate metrics.'
    },
    {
      icon: '📊',
      title: 'Visual Analytics',
      description: 'Interactive climate summaries featuring violin plots, radiation charts, wind profiles, and hourly heatmaps.'
    },
    {
      icon: '🏗️',
      title: 'Climate Classification',
      description: 'District-level climate zone classification tailored for passive, climate-responsive building design.'
    },
    {
      icon: '🌡️',
      title: 'Psychrometric Analysis',
      description: 'Interactive bioclimatic psychrometric charts with passive cooling and heating strategy overlays.'
    }
  ];

  const climateZones = [
    { name: 'Hot-dry', color: '#ef4444', summary: 'High daytime temperatures, low relative humidity, and large diurnal swings.' },
    { name: 'Hot-humid', color: '#991b1b', summary: 'Warm temperatures combined with persistently high humidity throughout the year.' },
    { name: 'Composite-dry', color: '#eab308', summary: 'Pronounced seasonal contrast with hot dry summers, monsoon rains, and cool winters.' },
    { name: 'Composite-humid', color: '#f97316', summary: 'Seasonal extremes with extended humid periods alongside warm summers.' },
    { name: 'Temperate', color: '#06b6d4', summary: 'Moderate temperatures year-round with mild seasonal variation.' },
    { name: 'Cold', color: '#1d4ed8', summary: 'Cool to cold alpine and high-altitude conditions requiring passive solar heating.' }
  ];

  return (
    <div className="page-shell fade-in-up">
      <div className="mx-auto" style={{ maxWidth: 1020 }}>
        {/* Hero Section */}
        <div className="text-center mb-4 pb-2">
          <span className="badge rounded-pill bg-primary-subtle text-primary px-3 py-2 mb-3 fw-semibold">
            By Ashmit Rana
          </span>
          <h1 className="display-6 fw-bold text-slate-900 mb-3" style={{ letterSpacing: '-0.02em' }}>
            About Indian Climate Analysis
          </h1>
          <p className="lead text-secondary mx-auto mb-4" style={{ fontSize: 17, lineHeight: 1.65, maxWidth: 740 }}>
            Empowering architects, building energy consultants, and researchers with{' '}
            <span className="fw-semibold text-primary">accurate, high-resolution climatic intelligence</span>{' '}
            for climate-responsive and sustainable building design.
          </p>
          <div className="d-inline-flex flex-wrap justify-content-center gap-2 bg-white border rounded-pill px-3 py-2 shadow-sm">
            <span className="badge rounded-pill bg-primary">Independent Project</span>
            <span className="badge rounded-pill bg-success">700+ Districts</span>
            <span className="badge rounded-pill bg-info text-dark">EPW · BINM · CSV</span>
            <span className="badge rounded-pill bg-dark">Open Source</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <ul className="nav nav-pills nav-fill gap-2 bg-white p-2 rounded-4 border shadow-sm mb-4" id="aboutTabs" role="tablist">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'features', label: 'Features' },
            { id: 'developer', label: 'Creator' },
            { id: 'methodology', label: 'Climate Zones & Data' }
          ].map(tab => (
            <li key={tab.id} className="nav-item" role="presentation">
              <button
                className={`nav-link rounded-3 fw-semibold ${activeTab === tab.id ? 'active' : 'text-secondary'}`}
                onClick={() => setActiveTab(tab.id)}
                type="button"
                style={{ transition: 'all 0.2s ease' }}
              >
                {tab.label}
              </button>
            </li>
          ))}
        </ul>

        {/* Tab Content */}
        <div className="tab-content" id="aboutTabContent">
          {activeTab === 'overview' && (
            <div className="row g-4 fade-in-up">
              <div className="col-lg-8">
                <div className="card h-100 border-0 shadow-sm rounded-4">
                  <div className="card-body p-4">
                    <h3 className="h4 fw-bold text-primary mb-3">Project Mission</h3>
                    <p className="text-secondary" style={{ fontSize: 15.5, lineHeight: 1.8 }}>
                      The <strong>Indian Climate Analysis Platform</strong> was conceived and engineered by{' '}
                      <strong>Ashmit Rana</strong> as an end-to-end geospatial and bioclimatic platform bridging raw
                      meteorological datasets and practical passive building design across India.
                    </p>
                    <p className="text-secondary mb-0" style={{ fontSize: 15.5, lineHeight: 1.8 }}>
                      By combining district-level climate maps, monthly distribution analytics, 8,760-hour heatmaps,
                      psychrometric comfort overlays, and multi-format weather exports (EPW, BINM, CSV), the platform
                      makes complex climatic insights immediate and actionable.
                    </p>
                  </div>
                </div>
              </div>
              <div className="col-lg-4">
                <div className="card border-0 shadow-sm rounded-4 h-100">
                  <div className="card-body p-4 d-flex flex-column justify-content-between">
                    <h4 className="h5 fw-bold text-primary mb-3">Key Metrics</h4>
                    <div className="d-flex flex-column gap-3">
                      <div className="text-center p-3 bg-primary bg-opacity-10 rounded-3">
                        <div className="h3 fw-bold text-primary mb-0">700+</div>
                        <div className="text-muted small">Districts Mapped</div>
                      </div>
                      <div className="text-center p-3 bg-success bg-opacity-10 rounded-3">
                        <div className="h3 fw-bold text-success mb-0">3 Formats</div>
                        <div className="text-muted small">EPW · BINM · CSV</div>
                      </div>
                      <div className="text-center p-3 bg-info bg-opacity-10 rounded-3">
                        <div className="h3 fw-bold text-info mb-0">8,760 hrs</div>
                        <div className="text-muted small">Psychrometric & Hourly Analytics</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'features' && (
            <div className="row g-4 fade-in-up">
              {features.map((feature, index) => (
                <div key={index} className="col-md-6 col-lg-3">
                  <div className="card h-100 border-0 shadow-sm rounded-4 hover-lift">
                    <div className="card-body p-4 text-center">
                      <div className="display-6 mb-3">{feature.icon}</div>
                      <h5 className="card-title fw-bold text-primary mb-2">{feature.title}</h5>
                      <p className="card-text text-muted mb-0" style={{ fontSize: 14, lineHeight: 1.65 }}>
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'developer' && (
            <div className="row justify-content-center fade-in-up">
              <div className="col-lg-8">
                <div className="card border-0 shadow-sm rounded-4 hover-lift">
                  <div className="card-body p-4 p-md-5">
                    <div className="row align-items-center">
                      <div className="col-md-4 text-center mb-4 mb-md-0">
                        <div
                          className="rounded-circle shadow mx-auto d-flex align-items-center justify-content-center"
                          style={{
                            width: 124,
                            height: 124,
                            background: 'linear-gradient(135deg, #1e40af, #3b82f6)',
                            color: '#ffffff',
                            fontSize: 42,
                            fontWeight: 700,
                            letterSpacing: '1px',
                            border: '4px solid #fff',
                            boxShadow: '0 6px 20px rgba(37,99,235,0.28)'
                          }}
                        >
                          AR
                        </div>
                        <h4 className="fw-bold text-primary mt-3 mb-1">Ashmit Rana</h4>
                        <div className="badge bg-primary-subtle text-primary">Creator & Developer</div>
                      </div>
                      <div className="col-md-8">
                        <h5 className="text-dark fw-semibold mb-3">About the Creator</h5>
                        <p className="text-secondary" style={{ fontSize: 15, lineHeight: 1.75 }}>
                          <strong>Ashmit Rana</strong> conceptualized, architected, and engineered the{' '}
                          <strong>Indian Climate Analysis</strong> platform as a standalone full-stack system.
                        </p>
                        <p className="text-secondary" style={{ fontSize: 15, lineHeight: 1.75 }}>
                          Built with React, Vite, D3.js, Plotly, Node.js, Express, and a Python psychrometric engine
                          to make district-level climate intelligence fast, visual, and accessible.
                        </p>
                        <div className="d-flex flex-wrap gap-2 pt-2">
                          <a href="mailto:ashmitrana71@gmail.com" className="btn btn-sm btn-outline-primary rounded-pill px-3">
                            ashmitrana71@gmail.com
                          </a>
                          <a
                            href="https://github.com/Ash1971-sys/Climate"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-outline-dark rounded-pill px-3"
                          >
                            GitHub Repository
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'methodology' && (
            <div className="fade-in-up">
              <div className="card border-0 shadow-sm rounded-4 mb-4">
                <div className="card-body p-4">
                  <h5 className="fw-bold text-primary mb-2">Climate Zone Classification</h5>
                  <p className="text-muted mb-3" style={{ fontSize: 15 }}>
                    Districts across India are categorized into six climate regimes based on temperature, humidity,
                    solar radiation, and thermal comfort criteria.
                  </p>
                  <div className="row g-3">
                    {climateZones.map(zone => (
                      <div key={zone.name} className="col-md-6 col-lg-4">
                        <div className="p-3 rounded-3 border bg-light h-100">
                          <div className="d-flex align-items-center gap-2 mb-2">
                            <span
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: 4,
                                background: zone.color,
                                display: 'inline-block',
                                flexShrink: 0
                              }}
                            />
                            <strong className="text-dark">{zone.name}</strong>
                          </div>
                          <p className="text-muted small mb-0">{zone.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
