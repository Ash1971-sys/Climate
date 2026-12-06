const XLSX = require('xlsx');
const path = require('path');

let cachedConditionsMap = null;
let cachedClimateTypes = null;

function ensureWorkbookLoaded() {
    if (cachedConditionsMap && cachedClimateTypes) return;

    const workbook = XLSX.readFile(path.join(__dirname, '../design_conditions(3).xlsx'));
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet);

    const condMap = new Map();
    const climateMap = {};

    for (const match of rows) {
        const district = (match.District_json || '').trim();
        const state = (match.State_json || '').trim();
        const key = `${district.toLowerCase()}|${state.toLowerCase()}`;
        const climate = (match.Climate_type || '').trim();

        if (district && state) {
            if (climate) {
                climateMap[key] = climate;
            }
            condMap.set(key, {
                district_json: district,
                state_json: state,
                designConditions: {
                    Heating: {
                        "99.60%": {
                            dryBulb: match['Heating'],
                            wetBulb: match['__EMPTY']
                        },
                        "99.00%": {
                            dryBulb: match['__EMPTY_1'],
                            wetBulb: match['__EMPTY_2']
                        }
                    },
                    Cooling: {
                        "Peak": {
                            dryBulb: match['Cooling'],
                            wetBulb: match['__EMPTY_3']
                        },
                        "0.40%": {
                            dryBulb: match['__EMPTY_4'],
                            wetBulb: match['__EMPTY_5']
                        },
                        "1.00%": {
                            dryBulb: match['__EMPTY_6'],
                            wetBulb: match['__EMPTY_7']
                        },
                        "2.00%": {
                            dryBulb: match['__EMPTY_8'],
                            wetBulb: match['__EMPTY_9']
                        }
                    },
                    Evaporation: {
                        "Peak": {
                            wetBulb: match['Evaporation'],
                            meanCoincidentDryBulb: match['__EMPTY_10']
                        },
                        "0.40%": {
                            wetBulb: match['__EMPTY_11'],
                            meanCoincidentDryBulb: match['__EMPTY_12']
                        },
                        "1.00%": {
                            wetBulb: match['__EMPTY_13'],
                            meanCoincidentDryBulb: match['__EMPTY_14']
                        },
                        "2.00%": {
                            wetBulb: match['__EMPTY_15'],
                            meanCoincidentDryBulb: match['__EMPTY_16']
                        }
                    }
                },
                degreeDays: {
                    CDD: match['Degree Days'] ?? null,
                    HDD: match['__EMPTY_17'] ?? null
                }
            });
        }
    }

    cachedConditionsMap = condMap;
    cachedClimateTypes = climateMap;
}

function lookupDistrictDesign(district, state) {
    ensureWorkbookLoaded();
    const key = `${district.trim().toLowerCase()}|${state.trim().toLowerCase()}`;
    return { design: cachedConditionsMap.get(key) ?? null, climateClass: cachedClimateTypes[key] ?? null };
}

const getDesignConditions = (req, res) => {
    try {
        const { district, state } = req.params;
        if (!district || !state) {
            return res.status(400).json({
                error: 'Missing parameters',
                message: 'Both district and state are required.'
            });
        }

        const { design: responseData } = lookupDistrictDesign(district, state);

        if (!responseData) {
            return res.status(404).json({
                error: 'Not found',
                message: `No design conditions found for district: ${district}, state: ${state}`
            });
        }

        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.json(responseData);
    } catch (error) {
        console.error('Error reading design conditions:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to read design conditions data'
        });
    }
};

const getClimateTypes = (req, res) => {
    try {
        ensureWorkbookLoaded();
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.json(cachedClimateTypes);
    } catch (error) {
        console.error('Error reading climate types:', error);
        res.status(500).json({ error: 'Internal server error', message: 'Failed to read climate types' });
    }
};

module.exports = {
    getDesignConditions,
    getClimateTypes,
    lookupDistrictDesign
};
