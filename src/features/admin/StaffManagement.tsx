import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, Pencil, UserCheck, UserX,
  KeyRound, History, Copy, X, RefreshCw, Users, ShieldCheck,
  ShoppingBag, Utensils
} from 'lucide-react';

type Role = 'admin' | 'cashier' | 'waiter';

type Staff = {
  id: number;
  username: string;
  name: string;
  phone: string | null;
  legacyRole: Role;
  isActive: boolean;
  passwordResetRequired: boolean;
  createdAt: string;
};

type Invitation = {
  id: string;
  channel: string;
  deliveryStatus: string;
  expiresAt: string;
  createdAt: string;
  status: string;
  createdByName: string | null;
};

type FormState = {
  username: string;
  name: string;
  phone: string;
  legacyRole: Role;
};

const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1';
const emptyForm: FormState = { username: '', name: '', phone: '', legacyRole: 'cashier' };

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const messages: Record<string, string> = {
      USERNAME_ALREADY_EXISTS: 'That username is already in use.',
      LAST_ACTIVE_ADMIN: 'You cannot remove or deactivate the last active administrator.',
      USER_NOT_AVAILABLE: 'This account is unavailable or inactive.',
      USER_NOT_FOUND: 'Staff account not found.',
    };
    const code = payload?.error;
    throw new Error(messages[code] ?? payload?.message ?? `Request failed (${response.status}).`);
  }
  return payload as T;
}

