const { esc, measure, fit } = require('../text');

function makeContext({ width, uid, anim, live, ui, mono }) {
    let counter = 0;
    return {
        width, uid, anim, live, ui, mono,
        defs: [],
        css: [],
        id: (name) => `${uid}${name}${counter++}`
    };
}

function text(ctx, { value, x, y, width, size, weight = 400, role = 'text', family = 'ui', anchor, spacing = 0, extra = '' }) {
    const mono = family === 'mono';
    const bold = weight >= 600;
    const options = { mono, bold, spacing };
    const attrs = `x="${x}" y="${y}" font-size="${size}" font-weight="${weight}"${spacing ? ` letter-spacing="${spacing}"` : ''}${anchor ? ` text-anchor="${anchor}"` : ''}${extra}`;
    const natural = measure(value, size, options);

    if (!width || natural <= width) {
        return `<text ${attrs} class="${family} f-${role}">${esc(value)}</text>`;
    }

    const clipped = `<text ${attrs} class="${family} f-${role}">${esc(fit(value, width, size, options))}</text>`;
    if (!ctx.anim) return clipped;

    const distance = Math.ceil(natural - width + 12);
    const seconds = Math.max(5, distance / 16 + 3.5).toFixed(1);
    const name = ctx.id('m');
    const fade = ctx.id('g');
    const fraction = Math.max(0.5, 1 - 14 / width).toFixed(3);

    ctx.css.push(`@keyframes ${name}{0%,22%{transform:translateX(0)}78%,100%{transform:translateX(-${distance}px)}}.${name}{animation:${name} ${seconds}s ease-in-out infinite alternate}`);
    ctx.defs.push(
        `<linearGradient id="${fade}"><stop offset="0" stop-color="#fff"/><stop offset="${fraction}" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>`,
        `<mask id="${name}k" maskUnits="userSpaceOnUse" x="${x}" y="${y - size * 1.1}" width="${width}" height="${size * 1.7}"><rect x="${x}" y="${y - size * 1.1}" width="${width}" height="${size * 1.7}" fill="url(#${fade})"/></mask>`
    );

    const moving = `<g class="mv" mask="url(#${name}k)"><text ${attrs} class="${family} f-${role} ${name}">${esc(value)}</text></g>`;
    return `${moving}${clipped.replace('class="', 'class="st ')}`;
}

function note(x, y, size) {
    const scale = size / 24;
    return `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" class="s-sub" stroke-width="${(1.7 / scale).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" opacity=".7"><path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></g>`;
}

function cover(ctx, { x, y, size, radius, data, ring }) {
    const clip = ctx.id('c');
    ctx.defs.push(`<clipPath id="${clip}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}"/></clipPath>`);
    const art = data
        ? `<g clip-path="url(#${clip})"><image x="${x}" y="${y}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice" href="${data}" xlink:href="${data}"/></g>`
        : `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${radius}" class="f-panel"/>${note(x + size * 0.3, y + size * 0.3, size * 0.4)}`;
    const edge = `<rect x="${x + 0.5}" y="${y + 0.5}" width="${size - 1}" height="${size - 1}" rx="${Math.max(0, radius - 0.5)}" fill="none" class="s-line" stroke-opacity=".7"/>`;
    const glow = ring
        ? `<rect class="ping s-accent" x="${x - 1}" y="${y - 1}" width="${size + 2}" height="${size + 2}" rx="${radius + 1}" fill="none" stroke-width="2"/>`
        : '';
    return `${art}${edge}${glow}`;
}

const BAR_SHAPE = [0.5, 0.9, 0.62, 1, 0.42, 0.78, 0.55, 0.95, 0.35, 0.7, 0.85, 0.48];

function bars(ctx, { x, y, w, h, width = 3, gap = 2, radius = 1.5, steps = false, limit = 64 }) {
    const count = Math.min(limit, Math.max(3, Math.floor((w + gap) / (width + gap))));
    const rects = [];
    for (let i = 0; i < count; i++) {
        const height = Math.max(3, Math.round(h * BAR_SHAPE[(i * 5) % BAR_SHAPE.length]));
        rects.push(`<rect class="eq e${i % 6} f-accent" x="${x + i * (width + gap)}" y="${y + h - height}" width="${width}" height="${height}" rx="${radius}"/>`);
    }
    return `<g class="${steps ? 'steps' : ''}"${ctx.live ? '' : ' opacity=".5"'}>${rects.join('')}</g>`;
}

function sweep(ctx, { x, y, w, h, path, period, pace, strokeWidth = 2 }) {
    const clip = ctx.id('v');
    let d = `M ${-period} 0`;
    for (let at = -period; at < w + period; at += period) d += path;
    ctx.defs.push(`<clipPath id="${clip}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`);
    return `<g clip-path="url(#${clip})"${ctx.live ? '' : ' opacity=".5"'}><g transform="translate(${x} ${y + h / 2})"><path class="${pace} s-accent" d="${d}" fill="none" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}

function visual(ctx, kind, box) {
    switch (kind) {
        case 'wave':
            return sweep(ctx, { ...box, path: ' q 5 -6 10 0 t 10 0', period: 20, pace: 'sweep' });
        case 'zigzag':
            return sweep(ctx, { ...box, path: ' l 8 -5 l 8 5 l 8 -5 l 8 5', period: 32, pace: 'sweep-zig', strokeWidth: 1.6 });
        case 'blocks':
            return bars(ctx, { ...box, width: 6, gap: 2, radius: 0, steps: true });
        default:
            return bars(ctx, { ...box, limit: kind === 'bars' ? 64 : 12 });
    }
}

const rise = (index, base = 0.04) => ` style="animation-delay:${(base + index * 0.07).toFixed(2)}s"`;

module.exports = { makeContext, text, cover, visual, bars, rise };
