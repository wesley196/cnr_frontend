import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { refugeesApi } from '../api/refugees'

export function useRefugeesList() {
  return useQuery({
    queryKey: ['refugees'],
    queryFn: refugeesApi.list,
  })
}

export function useRefugeesCount() {
  return useQuery({
    queryKey: ['refugees', 'count'],
    queryFn: refugeesApi.count,
    staleTime: 60_000,
  })
}

export function useAllowedRefugeeFields() {
  return useQuery({
    queryKey: ['refugees', 'fields'],
    queryFn: refugeesApi.fields,
    staleTime: 5 * 60_000,
  })
}

export function useRefugeesByItem(dataId: number | undefined) {
  return useQuery({
    queryKey: ['refugees', 'byItem', dataId],
    queryFn: () => refugeesApi.listByItem(dataId as number),
    enabled: typeof dataId === 'number',
  })
}

export function useCreateRefugee() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: refugeesApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['refugees'] })
      qc.invalidateQueries({ queryKey: ['refugees', 'count'] })
    }
  })
}
