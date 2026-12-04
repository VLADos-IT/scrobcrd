const { esc, hash } = require('../text');
const { palette, colorCss } = require('./theme');
const { MOTION } = require('./motion');
const { makeContext } = require('./parts');
const { build } = require('./frames');
const { renderCard, labelFor } = require('./card');
const { renderList, listBodyHeight } = require('./list');
const { errorCard } = require('./error');

const safeLink = (url) => (url && /^https?:\/\//i.test(url) ? esc(url) : '');

function assemble(ctx, { schemes, tokens, width, height, label, summary, frame, content, profile, link, params }) {
    const motion = params.anim ? MOTION : '';
    const live = ctx.live ? ' class="live"' : '';
    const style = `.ui{font-family:${tokens.ui}}.mono{font-family:${tokens.mono}}${colorCss(schemes)}${motion}${ctx.css.join('')}`;

    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${live} role="img" aria-label="${esc(`${label}: ${summary}`)}"><title>${esc(`${label}: ${summary}`)}</title><defs>${ctx.defs.join('')}</defs><style>${style}</style><a xlink:href="${profile}" target="_blank">${frame.back}</a>${frame.front}<a xlink:href="${link || profile}" target="_blank">${content}</a></svg>`;
}

function setup(params, provider, key, live) {
    const resolved = palette(params.theme, params, provider.accent);
    const { tokens, schemes, gradient } = resolved;
    const ctx = makeContext({ width: params.width, uid: `s${hash(key)}`, anim: params.anim, live: live && params.anim, ui: tokens.ui, mono: tokens.mono });
    const radius = tokens.pixel ? 0 : params.radius ?? tokens.radius;
    return { ctx, tokens, schemes, shades: gradient, radius };
}

function renderTrack(track, data, params, provider) {
    const { ctx, tokens, schemes, shades, radius } = setup(params, provider, `${track.title}${track.artist}${params.theme}${params.width}`, track.kind === 'now');
    const label = labelFor(track.kind, provider.brand, params.width);
    const tiny = params.width < 150;
    const frame = build(tiny ? 'default' : params.theme, ctx, {
        w: params.width, bodyH: tiny ? 120 : tokens.bodyH, radius, label, brand: provider.brand, tokens, live: ctx.live, shades
    });
    const content = renderCard(ctx, { track, label, frame, tokens, params, data });
    const summary = `${track.title} — ${track.artist}`;

    return assemble(ctx, { schemes, tokens, width: params.width, height: frame.h, label, summary, frame, content, profile: safeLink(provider.profileUrl(params.user)), link: safeLink(track.url), params });
}

function renderTracks(list, data, params, provider) {
    const live = list.tracks.some((track) => track.playing);
    const { ctx, tokens, schemes, shades, radius } = setup(params, provider, `${list.kind}${list.tracks[0]?.title}${params.theme}${params.width}${params.limit}`, live);
    const label = list.kind === 'recent' ? 'RECENT TRACKS' : 'TOP TRACKS';
    const labelInBar = Boolean(tokens.labelInBar);
    const frame = build(params.theme, ctx, {
        w: params.width, bodyH: listBodyHeight(list.tracks.length, labelInBar) + (tokens.pixel ? 4 : 0), radius, label, brand: provider.brand, tokens, live: false, shades
    });
    const content = renderList(ctx, { list, label, frame, tokens, params, data });

    return assemble(ctx, { schemes, tokens, width: params.width, height: frame.h, label, summary: `${list.tracks.length} tracks`, frame, content, profile: safeLink(provider.profileUrl(params.user)), link: '', params });
}

module.exports = { renderTrack, renderTracks, errorCard };
