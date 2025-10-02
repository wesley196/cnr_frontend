import React, { useEffect, useState } from 'react';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '../../ui/table';
import { Link } from 'react-router';
import { useModal } from '../../../hooks/useModal';
import { Modal } from '../../ui/modal';
import Label from '../../form/Label';
import Input from '../../form/input/InputField';
import Button from '../../ui/button/Button';

interface ItemData {
  id: number;
  name: string;
  description: string;
  created_at?: string; // si backend renvoie snake_case
  createdAt?: string;  // si backend renvoie camelCase (Lucid sérialise souvent camelCase -> snake_case JSON brut)
  updatedAt?: string;
  updated_at?: string;
}

export default function ItemsTable() {
  const [items, setItems] = useState<ItemData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isOpen, openModal, closeModal } = useModal(false);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  function resetForm() {
    setFormName('');
    setFormDescription('');
    setFormError(null);
    setFormSuccess(null);
  }

  async function loadItems() {
    try {
      setLoading(true);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const res = await fetch(`${base}/data`, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list: ItemData[] = json?.data || json?.items || [];
      setItems(list);
    } catch (e: any) {
      setError(e.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { let a=false; (async()=>{ await loadItems(); })(); return()=>{a=true}; }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null); setFormSuccess(null);
    if (!formName.trim() || formName.trim().length < 2) { setFormError('Nom trop court (min 2).'); return; }
    if (formDescription && formDescription.trim().length < 5) { setFormError('Description trop courte (min 5).'); return; }
    try {
      setSubmitting(true);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const res = await fetch(`${base}/data/add`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formName.trim(), description: formDescription.trim() })
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || 'Échec de la création');
      }
      setFormSuccess('Item créé avec succès.');
      await loadItems();
      // Optionnel: fermer après un court délai
      setTimeout(() => { closeModal(); resetForm(); }, 800);
    } catch (err: any) {
      setFormError(err.message || 'Erreur inconnue');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="p-4 border-b border-gray-100 dark:border-white/[0.05] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-gray-800 dark:text-white/90 text-theme-sm">Liste des Data</h3>
          {loading && <span className="text-theme-xs text-gray-500">Chargement...</span>}
          {!loading && error && <span className="text-theme-xs text-error-500">{error}</span>}
          {!loading && !error && (
            <span className="text-theme-xs text-gray-500">{items.length} enregistrements</span>
          )}
        </div>
        <Button size="sm" onClick={() => { resetForm(); openModal(); }}>
           Ajouter un item
        </Button>
      </div>
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[880px]">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">ID</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Nom</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Description</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Créé</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Action</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {!loading && !error && items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="px-5 py-4 text-center text-theme-sm text-gray-500 dark:text-gray-400">Aucune donnée</TableCell>
                </TableRow>
              )}
              {items.map(it => {
                const created = it.createdAt || it.created_at;
                return (
                  <TableRow key={it.id}>
                    <TableCell className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{it.id}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm font-medium text-gray-800 dark:text-white/90">{it.name}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300 max-w-[320px] truncate" title={it.description}>{it.description || '—'}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm text-gray-500 dark:text-gray-400">{created ? new Date(created).toLocaleString() : '—'}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm">
                      <Link to={`/TailAdmin/items/${it.id}`} className="text-primary-600 hover:underline dark:text-primary-400">Voir</Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <Modal isOpen={isOpen} onClose={closeModal} className="max-w-[560px] m-4">
        <div className="relative w-full p-4 overflow-y-auto bg-white rounded-3xl dark:bg-gray-900 lg:p-8">
          <div className="mb-6">
            <h4 className="mb-1 text-xl font-semibold text-gray-800 dark:text-white/90">Ajouter un item</h4>
            <p className="text-theme-xs text-gray-500 dark:text-gray-400">Créer un nouveau groupe (name + description).</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label>Nom <span className="text-error-500">*</span></Label>
              <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="Nom" />
            </div>
            <div>
              <Label>Description</Label>
              <textarea value={formDescription} onChange={e => setFormDescription(e.target.value)} rows={4} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300" placeholder="Description (min 5 caractères si renseignée)" />
            </div>
            {formError && <div className="text-theme-xs text-error-500">{formError}</div>}
            {formSuccess && <div className="text-theme-xs text-success-600">{formSuccess}</div>}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={closeModal} disabled={submitting}>Annuler</Button>
              <Button type="submit" size="sm" disabled={submitting}>{submitting ? 'Enregistrement...' : 'Enregistrer'}</Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
