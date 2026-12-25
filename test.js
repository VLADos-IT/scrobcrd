const assert = require('node:assert/strict');
const test = require('node:test');
const { parseParams, isAllowedUser, isValidUsername } = require('./lib/params');
const { esc, measure, fit } = require('./lib/text');
const { shade, readable, contrast } = require('./lib/color');
const { parseChartlist, parseObsession, parseObsessionPage } = require('./lib/providers/lastfm/parse');
const { lastfmSize } = require('./lib/covers');
const { renderTrack, renderTracks, errorCard } = require('./lib/render');
const { THEMES, THEME_ALIASES } = require('./lib/config');

const provider = { brand: 'TEST', accent: '#d1170e', profileUrl: (user) => `https://example.com/${user}` };
const track = { title: 'Track', artist: 'Artist', url: 'https://example.com/track', kind: 'top' };
const list = { kind: 'top', tracks: [{ rank: 1, title: 'A', artist: 'B', playcount: 1234, url: 'https://example.com/a' }, { rank: 2, title: 'C', artist: 'D', playing: true }] };

const params = (query = {}) => parseParams({ user: 'someone', ...query });

test('params fall back to safe defaults', () => {
    const p = parseParams({ bg: 'none', width: '50', source: 'LISTENBRAINZ', limit: '20', radius: '99' });
    assert.equal(p.bg, 'transparent');
    assert.equal(p.width, 120);
    assert.equal(p.source, 'listenbrainz');
    assert.equal(p.limit, 10);
    assert.equal(p.radius, 40);

    const odd = parseParams({ user: ['a', 'b'], bg: ['abc'], accent: ['fff'], theme: ['osx'], width: ['500'], mode: { x: 1 } });
    assert.equal(odd.user, undefined);
    assert.equal(odd.bg, null);
    assert.equal(odd.accent, null);
    assert.equal(odd.theme, 'default');
    assert.equal(odd.width, 400);
    assert.equal(odd.mode, 'smart');

    assert.equal(parseParams({ accent: '#FF00aa' }).accent, '#ff00aa');
    assert.equal(parseParams({ bg: '"><script>' }).bg, null);
    assert.equal(parseParams({ cover: '0', anim: 'off', swap: 'yes' }).cover, false);
    assert.equal(parseParams({ cover: '0', anim: 'off', swap: 'yes' }).anim, false);
    assert.equal(parseParams({ swap: 'yes' }).swap, true);
});

test('legacy theme names still resolve', () => {
    for (const [old, current] of Object.entries(THEME_ALIASES)) {
        assert.equal(parseParams({ theme: old }).theme, current);
    }
    assert.equal(parseParams({ theme: 'nope' }).theme, 'default');
});

test('usernames and whitelist', () => {
    assert.ok(isValidUsername('some.one-1_'));
    assert.ok(!isValidUsername('a b'));
    assert.ok(!isValidUsername('x'.repeat(65)));
    const env = { WHITELIST_USERS: 'Alice, bob' };
    assert.ok(isAllowedUser('ALICE', '7day', env));
    assert.ok(!isAllowedUser('eve', '7day', env));
    assert.ok(isAllowedUser('eve', 'all', env));
});

