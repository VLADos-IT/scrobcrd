const { SOURCES, MODES, RANGES, THEMES, THEME_ALIASES, LIMITS, DEFAULTS } = require('./config');

const text = (value) => (typeof value === 'string' ? value : undefined);
const oneOf = (value, allowed, fallback) => (allowed.includes(text(value)) ? value : fallback);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const toInt = (value) => parseInt(text(value), 10);

function hex(value) {
    const raw = text(value);
    if (raw === undefined) return null;
    const clean = raw.replace(/^#/, '');
    return /^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(clean) ? clean.toLowerCase() : null;
}

function flag(value, fallback) {
    const raw = text(value);
    if (raw === undefined) return fallback;
    if (['0', 'false', 'off', 'no'].includes(raw.toLowerCase())) return false;
    if (['1', 'true', 'on', 'yes'].includes(raw.toLowerCase())) return true;
    return fallback;
}

function parseParams(query = {}) {
    const rawBg = text(query.bg);
    const clear = rawBg === 'none' || rawBg === 'transparent';
    const accent = hex(query.accent);
    const radius = toInt(query.radius);
    const width = toInt(query.width);
    const limit = toInt(query.limit);

    return {
        user: text(query.user)?.trim(),
        source: oneOf(text(query.source)?.toLowerCase(), SOURCES, DEFAULTS.source),
        mode: oneOf(query.mode, MODES, DEFAULTS.mode),
        range: oneOf(query.range, RANGES, DEFAULTS.range),
        theme: oneOf(THEME_ALIASES[text(query.theme)] || query.theme, THEMES, DEFAULTS.theme),
        width: clamp(width || LIMITS.width.fallback, LIMITS.width.min, LIMITS.width.max),
        limit: clamp(limit || LIMITS.list.fallback, LIMITS.list.min, LIMITS.list.max),
        bg: clear ? 'transparent' : hex(rawBg) || null,
        accent: accent ? `#${accent}` : null,
        radius: Number.isFinite(radius) ? clamp(radius, LIMITS.radius.min, LIMITS.radius.max) : null,
        cover: flag(query.cover, true),
        swap: flag(query.swap, false),
        anim: flag(query.anim, true)
    };
}

function isAllowedUser(user, range, env = process.env) {
    if (range === 'all' || !env.WHITELIST_USERS) return true;
    const allowed = env.WHITELIST_USERS.split(',').map((name) => name.trim().toLowerCase());
    return allowed.includes(user.toLowerCase());
}

const isValidUsername = (user) => typeof user === 'string' && /^[\w.-]{1,64}$/.test(user);

module.exports = { parseParams, isAllowedUser, isValidUsername };
