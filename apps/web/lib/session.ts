export type AppSession = { accessToken: string; refreshToken: string; user: { id: string; primaryRole: string | null; roles: string[]; permissions: string[] } };
const KEY = 'line-oa-session';
export function saveSession(data: AppSession) { if (typeof window !== 'undefined') window.sessionStorage.setItem(KEY, JSON.stringify(data)); }
export function readSession(): AppSession | null { if (typeof window === 'undefined') return null; try { const raw = window.sessionStorage.getItem(KEY); return raw ? JSON.parse(raw) as AppSession : null; } catch { return null; } }
export function clearSession() { if (typeof window !== 'undefined') window.sessionStorage.removeItem(KEY); }
