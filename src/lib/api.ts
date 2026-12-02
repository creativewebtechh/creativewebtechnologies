export type UserRole = 'admin' | 'student';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  email_verified: boolean;
}

export interface SessionResponse {
  csrf_token: string;
  user: AuthUser | null;
}

export interface ApiFieldErrors {
  [field: string]: string;
}

export interface AuthResponse {
  message: string;
  csrf_token: string;
  user: AuthUser;
  verification_email_sent?: boolean;
  dev_verification_token?: string;
}

export interface VerificationResponse {
  message: string;
  csrf_token: string;
  user: AuthUser;
}

export interface ResendVerificationResponse {
  message: string;
  verification_email_sent: boolean;
  dev_verification_token?: string;
}

export interface ApiCourse {
  id: number;
  slug: string;
  title: string;
  description: string;
  objectives: string[];
  skills: string[];
  level: string;
  duration_label: string;
  price_ngn: number | null;
}

export interface Enrollment {
  enrollment_id: number;
  course_id: number;
  title: string;
  slug: string;
  level: string;
  duration_label: string;
  skills: string[];
  price_ngn: number | null;
  tx_ref: string | null;
  amount_paid: number;
  payment_status: 'paid' | 'pending';
  enrollment_status: string;
  created_at: string;
}

const configuredBase = import.meta.env.VITE_API_BASE_URL;
const API_BASE =
  typeof configuredBase === 'string' && configuredBase.trim() !== ''
    ? configuredBase.trim().replace(/\/$/, '')
    : '/api';

export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseUser(value: unknown): AuthUser | null {
  if (!isRecord(value)) {
    return null;
  }
  if (value.role !== 'admin' && value.role !== 'student') {
    return null;
  }
  return {
    id: Number(value.id) || 0,
    name: typeof value.name === 'string' ? value.name : '',
    email: typeof value.email === 'string' ? value.email : '',
    role: value.role,
    email_verified: value.email_verified === true || value.role === 'admin',
  };
}

function parseErrors(value: unknown): ApiFieldErrors | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const errors: ApiFieldErrors = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string' && item !== '') {
      errors[key] = item;
    }
  }
  return Object.keys(errors).length > 0 ? errors : undefined;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errors?: ApiFieldErrors;

  constructor(message: string, status: number, errors?: ApiFieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (text === '') {
    return {} as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError('The server returned an invalid response.', response.status);
  }
}

let cachedSession: SessionResponse | null = null;
let sessionPromise: Promise<SessionResponse> | null = null;

export function setSessionData(data: { csrf_token?: unknown; user?: unknown }): void {
  const csrfToken = typeof data.csrf_token === 'string' ? data.csrf_token : cachedSession?.csrf_token ?? '';
  if (csrfToken === '') {
    return;
  }
  const nextUser =
    data.user === undefined ? cachedSession?.user ?? null : parseUser(data.user);
  cachedSession = { csrf_token: csrfToken, user: nextUser };
}

export function clearSessionData(): void {
  cachedSession = null;
}

async function loadSession(): Promise<SessionResponse> {
  const response = await fetch(`${API_BASE}/session`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  const payload = await readJson<UnknownRecord>(response);
  if (!response.ok) {
    throw new ApiError(
      typeof payload.message === 'string' ? payload.message : 'Unable to start a secure session.',
      response.status,
      parseErrors(payload.errors)
    );
  }
  const csrfToken = typeof payload.csrf_token === 'string' ? payload.csrf_token : '';
  if (csrfToken === '') {
    throw new ApiError('The server did not provide a security token.', 500);
  }
  cachedSession = { csrf_token: csrfToken, user: parseUser(payload.user) };
  return cachedSession;
}

export async function fetchSession(force = false): Promise<SessionResponse> {
  if (!force && cachedSession !== null) {
    return cachedSession;
  }
  if (!force && sessionPromise !== null) {
    return sessionPromise;
  }
  sessionPromise = loadSession().finally(() => {
    sessionPromise = null;
  });
  return sessionPromise;
}

export async function ensureCsrf(): Promise<string> {
  if (cachedSession?.csrf_token) {
    return cachedSession.csrf_token;
  }
  return (await fetchSession()).csrf_token;
}

export async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const mutating = method !== 'GET' && method !== 'HEAD';
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');

  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (mutating) {
    headers.set('X-CSRF-Token', await ensureCsrf());
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    method,
    headers,
    credentials: 'include',
  });
  const payload = await readJson<UnknownRecord>(response);

  if (!response.ok) {
    if (response.status === 403 && retry && mutating) {
      clearSessionData();
      await fetchSession(true);
      return request<T>(path, init, false);
    }
    throw new ApiError(
      typeof payload.message === 'string' ? payload.message : 'The request could not be completed.',
      response.status,
      parseErrors(payload.errors)
    );
  }

  if (mutating && typeof payload.csrf_token === 'string') {
    setSessionData(payload);
  }
  return payload as T;
}

function jsonBody(body: unknown): RequestInit {
  return {
    method: 'POST',
    body: JSON.stringify(body),
  };
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) => request<T>(path, jsonBody(body)),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
