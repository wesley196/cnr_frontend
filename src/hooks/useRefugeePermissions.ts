import { useEffect, useState, useCallback } from 'react'

interface CurrentUser { id:number; roleId:number; firstName:string; lastName:string; email:string }

interface RefugeePermissionsHook {
  currentUser: CurrentUser | null;
  allowedFields: string[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  baseUrl: string;
}

export function useRefugeePermissions(): RefugeePermissionsHook {
  const baseUrl = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333'
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [allowedFields, setAllowedFields] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Fetch user
      const uRes = await fetch(`${baseUrl}/me`, { credentials:'include' })
      if (uRes.ok) {
        const uj = await uRes.json().catch(()=> ({}))
        if (uj?.user) setCurrentUser(uj.user)
      }
      // Fetch allowed fields only if user exists
      if (currentUser || uResOkButNoUser(uRes)) {
        const fRes = await fetch(`${baseUrl}/refugees/fields`, { credentials:'include' })
        if (fRes.ok) {
          const fj = await fRes.json().catch(()=> ({}))
            setAllowedFields(Array.isArray(fj?.data?.fields) ? fj.data.fields : [])
        } else {
          setAllowedFields([])
        }
      }
    } catch (e:any) {
      setError(e.message || 'Erreur permissions')
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseUrl])

  function uResOkButNoUser(_r: Response){ return true }

  useEffect(() => { fetchAll() }, [fetchAll])

  return { currentUser, allowedFields, loading, error, refresh: fetchAll, baseUrl }
}

export default useRefugeePermissions
