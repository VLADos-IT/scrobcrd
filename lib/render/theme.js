const { shade, isLight, mix, readable, contrast } = require('../color');

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, 'JetBrains Mono', 'Fira Code', 'DejaVu Sans Mono', 'Courier New', monospace";
const DEFAULT_BG = '181818';
const TERM = "'Courier New', Courier, 'Liberation Mono', monospace";

const THEMES = {
    default: {
        ui: SANS, mono: MONO, radius: 14, bodyH: 120, pad: 15, cover: 90, coverRadius: 10,
        providerAccent: true, transparent: 'clear', visual: 'wave',
        light: { card: '#ffffff', panel: '#f0f1f3', line: '#d8dce1', text: '#1f2328', sub: '#59636e', accent: '#d1170e' },
        dark: { card: '#181818', panel: '#262626', line: '#333333', text: '#ffffff', sub: '#b3b3b3', accent: '#d1170e' }
    },
    violet: {
        ui: SANS, mono: TERM, radius: 12, bar: 28, bodyH: 98, pad: 14, cover: 72, coverRadius: 8,
        providerAccent: false, transparent: 'adaptive', visual: 'bars', labelInBar: true,
        light: { card: '#ffffff', panel: '#f2eef8', line: '#ddd4ea', text: '#241b33', sub: '#6a5f80', accent: '#4b2f91' },
        dark: { card: '#201d29', panel: '#2a2635', line: '#3a3446', text: '#e7e1f2', sub: '#a397b8', accent: '#a679ff' }
    },
    compact: {
        ui: SANS, mono: MONO, radius: 16, bodyH: 76, pad: 12, cover: 52, coverRadius: 10,
        providerAccent: false, transparent: 'solid', visual: 'bars', inline: true, gradient: true,
        light: { card: '#c63055', panel: '#ffffff33', line: '#ffffff40', text: '#ffffff', sub: '#ffffffd9', accent: '#ffffff' },
        dark: { card: '#c63055', panel: '#ffffff33', line: '#ffffff40', text: '#ffffff', sub: '#ffffffd9', accent: '#ffffff' }
    },
    terminal: {
        ui: MONO, mono: MONO, radius: 10, bar: 26, bodyH: 98, pad: 14, cover: 72, coverRadius: 6,
        providerAccent: false, transparent: 'solid', visual: 'zigzag', prompt: true,
        light: { card: '#f6f8fa', panel: '#e6eaef', line: '#d0d7de', text: '#1f2328', sub: '#59636e', accent: '#1a7f37' },
        dark: { card: '#0b0f14', panel: '#111927', line: '#1c2733', text: '#e6edf3', sub: '#9aa5b1', accent: '#7ee787' }
    },
    retro: {
        ui: TERM, mono: TERM, radius: 0, bar: 22, bodyH: 100, pad: 12, cover: 70, coverRadius: 0,
        providerAccent: true, transparent: 'adaptive', visual: 'blocks', labelInBar: true, pixel: true,
        light: { card: '#ffffff', panel: '#dfdfdf', line: '#808080', text: '#000000', sub: '#404040', accent: '#c00000' },
        dark: { card: '#181818', panel: '#2a2a2a', line: '#808080', text: '#f2f2f2', sub: '#b0b0b0', accent: '#ff5a4d' }
    },
    gruvbox: {
        ui: SANS, mono: MONO, radius: 6, stripe: 5, bodyH: 115, pad: 14, cover: 78, coverRadius: 4,
        providerAccent: false, transparent: 'adaptive', visual: 'bars',
        light: { card: '#fbf1c7', panel: '#ebdbb2', line: '#d5c4a1', text: '#3c3836', sub: '#7c6f64', accent: '#8f3f71' },
        dark: { card: '#282828', panel: '#3c3836', line: '#504945', text: '#ebdbb2', sub: '#a89984', accent: '#b16286' }
    }
};

function tuned(base, accent, card) {
    const colors = { ...base, card };
    if (accent) colors.accent = accent;
    colors.accent = readable(colors.accent, card === 'none' ? base.card : card, 3);
    colors.on = contrast('#ffffff', colors.accent) >= contrast('#111111', colors.accent) ? '#ffffff' : '#111111';
    return colors;
}

function palette(theme, { bg: requested, accent }, brandAccent) {
    const tokens = THEMES[theme];
    const bg = requested ?? (theme === 'default' ? DEFAULT_BG : null);
    const chosen = accent || (tokens.providerAccent ? brandAccent : null);

    if (tokens.gradient) {
        const base = chosen || tokens.dark.card;
        return {
            tokens,
            schemes: [{ media: null, c: { ...tokens.dark, card: base, on: '#ffffff', accent: '#ffffff' } }],
            gradient: [shade(base, -22), base, mix(base, '#ff9a3c', 0.4)]
        };
    }

    if (bg && bg !== 'transparent') {
        const solid = `#${bg}`;
        const base = isLight(solid) ? tokens.light : tokens.dark;
        const dir = isLight(solid) ? -1 : 1;
        const colors = tuned({ ...base, panel: shade(solid, dir * 16), line: shade(solid, dir * 34) }, chosen, solid);
        return { tokens, schemes: [{ media: null, c: colors }] };
    }

    if (tokens.transparent === 'clear') {
        return {
            tokens,
            schemes: [
                { media: null, c: tuned(tokens.light, chosen, 'none') },
                { media: 'dark', c: tuned(tokens.dark, chosen, 'none') }
            ]
        };
    }

    if (tokens.transparent === 'solid') {
        return { tokens, schemes: [{ media: null, c: tuned(tokens.dark, chosen, tokens.dark.card) }] };
    }

    return {
        tokens,
        schemes: [
            { media: null, c: tuned(tokens.light, chosen, tokens.light.card) },
            { media: 'dark', c: tuned(tokens.dark, chosen, tokens.dark.card) }
        ]
    };
}

function colorCss(schemes) {
    const rules = (c) => Object.entries(c)
        .map(([key, value]) => `.f-${key}{fill:${value}}.s-${key}{stroke:${value}}`)
        .join('');
    const body = schemes
        .map(({ media, c }) => (media ? `@media (prefers-color-scheme:${media}){${rules(c)}}` : rules(c)))
        .join('');
    return `${body}.f-white{fill:#fff}`;
}

module.exports = { THEMES, palette, colorCss };
