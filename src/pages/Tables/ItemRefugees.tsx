import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router';
import { useModal } from '../../hooks/useModal';
import Button from '../../components/ui/button/Button';
import Label from '../../components/form/Label';
import Input from '../../components/form/input/InputField';
import { Modal } from '../../components/ui/modal';

interface Refugee {
  id: number;
  householdFullName?: string | null;
  sex?: string | null;
  age?: number | null;
  address?: string | null;
  householdStatus?: string | null;
  householdSize?: string | null;
  humanitarianStatus?: string | null;
}
interface ItemData { id: number; name: string; description: string; }

export default function ItemRefugeesPage() {
  const { id } = useParams();
  const itemId = Number(id);

  // Core listing state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [item, setItem] = useState<ItemData | null>(null);
  const [refugees, setRefugees] = useState<Refugee[]>([]);
  const [meta, setMeta] = useState<any>(null);

  // Pagination & search
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(()=> { const t = setTimeout(()=> setDebouncedSearch(search), 450); return ()=> clearTimeout(t); }, [search]);

  const canPrev = meta && page > 1;
  const canNext = meta && page < meta.lastPage;
  function changePerPage(v:number){ setPerPage(v); setPage(1); }

  // Allowed / visible fields
  const [allowedFields, setAllowedFields] = useState<string[] | null>(null);
  const defaultFields = ['householdFullName','sex','age','address','householdStatus','householdSize','humanitarianStatus'];
  const visibleFields = allowedFields && allowedFields.length > 0 ? allowedFields : defaultFields;

  // Abilities
  const [abilities, setAbilities] = useState<{ createRefugee?: boolean; importRefugees?: boolean } | null>(null);

  // Create modal state
  const { isOpen: isCreateOpen, openModal: openCreate, closeModal: closeCreate } = useModal();
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  // Edit modal state
  const [editingRefugee, setEditingRefugee] = useState<Refugee | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  // Import modal state
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);

  function handleFieldChange(name:string, value:any){
    setFormValues(v => ({ ...v, [name]: value }));
  }
  function resetCreateState(){ setFormValues({}); setCreateError(null); setCreateSuccess(null); }
  function onOpenCreate(){ resetCreateState(); openCreate(); }
  function onCloseCreate(){ closeCreate(); }

  function openEdit(r:Refugee){
    setEditingRefugee(r);
    const pre: Record<string, any> = {};
    for(const f of visibleFields){ pre[f] = (r as any)[f] ?? ''; }
    setFormValues(pre);
    setUpdateError(null); setUpdateSuccess(null);
  }
  function closeEdit(){ setEditingRefugee(null); setFormValues({}); setUpdateError(null); setUpdateSuccess(null); }

  function openImport(){ setImportError(null); setImportSuccess(null); setImportFile(null); setImportOpen(true);} 
  function closeImport(){ if(importing) return; setImportOpen(false); }
  function onSelectFile(e: React.ChangeEvent<HTMLInputElement>){ const f = e.target.files?.[0]; if(f) setImportFile(f); }

  // Fetch allowed fields once
  useEffect(()=> { let aborted = false; async function loadAllowed(){
    try { const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
     const res = await fetch(`${base}/refugees/fields`, { credentials:'include' });
     const j = await res.json().catch(()=> ({}));
      if(!aborted && j?.data?.fields) setAllowedFields(j.data.fields);
     } catch {} }
  loadAllowed();
   return ()=> { aborted = true }; }, []);

  // Fetch abilities once
  useEffect(()=> { let aborted = false; async function loadAbilities(){
    try { const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333'; 
    const res = await fetch(`${base}/abilities`, { credentials:'include' }); 
    const j = await res.json().catch(()=> ({})); 
    if(!aborted && j?.data) setAbilities(j.data); } catch {} }
  loadAbilities();
   return ()=> { aborted = true }; }, []);

  const fetchItemRefugees = useCallback(async (opts?: { resetPage?: boolean }) => {
    if(!itemId) return;
    let targetPage = page;
    if(opts?.resetPage) targetPage = 1;
    try {
      setLoading(true); setError(null);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const params = new URLSearchParams();
      params.set('page', String(targetPage));
      params.set('perPage', String(perPage));
      if(debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      // Backend route pattern: /refugee/:dataId (returns { data: { data: <item>, refugees: [...] }, meta })
      const res = await fetch(`${base}/refugee/${itemId}?${params.toString()}`, { credentials:'include' });
      const json = await res.json().catch(()=> ({}));
      if(!res.ok || !json?.success) throw new Error(json?.error || `HTTP ${res.status}`);
      const refugeesList: Refugee[] = json?.data?.refugees || [];
      const dataInfo: ItemData | null = json?.data?.data ? { id: json.data.data.id, name: json.data.data.name, description: json.data.data.description } : null;
      setRefugees(refugeesList);
      setItem(dataInfo);
      setMeta(json.meta || null);
      setPage(json?.meta?.currentPage || targetPage);
    } catch(e:any){ setError(e.message || 'Erreur chargement'); } finally { setLoading(false); }
  }, [itemId, page, perPage, debouncedSearch]);

  // Initial + reactive loads
  useEffect(()=> { fetchItemRefugees({ resetPage:true }); }, [debouncedSearch, perPage, fetchItemRefugees]);
  useEffect(()=> { fetchItemRefugees(); }, [page, fetchItemRefugees]);

  // Row numbering
  function rowNumber(idx:number){ return (page - 1) * perPage + idx + 1; }

  // Enums côté frontend (doivent matcher le backend)
  const SEX_OPTIONS = ['Femme', 'Homme'] as const
  const MARITAL_OPTIONS = ['Marié(e)', 'Séparé(e)/Divorcé(e)', 'Veuf(ve)'] as const
  const YES_NO_OPTIONS = ['Oui', 'Non'] as const

  // Handle create refugee linked to this item
  async function handleCreate(e:React.FormEvent){
    e.preventDefault(); setCreateError(null); setCreateSuccess(null);
    if(!formValues.householdFullName){ setCreateError('Nom ménage requis'); return }
    try {
      setCreating(true);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const payload: Record<string, any> = { dataId: itemId };
      for(const f of visibleFields){ if(formValues[f] !== undefined && formValues[f] !== '') payload[f] = formValues[f]; }
      const res = await fetch(`${base}/refugees`, { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });
      const json = await res.json().catch(()=> ({}));
      if(!res.ok || !json?.success) throw new Error(json?.error || 'Échec création');
      setCreateSuccess('Créé avec succès');
      resetCreateState();
      // Rafraîchir liste (repartir page 1 pour voir l’élément peut-être)
      fetchItemRefugees({ resetPage:true });
      setTimeout(()=> { onCloseCreate(); setCreateSuccess(null); }, 700);
    } catch(err:any){ setCreateError(err.message); } finally { setCreating(false); }
  }

  // Handle update refugee
  async function handleUpdate(e:React.FormEvent){
    e.preventDefault(); if(!editingRefugee) return;
    setUpdateError(null); setUpdateSuccess(null);
    try {
      setUpdating(true);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const payload: Record<string, any> = {};
      for(const f of visibleFields){ if(formValues[f] !== undefined) payload[f] = formValues[f]; }
      const res = await fetch(`${base}/refugees/${editingRefugee.id}`, { method:'PATCH', credentials:'include', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });
      const json = await res.json().catch(()=> ({}));
      if(!res.ok || !json?.success) throw new Error(json?.error || 'Échec mise à jour');
      setUpdateSuccess('Mis à jour');
      fetchItemRefugees();
      setTimeout(()=> { closeEdit(); }, 600);
    } catch(err:any){ setUpdateError(err.message); } finally { setUpdating(false); }
  }

  async function handleImport(e: React.FormEvent){
    e.preventDefault(); setImportError(null); setImportSuccess(null);
    if(!importFile){ setImportError('Fichier CSV requis'); return }
    try {
      setImporting(true);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const form = new FormData();
      form.append('file', importFile);
      if(itemId) form.append('dataId', String(itemId));
      const res = await fetch(`${base}/refugees/import`, { method:'POST', credentials:'include', body: form });
      const json = await res.json().catch(()=> ({}));
      if(!res.ok){ throw new Error(json?.error || `Erreur import (${res.status})`); }
      // backend renvoie inserted_count etc.
      const count = json?.inserted_count ?? 0;
      setImportSuccess(`${count} lignes traitées`);
      // refresh liste
      fetchItemRefugees({ resetPage:true });
      setTimeout(()=> { closeImport(); }, 900);
    } catch(err:any){ setImportError(err.message || 'Échec import'); } finally { setImporting(false); }
  }

  return (
    <div className="space-y-6">
      {/* Header / Breadcrumb */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white tracking-tight">{item?.name || 'Item'}</h2>
            {meta && <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 ring-1 ring-inset ring-gray-200 dark:bg-white/5 dark:text-gray-300 dark:ring-white/10">{meta.total} réfugiés</span>}
          </div>
          {item && <p className="text-[11px] text-gray-500 dark:text-gray-400 max-w-prose">{item.description || 'Aucune description.'}</p>}
        </div>
        <Link to="/TailAdmin/Items" className="text-primary-600 hover:underline text-[13px] dark:text-primary-400">← Retour à la liste</Link>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-gray-900/40 backdrop-blur-sm shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2 flex-wrap text-[11px] text-gray-500 dark:text-gray-400">
            <div className="relative">
              <input
                value={search}
                onChange={(e)=> setSearch(e.target.value)}
                placeholder="Rechercher nom, adresse, statut..."
                className="peer h-10 w-72 rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-xs text-gray-700 placeholder-gray-400 shadow-inner focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-white/10 dark:bg-gray-800 dark:text-gray-200 dark:placeholder-gray-500"
              />
              <svg className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 peer-focus:text-primary-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </div>
            <div className="flex items-center gap-1 ml-2">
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
          {abilities?.createRefugee && (
            <Button variant="primary" size="sm" onClick={onOpenCreate} className="!h-9">Ajouter</Button>
          )}
          {abilities?.importRefugees && (
            <Button variant="outline" size="sm" onClick={openImport} className="!h-9">Importer CSV</Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900/40 backdrop-blur-sm shadow-sm">
        <div className="relative">
          <div className="max-w-full overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700">
            <div className="min-w-[1080px]">
              <table className="w-full">
                <thead className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur border-b border-gray-100 dark:bg-gray-800/80 dark:border-white/10">
                  <tr className="divide-x divide-transparent">
                    <th className="px-4 py-3 w-12 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 text-left">#</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Nom ménage</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Sexe</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Âge</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Adresse</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Statut foyer</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Taille foyer</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Humanitaire</th>
                    <th className="px-5 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {!loading && !error && refugees.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-5 py-6 text-center text-sm text-gray-500 dark:text-gray-400">Aucune donnée</td>
                    </tr>
                  )}
                  {refugees.map((r, idx) => (
                    <tr key={r.id} className={`transition-colors hover:bg-primary-50/40 dark:hover:bg-primary-400/5 ${idx % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-gray-50/60 dark:bg-white/[0.02]'}`}> 
                      <td className="px-4 py-4 text-[11px] font-medium text-gray-500 dark:text-gray-400 select-none">{rowNumber(idx)}</td>
                      <td className="px-5 py-4 text-sm font-medium text-gray-800 dark:text-gray-100">{r.householdFullName || '—'}</td>
                      <td className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.sex || '—'}</td>
                      <td className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.age ?? '—'}</td>
                      <td className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300 max-w-[180px] truncate">{r.address || '—'}</td>
                      <td className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.householdStatus || '—'}</td>
                      <td className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.householdSize || '—'}</td>
                      <td className="px-5 py-4 text-xs text-gray-600 dark:text-gray-300">{r.humanitarianStatus || '—'}</td>
                      <td className="px-5 py-4 text-center">
                        {allowedFields && allowedFields.length > 0 ? (
                          <Button variant="outline" onClick={()=> openEdit(r)} className="!px-2 !py-1 text-[11px]">Modifier</Button>
                        ) : <span className="text-gray-300 text-[10px]">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={onCloseCreate} className="max-w-5xl m-4">
        <div className="relative flex flex-col max-h-[90vh]">
          <div className="flex items-start justify-between gap-4 px-4 py-4 border-b border-gray-100 dark:border-white/10 sticky top-0 bg-white dark:bg-gray-900 z-10 rounded-t-3xl">
            <div>
              <h4 className="text-base font-semibold text-gray-800 dark:text-white">Nouveau réfugié</h4>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">Champs limités par vos permissions. Liaison automatique à l'item.</p>
            </div>
            <button onClick={onCloseCreate} className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Fermer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          <form onSubmit={handleCreate} className="flex-1 overflow-y-auto custom-scrollbar px-4 pb-6 pt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleFields.map(f => (
              <div key={f} className="flex flex-col gap-1.5">
                <Label className="capitalize text-[11px] font-medium tracking-wide text-gray-700 dark:text-gray-300">{f}</Label>
                {f === 'sex' ? (
                  <select
                    value={formValues[f] || ''}
                    onChange={e => handleFieldChange(f, e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    <option value="">—</option>
                    {SEX_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                ) : f === 'maritalStatus' ? (
                  <select
                    value={formValues[f] || ''}
                    onChange={e => handleFieldChange(f, e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    <option value="">—</option>
                    {MARITAL_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                ) : ['children0To11','chiefHasDisability','chiefPregnant','chiefBreastfeeding','membersWithChronicOrDisability','roofLeaks','roofCollapseRisk','wallCollapseRisk','foundationCollapseRisk'].includes(f) ? (
                  <select
                    value={formValues[f] || ''}
                    onChange={e => handleFieldChange(f, e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  >
                    <option value="">—</option>
                    {YES_NO_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                ) : (
                  <Input value={formValues[f] || ''} onChange={e => handleFieldChange(f, e.target.value)} placeholder={f} className="h-9 text-sm" />
                )}
              </div>
            ))}
          </form>
          <div className="px-4 pt-3 pb-4 border-t border-gray-100 dark:border-white/10 flex flex-col gap-2 bg-white dark:bg-gray-900 rounded-b-3xl">
            {createError && <div className="text-[11px] text-error-500 font-medium">{createError}</div>}
            {createSuccess && <div className="text-[11px] text-success-600 font-medium">{createSuccess}</div>}
            <div className="flex justify-end gap-2">
              <Button onClick={onCloseCreate} variant="outline" size="sm" disabled={creating}>Annuler</Button>
              <Button onClick={()=> handleCreate(new Event('submit') as any)} variant="primary" size="sm" disabled={creating}>{creating ? 'Enregistrement…' : 'Enregistrer'}</Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editingRefugee} onClose={closeEdit} className="max-w-5xl m-4">
        {editingRefugee && (
          <div className="relative flex flex-col max-h-[90vh]">
            <div className="flex items-start justify-between gap-4 px-4 py-4 border-b border-gray-100 dark:border-white/10 sticky top-0 bg-white dark:bg-gray-900 z-10 rounded-t-3xl">
              <div>
                <h4 className="text-base font-semibold text-gray-800 dark:text-white">Modifier réfugié</h4>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">Champs autorisés selon vos permissions.</p>
              </div>
              <button onClick={closeEdit} className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Fermer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleUpdate} className="flex-1 overflow-y-auto custom-scrollbar px-4 pb-6 pt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
              {visibleFields.map(f => (
                <div key={f} className="flex flex-col gap-1.5">
                  <Label className="capitalize text-[11px] font-medium tracking-wide text-gray-700 dark:text-gray-300">{f}</Label>
                  {f === 'sex' ? (
                    <select
                      value={formValues[f] || ''}
                      onChange={e => handleFieldChange(f, e.target.value)}
                      className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      <option value="">—</option>
                      {SEX_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  ) : f === 'maritalStatus' ? (
                    <select
                      value={formValues[f] || ''}
                      onChange={e => handleFieldChange(f, e.target.value)}
                      className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      <option value="">—</option>
                      {MARITAL_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  ) : ['children0To11','chiefHasDisability','chiefPregnant','chiefBreastfeeding','membersWithChronicOrDisability','roofLeaks','roofCollapseRisk','wallCollapseRisk','foundationCollapseRisk'].includes(f) ? (
                    <select
                      value={formValues[f] || ''}
                      onChange={e => handleFieldChange(f, e.target.value)}
                      className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      <option value="">—</option>
                      {YES_NO_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  ) : (
                    <Input value={formValues[f] || ''} onChange={e => handleFieldChange(f, e.target.value)} placeholder={f} className="h-9 text-sm" />
                  )}
                </div>
              ))}
            </form>
            <div className="px-4 pt-3 pb-4 border-t border-gray-100 dark:border-white/10 flex flex-col gap-2 bg-white dark:bg-gray-900 rounded-b-3xl">
              {updateError && <div className="text-[11px] text-error-500 font-medium">{updateError}</div>}
              {updateSuccess && <div className="text-[11px] text-success-600 font-medium">{updateSuccess}</div>}
              <div className="flex justify-end gap-2">
                <Button onClick={closeEdit} variant="outline" size="sm" disabled={updating}>Annuler</Button>
                <Button onClick={()=> handleUpdate(new Event('submit') as any)} variant="primary" size="sm" disabled={updating}>{updating ? 'Mise à jour…' : 'Enregistrer'}</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Import Modal */}
      <Modal isOpen={importOpen} onClose={closeImport} className="max-w-lg m-4">
        {importOpen && (
          <div className="relative flex flex-col max-h-[90vh]">
            <div className="flex items-start justify-between gap-4 px-4 py-4 border-b border-gray-100 dark:border-white/10 sticky top-0 bg-white dark:bg-gray-900 z-10 rounded-t-3xl">
              <div>
                <h4 className="text-base font-semibold text-gray-800 dark:text-white">Importer réfugiés (CSV)</h4>
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">Le fichier doit contenir les colonnes reconnues. Liaison automatique à l'item.</p>
              </div>
              <button onClick={closeImport} className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Fermer" disabled={importing}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleImport} className="flex-1 overflow-y-auto custom-scrollbar px-4 pb-6 pt-5 space-y-5">
              <div>
                <label className="block text-[11px] font-medium text-gray-700 dark:text-gray-300 mb-1">Fichier CSV</label>
                <input type="file" accept=".csv,text/csv" onChange={onSelectFile} className="block w-full text-xs text-gray-600 dark:text-gray-300 file:mr-4 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-primary-50 file:text-primary-600 hover:file:bg-primary-100 dark:file:bg-primary-500/10 dark:file:text-primary-300" />
                {importFile && <p className="mt-1 text-[10px] text-gray-500 truncate">{importFile.name}</p>}
              </div>
              {importError && <div className="text-[11px] text-error-500 font-medium">{importError}</div>}
              {importSuccess && <div className="text-[11px] text-success-600 font-medium">{importSuccess}</div>}
            </form>
            <div className="px-4 pt-3 pb-4 border-t border-gray-100 dark:border-white/10 flex flex-col gap-2 bg-white dark:bg-gray-900 rounded-b-3xl">
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={closeImport} disabled={importing}>Annuler</Button>
                <Button variant="primary" size="sm" disabled={importing || !importFile} onClick={()=> handleImport(new Event('submit') as any)}>{importing ? 'Import…' : 'Importer'}</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
