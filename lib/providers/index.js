const providers = {
    lastfm: require('./lastfm'),
    listenbrainz: require('./listenbrainz')
};

const getProvider = (source) => providers[source] || providers.lastfm;

module.exports = { getProvider };
