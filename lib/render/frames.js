const { measure } = require('../text');
const { text } = require('./parts');

const kebab = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const FACE = '#c0c0c0';
const LIGHT = '#ffffff';
const SHADOW = '#808080';
const DARK = '#000000';

function rounded(ctx, w, h, r) {
    const id = ctx.id('k');
    ctx.defs.push(`<clipPath id="${id}"><rect width="${w}" height="${h}" rx="${r}"/></clipPath>`);
    return id;
}

function plain(ctx, { w, bodyH, radius }) {
    const h = bodyH;
    return {
        h,
        area: { x: 0, y: 0, w, h },
        back: `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${radius}" class="f-card s-line" stroke-width="1"/>`,
        front: ''
    };
}

function titled(ctx, { w, bodyH, radius, label, brand, tokens, live }) {
    const bar = tokens.bar;
    const h = bar + bodyH;
    const clip = rounded(ctx, w, h, radius);
    const base = bar / 2 + 4;
    const labelWidth = measure(label, 11, { mono: true, bold: true, spacing: 0.8 });
    const fits = labelWidth < w - 28 - measure(brand, 10, { mono: true }) - 16;

    const heading = text(ctx, { value: label, x: tokens.pad, y: base, width: w - tokens.pad * 2 - 56, size: 11, weight: 700, role: 'on', family: 'mono', spacing: 0.8 });
    const caret = live && fits
        ? `<rect class="f-on blink" x="${tokens.pad + labelWidth + 3}" y="${base - 1.5}" width="7" height="2"/>`
        : '';
    const origin = w > 230
        ? `<text x="${w - tokens.pad}" y="${base}" text-anchor="end" font-size="10" class="mono f-on" opacity=".72">${brand.toLowerCase()}</text>`
        : '';

    return {
        h,
        area: { x: 0, y: bar, w, h: bodyH },
        labelInBar: true,
        back: `<g clip-path="url(#${clip})"><rect width="${w}" height="${h}" class="f-card"/><rect width="${w}" height="${bar}" class="f-accent"/></g><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${radius}" fill="none" class="s-line"/>`,
        front: `${heading}${caret}${origin}`
    };
}

function terminalFrame(ctx, { w, bodyH, radius, label, tokens }) {
    const bar = tokens.bar;
    const h = bar + bodyH;
    const clip = rounded(ctx, w, h, radius);
    const middle = bar / 2;
    const title = `scrobcrd — ${kebab(label)}`;

    return {
        h,
        area: { x: 0, y: bar, w, h: bodyH },
        back: `<g clip-path="url(#${clip})"><rect width="${w}" height="${h}" class="f-card"/><rect width="${w}" height="${bar}" class="f-panel"/></g><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="${radius}" fill="none" class="s-line" stroke-width="1.5"/>`,
        front: `<circle cx="16" cy="${middle}" r="4.5" fill="#ff5f56"/><circle cx="31" cy="${middle}" r="4.5" fill="#ffbd2e"/><circle cx="46" cy="${middle}" r="4.5" fill="#27c93f"/>${w > 200 ? text(ctx, { value: title, x: w / 2 + 20, y: middle + 3.5, width: w - 140, size: 10, role: 'sub', family: 'mono', anchor: 'middle' }) : ''}`
    };
}

function bevelOut(x, y, w, h) {
    return `<path d="M${x} ${y + h}V${y}H${x + w}" fill="none" stroke="${LIGHT}"/><path d="M${x + w} ${y}V${y + h}H${x}" fill="none" stroke="${DARK}"/><path d="M${x + 1} ${y + h - 1}V${y + 1}H${x + w - 1}" fill="none" stroke="#dfdfdf"/><path d="M${x + w - 1} ${y + 1}V${y + h - 1}H${x + 1}" fill="none" stroke="${SHADOW}"/>`;
}

function window98(ctx, { w, bodyH, label, tokens }) {
    const bar = tokens.bar;
    const top = 3 + bar + 3;
    const h = top + bodyH + 4;
    const gradient = ctx.id('t');
    ctx.defs.push(`<linearGradient id="${gradient}" x1="0" x2="1"><stop offset="0" stop-color="#000080"/><stop offset="1" stop-color="#1084d0"/></linearGradient>`);
    const button = `<rect x="${w - 24}" y="6" width="17" height="14" fill="${FACE}"/>${bevelOut(w - 24, 6, 17, 14)}<path d="M${w - 19} 10l7 6M${w - 12} 10l-7 6" stroke="${DARK}" stroke-width="1.6"/>`;

    return {
        h,
        area: { x: 6, y: top + 2, w: w - 12, h: bodyH - 4 },
        labelInBar: true,
        back: `<rect width="${w}" height="${h}" fill="${FACE}"/>${bevelOut(0.5, 0.5, w - 1, h - 1)}<rect x="3" y="3" width="${w - 6}" height="${bar}" fill="url(#${gradient})"/><rect x="4" y="${top}" width="${w - 8}" height="${bodyH}" class="f-card"/><path d="M4 ${top + bodyH}V${top}H${w - 4}" fill="none" stroke="${SHADOW}"/><path d="M${w - 4} ${top}V${top + bodyH}H4" fill="none" stroke="${LIGHT}"/>`,
        front: `${text(ctx, { value: label, x: 8, y: 3 + bar / 2 + 4, width: w - 60, size: 11, weight: 700, role: 'white', family: 'mono' })}${button}`
    };
}

function striped(ctx, { w, bodyH, radius, tokens }) {
    const h = tokens.stripe + bodyH;
    const clip = rounded(ctx, w, h, radius);
    return {
        h,
        area: { x: 0, y: tokens.stripe, w, h: bodyH },
        back: `<g clip-path="url(#${clip})"><rect width="${w}" height="${h}" class="f-card"/><rect width="${w}" height="${tokens.stripe}" class="f-accent"/></g><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="${radius}" fill="none" class="s-line" stroke-width="1.5"/>`,
        front: ''
    };
}

function gradient(ctx, { w, bodyH, radius, shades }) {
    const id = ctx.id('b');
    ctx.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="${bodyH}"><stop offset="0" stop-color="${shades[0]}"/><stop offset=".6" stop-color="${shades[1]}"/><stop offset="1" stop-color="${shades[2]}"/></linearGradient>`);
    return {
        h: bodyH,
        area: { x: 0, y: 0, w, h: bodyH },
        back: `<rect width="${w}" height="${bodyH}" rx="${radius}" fill="url(#${id})"/>`,
        front: ''
    };
}

const BUILDERS = { default: plain, violet: titled, terminal: terminalFrame, retro: window98, gruvbox: striped, compact: gradient };

const build = (theme, ctx, options) => {
    if (typeof theme !== "string" || !Object.hasOwn(BUILDERS, theme) || typeof BUILDERS[theme] !== "function") {
        throw new Error(`Unknown theme: ${theme}`);
    }
    return BUILDERS[theme](ctx, options);
};

module.exports = { build, kebab };