test('text helpers', () => {
    assert.equal(esc('<a href="x">&\u0000</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
    assert.ok(measure('日本語', 10) > measure('abc', 10));
    assert.ok(measure('iii', 10) < measure('MMM', 10));
    const shortened = fit('A very long title that cannot fit', 80, 14);
    assert.ok(shortened.endsWith('…'));
    assert.ok(measure(shortened, 14) <= 80);
    assert.equal(fit('ok', 80, 14), 'ok');
});

test('color helpers', () => {
    assert.equal(shade('#000000', 300), '#ffffff');
    assert.ok(contrast(readable('#222222', '#181818'), '#181818') >= 3.2);
});

const ROW = (cls, name, artist, extra = '') => `<tr class="chartlist-row ${cls}"><td class="chartlist-image"><img src="https://x/i/u/64s/${'a'.repeat(32)}.jpg"></td><td class="chartlist-name"><a href="/music/a/_/b">${name}</a></td><td class="chartlist-artist"><a href="/music/a">${artist}</a></td>${extra}</tr>`;

test('chartlist parser', () => {
    const html = `<table>${ROW('chartlist-row--now-scrobbling', 'Don&#039;t Stop', 'Simon &amp; Garfunkel')}${ROW('', 'Second', 'Other', '<td><span class="chartlist-count-bar-value">1,234 <span>scrobbles</span></span></td>')}</table>`;
    const [first, second] = parseChartlist(html, 5);
    assert.equal(first.title, "Don't Stop");
    assert.equal(first.artist, 'Simon & Garfunkel');
    assert.equal(first.url, 'https://www.last.fm/music/a/_/b');
    assert.equal(first.image, `https://x/i/u/64s/${'a'.repeat(32)}.jpg`);
    assert.equal(first.playing, true);
    assert.equal(second.playing, false);
    assert.equal(second.playcount, 1234);
    assert.equal(parseChartlist('<html></html>').length, 0);
    assert.equal(parseChartlist(html, 1).length, 1);
});

test('chartlist parser keeps markup out of text', () => {
    const [row] = parseChartlist(ROW('', '<scr<b>ipt>alert(1)</scr</b>ipt>', 'x'), 1);
    assert.ok(!/<script/i.test(esc(row.title)));
});

test('obsession parsers', () => {
    const profile = `<div class="header-new-content"><div class="header-new-content-image"><img src="https://x/i/u/avatar170s/${'b'.repeat(32)}.jpg"></div><a href="/music/q/_/w" data-analytics-action="ObsessionTrackName">Song &amp; Dance</a><a href="/music/q" data-analytics-action="ObsessionArtistName">Band</a></div>`;
    const found = parseObsession(profile);
    assert.equal(found.title, 'Song & Dance');
    assert.equal(found.artist, 'Band');
    assert.equal(found.url, 'https://www.last.fm/music/q/_/w');
    assert.ok(found.image.includes('b'.repeat(32)));
    assert.equal(parseObsession('<html></html>'), null);

    const page = '<div class="cover-art"><img src="https://x/i/u/64s/c.jpg"></div><a class="featured-item-name" href="/music/z/_/y">T</a><a class="featured-item-artist">A</a>';
    const parsed = parseObsessionPage(page);
    assert.equal(parsed.title, 'T');
    assert.equal(parsed.image, 'https://x/i/u/64s/c.jpg');
});

test('cover sizes follow the display size', () => {
    const hash = '0123456789abcdef0123456789abcdef';
    assert.equal(lastfmSize(`https://x/i/u/300x300/${hash}.jpg`, 32), `https://x/i/u/64s/${hash}.jpg`);
    assert.equal(lastfmSize(`https://x/i/u/64s/${hash}.jpg`, 76), `https://x/i/u/174s/${hash}.jpg`);
    assert.equal(lastfmSize(`https://x/i/u/64s/${hash}.jpg`, 90), `https://x/i/u/300x300/${hash}.jpg`);
    assert.equal(lastfmSize('https://x/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png', 90), '');
});

test('every theme renders valid cards at every width', () => {
    for (const theme of THEMES) {
        for (const width of [120, 150, 200, 300, 400, 800]) {
            for (const kind of ['now', 'recent', 'obsession', 'top']) {
                for (const bg of [undefined, 'ffffff', 'transparent']) {
                    const p = params({ theme, width: String(width), ...(bg ? { bg } : {}) });
                    const svg = renderTrack({ ...track, kind }, '', p, provider);
                    assert.match(svg, /^<svg[\s>]/, `${theme} ${width} ${kind} ${bg}`);
                    assert.match(svg, /<\/svg>$/);
                    assert.equal(svg.match(/xlink:href="([^"]+)"/)?.[1], "https://example.com/someone");
                }
            }
        }
    }
});

test('every theme renders lists', () => {
    for (const theme of THEMES) {
        for (const width of [200, 400]) {
            const svg = renderTracks(list, ['', ''], params({ theme, width: String(width), mode: 'list' }), provider);
            assert.match(svg, /^<svg[\s>]/);
            if (width === 400) assert.match(svg, />1,234</);
        }
    }
});

test('svg output escapes hostile text and links', () => {
    const hostile = { title: '</text><script>alert(1)</script>', artist: '"onload="x', url: 'javascript:alert(1)', kind: 'top' };
    for (const theme of THEMES) {
        const svg = renderTrack(hostile, '', params({ theme }), provider);
        assert.ok(!svg.includes('<script'));
        assert.ok(!svg.includes('javascript:'));
        assert.ok(!svg.includes('"onload="'));
    }
});

test('options change the output', () => {
    assert.ok(!renderTrack({ ...track, kind: 'now' }, '', params({ anim: '0' }), provider).includes('@keyframes'));
    assert.ok(renderTrack({ ...track, kind: 'now' }, '', params({ radius: '0' }), provider).includes('rx="0"'));
    const swapped = renderTrack({ ...track, kind: 'top' }, '', params({ swap: '1' }), provider);
    assert.ok(swapped.indexOf('>Artist<') < swapped.indexOf('>Track<'));
    assert.ok(renderTrack({ ...track, kind: 'top' }, '', params({ accent: '00ff88' }), provider).includes('#00ff88'));
});

test('long titles are cut with an ellipsis and never scroll', () => {
    const long = { ...track, title: 'An extremely long title that will never fit inside a small card' };
    for (const anim of ['1', '0']) {
        const svg = renderTrack(long, '', params({ width: '260', anim }), provider);
        assert.match(svg, /…/);
        assert.ok(!svg.includes('mask='));
        assert.ok(!/@keyframes m\d/.test(svg));
    }
});

test('decorations move for every card, not only while playing', () => {
    for (const kind of ['now', 'recent', 'top', 'obsession']) {
        const svg = renderTrack({ ...track, kind }, '', params(), provider);
        assert.match(svg, /<svg[^>]* class="live"/);
        assert.ok(svg.includes('@keyframes sweep') && svg.includes('.live .sweep{animation'));
        assert.ok(!svg.includes('opacity=".5"'));
    }
    assert.ok(!renderTrack({ ...track, kind: 'top' }, '', params({ anim: '0' }), provider).includes('class="live"'));
    assert.ok(!renderTrack({ ...track, kind: 'top' }, '', params(), provider).includes('class="ping'));
    assert.ok(renderTrack({ ...track, kind: 'now' }, '', params(), provider).includes('class="ping'));
});

test('error card is a valid small svg', () => {
    for (const theme of THEMES) {
        const svg = errorCard({ width: 150, theme, message: 'Activity is private <b>' });
        assert.match(svg, /^<svg[\s>]/);
        assert.ok(!svg.includes('<b>'));
    }
});

test('handler answers errors with an svg card', async () => {
    const handler = require('./api');
    const sent = {};
    const res = {
        headersSent: false,
        setHeader(name, value) { sent[name.toLowerCase()] = value; },
        status(code) { sent.status = code; return this; },
        send(body) { sent.body = body; this.headersSent = true; }
    };
    await handler({ query: { user: 'bad user' } }, res);
    assert.equal(sent.status, 200);
    assert.equal(sent['x-scrobcrd-status'], '400');
    assert.match(sent['content-type'], /image\/svg\+xml/);
    assert.match(sent.body, /Invalid username/);
});

test('handler renders from a provider', async () => {
    const providers = require('./lib/providers');
    const handler = require('./api');
    const source = providers.getProvider('lastfm');
    const original = source.recent;
    source.recent = async () => [{ title: 'Live One', artist: 'Band', url: 'https://example.com/t', image: '', playcount: null, playing: true }];
    try {
        const sent = {};
        const res = {
            headersSent: false,
            setHeader(name, value) { sent[name.toLowerCase()] = value; },
            status(code) { sent.status = code; return this; },
            send(body) { sent.body = body; this.headersSent = true; }
        };
        await handler({ query: { user: 'handler-user', mode: 'now', theme: 'violet', cover: '0' } }, res);
        assert.equal(sent.status, 200);
        assert.match(sent.body, /NOW PLAYING/);
        assert.match(sent.body, /Live One/);
        assert.match(sent['cache-control'], /max-age=30/);
    } finally {
        source.recent = original;
    }
});
