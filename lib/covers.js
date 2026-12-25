const { LRUCache } = require('lru-cache');
const { request, withDeadline } = require('./http');

const PLACEHOLDER = '2a96cbd8b46e442fc41c2b86b821562f';
const MAX_BYTES = 1.5 * 1024 * 1024;
const LOOKUP_TIMEOUT = 2500;

const embedded = new LRUCache({ max: 300, maxSize: 24 * 1024 * 1024, sizeCalculation: (v) => v.length, ttl: 30 * 60 * 1000 });
const lookups = new LRUCache({ max: 500, ttl: 2 * 60 * 60 * 1000 });

const isPlaceholder = (url) => typeof url === 'string' && url.includes(PLACEHOLDER);

function lastfmSize(url, px) {
    if (!url || isPlaceholder(url)) return '';
    const bucket = px * 2 <= 64 ? '64s' : px * 2 <= 174 ? '174s' : '300x300';
    return url.replace(/\/i\/u\/(?:[^/]+\/)?(?=[0-9a-f]{32}\b)/, `/i/u/${bucket}/`);
}

function isCoverArtArchiveUrl(value) {
    try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" && (parsed.hostname === "coverartarchive.org" || parsed.hostname.endsWith(".coverartarchive.org"));
    } catch {
        return false;
    }
}

function caaSize(url, px) {
    if (!isCoverArtArchiveUrl(url)) return url;
    return url.replace(/-(?:250|500|1200)(\.jpg)?$/, px * 2 <= 250 ? '-250$1' : '-500$1');
}

function sizeFor(url, px) {
    if (!url || isPlaceholder(url)) return '';
    return caaSize(lastfmSize(url, px) || url, px);
}

async function download(url) {
    const hit = embedded.get(url);
    if (hit) return hit;

    const { data, headers } = await request(url, { as: 'buffer', timeout: LOOKUP_TIMEOUT, retries: 0 });
    const type = (headers.get('content-type') || '').split(';')[0].trim();
    if (!/^image\//i.test(type) || !data?.length || data.length > MAX_BYTES) {
        throw new Error(`unusable image (${type || 'no type'}, ${data?.length ?? 0} bytes)`);
    }
    const uri = `data:${type};base64,${data.toString('base64')}`;
    embedded.set(url, uri);
    return uri;
}

async function firstImage(urls) {
    const candidates = urls.filter((url) => url && !isPlaceholder(url));
    if (!candidates.length) return '';
    for (const url of candidates) {
        const hit = embedded.get(url);
        if (hit) return hit;
    }
    try {
        return await Promise.any(candidates.map(download));
    } catch {
        return '';
    }
}

const normalize = (value) => `${value || ''}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

function sameArtist(a, b) {
    const x = normalize(a);
    const y = normalize(b);
    return Boolean(x && y) && (x === y || x.includes(y) || y.includes(x));
}

const quoteless = (value) => `${value || ''}`.replace(/["\\]/g, ' ').trim();

async function fromDeezer(artist, title, px) {
    try {
        const { data } = await request('https://api.deezer.com/search', {
            params: { q: `artist:"${quoteless(artist)}" track:"${quoteless(title)}"`, limit: 5 },
            as: 'json', timeout: LOOKUP_TIMEOUT, retries: 0
        });
        const hit = (data?.data || []).find((row) => sameArtist(row.artist?.name, artist) && row.album?.cover_medium);
        if (!hit) return null;
        const album = hit.album;
        if (px * 2 <= 56) return album.cover_small || album.cover_medium;
        return px * 2 <= 250 ? album.cover_medium : album.cover_big || album.cover_medium;
    } catch {
        return null;
    }
}

async function fromItunes(artist, title, px) {
    try {
        const { data } = await request('https://itunes.apple.com/search', {
            params: { term: `${quoteless(artist)} ${quoteless(title)}`, entity: 'song', limit: 5 },
            as: 'json', timeout: LOOKUP_TIMEOUT, retries: 0
        });
        const hit = (data?.results || []).find((row) => sameArtist(row.artistName, artist) && row.artworkUrl100);
        if (!hit) return null;
        const side = Math.min(600, Math.max(100, Math.ceil((px * 2) / 50) * 50));
        return hit.artworkUrl100.replace(/\/\d+x\d+(bb)?\./, `/${side}x${side}bb.`);
    } catch {
        return null;
    }
}

async function lookupCovers(artist, title, px) {
    if (!artist || !title) return [];
    const key = `${normalize(artist)}::${normalize(title)}::${px > 64 ? 'l' : 's'}`;
    const known = lookups.get(key);
    if (known) return known;
    const found = (await Promise.all([fromDeezer(artist, title, px), fromItunes(artist, title, px)])).filter(Boolean);
    lookups.set(key, found);
    return found;
}

async function resolveCover(track, px) {
    const own = [].concat(track.image || []).map((url) => sizeFor(url, px)).filter(Boolean);
    const direct = await firstImage(own);
    if (direct) return direct;
    return firstImage(await lookupCovers(track.artist, track.title, px));
}

async function loadCover(track, px, deadline = 2200) {
    try {
        return await withDeadline(resolveCover(track, px), deadline, 'COVER_DEADLINE');
    } catch {
        return '';
    }
}

module.exports = { loadCover, lastfmSize, isPlaceholder };
