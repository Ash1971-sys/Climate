const epwFileIds = require('../file_mappings/epwFileIds.json');
const csvFileIds = require('../file_mappings/csvFileIds.json');
const binFileIds = require('../file_mappings/binFileIds.json');

function normalizeDistrict(district) {
    return district.replace(/\s+|_/g, '').toLowerCase();
}

function districtFileLookup(fileIds) {
    const lowerCaseNames = new Map();
    const normalizedNames = new Map();
    for (const name of Object.keys(fileIds)) {
        const lowerCase = name.toLowerCase();
        const normalized = normalizeDistrict(name);
        if (!lowerCaseNames.has(lowerCase)) lowerCaseNames.set(lowerCase, name);
        if (!normalizedNames.has(normalized)) normalizedNames.set(normalized, name);
    }

    return (district) => {
        const name = typeof district === 'string' && (Object.hasOwn(fileIds, district)
            ? district
            : lowerCaseNames.get(district.toLowerCase()) || normalizedNames.get(normalizeDistrict(district)));
        if (!name) return null;
        return { name, url: `https://drive.google.com/uc?export=download&id=${fileIds[name]}` };
    };
}

function districtResolver(lookup, format) {
    return (req, res, next) => {
        const district = req.params.district || req.body?.district;
        const file = lookup(district);
        if (!file) return res.status(404).json({ error: `No ${format} file found for district: ${district}` });

        const { name, url } = file;
        req.weatherDownload = { url, filename: `${district}.${format.toLowerCase()}` };
        if (format === 'EPW') {
            req.epwDriveUrl = url;
            req.epwResolvedFilename = name;
        }
        next();
    };
}

const findEpwFile = districtFileLookup(epwFileIds);

module.exports = {
    findEpwFile,
    resolveEpwByDistrict: districtResolver(findEpwFile, 'EPW'),
    resolveCsvByDistrict: districtResolver(districtFileLookup(csvFileIds), 'CSV'),
    resolveBinByDistrict: districtResolver(districtFileLookup(binFileIds), 'BIN'),
};
