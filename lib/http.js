const axios = require('axios');

const USER_AGENT = 'Mozilla/5.0 (compatible; scrobcrd/1.0; +https://github.com/VLADos-IT/lastfm-github-profile)';
const RETRY_STATUSES = new Set([403, 406, 408, 429, 500, 502, 503, 504]);

const client = axios.create({
    timeout: 4000,
    headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
    }
});

class HttpError extends Error {
    constructor(status, url) {
        super(`HTTP ${status}`);
        this.name = 'HttpError';
        this.status = status;
        this.url = url;
    }
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const backoff = (attempt) => 300 * 2 ** attempt + Math.floor(Math.random() * 150);
const RESPONSE_TYPES = { json: 'json', buffer: 'arraybuffer', text: 'text' };

function unpack(response, as, url) {
    if (as === 'buffer') return Buffer.from(response.data);
    if (as === 'json' && (response.data === null || typeof response.data !== 'object')) {
        throw new HttpError(502, url);
    }
    return response.data;
}

async function request(url, { params, headers, timeout = 4000, retries = 1, as = 'text', accept = [] } = {}) {
    for (let attempt = 0; ; attempt++) {
        let response;
        try {
            response = await client.get(url, {
                params,
                headers,
                timeout,
                responseType: RESPONSE_TYPES[as],
                transformResponse: as === 'text' ? [(body) => body] : undefined,
                validateStatus: () => true
            });
        } catch (error) {
            if (attempt >= retries) throw error;
            await pause(backoff(attempt));
            continue;
        }

        const { status } = response;
        const ok = status >= 200 && status < 300;
        const reader = { get: (name) => response.headers[String(name).toLowerCase()] ?? null };

        if (!ok && !accept.includes(status)) {
            if (attempt < retries && RETRY_STATUSES.has(status)) {
                await pause(backoff(attempt));
                continue;
            }
            throw new HttpError(status, url);
        }
        if (!ok || status === 204) return { status, data: null, headers: reader };

        try {
            return { status, data: unpack(response, as, url), headers: reader };
        } catch (error) {
            if (attempt < retries) {
                await pause(backoff(attempt));
                continue;
            }
            throw error;
        }
    }
}

function withDeadline(promise, ms, reason = 'DEADLINE_EXCEEDED') {
    let timer;
    const limit = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(reason)), ms);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

module.exports = { request, withDeadline, HttpError };
