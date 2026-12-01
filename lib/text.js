const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g;
const ESCAPES = { '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' };

function esc(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(CONTROL, '').replace(/[<>&'"]/g, (char) => ESCAPES[char]);
}

const isWide = (code) =>
    (code >= 0x1100 && code <= 0x115f)
    || (code >= 0x2e80 && code <= 0xa4cf)
    || (code >= 0xac00 && code <= 0xd7a3)
    || (code >= 0xf900 && code <= 0xfaff)
    || (code >= 0xfe30 && code <= 0xfe6f)
    || (code >= 0xff00 && code <= 0xff60)
    || (code >= 0xffe0 && code <= 0xffe6)
    || (code >= 0x1f300 && code <= 0x1faff)
    || (code >= 0x20000 && code <= 0x3fffd);

const NARROW = new Set([...'iljtfI.,:;\'|!()[]` ']);
const WIDE = new Set([...'mwMW@%']);

function glyph(char, mono) {
    const code = char.codePointAt(0);
    if (isWide(code)) return 1;
    if (mono) return 0.6;
    if (char === ' ') return 0.28;
    if (NARROW.has(char)) return 0.28;
    if (WIDE.has(char)) return 0.86;
    if (/\p{Lu}/u.test(char)) return 0.66;
    if (/\d/.test(char)) return 0.58;
    return 0.57;
}

function measure(text, size, { mono = false, bold = false, spacing = 0 } = {}) {
    let units = 0;
    let count = 0;
    for (const char of String(text ?? '')) {
        units += glyph(char, mono);
        count++;
    }
    return units * size * (bold ? 1.08 : 1) + count * spacing;
}

function fit(text, max, size, options) {
    const value = String(text ?? '');
    if (measure(value, size, options) <= max) return value;
    const chars = [...value];
    while (chars.length > 1 && measure(chars.join('') + '…', size, options) > max) chars.pop();
    return chars.join('').trimEnd() + '…';
}

function hash(text) {
    let h = 2166136261;
    for (const char of String(text)) {
        h ^= char.codePointAt(0);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
}

module.exports = { esc, measure, fit, hash };