export function StaffManagement() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [modal, setModal] = useState<'create' | 'edit' | 'history' | null>(null);
  const [selected, setSelected] = useState<Staff | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api<{ data: Staff[] }>('/users');
      setStaff(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadStaff(); }, [loadStaff]);

  const filtered = useMemo(() => staff.filter(person => {
    const term = search.trim().toLowerCase();
    const matches = `${person.name} ${person.username} ${person.phone ?? ''}`.toLowerCase().includes(term);
    return matches && (roleFilter === 'all' || person.legacyRole === roleFilter);
  }), [staff, search, roleFilter]);

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    setInviteLink('');
    setModal('create');
  };

  const openEdit = (person: Staff) => {
    setSelected(person);
    setForm({
      username: person.username,
      name: person.name,
      phone: person.phone ?? '',
      legacyRole: person.legacyRole,
    });
    setModal('edit');
  };

  const submitForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      if (modal === 'create') {
        const result = await api<{
          data: { invitation: { token: string } }
        }>('/users', {
          method: 'POST',
          body: JSON.stringify({ ...form, phone: form.phone || null }),
        });
        setInviteLink(`${window.location.origin}/enroll#token=${result.data.invitation.token}`);
        setNotice('Staff account created. Share the setup link securely.');
        await loadStaff();
      } else if (modal === 'edit' && selected) {
        await api(`/users/${selected.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...form, phone: form.phone || null }),
        });
        setModal(null);
        setNotice('Staff account updated.');
        await loadStaff();
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save staff account.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (person: Staff) => {
    const action = person.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} ${person.name}?`)) return;
    try {
      await api(`/users/${person.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !person.isActive }),
      });
      setNotice(`Account ${person.isActive ? 'deactivated' : 'activated'}.`);
      await loadStaff();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to update account status.');
    }
  };

  const resetAccess = async (person: Staff) => {
    if (!window.confirm(`Reset access for ${person.name}? Their existing sessions will be signed out.`)) return;
    try {
      const result = await api<{
        data: { invitation: { token: string } }
      }>(`/users/${person.id}/reset-access`, { method: 'POST' });
      setInviteLink(`${window.location.origin}/enroll#token=${result.data.invitation.token}`);
      setSelected(person);
      setModal('create');
      setNotice('Access reset. Share the new setup link securely.');
      await loadStaff();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to reset account access.');
    }
  };

  const openHistory = async (person: Staff) => {
    setSelected(person);
    setModal('history');
    setHistoryLoading(true);
    setInvitations([]);
    try {
      const result = await api<{ data: Invitation[] }>(`/users/${person.id}/invitations`);
      setInvitations(result.data);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to load invitation history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setNotice('Invitation link copied.');
    } catch {
      setNotice('Copy failed. Select and copy the invitation link manually.');
    }
  };

  const counts = {
    admins: staff.filter(p => p.legacyRole === 'admin').length,
    cashiers: staff.filter(p => p.legacyRole === 'cashier').length,
    waiters: staff.filter(p => p.legacyRole === 'waiter').length,
    active: staff.filter(p => p.isActive).length,
  };

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">OPERATIONS / STAFF</span>
          <h1>User Management</h1>
          <p>Manage staff accounts, roles and access to café operations.</p>
        </div>
        <button className="admin-primary-button" onClick={openCreate}>
          <Plus size={16}/> Add staff
        </button>
      </div>

      <section className="admin-metrics admin-user-metrics">
        <div className="admin-metric"><div className="admin-metric-top">Total staff <Users size={18}/></div><strong>{staff.length}</strong><small>Registered accounts</small></div>
        <div className="admin-metric"><div className="admin-metric-top">Administrators <ShieldCheck size={18}/></div><strong>{counts.admins}</strong><small>Management access</small></div>
        <div className="admin-metric"><div className="admin-metric-top">Cashiers <ShoppingBag size={18}/></div><strong>{counts.cashiers}</strong><small>Billing operations</small></div>
        <div className="admin-metric"><div className="admin-metric-top">Waiters <Utensils size={18}/></div><strong>{counts.waiters}</strong><small>Service operations</small></div>
      </section>

      <section className="admin-panel admin-users-panel">
        <div className="admin-panel-heading admin-users-heading">
          <div><h2>Staff directory</h2><p>{counts.active} active accounts · Live PostgreSQL records</p></div>
          <button className="admin-subtle-button" onClick={() => { setSearch(''); setRoleFilter('all'); void loadStaff(); }}>
            <RefreshCw size={14}/> Refresh
          </button>
        </div>
        <div className="admin-table-toolbar">
          <label className="admin-search"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, username or phone"/></label>
          <select className="admin-filter" value={roleFilter} onChange={e => setRoleFilter(e.target.value)} aria-label="Filter by role">
            <option value="all">All roles</option><option value="admin">Admin</option><option value="cashier">Cashier</option><option value="waiter">Waiter</option>
          </select>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>STAFF MEMBER</th><th>USERNAME</th><th>ROLE</th><th>ACCOUNT STATUS</th><th className="admin-action-heading">ACTIONS</th></tr></thead>
            <tbody>
              {filtered.map(person => (
                <tr key={person.id}>
                  <td><div className="admin-table-person"><div className="admin-avatar">{person.name.split(' ').map(part => part[0]).slice(0,2).join('').toUpperCase()}</div><div><strong>{person.name}</strong><span>{person.phone || 'Phone not added'}</span></div></div></td>
                  <td className="admin-username">@{person.username}</td>
                  <td><span className={`admin-role ${person.legacyRole}`}>{person.legacyRole}</span></td>
                  <td>
                    <span className={`admin-status ${person.isActive ? 'online' : 'offline'}`}><i/>{person.isActive ? 'Active' : 'Inactive'}</span>
                    {person.isActive && person.passwordResetRequired && <span className="admin-setup-pending"> · Setup pending</span>}
                  </td>
                  <td><div className="admin-row-actions">
                    <button title="Edit staff" aria-label={`Edit ${person.name}`} onClick={() => openEdit(person)}><Pencil size={14}/></button>
                    <button title={person.isActive ? 'Deactivate account' : 'Activate account'} aria-label={person.isActive ? 'Deactivate account' : 'Activate account'} onClick={() => void toggleActive(person)}>{person.isActive ? <UserX size={14}/> : <UserCheck size={14}/>}</button>
                    <button title="Reset account access" aria-label="Reset account access" disabled={!person.isActive} onClick={() => void resetAccess(person)}><KeyRound size={14}/></button>
                    <button title="Invitation history" aria-label="Invitation history" onClick={() => void openHistory(person)}><History size={14}/></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <div className="admin-empty-table"><strong>Loading staff directory…</strong><span>Fetching records from PostgreSQL.</span></div>}
          {!loading && error && <div className="admin-empty-table"><strong>Could not load staff accounts</strong><span>{error}</span><button className="admin-subtle-button" onClick={() => void loadStaff()}>Try again</button></div>}
          {!loading && !error && !filtered.length && <div className="admin-empty-table"><Users size={25}/><strong>No staff found</strong><span>Try another search or role filter.</span></div>}
        </div>
        <div className="admin-table-footer"><span>{loading ? 'Loading…' : `Showing ${filtered.length} of ${staff.length} staff members`}</span><span>Account actions are recorded in audit history.</span></div>
      </section>

      {notice && <div className="admin-notice" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}

      {modal && (
        <div className="admin-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) { setModal(null); setInviteLink(''); } }}>
          <section className="admin-modal" role="dialog" aria-modal="true">
            <div className="admin-modal-heading">
              <div>
                <span className="admin-eyebrow">{modal === 'history' ? 'ACCOUNT / HISTORY' : 'STAFF / ACCOUNT'}</span>
                <h2>{modal === 'create' ? (inviteLink ? 'Invitation ready' : 'Add staff member') : modal === 'edit' ? 'Edit staff details' : 'Invitation history'}</h2>
                <p>{modal === 'history' ? `Invitation records for ${selected?.name ?? 'staff member'}` : inviteLink ? 'Share this one-time setup link with the staff member.' : 'Account details and operational access.'}</p>
              </div>
              <button onClick={() => { setModal(null); setInviteLink(''); }} aria-label="Close"><X size={19}/></button>
            </div>

            {modal !== 'history' && !inviteLink && (
              <form onSubmit={submitForm}>
                <label>Full name<input required minLength={2} maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></label>
                <label>Username<input required minLength={3} maxLength={50} pattern="[A-Za-z0-9._-]+" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })}/><small>Use 3–50 letters, numbers, dots, underscores or hyphens.</small></label>
                <label>Phone number <span>Optional</span><input maxLength={20} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}/></label>
                <label>Role<select value={form.legacyRole} onChange={e => setForm({ ...form, legacyRole: e.target.value as Role })}><option value="cashier">Cashier</option><option value="waiter">Waiter</option><option value="admin">Admin</option></select></label>
                <div className="admin-role-note"><ShieldCheck size={17}/><div><strong>Secure account setup</strong><span>The staff member creates their own password through a one-time invitation. No permanent password is shared by the administrator.</span></div></div>
                <div className="admin-modal-actions"><button type="button" className="admin-cancel-button" onClick={() => setModal(null)}>Cancel</button><button className="admin-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : modal === 'create' ? 'Create account' : 'Save changes'}</button></div>
              </form>
            )}

            {modal === 'create' && inviteLink && (
              <div className="admin-invite-result">
                <div className="admin-role-note"><KeyRound size={17}/><div><strong>One-time setup link</strong><span>Send this link privately. It expires after 72 hours and can only be used once.</span></div></div>
                <label className="admin-invite-label">Invitation URL<input readOnly value={inviteLink} onFocus={e => e.currentTarget.select()}/></label>
                <div className="admin-modal-actions"><button className="admin-cancel-button" onClick={() => { setModal(null); setInviteLink(''); }}>Close</button><button className="admin-primary-button" onClick={() => void copyInvite()}><Copy size={14}/> Copy link</button></div>
              </div>
            )}

            {modal === 'history' && (
              <div className="admin-history-list">
                {historyLoading && <p>Loading invitation history…</p>}
                {!historyLoading && !invitations.length && <p>No invitation records found.</p>}
                {invitations.map(item => (
                  <div className="admin-history-item" key={item.id}>
                    <div><strong>{item.status}</strong><span>{item.channel} · {new Date(item.createdAt).toLocaleString()}</span></div>
                    <small>Expires {new Date(item.expiresAt).toLocaleString()}</small>
                  </div>
                ))}
                <div className="admin-modal-actions"><button className="admin-cancel-button" onClick={() => setModal(null)}>Close</button></div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
