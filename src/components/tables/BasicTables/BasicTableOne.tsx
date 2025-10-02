import React, { useEffect, useState, useCallback } from "react";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "../../ui/table";
import Badge from "../../ui/badge/Badge";
import { useModal } from '../../../hooks/useModal';
import { Modal } from '../../ui/modal';
import Button from '../../ui/button/Button';
import Label from '../../form/Label';
import Input from '../../form/input/InputField';

interface Refugee {
  id: number;
  householdFullName: string | null;
  sex: string | null;
  age: number | null;
  address: string | null;
  householdStatus: string | null;
  householdSize: string | null;
  humanitarianStatus: string | null;
}
interface CurrentUser { id:number; roleId:number; firstName:string; lastName:string; email:string }

export default function BasicTableOne() {
  const [data, setData] = useState<Refugee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isOpen: isCreateOpen, openModal: openCreate, closeModal: closeCreate } = useModal(false)
  const { isOpen: isImportOpen, openModal: openImport, closeModal: closeImport } = useModal(false)
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createSuccess, setCreateSuccess] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)
  const [updateError, setUpdateError] = useState<string | null>(null)
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null)
  const [editingRefugee, setEditingRefugee] = useState<Refugee | null>(null)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)
  const [allowedFields, setAllowedFields] = useState<string[] | null>(null)
  const defaultFields = ['householdFullName','sex','age','address','householdStatus','householdSize','humanitarianStatus']
  const visibleFields = allowedFields && allowedFields.length > 0 ? allowedFields : defaultFields

  // Pagination & recherche
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(25)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [meta, setMeta] = useState<any>(null)
  useEffect(()=>{ const t = setTimeout(()=> setDebouncedSearch(search), 450); return ()=> clearTimeout(t) }, [search])

  const fetchRefugees = useCallback(async (opts?: { resetPage?: boolean }) => {
    let newPage = page
    if(opts?.resetPage) newPage = 1
    try {
      setLoading(true); setError(null)
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const params = new URLSearchParams()
      params.set('page', String(newPage))
      params.set('perPage', String(perPage))
      if(debouncedSearch.trim()) params.set('search', debouncedSearch.trim())
      const res = await fetch(`${base}/refugees?${params.toString()}`, { credentials:'include' })
      const json = await res.json().catch(()=> ({}))
      if(!res.ok || !json?.success) throw new Error(json?.error || `HTTP ${res.status}`)
      setData(json.data || [])
      setMeta(json.meta || null)
      setPage(json?.meta?.currentPage || newPage)
    } catch(e:any){ setError(e.message || 'Erreur chargement') } finally { setLoading(false) }
  }, [page, perPage, debouncedSearch])

  useEffect(()=> { fetchRefugees({ resetPage:true }) }, [debouncedSearch, perPage, fetchRefugees])
  useEffect(()=> { fetchRefugees() }, [page, fetchRefugees])

  // Chargement user initial
  useEffect(()=>{ loadUser(); }, [])

  const canPrev = meta && page > 1
  const canNext = meta && page < meta.lastPage
  function changePerPage(v:number){ setPerPage(v); setPage(1) }

  function handleFieldChange(name:string, value:any){ setFormValues(v => ({ ...v, [name]: value })) }
  function openEdit(r: Refugee){
    setEditingRefugee(r)
    const prefill: Record<string, any> = {}
    for(const f of visibleFields){ prefill[f] = (r as any)[f] ?? '' }
    setFormValues(prefill)
  }
  function closeEdit(){ setEditingRefugee(null); setFormValues({}); setUpdateError(null); setUpdateSuccess(null) }

  async function handleUpdate(e:React.FormEvent){
    e.preventDefault(); if(!editingRefugee) return;
    setUpdateError(null); setUpdateSuccess(null)
    try {
      setUpdating(true)
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const payload: Record<string, any> = {}
      for(const f of visibleFields){ if(formValues[f] !== undefined) payload[f] = formValues[f] }
      const res = await fetch(`${base}/refugees/${editingRefugee.id}`, { method:'PATCH', credentials:'include', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
      const json = await res.json().catch(()=> ({}))
      if(!res.ok || !json?.success) throw new Error(json?.error || 'Échec mise à jour')
      setUpdateSuccess('Mis à jour')
      fetchRefugees()
      setTimeout(()=> { closeEdit() }, 600)
    } catch(err:any){ setUpdateError(err.message) } finally { setUpdating(false) }
  }

  async function loadUser(){
    try {
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const r = await fetch(`${base}/me`, { credentials: 'include' })
      if(!r.ok) return; const j = await r.json(); if (j?.user) setCurrentUser(j.user)
    } catch {}
  }

  useEffect(() => {
    if(!currentUser) return; let aborted = false;
    async function fetchFields(){
      try {
        const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
        const res = await fetch(`${base}/refugees/fields`, { credentials:'include' })
        if(!res.ok) return; const j = await res.json(); if(!aborted){ setAllowedFields(j?.data?.fields || []); }
      } catch {}
    }
    fetchFields(); return () => { aborted = true }
  }, [currentUser])

  async function handleCreate(e:React.FormEvent){
    e.preventDefault(); setCreateError(null); setCreateSuccess(null)
    if(!formValues.householdFullName){ setCreateError('Nom ménage requis'); return }
    try {
      setCreating(true)
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const payload: Record<string, any> = {}
      for(const f of visibleFields){ if(formValues[f] !== undefined) payload[f] = formValues[f] }
      const res = await fetch(`${base}/refugees`, { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
      const json = await res.json()
      if(!res.ok || !json?.success) throw new Error(json?.error || 'Échec création')
      setCreateSuccess('Créé avec succès')
      setFormValues({})
      fetchRefugees({ resetPage:true })
      setTimeout(()=>{ closeCreate(); setCreateSuccess(null); }, 700)
    } catch(err:any){ setCreateError(err.message) } finally { setCreating(false) }
  }

  async function handleImport(e:React.FormEvent){
    e.preventDefault(); setImportResult(null); if(!csvFile) return
    try {
      setImporting(true)
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const fd = new FormData(); fd.append('file', csvFile)
      const res = await fetch(`${base}/refugees/import`, { method:'POST', credentials:'include', body: fd })
      const json = await res.json(); if(!res.ok) throw new Error(json?.error || 'Import échoué')
      setImportResult(json); fetchRefugees()
    } catch(err:any){ setImportResult({ error: err.message }) } finally { setImporting(false) }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900/40 backdrop-blur-sm shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 border-b border-gray-100/80 dark:border-white/10 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="font-semibold text-gray-800 dark:text-white text-sm tracking-tight">Réfugiés</h3>
            {meta && (
              <Badge size="sm" color="light">{meta.total} total</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <input
                value={search}
                onChange={(e)=> setSearch(e.target.value)}
                placeholder="Rechercher nom, adresse, statut..."
                className="peer h-10 w-72 rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-xs text-gray-700 placeholder-gray-400 shadow-inner focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200 dark:placeholder-gray-500"
              />
              <svg className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 peer-focus:text-primary-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
              <span className="hidden sm:inline">Page</span>
              <span className="font-medium text-gray-700 dark:text-gray-200">{meta?.currentPage || page}</span>
              <span className="opacity-50">/</span>
              <span>{meta?.lastPage || '—'}</span>
              <div className="flex items-center gap-1 ml-2">
                <button aria-label="Page précédente" disabled={!canPrev} onClick={()=> canPrev && setPage(p=> p-1)} className="rounded-md border border-gray-200 bg-white p-1 text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-30 dark:border-white/10 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
                <button aria-label="Page suivante" disabled={!canNext} onClick={()=> canNext && setPage(p=> p+1)} className="rounded-md border border-gray-200 bg-white p-1 text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-30 dark:border-white/10 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
              </div>
              <select value={perPage} onChange={(e)=> changePerPage(Number(e.target.value))} className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-600 focus:border-primary-500 focus:ring-primary-500/30 dark:border-white/10 dark:bg-gray-800 dark:text-gray-300">
                {[10,25,50,100].map(n=> <option key={n} value={n}>{n}/p</option>)}
              </select>
            </div>
            {loading && <span className="text-[11px] text-gray-500 animate-pulse">Chargement…</span>}
            {!loading && error && <span className="text-[11px] text-error-500 font-medium">{error}</span>}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={openImport} className="!h-9">Importer CSV</Button>
          <Button variant="primary" size="sm" onClick={openCreate} className="!h-9">Ajouter</Button>
        </div>
      </div>

      {/* Table wrapper */}
      <div className="relative">
        <div className="max-w-full overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700">
          <div className="min-w-[1000px]">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur border-b border-gray-100 dark:bg-gray-800/80 dark:border-white/10">
                <TableRow className="divide-x divide-transparent">
                  <TableCell isHeader className="px-4 py-3 w-12 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">#</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Nom ménage</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Sexe</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Âge</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Adresse</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Statut foyer</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Taille foyer</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Humanitaire</TableCell>
                  <TableCell isHeader className="px-5 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Actions</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-100 dark:divide-white/5">
                {(!loading && !error && data.length === 0) && (
                  <TableRow>
                    <td colSpan={9} className="px-5 py-6 text-center text-sm text-gray-500 dark:text-gray-400">Aucune donnée</td>
                  </TableRow>
                )}
                {data.map((r, idx) => {
                  const rowNumber = (page - 1) * perPage + idx + 1
                  return (
                    <TableRow key={r.id} className={`transition-colors hover:bg-primary-50/40 dark:hover:bg-primary-400/5 ${idx % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-gray-50/60 dark:bg-white/[0.02]'}`}> 
                      <TableCell className="px-4 py-4 text-[11px] font-medium text-gray-500 dark:text-gray-400 select-none">{rowNumber}</TableCell>
                      <TableCell className="px-5 py-4 text-sm font-medium text-gray-800 dark:text-gray-100">{r.householdFullName || '—'}</TableCell>
                      <TableCell className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.sex || '—'}</TableCell>
                      <TableCell className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.age ?? '—'}</TableCell>
                      <TableCell className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300 max-w-[180px] truncate">{r.address || '—'}</TableCell>
                      <TableCell className="px-5 py-4 text-xs">
                        {r.householdStatus ? (
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${r.householdStatus === 'active' ? 'bg-success-100 text-success-700 ring-success-300 dark:bg-success-400/10 dark:text-success-400 dark:ring-success-400/30' : r.householdStatus === 'pending' ? 'bg-warning-100 text-warning-700 ring-warning-300 dark:bg-warning-400/10 dark:text-warning-400 dark:ring-warning-400/30' : 'bg-gray-100 text-gray-600 ring-gray-300 dark:bg-white/5 dark:text-gray-300 dark:ring-white/10'}`}>{r.householdStatus}</span>
                        ) : <span className="text-gray-400">—</span>}
                      </TableCell>
                      <TableCell className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.householdSize || '—'}</TableCell>
                      <TableCell className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.humanitarianStatus || '—'}</TableCell>
                      <TableCell className="px-5 py-4 text-center">
                        {allowedFields && allowedFields.length > 0 ? (
                          <Button variant="outline" onClick={()=>openEdit(r)} className="!px-2 !py-1 text-[11px]">Modifier</Button>
                        ) : (
                          <span className="text-gray-300 text-[10px]">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={closeCreate} className="max-w-3xl w-full p-0 m-4">
        <div className="p-6 lg:p-7 max-h-[85vh] overflow-y-auto">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h4 className="text-base font-semibold text-gray-800 dark:text-white">Nouveau réfugié</h4>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">Champs limités par vos permissions.</p>
            </div>
            <button onClick={closeCreate} className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Fermer">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleFields.map(f => (
              <div key={f} className="flex flex-col gap-1.5">
                <Label className="capitalize text-[11px] font-medium tracking-wide text-gray-700 dark:text-gray-300">{f}</Label>
                <Input value={formValues[f] || ''} onChange={e => handleFieldChange(f, e.target.value)} placeholder={f} className="h-9 text-sm" />
              </div>
            ))}
            <div className="md:col-span-2 flex flex-col gap-2 mt-2">
              {createError && <div className="text-[11px] text-error-500 font-medium">{createError}</div>}
              {createSuccess && <div className="text-[11px] text-success-600 font-medium">{createSuccess}</div>}
              <div className="flex justify-end gap-2 pt-2">
                <Button onClick={closeCreate} variant="outline" size="sm" disabled={creating}>Annuler</Button>
                <Button variant="primary" size="sm" disabled={creating}>{creating ? 'Enregistrement…' : 'Enregistrer'}</Button>
              </div>
            </div>
          </form>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal isOpen={isImportOpen} onClose={closeImport} className="max-w-xl w-full p-0 m-4">
        <div className="p-6 lg:p-7 max-h-[80vh] overflow-y-auto">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h4 className="text-base font-semibold text-gray-800 dark:text-white">Importer (CSV)</h4>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">Veillez au format attendu des colonnes.</p>
            </div>
            <button onClick={closeImport} className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Fermer">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          <form onSubmit={handleImport} className="space-y-5">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-medium tracking-wide text-gray-700 dark:text-gray-300">Fichier CSV</Label>
              <input type="file" accept=".csv,text/csv" onChange={e => setCsvFile(e.target.files?.[0] || null)} className="block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 focus:border-primary-500 focus:ring-primary-500/30 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200" />
            </div>
            {importResult && (
              <div className="space-y-1 text-[11px]">
                {'error' in importResult ? (
                  <div className="text-error-500 font-medium">{importResult.error}</div>
                ) : (
                  <>
                    <div className="text-success-600 font-medium">Import: {importResult.inserted_count} enregistrements.</div>
                    {importResult.counts && <div className="text-gray-500">Nouveaux: {importResult.counts.newRefugees} / Existants: {importResult.counts.existingRefugees}</div>}
                    {importResult.sample_errors?.length > 0 && (
                      <div className="text-warning-600">Erreurs échantillon: {importResult.sample_errors.length}</div>
                    )}
                  </>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button onClick={closeImport} variant="outline" size="sm" disabled={importing}>Fermer</Button>
              <Button variant="primary" size="sm" disabled={importing || !csvFile}>{importing ? 'Import…' : 'Importer'}</Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Edit Modal (restauré) */}
      <Modal isOpen={!!editingRefugee} onClose={closeEdit} className="max-w-3xl w-full p-0 m-4">
        <div className="p-6 lg:p-7 max-h-[85vh] overflow-y-auto">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h4 className="text-base font-semibold text-gray-800 dark:text-white">Modifier réfugié</h4>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">Champs autorisés selon vos permissions.</p>
            </div>
            <button onClick={closeEdit} className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Fermer">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          <form onSubmit={handleUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleFields.map(f => (
              <div key={f} className="flex flex-col gap-1.5">
                <Label className="capitalize text-[11px] font-medium tracking-wide text-gray-700 dark:text-gray-300">{f}</Label>
                <Input value={formValues[f] || ''} onChange={e => handleFieldChange(f, e.target.value)} placeholder={f} className="h-9 text-sm" />
              </div>
            ))}
            <div className="md:col-span-2 flex flex-col gap-2 mt-2">
              {updateError && <div className="text-[11px] text-error-500 font-medium">{updateError}</div>}
              {updateSuccess && <div className="text-[11px] text-success-600 font-medium">{updateSuccess}</div>}
              <div className="flex justify-end gap-2 pt-2">
                <Button onClick={closeEdit} variant="outline" size="sm" type="button" disabled={updating}>Annuler</Button>
                <Button variant="primary" size="sm" disabled={updating}>{updating ? 'Mise à jour…' : 'Enregistrer'}</Button>
              </div>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
