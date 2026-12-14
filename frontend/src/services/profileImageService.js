import apiClient from './apiClient';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const PROFILE_IMAGE_EVENT = 'zorevi:profile-image-updated';
const PROFILE_IMAGE_STORAGE_KEY = 'zorevi-profile-image-update';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Maps userId -> versioned URL string ("/api/profile/image/{id}?v=...") or null (confirmed no uploaded image)
const versionCache = new Map();
const pendingVersionCallbacks = new Map();
let batchTimer = null;

function isUuid(value) {
  return UUID_PATTERN.test(String(value || '').trim());
}

function toAbsoluteOrApiUrl(path) {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  if (API_BASE_URL !== '/api' && path.startsWith('/api/')) {
    return `${API_BASE_URL}${path.slice(4)}`;
  }
  return path;
}

function notifyProfileImageUpdate(userId, versionUrl, broadcast = true) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(PROFILE_IMAGE_EVENT, {
    detail: { userId: String(userId), versionUrl: versionUrl ?? undefined, broadcast },
  }));
}

function applyProfileImageUpdate(userId, versionUrl, broadcast = true) {
  const key = String(userId || '').trim();
  if (!key) return;
  if (versionUrl === undefined) {
    versionCache.delete(key);
  } else {
    versionCache.set(key, versionUrl ? toAbsoluteOrApiUrl(versionUrl) : null);
  }
  notifyProfileImageUpdate(key, versionUrl, broadcast);
}

if (typeof window !== 'undefined') {
  if ('BroadcastChannel' in window) {
    const channel = new BroadcastChannel('zorevi-profile-images');
    channel.addEventListener('message', (message) => {
      if (message.data?.userId) {
        applyProfileImageUpdate(message.data.userId, message.data.versionUrl, false);
      }
    });
    window.addEventListener(PROFILE_IMAGE_EVENT, (event) => {
      if (event.detail?.broadcast !== false && event.detail?.userId) {
        channel.postMessage({
          userId: event.detail.userId,
          versionUrl: event.detail.versionUrl,
        });
      }
    });
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== PROFILE_IMAGE_STORAGE_KEY || !event.newValue) return;
    try {
      const update = JSON.parse(event.newValue);
      if (update.userId) {
        applyProfileImageUpdate(update.userId, update.versionUrl, false);
      }
    } catch (error) {
      console.error('Could not read the profile image update notification.', error);
    }
  });
}

async function flushVersionBatch() {
  batchTimer = null;
  const entries = Array.from(pendingVersionCallbacks.entries());
  pendingVersionCallbacks.clear();
  if (!entries.length) return;

  const ids = entries.map(([id]) => id);
  const chunks = [];
  for (let i = 0; i < ids.length; i += 150) {
    chunks.push(ids.slice(i, i + 150));
  }

  try {
    const combined = {};
    await Promise.all(chunks.map(async (chunk) => {
      const query = chunk.map((id) => `userIds=${encodeURIComponent(id)}`).join('&');
      const response = await fetch(`${API_BASE_URL}/profile/image/versions?${query}`, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`Could not resolve profile image versions (${response.status}).`);
      }
      const data = await response.json();
      if (data && typeof data === 'object') {
        Object.assign(combined, data);
      }
    }));

    entries.forEach(([id, callbacks]) => {
      const resolved = combined[id] ? toAbsoluteOrApiUrl(combined[id]) : null;
      versionCache.set(id, resolved);
      callbacks.forEach((resolve) => resolve(resolved ? { url: resolved } : null));
    });
  } catch (error) {
    entries.forEach(([, callbacks]) => {
      callbacks.forEach((resolve, idx) => {
        if (idx === 0) resolve({ error });
        else resolve({ error });
      });
    });
  }
}

export function seedProfileImageUrl(userId, candidateUrl) {
  const key = String(userId || '').trim();
  if (!key || !isUuid(key)) return;
  if (typeof candidateUrl === 'string' && candidateUrl.includes(`/profile/image/${key}`)) {
    versionCache.set(key, toAbsoluteOrApiUrl(candidateUrl));
  }
}

