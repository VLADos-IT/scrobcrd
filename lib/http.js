const USER_AGENT = 'Mozilla/5.0 (compatible; scrobcrd/2.0; +https://github.com/VLADos-IT/scrobcrd)';
const RETRY_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);

class HttpError extends Error {
    constructor(status, url) {
        super(`HTTP ${status}`);
        this.name = 'HttpError';
        this.status = status;
        this.url = url;
    }
}

function buildUrl(url, params) {
    if (!params) return url;
    const target = new URL(url);
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) target.searchParams.set(key, value);
    }
    return target.href;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function once(url, { headers, timeout }) {
    const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-US,en;q=0.9', ...headers },
        signal: AbortSignal.timeout(timeout),
        redirect: 'follow'
    });
    return { response, status: response.status };
}

async function request(url, { params, headers, timeout = 4000, retries = 1, as = 'text', accept = [] } = {}) {
    const target = buildUrl(url, params);

    for (let attempt = 0; ; attempt++) {
        try {
            const { response, status } = await once(target, { headers, timeout });
            if (!response.ok && !accept.includes(status)) {
                if (attempt < retries && RETRY_STATUSES.has(status)) {
                    await pause(250 * 2 ** attempt + Math.random() * 120);
                    continue;
                }
                throw new HttpError(status, target);
            }
            if (!response.ok || status === 204) return { status, data: null, headers: response.headers };
            const data = as === 'json' ? await response.json()
                : as === 'buffer' ? Buffer.from(await response.arrayBuffer())
                : await response.text();
            return { status, data, headers: response.headers };
        } catch (error) {
            if (error instanceof HttpError || attempt >= retries) throw error;
            await pause(250 * 2 ** attempt + Math.random() * 120);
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
