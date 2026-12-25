const { measure } = require('../text');
const { palette, colorCss, THEMES } = require('./theme');
const { makeContext, text } = require('./parts');

function wrap(message, width, size) {
    const lines = [];
    let line = '';
    for (const word of String(message).split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (line && measure(next, size) > width) {
            lines.push(line);
            line = word;
        } else {
            line = next;
        }
    }
    if (line) lines.push(line);
    return lines.slice(0, 3);
}

function errorCard({ width = 400, height = 120, theme = 'default', bg = null, message }) {
    const name = THEMES[theme] ? theme : 'default';
    const { schemes, tokens, gradient } = palette(name, { bg, accent: null }, '#d1170e');
    const radius = tokens.pixel ? 0 : Math.min(tokens.radius, 14);
    const ctx = makeContext({ width, uid: 'e', anim: false, live: false, ui: tokens.ui, mono: tokens.mono });
    const lines = wrap(message, width - 56, 13);
    const first = height / 2 - ((lines.length - 1) * 9) + 4;
    const fill = gradient ? 'url(#eg)' : 'none';
    const defs = gradient
        ? `<linearGradient id="eg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${gradient[0]}"/><stop offset="1" stop-color="${gradient[2]}"/></linearGradient>`
        : '';

    const body = lines.map((value, i) => text(ctx, { value, x: width / 2, y: first + i * 18, width: width - 24, size: 13, role: 'text', anchor: 'middle' })).join('');
    const mark = width >= 160
        ? `<g transform="translate(${width / 2 - 8} ${first - lines.length * 9 - 26})" fill="none" class="s-accent" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="8" r="7"/><path d="M8 4.5V8.5M8 11v.2"/></g>`
        : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${message.replace(/[<>&"']/g, '')}"><defs>${defs}</defs><style>.ui{font-family:${tokens.ui}}.mono{font-family:${tokens.mono}}${colorCss(schemes)}</style><rect x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${fill}" class="${gradient ? '' : 'f-card'} s-line"/>${mark}${body}</svg>`;
}

module.exports = { errorCard };
