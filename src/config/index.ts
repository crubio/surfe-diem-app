export const API_URL = import.meta.env.VITE_API_BASE_URL;

/** Full URL for an API_ROUTES path, for fetch calls (axios joins its baseURL itself); tolerates a trailing slash on the base. */
export const apiUrl = (path: string, base: string = API_URL ?? '') => `${base.replace(/\/+$/, '')}${path}`;
export const MAINTENANCE_MODE = import.meta.env.VITE_MAINTENANCE_MODE;
export const MAPBOX_API_KEY = import.meta.env.VITE_MAPBOX_API_KEY;
