import { http } from './http'

export interface Refugee {
  id: number
  // ajoute d'autres champs utiles si nécessaire
}

export const refugeesApi = {
  async list() {
    const { ok, body, status } = await http.get(`/refugees`)
    if (!ok) throw new Error(body?.error || `HTTP ${status}`)
    return body?.data || body // backend semble renvoyer { success, data } pour d’autres routes
  },
  async create(payload: any) {
    const { ok, body, status } = await http.post(`/refugees`, payload)
    if (!ok || !body?.success) {
      const msg = Array.isArray(body?.errors) ? body.errors[0]?.message : (body?.error || `HTTP ${status}`)
      throw new Error(msg || 'Échec de la création')
    }
    return body?.data
  },
  async count() {
    const { ok, body, status } = await http.get(`/refugees/count`)
    if (!ok) throw new Error(body?.error || `HTTP ${status}`)
    return body?.data || body
  },
  async fields() {
    const { ok, body, status } = await http.get(`/refugees/fields`)
    if (!ok) throw new Error(body?.error || `HTTP ${status}`)
    return body?.data || body
  },
  async listByItem(dataId: number) {
    const { ok, body, status } = await http.get(`/refugee/${dataId}`)
    if (!ok) throw new Error(body?.error || `HTTP ${status}`)
    return body?.data || body
  },
}
