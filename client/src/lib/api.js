import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30_000,
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
});

export function errorMessage(err, fallback = 'Something went wrong') {
  if (axios.isCancel(err)) return 'Request cancelled';
  if (err?.code === 'ECONNABORTED') return 'The server took too long to respond';
  if (!err?.response) return "Can't reach the server. Check your connection.";
  return err.response.data?.message || fallback;
}

export const errorCode = (err) => err?.response?.data?.code;

export function fieldErrors(err) {
  const details = err?.response?.data?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.filter((d) => d.field).map((d) => [d.field, d.message]));
}

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

// Access tokens live 15 minutes. When one expires, refresh once and replay
// the request. Concurrent 401s share a single refresh call, since a second
// refresh with the same (already rotated) token would look like token theft.
let refreshing = null;
const refreshOnce = () => {
  refreshing ??= api.post('/auth/refresh').finally(() => {
    refreshing = null;
  });
  return refreshing;
};

const NO_RETRY = ['/auth/refresh', '/auth/login', '/auth/register', '/auth/logout', '/auth/reset-password'];

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const { config, response } = err;
    const url = config?.url || '';
    if (response?.status !== 401 || !config || config._retried || NO_RETRY.some((p) => url.startsWith(p))) {
      return Promise.reject(err);
    }
    try {
      await refreshOnce();
    } catch {
      if (!url.startsWith('/auth/me')) onUnauthorized?.();
      return Promise.reject(err);
    }
    return api({ ...config, _retried: true });
  },
);

export const fileUrl = (providerId, fileId) => `/files/${providerId}/${fileId}`;
