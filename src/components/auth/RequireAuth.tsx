import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

interface MeResponse {
  success: boolean
  user?: { id: number; email: string; firstName?: string; lastName?: string }
}

export default function RequireAuth({ children }: { children: JSX.Element }) {
  const [loading, setLoading] = useState(true)
  const [ok, setOk] = useState(false)
  const navigate = useNavigate()
  const API_BASE = (import.meta as any).env?.VITE_API_URL ?? 'http://localhost:3333'

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const res = await fetch(`${API_BASE}/me`, {
          headers: { Accept: 'application/json' },
          credentials: 'include',
        })
        if (res.status === 401) {
          if (!cancelled) navigate('/TailAdmin/signin', { replace: true })
          return
        }
        if (!res.ok) {
          if (!cancelled) navigate('/TailAdmin/signin', { replace: true })
          return
        }
        const json = (await res.json()) as MeResponse
        if (json.success) {
          if (!cancelled) {
            setOk(true)
          }
        } else if (!cancelled) {
          navigate('/TailAdmin/signin', { replace: true })
        }
      } catch {
        if (!cancelled) navigate('/TailAdmin/signin', { replace: true })
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [API_BASE, navigate])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600 dark:text-gray-300">
        Vérification de la session...
      </div>
    )
  }

  if (!ok) return null
  return children
}