export async function getProfileImage(userId, { forceRefresh = false } = {}) {
  if (!userId) return null;
  const key = String(userId).trim();
  if (!isUuid(key)) return null;

  if (!forceRefresh && versionCache.has(key)) {
    const cached = versionCache.get(key);
    return cached ? { url: cached } : null;
  }

  return new Promise((resolve, reject) => {
    const existing = pendingVersionCallbacks.get(key) || [];
    existing.push((result) => {
      if (result && result.error) reject(result.error);
      else resolve(result);
    });
    pendingVersionCallbacks.set(key, existing);

    if (!batchTimer) {
      batchTimer = window.setTimeout(flushVersionBatch, 12);
    }
  });
}

export async function uploadProfileImage(file, targetUserId = null, { method = 'POST', currentUserId = null } = {}) {
  const form = new FormData();
  form.append('file', file);
  const query = targetUserId ? `?userId=${encodeURIComponent(targetUserId)}` : '';
  const response = method === 'PUT'
    ? await apiClient.putForm(`/profile/image${query}`, form)
    : await apiClient.postForm(`/profile/image${query}`, form);

  const resolvedUserId = targetUserId || extractUserIdFromHeaders(response?.headers) || currentUserId;
  const versionUrl = buildVersionUrlFromResponse(resolvedUserId, response?.headers);
  if (resolvedUserId) {
    publishProfileImageUpdate(resolvedUserId, versionUrl);
  }
  return { versionUrl };
}

export async function deleteProfileImage(targetUserId = null, currentUserId = null) {
  const query = targetUserId ? `?userId=${encodeURIComponent(targetUserId)}` : '';
  await apiClient.delete(`/profile/image${query}`);
  const resolvedUserId = targetUserId || currentUserId;
  if (resolvedUserId) {
    publishProfileImageUpdate(resolvedUserId, null);
  }
}

function extractUserIdFromHeaders(headers) {
  const headerUrl = headers?.get?.('x-profile-image-url') || '';
  const match = headerUrl.match(/\/profile\/image\/([^?]+)/);
  return match ? match[1] : null;
}

function buildVersionUrlFromResponse(userId, headers) {
  const headerUrl = headers?.get?.('x-profile-image-url');
  if (headerUrl) return toAbsoluteOrApiUrl(headerUrl);
  const version = headers?.get?.('x-profile-image-version') || String(Date.now());
  return userId ? toAbsoluteOrApiUrl(`/api/profile/image/${encodeURIComponent(userId)}?v=${encodeURIComponent(version)}`) : undefined;
}

export function publishProfileImageUpdate(userId, versionUrl = undefined) {
  if (!userId || typeof window === 'undefined') return;
  const key = String(userId).trim();
  const normalizedUrl = versionUrl === undefined
    ? `/api/profile/image/${encodeURIComponent(key)}?v=${Date.now()}`
    : (versionUrl === null ? null : toAbsoluteOrApiUrl(versionUrl));
  applyProfileImageUpdate(key, normalizedUrl, true);
  try {
    window.localStorage.setItem(PROFILE_IMAGE_STORAGE_KEY, JSON.stringify({
      userId: key,
      versionUrl: normalizedUrl,
      version: Date.now(),
    }));
  } catch (error) {
    console.error('Could not persist the profile image update notification.', error);
  }
}

export function subscribeToProfileImageUpdates(userId, listener) {
  const key = String(userId || '').trim();
  const handler = (event) => {
    if (String(event.detail?.userId) === key) {
      listener(event.detail?.versionUrl);
    }
  };
  window.addEventListener(PROFILE_IMAGE_EVENT, handler);
  return () => window.removeEventListener(PROFILE_IMAGE_EVENT, handler);
}

export function getProfileImageEventName() {
  return PROFILE_IMAGE_EVENT;
}
