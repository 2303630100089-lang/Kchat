import axios from 'axios'
import useAuthStore from '@/store/useAuthStore'
import { saveOffline, loadOffline } from '@/lib/offlineStorage'

const DEFAULT_API_URL = 'http://localhost:5050/api'
const resolvedBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_API_URL

const api = axios.create({
  baseURL: resolvedBaseUrl,
  timeout: 8000,
})

// ── In-memory hot cache (30-second deduplication) ──────────────────────────
const memCache = new Map<string, { data: any; timestamp: number }>();
const MEM_STALE_TIME = 60_000; // 60 seconds — faster page loads, fewer network requests

// ── Persistent offline cache TTL ─────────────────────────────────────────────
const OFFLINE_TTL = 24 * 60 * 60 * 1000; // 24 hours
const LOCAL_BACKEND_COOLDOWN = 30_000

// ── Paths that should never be served from cache (real-time / write-sensitive)
const NO_CACHE_PATTERNS = ['/notifications', '/chats', '/social/feed'];
let localBackendUnavailableUntil = 0

const isCacheable = (url: string) =>
  !NO_CACHE_PATTERNS.some(p => url.includes(p));

const isLocalApi = () =>
  typeof window !== 'undefined' &&
  resolvedBaseUrl.includes('localhost:5050')

export const isLocalBackendUnavailable = (error: any) =>
  isLocalApi() && (
    !error?.status ||
    error?.status === 0 ||
    error?.status === 502 ||
    error?.status === 503 ||
    error?.status === 504 ||
    error?.code === 'ERR_NETWORK' ||
    error?.code === 'ECONNREFUSED' ||
    /network error/i.test(error?.message || '')
  )

const markLocalBackendUnavailable = () => {
  localBackendUnavailableUntil = Date.now() + LOCAL_BACKEND_COOLDOWN
}

const shouldSkipLocalRequest = () =>
  isLocalApi() && localBackendUnavailableUntil > Date.now()

const buildOfflineFallback = (url: string) => {
  if (url.includes('/notifications/')) return []
  if (/\/super-comm\/profile\/[^/?]+$/.test(url)) {
    const userId = url.split('/super-comm/profile/')[1]?.split('?')[0] || 'unknown'
    return {
      userId,
      username: userId,
      uniqueId: userId,
      bio: 'Profile data is temporarily unavailable in local mode.',
      avatar: '',
      followersCount: 0,
      followingCount: 0,
      isPublic: true,
      localFallback: true,
    }
  }
  if (url.includes('/super-comm/profile/') && url.includes('/followers')) return []
  if (url.includes('/super-comm/profile/') && url.includes('/following')) return []
  if (url.includes('/super-comm/profile/') && url.includes('/friends')) return []
  if (url.includes('/super-comm/profile/') && url.includes('/suggestions')) return []
  if (url.includes('/super-comm/group/user/')) return []
  if (url.includes('/super-comm/channel/user/')) return []
  if (url.includes('/super-comm/profile/search')) return []
  if (/\/users\/profile\/[^/]+$/.test(url)) {
    const userId = url.split('/users/profile/')[1]?.split('?')[0] || 'unknown'
    return { data: { userId, name: userId, avatar: '', isOnline: false } }
  }
  if (url.includes('/users/profile/list')) return { data: [] }
  if (url.includes('/chats/messages/')) return []
  if (url.includes('/chats')) return []
  return null
}

const buildLocalOfflineError = () => {
  const error = new Error('Local backend is unavailable')
  ;(error as any).status = 503
  ;(error as any).code = 'ERR_LOCAL_BACKEND_OFFLINE'
  return error
}

// ── Request interceptor — attach JWT ──────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token
    config.headers = config.headers ?? {}
    config.headers['X-Requested-With'] = 'XMLHttpRequest'
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── Response interceptor — normalize errors + auto-logout ────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Normalize error shape across different backend services
    const errPayload = error.response?.data;
    const errorMessage = errPayload?.error || errPayload?.message || error.message || 'An unknown error occurred';
    
    // Automatically logout if unauthorized or invalid token
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        const { logout } = useAuthStore.getState();
        const lastAuthError = sessionStorage.getItem('last_auth_error');
        const now = Date.now();
        if (!lastAuthError || now - parseInt(lastAuthError) > 10000) {
          sessionStorage.setItem('last_auth_error', now.toString());
          logout();
          window.location.replace('/login');
        }
      }
    }

    const normalizedError = new Error(errorMessage);
    (normalizedError as any).status = error.response?.status;
    (normalizedError as any).payload = errPayload;
    (normalizedError as any).code = error.code;
    
    return Promise.reject(normalizedError);
  }
)

