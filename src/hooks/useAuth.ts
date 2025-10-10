import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { authApi, type MeResponse } from '../api/auth'

export function useMe() {
  return useQuery<MeResponse | null>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        return await authApi.me()
      } catch (e: any) {
        if (e?.code === 401) return null
        throw e
      }
    },
    // on peut vouloir rafraîchir parfois; ici, pas de revalidation agressive
    staleTime: 2 * 60_000,
  })
}

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auth', 'me'] })
    }
  })
}

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auth', 'me'] })
    }
  })
}
