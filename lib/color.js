function parse(value) {
    let h = String(value || '').replace('#', '');
    if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join('');
    else if (h.length === 8) h = h.slice(0, 6);
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = ([r, g, b]) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const clamp = (v) => Math.max(0, Math.min(255, v));

function luminance(color) {
    const rgb = parse(color);
    if (!rgb) return 0;
    const [r, g, b] = rgb.map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const isLight = (color) => luminance(color) > 0.4;

function contrast(a, b) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

function shade(color, amount) {
    const rgb = parse(color) || [24, 24, 24];
    return toHex(rgb.map((v) => clamp(v + amount)));
}

function mix(a, b, weight) {
    const x = parse(a) || [0, 0, 0];
    const y = parse(b) || [0, 0, 0];
    return toHex(x.map((v, i) => v + (y[i] - v) * weight));
}

function readable(color, on, min = 3.2) {
    if (contrast(color, on) >= min) return color;
    const target = isLight(on) ? '#000000' : '#ffffff';
    for (let step = 1; step <= 10; step++) {
        const next = mix(color, target, step / 10);
        if (contrast(next, on) >= min) return next;
    }
    return target;
}

module.exports = { parse, shade, mix, isLight, contrast, readable, luminance };
