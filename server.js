const path = require('node:path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const handler = require('./api');
const { errorCard } = require('./lib/render');

const app = express();
const port = process.env.PORT || 3000;

if (process.env.TRUST_PROXY) {
    const hops = Number(process.env.TRUST_PROXY);
    app.set('trust proxy', Number.isNaN(hops) ? process.env.TRUST_PROXY : hops);
}

const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        res.status(200)
            .type('image/svg+xml')
            .set({ 'Cache-Control': 'no-store', 'X-Scrobcrd-Status': '429' })
            .send(errorCard({ message: 'Too many requests', theme: req.query.theme }));
    }
});

app.disable('x-powered-by');
app.use('/api', limiter);
app.get('/api', handler);
app.use('/docs', express.static(path.join(__dirname, 'docs')));
app.get('/healthz', (req, res) => res.type('text/plain').send('ok'));
app.get('/', (req, res) => res.type('text/plain').send('scrobcrd is running. Use /api?user=YOUR_USERNAME to get an SVG card.'));

app.listen(port, () => console.log(`scrobcrd listening on http://localhost:${port}`));
