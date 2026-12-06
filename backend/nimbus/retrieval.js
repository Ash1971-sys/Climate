const districtIndex = require('../../frontend/public/districts-index.json');
const { lookupDistrictDesign } = require('../controllers/designConditionsController');
const documents = require('./knowledge');
const { retrieveWeather } = require('./weather');

const normalized = (text) => text.trim().toLowerCase().replace(/[\s_-]+/g, ' ');
const districtsByName = new Map();
for (const { d: district, s: state } of districtIndex) {
    const key = normalized(district);
    const matches = districtsByName.get(key) ?? [];
    matches.push({ district, state });
    districtsByName.set(key, matches);
}
const terms = (text) => new Set(text.toLowerCase().match(/[a-z0-9]+/g) || []);
const indexedDocuments = documents.map((doc) => ({ ...doc, terms: terms(doc.keywords) }));
const climateLabels = { Hot_dry: 'Hot-dry', Hot_humid: 'Hot-humid', Composite_1: 'Composite-dry', Composite_2: 'Composite-humid' };

function resolveDistrict(selection) {
    if (selection == null) return null;
    const district = typeof selection === 'string' ? selection : selection.district;
    const state = typeof selection === 'object' ? selection.state : undefined;
    if (typeof district !== 'string' || district.length > 100 || (state != null && (typeof state !== 'string' || state.length > 100))) return undefined;
    const matches = districtsByName.get(normalized(district)) ?? [];
    // Map labels such as New Delhi can differ from the workbook's labels.
    if (state?.trim()) {
        const match = matches.find((item) => normalized(item.state) === normalized(state));
        if (match) return match;
        if (normalized(district) === 'new delhi' && normalized(state) === 'delhi') {
            return { district: 'New Delhi', state: 'Delhi' };
        }
        const { design } = lookupDistrictDesign(district, state);
        return design ? { district: design.district_json, state: design.state_json } : undefined;
    }
    return matches.length === 1 ? matches[0] : undefined;
}

function rankDocuments(query) {
    const queryTerms = terms(query);
    return indexedDocuments.map((doc, index) => ({
        doc, index, score: [...doc.terms].filter((word) => queryTerms.has(word)).length,
    })).filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .slice(0, 3)
        .map(({ doc }) => doc);
}

async function retrieveContext(query, selectedDistrict, history) {
    const lastQuestion = history.findLast(({ role }) => role === 'user')?.content;
    const followUp = /^(and|what about|how about|why|how so|what does (that|it))\b/i.test(query);
    const topic = followUp && lastQuestion ? `${lastQuestion} ${query}` : query;
    const sources = [];
    const notes = [];
    let district = selectedDistrict;

    if (selectedDistrict) {
        const { district: name, state } = selectedDistrict;
        const { design, climateClass: classification } = lookupDistrictDesign(name, state);
        const climateClass = climateLabels[classification] ?? classification;
        district = { ...selectedDistrict, climateClass };
        if (design) {
            sources.push({
                title: `${name}, ${state} design conditions workbook`,
                href: `/api/epw/design-conditions/${encodeURIComponent(name)}/${encodeURIComponent(state)}`,
                text: `District: ${name}, ${state}. Recorded climate class: ${climateClass || 'unavailable'}. Temperatures are °C. Degree days use an 18°C base. Blank or null fields are unavailable. ${JSON.stringify({ ...design.designConditions, degreeDays: design.degreeDays })}`,
            });
        } else {
            notes.push('The workbook has no design-conditions row for this exact district and state.');
        }
        if ((districtsByName.get(normalized(name))?.length ?? 0) > 1) {
            notes.push('The EPW lookup is district-name based and cannot distinguish this district from others with the same name.');
        } else {
            const weather = await retrieveWeather(name, topic);
            if (weather?.unavailable) notes.push(weather.unavailable);
            else if (weather) sources.push(weather);
        }
    } else {
        notes.push('No district is selected. Ask the user to choose a district for district-specific values.');
    }

    sources.push(...rankDocuments(topic));
    return { district, sources, notes };
}

module.exports = { resolveDistrict, retrieveContext };
