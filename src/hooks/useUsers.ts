import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { usersApi, type RoleOption } from '../api/users'

export function useUsersList(params?: { page?: number; perPage?: number; search?: string }) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: () => usersApi.list(params),
  })
}

export function useRoles() {
  return useQuery<RoleOption[]>({
    queryKey: ['roles'],
    queryFn: usersApi.roles,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: usersApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
    }
  })
}
