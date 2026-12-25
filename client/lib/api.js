'use client';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// Short-lived JWT from Better Auth (/api/auth/token), cached until shortly before expiry.
let cached = { token: null, exp: 0 };
let inflight = null;

function decodeExp(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return (payload.exp || 0) * 1000;
  } catch {
    return 0;
  }
}

export async function getToken(force = false) {
  if (!force && cached.token && cached.exp - Date.now() > 60_000) return cached.token;
  if (!inflight) {
    inflight = fetch('/api/auth/token', { credentials: 'include' })
      .then(async (r) => {
        if (!r.ok) return null;
        const { token } = await r.json();
        cached = { token, exp: decodeExp(token) };
        return token;
      })
      .finally(() => (inflight = null));
  }
  return inflight;
}

export function clearToken() {
  cached = { token: null, exp: 0 };
}

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/** Calls the Express API with `Authorization: Bearer <jwt>`. */
export async function api(path, { method = 'GET', body, auth = true, isForm = false, retry = true } = {}) {
  const headers = {};
  if (auth) {
    const token = await getToken();
    if (!token) {
      throw new ApiError(401, 'Please sign in to continue');
    }
    headers.Authorization = `Bearer ${token}`;
  }
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 401 && auth && retry) {
    await getToken(true);
    return api(path, { method, body, auth, isForm, retry: false });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message || `Request failed (${res.status})`, data.errors);
  return data;
}

const MAX = 2 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImage(file) {
  if (!file) return 'No file selected';
  if (!TYPES.includes(file.type)) return 'Only JPG, PNG or WEBP images are allowed';
  if (file.size > MAX) return 'Image must be 2 MB or smaller';
  return null;
}

export async function uploadImage(file, folder = 'misc') {
  const err = validateImage(file);
  if (err) throw new ApiError(400, err);
  const fd = new FormData();
  fd.append('folder', folder);
  fd.append('image', file);
  const { url } = await api('/api/upload', { method: 'POST', body: fd, isForm: true });
  return url;
}
