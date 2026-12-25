const fs = require('fs');
const path = require('path');
const { renderTrack, renderTracks } = require('../lib/render');
const { parseParams } = require('../lib/params');

const OUT = path.join(__dirname, '..', 'assets');
const provider = { brand: 'LAST.FM', accent: '#d1170e', profileUrl: () => 'https://www.last.fm/' };

function sleeve(from, to, accent) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="60" cy="60" r="34" fill="none" stroke="${accent}" stroke-width="3" opacity=".85"/><circle cx="60" cy="60" r="22" fill="none" stroke="${accent}" stroke-width="1.5" opacity=".6"/><circle cx="60" cy="60" r="6" fill="${accent}"/></svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

const covers = [
    sleeve('#2b1055', '#7597de', '#ffffff'),
    sleeve('#0f2027', '#2c9a7c', '#d8fff0'),
    sleeve('#42275a', '#c94b4b', '#ffe4d6'),
    sleeve('#1f1c2c', '#928dab', '#ffffff'),
    sleeve('#134e5e', '#f2c94c', '#10263a')
];

const tracks = [
    { title: 'Night Drive', artist: 'Glass Harbor', playcount: 482, playing: true },
    { title: 'Paper Lanterns', artist: 'The Quiet Orbit', playcount: 311 },
    { title: 'Low Tide Signals', artist: 'Mira Okonkwo', playcount: 207 },
    { title: 'Everything Slowly Becomes Light Again', artist: 'North Window', playcount: 146 },
    { title: 'Static Bloom', artist: 'Hollow Pines', playcount: 98 }
].map((track, index) => ({ ...track, url: 'https://example.com/', rank: index + 1 }));

const write = (name, svg) => fs.writeFileSync(path.join(OUT, name), svg);

function themeQuery(theme, extra = {}) {
    return parseParams({ user: 'demo', theme, ...extra });
}


write('scrobcrd.svg', renderTrack({ ...tracks[1], kind: 'obsession' }, covers[1], themeQuery('default'), provider));
write('scrobcrd_smart.svg', renderTrack({ ...tracks[0], kind: 'now' }, covers[0], themeQuery('violet'), provider));
write('example_list.svg', renderTracks({ kind: 'top', tracks: tracks.slice(0, 3).map((t) => ({ ...t, playing: false })) }, covers, themeQuery('default', { mode: 'list', limit: '3' }), provider));
write('scrobcrd_history.svg', renderTracks({ kind: 'recent', tracks: tracks.slice(0, 3).map((t) => ({ ...t, playcount: null })) }, covers, themeQuery('violet', { mode: 'history', limit: '3' }), provider));

console.log('examples written to assets/');
