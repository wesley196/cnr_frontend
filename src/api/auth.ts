import { http } from './http'

export interface MeResponse {
  id: number
  email: string
  firstName: string
  lastName: string
  roleId: number
}

export const authApi = {
  async me() {
    const { ok, body, status } = await http.get(`/me`)
    if (!ok) {
      if (status === 401) throw Object.assign(new Error('unauthorized'), { code: 401 })
      throw new Error(body?.error || `HTTP ${status}`)
    }
    // backend renvoie { success, user }
    return body?.user as MeResponse
  },
  async login(payload: { email: string; password: string }) {
    const { ok, body, status } = await http.post(`/auth/login`, payload)
    if (!ok || !body?.success) {
      const msg = body?.message || body?.error || `HTTP ${status}`
      throw new Error(msg)
    }
    return body?.data?.user as Partial<MeResponse>
  },
  async logout() {
    const { ok, body, status } = await http.post(`/logout`)
    if (!ok) throw new Error(body?.error || `HTTP ${status}`)
    return true
  }
}
