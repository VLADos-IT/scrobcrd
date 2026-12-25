const { request, HttpError } = require('../../http');
const { parseChartlist, parseObsession, parseObsessionPage, isPrivate } = require('./parse');

const API = 'https://ws.audioscrobbler.com/2.0/';
const SITE = 'https://www.last.fm';

const PERIODS = { all: 'overall', '7day': '7day', '1month': '1month', '3month': '3month', '6month': '6month', '12month': '12month' };
const PRESETS = { all: 'ALL', '7day': 'LAST_7_DAYS', '1month': 'LAST_30_DAYS', '3month': 'LAST_90_DAYS', '6month': 'LAST_180_DAYS', '12month': 'LAST_365_DAYS' };

const apiKey = () => process.env.LASTFM_API_KEY || '';
const userPath = (user) => `${SITE}/user/${encodeURIComponent(user)}`;

const missing = (error) => error instanceof HttpError && error.status === 404;

async function page(url) {
    try {
        const { data } = await request(url);
        return data;
    } catch (error) {
        if (missing(error)) return null;
        throw error;
    }
}

async function api(method, params) {
    const { data } = await request(API, {
        params: { method, api_key: apiKey(), format: 'json', ...params },
        as: 'json',
        accept: [404]
    });
    if (data?.error === 17) throw new Error('PRIVATE');
    if (data?.error) return null;
    return data;
}

const cover = (list) => {
    const sized = (list || []).filter((item) => item?.['#text']);
    return (sized.find((item) => item.size === 'extralarge') || sized[sized.length - 1])?.['#text'] || '';
};

function fromApi(item) {
    return {
        title: item.name,
        artist: item.artist?.['#text'] || item.artist?.name || 'Unknown Artist',
        url: item.url,
        image: cover(item.image),
        playcount: item.playcount ? Number(item.playcount) : null,
        playing: item['@attr']?.nowplaying === 'true'
    };
}

async function recentFromApi(user, limit) {
    const data = await api('user.getrecenttracks', { user, limit });
    const list = [].concat(data?.recenttracks?.track || []);
    return list.length ? list.map(fromApi) : null;
}

async function recentFromSite(user, limit) {
    const html = await page(`${userPath(user)}/library`);
    if (!html) return null;
    if (isPrivate(html)) throw new Error('PRIVATE');
    const rows = parseChartlist(html, limit).map((row, index) => ({ ...row, playing: index === 0 && row.playing }));
    return rows.length ? rows : null;
}

async function topFromApi(user, range, limit) {
    const data = await api('user.gettoptracks', { user, period: PERIODS[range], limit });
    const list = [].concat(data?.toptracks?.track || []);
    return list.length ? list.map(fromApi) : null;
}

async function topFromSite(user, range, limit) {
    const html = await page(`${userPath(user)}/library/tracks?date_preset=${PRESETS[range]}`);
    if (!html) return null;
    const rows = parseChartlist(html, limit).map((row) => ({ ...row, playing: false }));
    return rows.length ? rows : null;
}

async function withApi(viaApi, viaSite) {
    if (apiKey()) {
        try {
            const result = await viaApi();
            if (result) return result;
        } catch (error) {
            if (error.message === 'PRIVATE') throw error;
            console.error('last.fm api failed, using site:', error.message);
        }
    }
    return viaSite();
}

async function obsession(user) {
    const html = await page(userPath(user));
    const found = html && parseObsession(html);
    if (!found) return null;
    if (found.image) return found;

    const details = await page(`${userPath(user)}/obsessions`);
    const extra = details && parseObsessionPage(details);
    return extra?.image ? { ...found, image: extra.image } : found;
}

module.exports = {
    id: 'lastfm',
    brand: 'LAST.FM',
    accent: '#d1170e',
    profileUrl: userPath,
    recent: (user, limit) => withApi(() => recentFromApi(user, limit), () => recentFromSite(user, limit)),
    top: (user, range, limit) => withApi(() => topFromApi(user, range, limit), () => topFromSite(user, range, limit)),
    obsession
};
