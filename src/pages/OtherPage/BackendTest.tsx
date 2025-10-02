import React, { useEffect, useState } from 'react'

type HelloResponse = { message: string }

export default function BackendTest() {
  const [data, setData] = useState<HelloResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  const API_BASE = (import.meta as any).env?.VITE_API_URL ?? 'http://localhost:3333'

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true)
        const res = await fetch(`${API_BASE}/hello`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        })
        if (!res.ok) {
          const text = await res.text()
          throw new Error(`HTTP ${res.status}: ${text}`)
        }
        const json = (await res.json()) as HelloResponse
        setData(json)
      } catch (e: any) {
        setError(e?.message ?? String(e))
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [API_BASE])

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Test connexion backend</h1>
      <p className="text-sm text-gray-600">GET {API_BASE}/hello</p>
      {loading && <p>Chargement…</p>}
      {error && <p className="text-red-600">Erreur: {error}</p>}
      {data && (
        <pre className="mt-3 rounded bg-gray-100 p-3">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  )
}
