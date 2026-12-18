'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { formatPrice } from '@/lib/format';

const TABS = ['pending', 'approved', 'rejected', 'all', 'users'];

export default function AdminPage() {
  const { user, profile, loading } = useAuth();
  const [tab, setTab] = useState('pending');
  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [p, u] = await Promise.all([
      supabase.from('properties').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    ]);
    const failed = p.error || u.error;
    if (failed) return setError(failed.message);
    setError('');
    setProperties(p.data);
    setUsers(u.data);
  }, []);

  useEffect(() => {
    if (profile?.role === 'admin') load();
  }, [profile, load]);

  async function setStatus(id, status) {
    const { error } = await supabase.from('properties').update({ status }).eq('id', id);
    if (error) setError(error.message);
    else load();
  }

  async function remove(p) {
    if (!confirm(`Permanently delete "${p.title}"?`)) return;
    const { error } = await supabase.from('properties').delete().eq('id', p.id);
    if (error) setError(error.message);
    else load();
  }

  async function setRole(id, role) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
    if (error) setError(error.message);
    else load();
  }

  if (loading) return <div className="narrow"><p className="muted">Loading…</p></div>;
  if (!user) {
    return (
      <div className="narrow">
        <h1>Admin panel</h1>
        <p><Link href="/login">Log in</Link> with an admin account.</p>
      </div>
    );
  }
  if (profile?.role !== 'admin') {
    return (
      <div className="narrow">
        <h1>Admin panel</h1>
        <p>This account does not have admin access.</p>
      </div>
    );
  }

  const nameOf = (ownerId) => users.find((u) => u.id === ownerId)?.full_name || 'Unknown';
  const pendingCount = properties.filter((p) => p.status === 'pending').length;
  const shown = tab === 'all' ? properties : properties.filter((p) => p.status === tab);

  return (
    <div className="page">
      <h1>Admin panel</h1>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t === 'users' ? 'Users' : t[0].toUpperCase() + t.slice(1)}
            {t === 'pending' && pendingCount > 0 && <span className="count">{pendingCount}</span>}
          </button>
        ))}
      </div>
      {error && <p className="notice notice-error">{error}</p>}

      {tab !== 'users' ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Listing</th><th>Owner</th><th>Price</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan="5" className="muted">Nothing here.</td></tr>}
              {shown.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/properties/${p.id}`}>{p.title}</Link>
                    <div className="muted small">{p.city}, {p.listing_type === 'sale' ? 'for sale' : 'for rent'}</div>
                  </td>
                  <td>{nameOf(p.owner_id)}</td>
                  <td>{formatPrice(p.price, p.listing_type)}</td>
                  <td><span className={`status status-${p.status}`}>{p.status}</span></td>
                  <td className="actions">
                    {p.status !== 'approved' && <button className="btn btn-primary btn-small" onClick={() => setStatus(p.id, 'approved')}>Approve</button>}
                    {p.status !== 'rejected' && <button className="btn btn-ghost btn-small" onClick={() => setStatus(p.id, 'rejected')}>Reject</button>}
                    <button className="btn btn-danger btn-small" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Phone</th><th>Joined</th><th>Role</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name || 'No name'}</td>
                  <td>{u.phone || '-'}</td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    <select value={u.role} disabled={u.id === user.id} onChange={(e) => setRole(u.id, e.target.value)}>
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
