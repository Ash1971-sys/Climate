const app = require('../backend/app');

module.exports = function handleClimateRequest(req, res) {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/climate') {
        const nimbusAction = url.searchParams.get('nimbusAction');
        if (nimbusAction === 'health' || nimbusAction === 'chat') {
            req.url = `/api/nimbus/${nimbusAction}`;
            return app(req, res);
        }
        const path = url.searchParams.get('epwPath');
        if (!path) {
            res.statusCode = 404;
            return res.end();
        }
        const encodedPath = path.split('/').map(encodeURIComponent).join('/');
        url.searchParams.delete('epwPath');
        req.url = `/api/epw/${encodedPath}${url.search}`;
    }
    return app(req, res);
};
