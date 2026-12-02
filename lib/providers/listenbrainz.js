const { request } = require('../http');

const ROOT = 'https://api.listenbrainz.org/1';
const CAA = 'https://coverartarchive.org';
const RANGES = { all: 'all_time', '7day': 'week', '1month': 'month', '3month': 'quarter', '6month': 'half_yearly', '12month': 'year' };

const headers = () => (process.env.LISTENBRAINZ_API_KEY ? { Authorization: `Token ${process.env.LISTENBRAINZ_API_KEY}` } : {});
const profileUrl = (user) => `https://listenbrainz.org/user/${encodeURIComponent(user)}/`;
const user_ = (user) => encodeURIComponent(user);

async function get(path, params) {
    const { data } = await request(`${ROOT}${path}`, { params, headers: headers(), as: 'json', accept: [204, 404] });
    return data;
}

function covers({ caaId, caaRelease, release, group }) {
    const urls = [];
    if (caaRelease && caaId) urls.push(`${CAA}/release/${caaRelease}/${caaId}-500.jpg`);
    if (release) urls.push(`${CAA}/release/${release}/front-500`);
    if (group) urls.push(`${CAA}/release-group/${group}/front-500`);
    return urls;
}

const mbid = (meta, key) => meta?.mbid_mapping?.[key] || meta?.additional_info?.[key] || '';
const recordingUrl = (user, id) => (id ? `https://listenbrainz.org/recording/${id}/` : profileUrl(user));

function fromListen(user, listen, playing) {
    const meta = listen.track_metadata;
    return {
        title: meta.track_name,
        artist: meta.artist_name,
        url: recordingUrl(user, mbid(meta, 'recording_mbid') || meta.recording_mbid),
        image: covers({
            caaId: meta.mbid_mapping?.caa_id,
            caaRelease: meta.mbid_mapping?.caa_release_mbid,
            release: mbid(meta, 'release_mbid'),
            group: mbid(meta, 'release_group_mbid')
        }),
        playcount: null,
        playing
    };
}

function fromRecording(user, row) {
    return {
        title: row.track_name,
        artist: row.artist_name,
        url: recordingUrl(user, row.recording_mbid),
        image: covers({ caaId: row.caa_id, caaRelease: row.caa_release_mbid, release: row.release_mbid, group: row.release_group_mbid }),
        playcount: row.listen_count ?? null,
        playing: false
    };
}

async function recent(user, limit) {
    const [now, history] = await Promise.all([
        get(`/user/${user_(user)}/playing-now`),
        get(`/user/${user_(user)}/listens`, { count: limit })
    ]);

    const current = now?.payload?.listens?.find((listen) => listen.playing_now !== false);
    const past = history?.payload?.listens || [];
    const tracks = past.map((listen) => fromListen(user, listen, false));

    if (current) {
        const head = fromListen(user, current, true);
        const duplicate = tracks[0] && tracks[0].title === head.title && tracks[0].artist === head.artist;
        if (!duplicate) tracks.unshift(head);
    }
    return tracks.length ? tracks.slice(0, limit) : null;
}

async function top(user, range, limit) {
    const data = await get(`/stats/user/${user_(user)}/recordings`, { range: RANGES[range] || 'all_time', count: limit });
    const rows = data?.payload?.recordings;
    return rows?.length ? rows.slice(0, limit).map((row) => fromRecording(user, row)) : null;
}

module.exports = {
    id: 'listenbrainz',
    brand: 'LISTENBRAINZ',
    accent: '#eb743b',
    profileUrl,
    recent,
    top,
    obsession: async (user) => (await top(user, '7day', 1))?.[0] || null
};
