const { LRUCache } = require('lru-cache');
const { withDeadline } = require('./http');

const store = new LRUCache({ max: 400, ttl: 6 * 60 * 60 * 1000 });
const pending = new Map();
const EMPTY_TTL = 30 * 1000;
const STALE_WAIT = 2500;

async function remember(key, { fresh, stale = 30 * 60 * 1000 }, load) {
    const entry = store.get(key);
    const age = entry ? Date.now() - entry.at : Infinity;
    const limit = entry && entry.value === null ? Math.min(fresh, EMPTY_TTL) : fresh;
    if (age < limit) return entry.value;

    let run = pending.get(key);
    if (!run) {
        run = load()
            .then((value) => {
                store.set(key, { value: value ?? null, at: Date.now() });
                return value ?? null;
            })
            .finally(() => pending.delete(key));
        pending.set(key, run);
    }

    if (!entry || entry.value === null || age >= fresh + stale) return run;

    try {
        return await withDeadline(run, STALE_WAIT, 'STALE_WAIT');
    } catch {
        return entry.value;
    }
}

module.exports = { remember };
