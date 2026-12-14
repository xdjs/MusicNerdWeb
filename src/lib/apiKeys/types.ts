/** One of the user's live API keys (`GET /api/keys`); the key itself is never listed. */
export type ApiKey = { id: string; name: string; createdAt: string };

/** A key just made (`POST /api/keys`): the key, shown once, and its record. */
export type CreatedApiKey = { key: string; apiKey: ApiKey };

/** The TanStack Query key for the user's API keys. */
export const API_KEYS_QUERY_KEY = ['apiKeys'];

/** The longest name a key may have. */
export const API_KEY_NAME_MAX = 100;
