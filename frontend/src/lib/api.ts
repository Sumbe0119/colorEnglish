import axios from 'axios';

const TOKEN_KEY = 'ce_access_token';

// Browser → Next.js /api rewrite (stable in dev). SSR → backend URL directly.
const API_BASE =
  typeof window !== 'undefined'
    ? '/api'
    : `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080'}/api`;

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

function readStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  const fromLocal = localStorage.getItem(TOKEN_KEY);
  if (fromLocal) return fromLocal;
  // Хуучин sessionStorage → localStorage шилжүүлэлт
  const fromSession = sessionStorage.getItem(TOKEN_KEY);
  if (fromSession) {
    localStorage.setItem(TOKEN_KEY, fromSession);
    sessionStorage.removeItem(TOKEN_KEY);
    return fromSession;
  }
  return null;
}

let accessToken: string | null = readStoredToken();

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }
}

export function getAccessToken() {
  return accessToken;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

/**
 * Зочин (нэвтрээгүй) ч үзэж болох хэсгүүд — session дууссан үед /login руу шидэхгүй, зочноор үргэлжилнэ.
 * Layout-ууд: app/{rule,reading,listening,leaderboard,sentence-builder,type-rush,draw-guess,tug-of-war,mbti}.
 */
const GUEST_BROWSABLE_PREFIXES = [
  '/rule',
  '/reading',
  '/listening',
  '/leaderboard',
  '/sentence-builder',
  '/type-rush',
  '/draw-guess',
  '/tug-of-war',
  '/mbti',
];

function isGuestBrowsable(path: string) {
  return GUEST_BROWSABLE_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}

let isRefreshing = false;
let lastActiveLimitToastAt = 0;
let pendingQueue: Array<{ resolve: (v: unknown) => void; reject: (e: unknown) => void }> = [];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url: string = original?.url ?? '';

    // Бүртгэл өөр төхөөрөмж дээр зэрэг ашиглагдаж байна — refresh хийх шаардлагагүй, хэрэглэгчид мэдэгдэнэ
    if (error.response?.status === 409 && error.response?.data?.code === 'SESSION_ACTIVE_LIMIT') {
      const message: string = error.response.data.message;
      if (typeof window !== 'undefined' && Date.now() - lastActiveLimitToastAt > 10_000) {
        lastActiveLimitToastAt = Date.now();
        import('@/store/toast-store').then(({ toast }) => toast.error(message)).catch(() => undefined);
      }
      return Promise.reject(error);
    }

    if (
      url.includes('/auth/refresh') ||
      url.includes('/auth/login') ||
      url.includes('/auth/google') ||
      url.includes('/auth/register') ||
      url.includes('/auth/verify-email') ||
      url.includes('/auth/resend-verification') ||
      url.includes('/auth/forgot-password') ||
      url.includes('/auth/reset-password')
    ) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: () => resolve(api(original)),
            // Refresh амжилтгүй — зочноор үзэх хэсэгт token-гүйгээр нэг удаа дахин илгээнэ
            reject: (e) => {
              if (typeof window !== 'undefined' && isGuestBrowsable(window.location.pathname) && !original._guestRetry) {
                original._guestRetry = true;
                if (original.headers) delete original.headers.Authorization;
                resolve(api(original));
              } else {
                reject(e);
              }
            },
          });
        });
      }

      isRefreshing = true;
      try {
        const { data } = await api.post('/auth/refresh');
        setAccessToken(data.accessToken);
        pendingQueue.forEach(({ resolve }) => resolve(undefined));
        pendingQueue = [];
        return api(original);
      } catch (refreshError) {
        setAccessToken(null);
        pendingQueue.forEach(({ reject }) => reject(refreshError));
        pendingQueue = [];
        if (typeof window !== 'undefined') {
          const path = window.location.pathname;
          // Зочноор үзэх боломжтой хэсгүүд: хүсэлтийг token-гүйгээр (зочноор) нэг удаа дахин илгээнэ —
          // backend-ийн @OptionalAuth endpoint-ууд Authorization header байхгүй үед зочны өгөгдөл буцаана.
          if (isGuestBrowsable(path)) {
            if (!original._guestRetry) {
              original._guestRetry = true;
              if (original.headers) delete original.headers.Authorization;
              return api(original);
            }
            return Promise.reject(refreshError);
          }
          // Нэвтрээгүй хэрэглэгчид нээлттэй хуудсууд (onboarding-ийн судалгааг бүртгүүлэхээс өмнө бөглөнө)
          if (
            !path.startsWith('/login') &&
            !path.startsWith('/forgot-password') &&
            !path.startsWith('/onboarding') &&
            !path.startsWith('/register') &&
            !path.startsWith('/verify-email') &&
            !path.startsWith('/placement-test') &&
            !path.startsWith('/teacher-cv') &&
            path !== '/'
          ) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  },
);
