const { measure } = require('../text');
const { text, cover, rise } = require('./parts');
const { kebab } = require('./frames');

const ROW = 44;
const THUMB = 32;
const GREEN = '#27c93f';

const format = (value) => Number(value).toLocaleString('en-US');

function renderList(ctx, { list, label, frame, tokens, params, data }) {
    const { area } = frame;
    const w = ctx.width;
    const pad = tokens.pad > 14 ? 14 : tokens.pad;
    const head = frame.labelInBar ? 4 : 30;
    const out = [];

    if (!frame.labelInBar) {
        const value = tokens.prompt ? `~$ ${kebab(label)}` : label;
        out.push(`<g class="in"${rise(0)}>${text(ctx, { value, x: area.x + pad, y: area.y + 21, width: w - pad * 2, size: tokens.prompt ? 11 : 11, weight: 700, role: 'accent', family: tokens.prompt || tokens.pixel ? 'mono' : 'ui', spacing: tokens.prompt ? 0.4 : 1.5 })}</g>`);
    }

    const compactCols = w < 250;
    const showThumb = params.cover;
    const left = area.x + pad;
    const rankW = compactCols ? 16 : 22;
    const thumbX = left + rankW;
    const textX = showThumb ? thumbX + THUMB + 12 : thumbX + 2;
    const right = area.x + area.w - pad;

    list.tracks.forEach((track, index) => {
        const top = area.y + head + index * ROW;
        const mid = top + ROW / 2;
        const playing = track.playing && ctx.live;
        const label_ = track.playing ? 'NOW' : track.playcount ? format(track.playcount) : '';
        const reserve = compactCols ? 0 : label_ ? measure(label_, 11, { mono: tokens.pixel || tokens.prompt, bold: true }) + (track.playing ? 18 : 16) : 0;
        const textW = right - textX - reserve - 8;
        const primary = params.swap ? track.artist : track.title;
        const secondary = params.swap ? track.title : track.artist;
        const delay = rise(index + 1, 0.08);
        let side = '';

        if (!compactCols && track.playing) {
            const cx = right - measure('NOW', 11, { bold: true }) - 17;
            side = `<circle class="dot-ping" cx="${cx}" cy="${mid}" r="3.5" fill="${tokens.gradient ? '#fff' : GREEN}"/><circle class="breathe" cx="${cx}" cy="${mid}" r="3.5" fill="${tokens.gradient ? '#fff' : GREEN}"/>${text(ctx, { value: 'NOW', x: right, y: mid + 4, size: 11, weight: 700, role: tokens.gradient ? 'text' : 'sub', anchor: 'end', extra: tokens.gradient ? '' : ` fill="${GREEN}"` })}`;
        } else if (!compactCols && label_) {
            side = `${text(ctx, { value: label_, x: right - 11, y: mid + 4, size: 11, weight: 700, role: 'accent', anchor: 'end' })}<polygon points="${right - 6},${mid - 3.5} ${right},${mid} ${right - 6},${mid + 3.5}" class="f-accent"/>`;
        }

        const thumb = showThumb
            ? cover(ctx, { x: thumbX, y: mid - THUMB / 2, size: THUMB, radius: Math.min(tokens.coverRadius, 6), data: data[index], ring: false })
            : '';
        const divider = index < list.tracks.length - 1
            ? `<line x1="${left}" x2="${right}" y1="${top + ROW}" y2="${top + ROW}" class="s-line" stroke-opacity=".6"/>`
            : '';

        out.push(`<g class="in"${delay}><rect x="${area.x}" y="${top}" width="${area.w}" height="${ROW}" fill="transparent"/><text x="${left}" y="${mid + 4}" font-size="11" font-weight="700" class="mono f-sub" opacity=".75">${track.rank ?? index + 1}</text>${thumb}${text(ctx, { value: primary, x: textX, y: mid - 3, width: textW, size: 13, weight: 700, role: 'text' })}${text(ctx, { value: secondary, x: textX, y: mid + 13, width: textW, size: 12, role: 'sub' })}${side}${divider}</g>`);
    });

    return out.join('');
}

const listBodyHeight = (count, labelInBar) => (labelInBar ? 4 : 30) + count * ROW + 8;

module.exports = { renderList, listBodyHeight };
