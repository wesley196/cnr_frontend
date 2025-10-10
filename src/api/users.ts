import { http } from './http'

export interface RoleOption { id: number; name: string }
export interface UserRow {
  id: number
  email: string
  firstName: string
  lastName: string
  fullName?: string
  roleId?: number
  roleName?: string | null
  createdAt?: string
  created_at?: string
}

export const usersApi = {
  async list(params?: { page?: number; perPage?: number; search?: string }) {
    const q = new URLSearchParams()
    if (params?.page) q.set('page', String(params.page))
    if (params?.perPage) q.set('perPage', String(params.perPage))
    if (params?.search) q.set('search', params.search)
    const { ok, body, status } = await http.get<{ users: UserRow[]; meta: any }>(`/users${q.toString() ? `?${q}` : ''}`)
    if (!ok) throw new Error(body?.error || `HTTP ${status}`)
    return body?.data?.users as UserRow[] || []
  },

  async roles() {
    const { ok, body, status } = await http.get<{ roles: RoleOption[] }>(`/roles`)
    if (!ok) throw new Error(body?.error || `HTTP ${status}`)
    return body?.data?.roles as RoleOption[] || []
  },

  async create(payload: { firstName: string; lastName: string; email: string; password: string; roleId: number }) {
    const { ok, body, status } = await http.post(`/users`, payload)
    if (!ok || !body?.success) {
      const msg = Array.isArray(body?.errors) ? body.errors[0]?.message : (body?.error || `HTTP ${status}`)
      throw new Error(msg || 'Échec de la création')
    }
    return body?.data
  }
}