// ── GET wrapper: mem-cache → network → IndexedDB offline fallback ─────────────
const originalGet = api.get.bind(api);
api.get = async (url: string, config?: any) => {
  const cacheKey = 'api:' + url + (config?.params ? JSON.stringify(config.params) : '');

  // 1. Skip cache entirely for real-time/write-sensitive endpoints
  if (!isCacheable(url)) {
    if (shouldSkipLocalRequest()) {
      const fallback = buildOfflineFallback(url)
      if (fallback !== null) {
        return { data: fallback, status: 200, statusText: 'OK (fallback)', headers: {}, config: config || {}, offlineFallback: true } as any;
      }
      throw buildLocalOfflineError()
    }

    try {
      return await originalGet(url, config);
    } catch (err: any) {
      const fallback = buildOfflineFallback(url)
      const isNetworkError = isLocalBackendUnavailable(err)

      if (isNetworkError && isLocalApi() && fallback !== null) {
        markLocalBackendUnavailable()
        return { data: fallback, status: 200, statusText: 'OK (fallback)', headers: {}, config: config || {}, offlineFallback: true } as any;
      }

      throw err
    }
  }

  // 2. Return from hot in-memory cache if still fresh (dedup rapid calls)
  const mem = memCache.get(cacheKey);
  if (mem && Date.now() - mem.timestamp < MEM_STALE_TIME) {
    return { data: mem.data, status: 200, statusText: 'OK', headers: {}, config: config || {}, cached: true } as any;
  }

  if (shouldSkipLocalRequest()) {
    const cached = await loadOffline<any>(cacheKey);
    if (cached) {
      return { data: cached, status: 200, statusText: 'OK (offline)', headers: {}, config: config || {} } as any;
    }

    const fallback = buildOfflineFallback(url)
    if (fallback !== null) {
      return { data: fallback, status: 200, statusText: 'OK (fallback)', headers: {}, config: config || {}, offlineFallback: true } as any;
    }
  }

  try {
    // 3. Network request
    const response = await originalGet(url, config);
    // Store in both caches on success
    memCache.set(cacheKey, { data: response.data, timestamp: Date.now() });
    saveOffline(cacheKey, response.data, OFFLINE_TTL).catch(() => null);
    return response;
  } catch (err: any) {
    // 4. Offline fallback — serve IndexedDB data if network unavailable
    const isNetworkError = isLocalBackendUnavailable(err) ||
      (typeof navigator !== 'undefined' && !navigator.onLine);
    if (isNetworkError) {
      if (isLocalApi()) markLocalBackendUnavailable()
      const cached = await loadOffline<any>(cacheKey);
      if (cached) {
        // Return as a synthetic successful response
        return { data: cached, status: 200, statusText: 'OK (offline)', headers: {}, config: config || {} } as any;
      }

      const fallback = buildOfflineFallback(url)
      if (isLocalApi() && fallback !== null) {
        return { data: fallback, status: 200, statusText: 'OK (fallback)', headers: {}, config: config || {}, offlineFallback: true } as any;
      }
    }
    throw err;
  }
};

const wrapMutation =
  (method: 'post' | 'put' | 'patch' | 'delete') =>
  async (url: string, ...args: any[]) => {
    const originalMethod = (axios.Axios.prototype as any)[method].bind(api)

    if (shouldSkipLocalRequest()) {
      throw buildLocalOfflineError()
    }

    try {
      return await originalMethod(url, ...args)
    } catch (err: any) {
      if (isLocalBackendUnavailable(err)) {
        markLocalBackendUnavailable()
        if (isLocalApi() && method === 'post' && (url === '/chats' || url.startsWith('/chats'))) {
          const body = args?.[0] || {}
          const now = new Date().toISOString()
          return {
            data: {
              _id: `local-chat-${Date.now()}`,
              users: [
                { userId: body?.userId || 'local-user' },
                { userId: body?.targetUserId || 'local-target' }
              ],
              latestMessage: { content: '' },
              createdAt: now,
              updatedAt: now,
              localFallback: true,
            },
            status: 200,
            statusText: 'OK (fallback)',
            headers: {},
            config: {},
          } as any
        }
      }
      throw err
    }
  }

api.post = wrapMutation('post') as typeof api.post
api.put = wrapMutation('put') as typeof api.put
api.patch = wrapMutation('patch') as typeof api.patch
api.delete = wrapMutation('delete') as typeof api.delete

// ── Expose cache invalidation so mutations can bust stale data ────────────────
export const invalidateApiCache = (urlPattern?: string) => {
  if (!urlPattern) {
    memCache.clear();
    return;
  }
  for (const key of memCache.keys()) {
    if (key.includes(urlPattern)) memCache.delete(key);
  }
};

export default api
