// Http client wrapper: centralise base URL, credentials, headers, and error handling

export type ApiResponse<T> = { success: true; data: T } | { success: false; error?: string; code?: string; errors?: any }

function getBaseUrl() {
  const base = (import.meta as any).env?.VITE_API_URL
  return base.replace(/\/$/, '')
}

async function parseJsonSafe(res: Response) {
  try {
    return await res.json()
  } catch (_) {
    return null
  }
}

type HttpEvents = {
  onUnauthorized?: () => void
}

export class HttpClient {
  private baseUrl = getBaseUrl()
  private events: HttpEvents = {}

  on(event: keyof HttpEvents, handler: NonNullable<HttpEvents[typeof event]>) {
    this.events[event] = handler
  }

  async request<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; body: any; data?: T }>
  {
    const res = await fetch(`${this.baseUrl}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
      ...init,
    })
    const body = await parseJsonSafe(res)
    if (res.status === 401 && this.events.onUnauthorized) {
      try { this.events.onUnauthorized() } catch {}
    }
    return { ok: res.ok, status: res.status, body }
  }

  async get<T>(path: string) { return this.request<T>(path, { method: 'GET' }) }
  async post<T>(path: string, body?: any) { return this.request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }) }
  async patch<T>(path: string, body?: any) { return this.request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }) }
  async del<T>(path: string) { return this.request<T>(path, { method: 'DELETE' }) }
}

export const http = new HttpClient()
