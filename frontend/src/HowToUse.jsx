import React from 'react';

const analysisSections = [
  {
    title: 'Weather Summary',
    text: 'Monthly values of key meteorological parameters including solar radiation and air temperatures.',
    img: '/Weather_File_Summary.png',
  },
  {
    title: 'Temperature Profile',
    text: 'Monthly violin curves of dry bulb temperature (DBT), wet bulb temperature (WBT), and dew point temperature (DPT).',
    img: '/Temperature_Range.png',
  },
  {
    title: 'Radiation',
    text: 'Monthly global horizontal radiation (GHR), direct normal radiation (DNR), and diffuse radiation profiles.',
    img: '/Radiation_Range.png',
  },
  {
    title: 'Air Velocity',
    text: 'Wind speed distributions by month — essential for natural ventilation assessment.',
    img: '/Wind_velocity.png',
  },
  {
    title: 'Heat Maps',
    text: 'High-resolution 8,760-hour heat maps for selected parameters (DBT, WBT, DPT, RH) across the year.',
    img: '/HourlyColormap.png',
  },
  {
    title: 'Psychrometric Chart',
    text: 'Interactive chart plotting hourly climate conditions in psychrometric space. Overlay passive strategies such as natural ventilation, evaporative cooling, thermal mass, and sun shading to evaluate comfort potential.',
    img: '/Biolclimatic_Chart.png',
  },
];

export default function HowToUse() {
  return (
    <main className="flex flex-col gap-gutter-lg fade-in-up">
      <section className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6 text-center">
        <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface dark:text-dark-on-surface mb-2">
          How to Use
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
          Guide to exploring district climate zones, visual analytics, and weather dataset downloads
        </p>
      </section>

      <section className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6">
        <h2 className="font-headline text-headline-md text-light-primary dark:text-dark-primary mb-2">
          1. Interactive Map &amp; Quick Presets
        </h2>
        <ul className="list-unstyled m-0 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col gap-1.5">
          <li>• Hover over any district on the India map to update the KPI telemetry cards and Design Conditions panel.</li>
          <li>• Use the header city pills, corridor bars, or the search box to jump directly to any of 700+ districts.</li>
          <li>• Click a district to launch full weather summary tables, distribution plots, and the psychrometric chart.</li>
        </ul>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        {analysisSections.map((section) => (
          <article
            key={section.title}
            className="bento-card hover-lift rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline overflow-hidden flex flex-col"
          >
            <div className="bg-light-surface-container dark:bg-dark-surface-container p-4 flex items-center justify-center border-b border-light-outline dark:border-dark-outline">
              <img
                src={section.img}
                alt={section.title}
                className="max-h-52 w-auto rounded-md object-contain shadow-sm"
              />
            </div>
            <div className="p-5 flex flex-col gap-1.5">
              <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
                {section.title}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0 leading-relaxed">
                {section.text}
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-6">
        <h2 className="font-headline text-headline-md text-light-primary dark:text-dark-primary mb-2">
          2. Weather Dataset Exports
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
          Open the <strong className="text-light-on-surface dark:text-dark-on-surface">Download Datasets</strong> tab inside any district popup to export:
        </p>
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-mono-sm">
            .epw — Building Simulation Weather
          </span>
          <span className="px-3 py-1 rounded-full bg-light-blue-container dark:bg-dark-blue-container text-light-on-blue-container dark:text-dark-on-blue-container font-mono text-mono-sm">
            .binm — Bin Meteorological Format
          </span>
          <span className="px-3 py-1 rounded-full bg-light-amber-container dark:bg-dark-amber-container text-light-on-amber-container dark:text-dark-on-amber-container font-mono text-mono-sm">
            .csv — Tabulated Hourly Data
          </span>
        </div>
      </section>
    </main>
  );
}
