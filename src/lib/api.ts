/** Thin client for the Flask demo API. Same-origin (/api), cookie session, CSRF token on every write. */

export type ApiUser = {
  id: number
  username: string
  email: string
  fullName: string | null
  status: 'pending' | 'active'
  planId: 'taster' | 'explorer' | 'resident' | null
}

export type DashboardChallenge = { id: number; title: string; detail: string; done: boolean }
export type DashboardCity = { slug: string; name: string; tagline: string; claimedAt?: string | null; challenges: DashboardChallenge[] }
export type Dashboard = { user: ApiUser; cities: DashboardCity[] }

export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>
  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
  /** True when there is no API to talk to at all (not running, or a static host). */
  get offline() {
    return this.code === 'offline'
  }
}

let csrfToken: string | null = null

async function fetchCsrf(): Promise<string> {
  const data = await request<{ token: string }>('GET', '/csrf')
  csrfToken = data.token
  return data.token
}

async function request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') headers['X-CSRFToken'] = csrfToken ?? (await fetchCsrf())

  let res: Response
  try {
    res = await fetch(`/api${path}`, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'offline', 'The demo server isn’t running.')
  }

  let data: any = null
  try {
    data = await res.json()
  } catch {
    // A static host answers /api with index.html, and a dead dev proxy answers with an empty 5xx.
    throw new ApiError(res.status || 0, 'offline', 'The demo server isn’t running.')
  }

  if (!res.ok) {
    if (data?.error === 'csrf' && retry) {
      csrfToken = null
      return request<T>(method, path, body, false)
    }
    // a session that has ended mid-use: tell the app so it can send the visitor back to sign in
    if (res.status === 401 && !path.startsWith('/login') && !path.startsWith('/register') && !path.startsWith('/me')) {
      window.dispatchEvent(new Event('marlowby:expired'))
    }
    throw new ApiError(res.status, data?.error ?? 'error', data?.message ?? 'Something went wrong.', data?.fields)
  }
  // signing in starts a fresh session, so the server sends a fresh token with it
  if (data && typeof data.csrf === 'string') csrfToken = data.csrf
  return data as T
}

export const api = {
  me: () => request<{ user: ApiUser | null }>('GET', '/me'),
  register: (b: { username: string; email: string; password: string }) => request<{ user: ApiUser }>('POST', '/register', b),
  login: (b: { identifier: string; password: string; remember: boolean }) => request<{ user: ApiUser }>('POST', '/login', b),
  logout: () => request<{ user: null }>('POST', '/logout', {}),
  checkout: (b: unknown) => request<{ user: ApiUser; message: string }>('POST', '/checkout', b),
  dashboard: () => request<Dashboard>('GET', '/dashboard'),
  claim: (code: string) => request<Dashboard>('POST', '/claims', { code }),
  setProgress: (id: number, done: boolean) => request<Dashboard>('PUT', `/progress/${id}`, { done }),
}
