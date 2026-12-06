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
    text: "Interactive chart plotting hourly climate conditions in psychrometric space. Overlay passive strategies such as natural ventilation, evaporative cooling, thermal mass, and sun shading to evaluate comfort potential.",
    img: '/Biolclimatic_Chart.png',
  },
];

export default function HowToUse() {
  return (
    <div className="page-shell fade-in-up">
      <div className="mx-auto" style={{ maxWidth: 1020 }}>
        <div className="text-center mb-4">
          <h1 className="display-6 fw-bold text-dark mb-2">How to Use</h1>
          <p className="text-secondary mb-0">
            Quick guide to exploring district climate zones, visual analytics, and weather file exports
          </p>
        </div>

        <section className="card border-0 shadow-sm rounded-4 mb-4">
          <div className="card-body p-4">
            <h2 className="h4 fw-bold text-primary mb-3">1. Interactive Map Navigation</h2>
            <ul className="list-unstyled mb-0 text-secondary" style={{ lineHeight: 1.75 }}>
              <li className="mb-2">• On the home page, view the district-level climate zone map of India.</li>
              <li>• Hover over any district to inspect heating, cooling, evaporation, and degree-day metrics in the Design Conditions panel, or click to open full analytics.</li>
            </ul>
          </div>
        </section>

        <section className="mb-4">
          <h2 className="h4 fw-bold text-primary mb-3 px-1">2. District Climate Analysis</h2>
          <div className="d-flex flex-column gap-4">
            {analysisSections.map((section, idx) => (
              <div
                key={section.title}
                className="card border-0 shadow-sm rounded-4 hover-lift overflow-hidden"
              >
                <div className={`row g-0 align-items-center ${idx % 2 === 1 ? 'flex-md-row-reverse' : ''}`}>
                  <div className="col-md-5 p-3 text-center bg-light">
                    <img
                      src={section.img}
                      alt={section.title}
                      className="img-fluid rounded-3 shadow-sm"
                      style={{ maxHeight: 230, objectFit: 'contain' }}
                    />
                  </div>
                  <div className="col-md-7 p-4">
                    <h3 className="h5 fw-bold text-dark mb-2">{section.title}</h3>
                    <p className="text-secondary mb-0" style={{ lineHeight: 1.7 }}>
                      {section.text}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card border-0 shadow-sm rounded-4">
          <div className="card-body p-4">
            <h2 className="h4 fw-bold text-primary mb-3">3. Downloads</h2>
            <p className="text-secondary mb-2">
              Open the <strong>Download</strong> tab inside any district popup to export weather datasets in:
            </p>
            <ul className="list-unstyled mb-0 text-secondary" style={{ lineHeight: 1.75 }}>
              <li>• <strong>.epw</strong> — Hourly building simulation weather file</li>
              <li>• <strong>.binm</strong> — Bin meteorological format</li>
              <li>• <strong>.csv</strong> — Tabulated hourly climate dataset</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
