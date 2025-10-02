import React, { useEffect, useState } from 'react';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '../ui/table';
import { Link } from 'react-router';
import { useModal } from '../../hooks/useModal';
import { Modal } from '../ui/modal';
import Label from '../form/Label';
import Input from '../form/input/InputField';
import Select from '../form/Select';
import Button from '../ui/button/Button';

interface UserRow {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  roleId?: number;
  roleName?: string | null;
  createdAt?: string;
  created_at?: string;
}

interface RoleOption { id: number; name: string }

export default function UsersTable() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { isOpen, openModal, closeModal } = useModal(false);
  const [formName, setFormName] = useState('');
  const [formFirstName, setFormFirstName] = useState('');
  const [formLastName, setFormLastName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState<number | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  function resetForm() {
    setFormFirstName('');
    setFormLastName('');
    setFormEmail('');
    setFormPassword('');
    setSelectedRoleId('');
    setFormError(null);
    setFormSuccess(null);
  }

  async function loadUsers() {
    try {
      setLoading(true);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const res = await fetch(`${base}/users`, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list: UserRow[] = json?.data?.users || [];
      setUsers(list);
    } catch (e: any) {
      setError(e.message || 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  }

  async function loadRoles() {
    try {
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const res = await fetch(`${base}/roles`, { credentials: 'include' });
      if (!res.ok) return;
      const json = await res.json();
      const list: RoleOption[] = json?.data?.roles || [];
      setRoles(list);
    } catch {}
  }

  useEffect(() => { (async () => { await loadUsers(); await loadRoles(); })(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null); setFormSuccess(null);
    if (!formFirstName.trim() || formFirstName.trim().length < 2) { setFormError('Nom trop court (min 2).'); return; }
    // if (!formLastName.trim() || formLastName.trim().length < 2) { setFormError('Prénom trop court (min 2).'); return; }
    if (!formEmail.trim() || formEmail.trim().length < 5) { setFormError('Email trop court (min 5).'); return; }
    if (!formPassword.trim() || formPassword.trim().length < 5) { setFormError('Mot de passe trop court (min 5).'); return; }
    if (!selectedRoleId) { setFormError('Sélectionne un rôle.'); return; }
    try {
      setSubmitting(true);
      const base = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3333';
      const res = await fetch(`${base}/users`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: formFirstName.trim(), lastName: formLastName.trim(), email: formEmail.trim(), password: formPassword.trim(), roleId: selectedRoleId })
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        if (json?.errors) {
          const first = json.errors[0]
          throw new Error(first?.message || 'Échec de la création');
        }
        throw new Error(json?.error || 'Échec de la création');
      }
      setFormSuccess('Utilisateur créé avec succès.');
      await loadUsers();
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
          <h3 className="font-semibold text-gray-800 dark:text-white/90 text-theme-sm">Utilisateurs</h3>
          {loading && <span className="text-theme-xs text-gray-500">Chargement...</span>}
          {!loading && error && <span className="text-theme-xs text-error-500">{error}</span>}
          {!loading && !error && (
            <span className="text-theme-xs text-gray-500">{users.length} comptes</span>
          )}
        </div>
        <Button size="sm" onClick={() => { resetForm(); openModal(); }}>
          Ajouter un utilisateur    
        </Button>
      </div>
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[960px]">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">ID</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Nom</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Email</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Rôle</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Créé</TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400">Action</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {!loading && !error && users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-4 text-center text-theme-sm text-gray-500 dark:text-gray-400">Aucun utilisateur</TableCell>
                </TableRow>
              )}
              {users.map(u => {
                const created = (u as any).createdAt || (u as any).created_at
                return (
                  <TableRow key={u.id}>
                    <TableCell className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{u.id}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm font-medium text-gray-800 dark:text-white/90">{u.fullName || `${u.firstName} ${u.lastName}`}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{u.email}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm text-gray-600 dark:text-gray-300">{u.roleName || '—'}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm text-gray-500 dark:text-gray-400">{created ? new Date(created).toLocaleString() : '—'}</TableCell>
                    <TableCell className="px-5 py-4 text-theme-sm">
                      <Link to={`/TailAdmin/users/${u.id}`} className="text-primary-600 hover:underline dark:text-primary-400">Voir</Link>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <Modal isOpen={isOpen} onClose={closeModal} className="max-w-[560px] m-4">
        <div className="relative w-full p-4 overflow-y-auto bg-white rounded-3xl dark:bg-gray-900 lg:p-8">
          <div className="mb-6">
            <h4 className="mb-1 text-xl font-semibold text-gray-800 dark:text-white/90">Ajouter un Utilisateur</h4>
            <p className="text-theme-xs text-gray-500 dark:text-gray-400">Créer un nouvel utilisateur (nom + prénom + email).</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label>Prenom <span className="text-error-500">*</span></Label>
              <Input value={formFirstName} onChange={e => setFormFirstName(e.target.value)} placeholder="Prenom" />
            </div>
            <div>
              <Label>Email <span className="text-error-500">*</span></Label>
              <Input value={formEmail} onChange={e => setFormEmail(e.target.value)} placeholder="Email" />
            </div>
             <div>
              <Label>Mot de passe <span className="text-error-500">*</span></Label>
              <Input value={formPassword} onChange={e => setFormPassword(e.target.value)} placeholder="Mot de passe" />
            </div>
            <div>
              <Label>Rôle <span className="text-error-500">*</span></Label>
              <select value={selectedRoleId} onChange={e => setSelectedRoleId(e.target.value ? Number(e.target.value) : '')} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                <option value="">-- Choisir --</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            {/* <div>
              <Label>Description</Label>
              <textarea value={formDescription} onChange={e => setFormDescription(e.target.value)} rows={4} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300" placeholder="Description (min 5 caractères si renseignée)" />
            </div> */}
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
