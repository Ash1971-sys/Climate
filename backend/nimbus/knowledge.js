// Retrieval chunks from the project README, How to Use, and the passive design chart.
module.exports = [
    {
        title: 'District Explorer and datasets',
        href: '/how-to-use',
        keywords: 'map select search district state ut data dataset coverage epw ishrae ashrae download csv binm formats',
        text: 'The map supports district selection and the studio shows district weather and design conditions. Downloads include EnergyPlus weather (EPW), BINM for HVAC bin analysis, and hourly CSV. EPW files represent a typical meteorological year rather than a live weather feed or a forecast.',
    },
    {
        title: 'Climate classification',
        href: '/about',
        keywords: 'climate classification class regime zone methodology hot dry humid composite temperate cold',
        text: 'The project uses six climate classes: Hot-dry, Hot-humid, Composite-dry, Composite-humid, Temperate, and Cold. District classifications come from the design conditions workbook. Use the selected district’s recorded class when available.',
    },
    {
        title: 'Design conditions workbook',
        href: '/how-to-use',
        keywords: 'design conditions cooling heating peak dbt wbt mcdb dry wet bulb percentile degree days cdd hdd load hvac',
        text: 'The design conditions panel gives heating, cooling, and evaporation temperatures in degrees Celsius at named design percentiles, plus heating or cooling degree days at an 18°C base where available. Design conditions size or evaluate systems; they are different from averages or extrema calculated from the EPW time series.',
    },
    {
        title: 'Weather plots and hourly data',
        href: '/how-to-use',
        keywords: 'epw tmy monthly hourly diurnal temperature range radiation global horizontal diffuse direct wind humidity plot graph ground summary',
        text: 'The district studio visualizes temperature ranges and hourly thermal patterns using EPW data. Radiation distinguishes global horizontal, direct normal, and diffuse horizontal components. Label time-series results as typical-year statistics and state the period and units. The project has no live forecast or field air-quality measurements in this data.',
    },
    {
        title: 'Psychrometric chart and passive strategies',
        href: '/how-to-use',
        keywords: 'psychrometry psychrometric psychrometrics comfort passive design strategy strategies ventilation evaporative thermal mass shading solar heat building',
        text: 'The project psychrometric chart plots dry-bulb temperature and moisture conditions, with overlays for comfort, evaporative cooling, thermal mass, and sun shading. Its date range, air speed, and evaporative cooler efficiency affect the result. The chart is the source for strategy-hour results. Climate classes alone do not establish a percentage or verify that a strategy will work in a specific building.',
    },
    {
        title: 'Interpreting passive design options',
        href: '/about',
        keywords: 'passive design strategy strategies ventilation evaporative heating thermal mass shading sun cold hot humid dry high humidity recommendation',
        text: 'Use the project’s passive strategy regions as screening guidance. Evaporative cooling is worth checking when there is a substantial dry-bulb to wet-bulb depression. Sun shading addresses solar heat gain. Thermal mass can help when it can release stored heat during cooler periods. Assess ventilation and solar heating against the hourly conditions and comfort chart. Treat these as strategies to evaluate rather than guaranteed savings.',
    },
];
