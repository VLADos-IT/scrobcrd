const SOURCES = ['lastfm', 'listenbrainz'];
const MODES = ['smart', 'obsession', 'top', 'recent', 'now', 'list', 'history'];
const RANGES = ['all', '7day', '1month', '3month', '6month', '12month'];
const THEMES = ['default', 'violet', 'compact', 'terminal', 'retro', 'gruvbox'];
const THEME_ALIASES = { frame: 'violet', osx: 'terminal', xorg: 'gruvbox' };

const LIMITS = {
    width: { min: 120, max: 1000, fallback: 400 },
    list: { min: 1, max: 10, fallback: 5 },
    radius: { min: 0, max: 40 }
};

const DEFAULTS = {
    source: 'lastfm',
    mode: 'smart',
    range: 'all',
    theme: 'default',
    bg: '181818'
};

const SECOND = 1000;
const MINUTE = 60 * SECOND;

module.exports = { SOURCES, MODES, RANGES, THEMES, THEME_ALIASES, LIMITS, DEFAULTS, SECOND, MINUTE };
