const psychrolib = require('psychrolib');

psychrolib.SetUnitSystem(psychrolib.SI);

function getWetBulbTemperatures(dryBulb, humidity, elevation) {
    const pressure = psychrolib.GetStandardAtmPressure(Number.isFinite(elevation) ? elevation : 0);
    return dryBulb.map((temperature, index) =>
        psychrolib.GetTWetBulbFromRelHum(temperature, humidity[index] / 100, pressure)
    );
}

module.exports = { getWetBulbTemperatures };
