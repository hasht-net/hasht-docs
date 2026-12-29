// Where the API reference comes from: the live server's spec by default, so
// the docs match what's deployed. Set HASHT_OPENAPI to a URL or file path to
// build against another copy, such as an unreleased one.
export const specSource = process.env.HASHT_OPENAPI || 'https://chat.hasht.net/api/openapi.json';
