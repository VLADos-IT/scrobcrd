const { measure } = require('../text');
const { text, cover, visual, rise } = require('./parts');
const { build, kebab } = require('./frames');

const KIND_LABEL = { now: 'NOW PLAYING', recent: 'RECENT TRACK', obsession: 'OBSESSION', top: 'TOP TRACK' };
const KIND_SHORT = { now: 'NOW', recent: 'REC', obsession: 'OBS', top: 'TOP' };

function labelFor(kind, brand, width) {
    if (kind === 'now') return width < 205 ? 'NOW' : 'NOW PLAYING';
    if (width < 175) return KIND_SHORT[kind];
    if (width < 300) return KIND_LABEL[kind];
    return `${brand} ${KIND_LABEL[kind]}`;
}

const ROW = { title: { size: 16, base: 15, height: 21 }, artist: { size: 13, base: 12, height: 17 } };

function layoutRows(rows) {
    let top = 0;
    return rows.map((row) => {
        const placed = { ...row, top };
        top += row.height + (row.gap ?? 3);
        return placed;
    });
}

function renderCard(ctx, { track, label, frame, tokens, params, data }) {
    const { area } = frame;
    const w = ctx.width;
    const tiny = w < 150;
    const narrow = w < 220;
    const pad = tokens.pad;
    const playing = track.kind === 'now';
    const showCover = params.cover || tiny;
    const side = Math.min(tokens.cover, area.h - pad * 2, tiny ? w - 24 : Math.floor(w * 0.42));
    const art = Math.max(36, side);
    const artY = area.y + (area.h - art) / 2;
    const artX = tiny ? (w - art) / 2 : area.x + pad;

    const art_ = showCover
        ? `<g class="in"${rise(0)}>${cover(ctx, { x: artX, y: artY, size: art, radius: Math.min(tokens.coverRadius, art / 2), data, ring: playing && ctx.live })}</g>`
        : '';
    if (tiny) return art_;

    const left = showCover ? artX + art + (narrow ? 10 : 14) : area.x + pad;
    const reserve = tokens.inline && !narrow ? 34 : 0;
    const textW = area.x + area.w - pad - left - reserve;

    const primary = params.swap ? track.artist : track.title;
    const secondary = params.swap ? track.title : track.artist;

    const rows = [];
    if (!frame.labelInBar) rows.push({ id: 'label', height: 13, gap: 5 });
    if (!narrow) {
        rows.push({ id: 'title', ...ROW.title }, { id: 'artist', ...ROW.artist, gap: 9 });
    }
    if (!tokens.inline) rows.push({ id: 'visual', height: narrow ? 16 : 14, gap: 0 });

    const placed = layoutRows(rows);
    const total = placed.length ? placed[placed.length - 1].top + placed[placed.length - 1].height : 0;
    const origin = area.y + (area.h - total) / 2;
    const out = [art_];

    placed.forEach((row, index) => {
        const y = origin + row.top;
        const delay = rise(index + 1);
        if (row.id === 'label') {
            const prompt = tokens.prompt ? `~$ ${kebab(label)}` : label;
            out.push(`<g class="in"${delay}>${text(ctx, { value: prompt, x: left, y: y + 10, width: textW, size: tokens.prompt ? 11 : 10, weight: 700, role: 'accent', family: tokens.prompt || tokens.pixel ? 'mono' : 'ui', spacing: tokens.prompt ? 0.4 : 1.4 })}</g>`);
        } else if (row.id === 'title') {
            out.push(`<g class="in"${delay}>${text(ctx, { value: primary, x: left, y: y + row.base, width: textW, size: row.size, weight: 700, role: 'text' })}</g>`);
        } else if (row.id === 'artist') {
            out.push(`<g class="in"${delay}>${text(ctx, { value: secondary, x: left, y: y + row.base, width: textW, size: row.size, role: 'sub' })}</g>`);
        } else {
            out.push(`<g class="in"${delay}>${visual(ctx, tokens.visual, { x: left, y, w: textW, h: row.height })}</g>`);
        }
    });

    if (tokens.inline && !narrow) {
        const boxH = 22;
        out.push(`<g class="in"${rise(placed.length + 1)}>${visual(ctx, 'bars', { x: w - pad - 26, y: area.y + (area.h - boxH) / 2, w: 26, h: boxH, width: 3, gap: 2.5 })}</g>`);
    }

    if (tokens.prompt && playing && ctx.live && !narrow) {
        const first = placed.find((row) => row.id === 'label');
        const prompt = `~$ ${kebab(label)}`;
        const reach = measure(prompt, 11, { mono: true, bold: true, spacing: 0.4 });
        if (first && reach + 12 < textW) out.push(`<rect class="f-accent blink" x="${left + reach + 3}" y="${origin + first.top + 1}" width="7" height="12"/>`);
    }

    return out.join('');
}

module.exports = { renderCard, labelFor };
