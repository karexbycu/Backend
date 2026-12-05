import { ApiError } from './api';
import { readSession } from './session';
export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const session = readSession();
  if (!session?.accessToken) throw new ApiError('กรุณาเข้าสู่ระบบผ่าน LINE ก่อน', 401);
  const response = await fetch(`/api/v1${path}`, { method: options.method ?? 'GET', headers: { authorization: `Bearer ${session.accessToken}`, ...(options.body === undefined ? {} : { 'content-type': 'application/json' }) }, body: options.body === undefined ? undefined : JSON.stringify(options.body) });
  const payload = await response.json();
  if (!response.ok) throw new ApiError(payload.message ?? 'Request failed', response.status);
  return payload.data as T;
}
