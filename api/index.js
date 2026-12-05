const { parseParams, isAllowedUser, isValidUsername } = require('../lib/params');
const { getProvider } = require('../lib/providers');
const { resolve, emptyMessage } = require('../lib/modes');
const { loadCover } = require('../lib/covers');
const { withDeadline } = require('../lib/http');
const { renderTrack, renderTracks, errorCard } = require('../lib/render');

const DEADLINE = 9000;
const THUMB = 32;
const CARD_COVER = 90;

const CACHE = {
    brief: 'public, max-age=30, s-maxage=30, stale-while-revalidate=60',
    now: 'public, max-age=30, s-maxage=30, stale-while-revalidate=15',
    recent: 'public, max-age=60, s-maxage=60, stale-while-revalidate=30',
    steady: 'public, max-age=240, s-maxage=240, stale-while-revalidate=120',
    obsession: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=7200',
    top: 'public, max-age=900, s-maxage=900, stale-while-revalidate=1800'
};

function cacheFor(result) {
    if (result.type === 'list') return result.kind === 'recent' ? CACHE.recent : CACHE.top;
    return CACHE[{ now: 'now', recent: 'recent', obsession: 'obsession' }[result.track.kind] || 'steady'];
}

function classify(error) {
    const message = error.message || '';
    if (message === 'DEADLINE_EXCEEDED') return [504, 'Slow response'];
    if (message.includes('PRIVATE')) return [403, 'Activity is private'];
    if (error.status === 404) return [404, 'No music activity found'];
    return [500, 'Internal Server Error'];
}

module.exports = async (req, res) => {
    const params = parseParams(req.query);
    const provider = getProvider(params.source);

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="scrobcrd.svg"');
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; sandbox");
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const fail = (message, status) => {
        if (res.headersSent) return;
        res.setHeader('Cache-Control', status >= 500 ? 'no-store' : CACHE.brief);
        res.setHeader('X-Scrobcrd-Status', String(status));
        return res.status(200).send(errorCard({ width: params.width, theme: params.theme, bg: params.bg, message }));
    };

    if (!params.user) return fail('Missing user parameter', 400);
    if (!isValidUsername(params.user)) return fail('Invalid username', 400);
    if (['top', 'list'].includes(params.mode) && !isAllowedUser(params.user, params.range)) {
        return fail('Range feature restricted', 403);
    }

    const run = async () => {
        const result = await resolve(provider, params);
        if (!result) return fail(emptyMessage[params.mode] || 'No music activity found', params.mode === 'now' ? 200 : 404);

        const tracks = result.type === 'list' ? result.tracks : [result.track];
        const size = result.type === 'list' ? THUMB : CARD_COVER;
        const needsArt = params.cover || params.width < 150;
        const covers = await Promise.all(tracks.map((track) => (needsArt ? loadCover(track, size) : '')));

        res.setHeader('Cache-Control', needsArt && !covers.every(Boolean) ? CACHE.brief : cacheFor(result));
        const svg = result.type === 'list'
            ? renderTracks(result, covers, params, provider)
            : renderTrack(result.track, covers[0], params, provider);
        if (!res.headersSent) res.status(200).send(svg);
    };

    try {
        await withDeadline(run(), DEADLINE);
    } catch (error) {
        console.error(`request failed user=${params.user} mode=${params.mode} source=${params.source}: ${error.message}`);
        const [status, message] = classify(error);
        fail(message, status);
    }
};
