import React, { useState } from 'react';
import { CLIMATE_COLORS, LEGEND_LABELS } from './climateConfig';

const CLIMATE_DESCRIPTIONS = {
  Hot_dry: 'High daytime temperatures, low relative humidity, and large diurnal temperature swings.',
  Hot_humid: 'Warm temperatures paired with persistently high relative humidity across the year.',
  Composite_1: 'Pronounced seasonal contrast with hot dry summers, monsoon rains, and cool winters.',
  Composite_2: 'Seasonal extremes featuring extended humid periods alongside warm summers.',
  Temperate: 'Moderate temperatures year-round with mild seasonal variation.',
  Cold: 'Cool to cold high-altitude conditions requiring passive solar heating and insulation.',
};

export default function About() {
  const [activeTab, setActiveTab] = useState('overview');

  const features = [
    {
      icon: 'public',
      title: 'All-India Coverage',
      description: '700+ districts mapped with curated hourly meteorological and design condition datasets.',
    },
    {
      icon: 'monitoring',
      title: 'Visual Analytics',
      description: 'Interactive violin plots, solar radiation curves, wind profiles, and 8,760-hour heatmaps.',
    },
    {
      icon: 'architecture',
      title: 'Climate Zones',
      description: 'Six climate zone regimes calibrated for passive, climate-responsive building design.',
    },
    {
      icon: 'thermostat',
      title: 'Psychrometric Engine',
      description: 'Interactive bioclimatic psychrometric charts with passive cooling and heating overlays.',
    },
  ];

  return (
    <main className="flex flex-col gap-gutter-lg fade-in-up">
      {/* Hero Bento Card */}
      <section className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 sm:p-8 text-center transition-colors duration-theme-switch">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm mb-3">
          CREATED BY ASHMIT RANA
        </span>
        <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface dark:text-dark-on-surface mb-3">
          About ClimatePulse India
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl mx-auto mb-5">
          An independent full-stack geospatial climate analytics and passive building design platform engineered by{' '}
          <strong className="text-light-on-surface dark:text-dark-on-surface">Ashmit Rana</strong>.
        </p>

        {/* Segmented Tabs */}
        <div
          role="tablist"
          aria-label="About sections"
          className="inline-flex flex-wrap items-center justify-center p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline gap-1"
        >
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'features', label: 'Capabilities' },
            { id: 'creator', label: 'Creator' },
            { id: 'zones', label: 'Climate Zones' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-1.5 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface shadow-sm'
                    : 'bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {activeTab === 'overview' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg fade-in-up">
          <article className="lg:col-span-8 bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6">
            <h2 className="font-headline text-headline-md text-light-primary dark:text-dark-primary mb-3">
              Platform Mission
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3 leading-relaxed">
              The <strong className="text-light-on-surface dark:text-dark-on-surface">Indian Climate Analysis</strong>{' '}
              platform bridges raw hourly meteorological files and practical passive architectural design across India.
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant m-0 leading-relaxed">
              By unifying interactive D3 district maps, Plotly statistical distributions, 8,760-hour heatmaps,
              Python-powered psychrometric strategy charts, and one-click EPW/BINM/CSV exports, practitioners get
              immediate district-level climate intelligence.
            </p>
          </article>

          <article className="lg:col-span-4 bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
              Platform Telemetry
            </h2>
            <div className="p-3.5 rounded-md bg-light-primary-container dark:bg-dark-primary-container">
              <div className="font-mono text-headline-lg text-light-on-primary-container dark:text-dark-on-primary-container tabular-nums">
                700+
              </div>
              <div className="font-body text-body-sm text-light-on-primary-container/80 dark:text-dark-on-primary-container/80">
                Districts Mapped
              </div>
            </div>
            <div className="p-3.5 rounded-md bg-light-blue-container dark:bg-dark-blue-container">
              <div className="font-mono text-headline-lg text-light-on-blue-container dark:text-dark-on-blue-container tabular-nums">
                3 Formats
              </div>
              <div className="font-body text-body-sm text-light-on-blue-container/80 dark:text-dark-on-blue-container/80">
                EPW · BINM · CSV
              </div>
            </div>
            <div className="p-3.5 rounded-md bg-light-amber-container dark:bg-dark-amber-container">
              <div className="font-mono text-headline-lg text-light-on-amber-container dark:text-dark-on-amber-container tabular-nums">
                8,760 hrs
              </div>
              <div className="font-body text-body-sm text-light-on-amber-container/80 dark:text-dark-on-amber-container/80">
                Hourly Psychrometric Engine
              </div>
            </div>
          </article>
        </section>
      )}

      {activeTab === 'features' && (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-lg fade-in-up">
          {features.map((f) => (
            <article
              key={f.title}
              className="bento-card hover-lift rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 flex flex-col gap-2"
            >
              <span className="material-symbols-outlined text-2xl text-monsoon-teal dark:text-luminous-aqua" aria-hidden="true">
                {f.icon}
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                {f.title}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0 leading-relaxed">
                {f.description}
              </p>
            </article>
          ))}
        </section>
      )}

      {activeTab === 'creator' && (
        <section className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 sm:p-8 max-w-3xl mx-auto w-full fade-in-up">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div
              className="w-28 h-28 rounded-full flex items-center justify-center font-display text-display-lg text-white shrink-0 shadow-lg"
              style={{ background: 'linear-gradient(135deg, #0F766E, #0284C7)' }}
            >
              AR
            </div>
            <div className="flex flex-col gap-2 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface m-0">
                  Ashmit Rana
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm">
                  Creator &amp; Developer
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant m-0 leading-relaxed">
                Designed and engineered the entire full-stack platform (React, D3.js, Plotly, Express, and Python
                psychrometric computation engine) to make district-level climate analysis fast and accessible.
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
                <a
                  href="mailto:ashmitrana71@gmail.com"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-md no-underline"
                >
                  ashmitrana71@gmail.com
                </a>
                <a
                  href="https://github.com/Ash1971-sys/Climate"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md no-underline"
                >
                  GitHub Repository
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {activeTab === 'zones' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg fade-in-up">
          {Object.entries(LEGEND_LABELS).map(([key, label]) => (
            <article
              key={key}
              className="bento-card hover-lift rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-5 flex flex-col gap-2"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3.5 h-3.5 rounded-sm shrink-0"
                  style={{ backgroundColor: CLIMATE_COLORS[key] }}
                />
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                  {label}
                </h2>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0 leading-relaxed">
                {CLIMATE_DESCRIPTIONS[key]}
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
