const { remember } = require('./cache');
const { MINUTE } = require('./config');

const TTL = {
    recent: { fresh: MINUTE, stale: 30 * MINUTE },
    top: { fresh: 5 * MINUTE, stale: 60 * MINUTE },
    obsession: { fresh: 5 * MINUTE, stale: 60 * MINUTE }
};

const key = (provider, user, ...parts) => [provider.id, user.toLowerCase(), ...parts].join(':');

const recent = (provider, user, limit) =>
    remember(key(provider, user, 'recent', limit), TTL.recent, () => provider.recent(user, limit));

const top = (provider, user, range, limit) =>
    remember(key(provider, user, 'top', range, limit), TTL.top, () => provider.top(user, range, limit));

const obsession = (provider, user) =>
    remember(key(provider, user, 'obsession'), TTL.obsession, () => provider.obsession(user));

const card = (track, kind) => (track ? { type: 'card', track: { ...track, kind } } : null);

async function single(provider, { user, mode, range }) {
    switch (mode) {
        case 'now': {
            const [head] = (await recent(provider, user, 1)) || [];
            return head?.playing ? card(head, 'now') : null;
        }
        case 'recent': {
            const [head] = (await recent(provider, user, 1)) || [];
            return card(head, head?.playing ? 'now' : 'recent');
        }
        case 'obsession':
            return card(await obsession(provider, user), 'obsession');
        case 'top': {
            const [head] = (await top(provider, user, range, 1)) || [];
            return card(head, 'top');
        }
        default: {
            const found = await obsession(provider, user);
            if (found) return card(found, 'obsession');
            const [head] = (await top(provider, user, 'all', 1)) || [];
            return card(head, 'top');
        }
    }
}

async function resolve(provider, params) {
    if (params.mode === 'list') {
        const tracks = await top(provider, params.user, params.range, params.limit);
        return tracks && { type: 'list', kind: 'top', tracks };
    }
    if (params.mode === 'history') {
        const tracks = await recent(provider, params.user, params.limit);
        return tracks && { type: 'list', kind: 'recent', tracks };
    }
    return single(provider, params);
}

const emptyMessage = {
    now: 'Not playing',
    obsession: 'No obsession set',
    recent: 'No recent listens',
    top: 'No top tracks found',
    list: 'No tracks found',
    history: 'No recent listens found'
};


module.exports = { resolve, emptyMessage };
