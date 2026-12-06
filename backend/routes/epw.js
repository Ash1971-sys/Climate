const express = require('express');
const router = express.Router();
const { resolveEpwByDistrict, resolveCsvByDistrict, resolveBinByDistrict } = require('../middlewares/epwMiddleware');
const epwController = require('../controllers/epwController');
const windController = require('../controllers/windController');
const summaryController = require('../controllers/summaryController');
const temperatureController = require('../controllers/temperatureController');
const radiationController = require('../controllers/radiationController');
const groundTempController = require('../controllers/groundTempController');
const hourlyColormapController = require('../controllers/hourlyColormapController');
const { getDesignConditions, getClimateTypes } = require('../controllers/designConditionsController');
const psychrometryController = require('../controllers/psychrometryController');

// Route to fetch raw EPW file data by district name
router.get('/district/:district', resolveEpwByDistrict, (req, res) => {
    req.params.filename = req.epwResolvedFilename;
    epwController.getEpwFile(req, res);
});

// Route to fetch weather summary from an EPW file by district name
router.get('/summary/district/:district', resolveEpwByDistrict, (req, res) => {
    req.params.filename = req.epwResolvedFilename;
    summaryController.getEpwSummary(req, res);
});

// Route to fetch monthwise temperature arrays by district name
router.get('/temperature-monthwise/district/:district', resolveEpwByDistrict, (req, res) => {
    req.params.filename = req.epwResolvedFilename;
    temperatureController.getTemperatureMonthwise(req, res);
});

// Route to fetch monthwise radiation arrays by district name
router.get('/radiation-monthwise/district/:district', resolveEpwByDistrict, (req, res) => {
    req.params.filename = req.epwResolvedFilename;
    radiationController.getRadiationMonthwise(req, res);
});

// Route to fetch monthwise wind velocity arrays by district name
router.get('/windv-monthwise/district/:district', resolveEpwByDistrict, (req, res) => {
    req.params.filename = req.epwResolvedFilename;
    windController.getWindVelocityMonthwise(req, res);
});

// Route to fetch ground temperature data by district name
router.get('/ground-temp/district/:district', resolveEpwByDistrict, (req, res) => {
    req.params.filename = req.epwResolvedFilename;
    groundTempController.getGroundTempData(req, res);
});

router.get('/hourly-colormap/district/:district', resolveEpwByDistrict, (req, res) => {
    req.params.filename = req.epwResolvedFilename;
    hourlyColormapController.getHourlyColormap(req, res);
});

// Route to fetch design conditions by city
router.get('/design-conditions/:city', getDesignConditions);
router.get('/design-conditions/:district/:state', getDesignConditions);

// Route to fetch all climate types for districts/cities
router.get('/climate-types', getClimateTypes);

// Route to save psychrometry SVG
router.post('/psychrometry/save-svg', resolveEpwByDistrict, psychrometryController.savePsychrometrySVG);

// Route to download EPW file by district name
router.get('/download/district/:district', resolveEpwByDistrict, epwController.downloadWeatherFile);

// Route to download CSV file by district name
router.get('/download-csv/district/:district', resolveCsvByDistrict, epwController.downloadWeatherFile);

// Route to download BIN file by district name
router.get('/download-bin/district/:district', resolveBinByDistrict, epwController.downloadWeatherFile);

module.exports = router;
