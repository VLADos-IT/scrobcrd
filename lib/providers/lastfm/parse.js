const { parse } = require('node-html-parser');

const ORIGIN = 'https://www.last.fm';

function absolute(href, fallback = ORIGIN) {
    if (!href || typeof href !== 'string') return fallback;
    try {
        return new URL(href.trim(), ORIGIN).href;
    } catch {
        return fallback;
    }
}

function imageOf(node) {
    if (!node) return '';
    for (const img of node.querySelectorAll('img')) {
        const src = img.getAttribute('src');
        const candidate = src && !src.startsWith('data:') ? src : img.getAttribute('data-src');
        if (candidate) return absolute(candidate, '');
    }
    return '';
}

const clean = (node) => (node ? node.text.replace(/\s+/g, ' ').trim() : '');

function isPlayingRow(row) {
    return /now[-\s]*(scrobbling|playing)/i.test(row.getAttribute('class') || '')
        || Boolean(row.querySelector('.chartlist-now-scrobbling, [class*="now-scrobbling"]'));
}

function parseChartlist(html, limit = 10) {
    const root = parse(html);
    const rows = root.querySelectorAll('tr.chartlist-row').slice(0, limit);

    return rows.map((row) => {
        const nameLink = row.querySelector('.chartlist-name a');
        const artistLink = row.querySelector('.chartlist-artist a');
        const carrier = row.querySelector('[data-track-name]');
        const count = row.querySelector('.chartlist-count-bar-value')?.text.replace(/[^\d]/g, '');

        return {
            title: clean(nameLink) || carrier?.getAttribute('data-track-name') || 'Unknown Track',
            artist: clean(artistLink) || carrier?.getAttribute('data-artist-name') || 'Unknown Artist',
            url: absolute(nameLink?.getAttribute('href') || carrier?.getAttribute('data-track-url')),
            image: imageOf(row),
            playcount: count ? Number(count) : null,
            playing: isPlayingRow(row)
        };
    });
}

function parseObsession(html) {
    const root = parse(html);
    const name = root.querySelector('[data-analytics-action="ObsessionTrackName"]');
    if (!name) return null;

    let image = '';
    for (let node = name.parentNode, depth = 0; node && !image && depth < 6; node = node.parentNode, depth++) {
        image = imageOf(node.querySelector?.('.header-new-content-image') || node);
    }

    return {
        title: clean(name) || 'Unknown Track',
        artist: clean(root.querySelector('[data-analytics-action="ObsessionArtistName"]')) || 'Unknown Artist',
        url: absolute(name.getAttribute('href')),
        image
    };
}

function parseObsessionPage(html) {
    const root = parse(html);
    const name = root.querySelector('.featured-item-name');
    if (!name) return null;
    const link = name.tagName === 'A' ? name : name.querySelector('a');

    return {
        title: clean(name) || 'Unknown Track',
        artist: clean(root.querySelector('.featured-item-artist')) || 'Unknown Artist',
        url: absolute(link?.getAttribute('href')),
        image: imageOf(root.querySelector('.cover-art'))
    };
}

const isPrivate = (html) => html.includes('recent tracks are set to private');

module.exports = { parseChartlist, parseObsession, parseObsessionPage, isPrivate, absolute };
