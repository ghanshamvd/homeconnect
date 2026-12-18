'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  ShieldCheck,
  Check,
  X,
  Trash2,
  Users,
  MessageSquare,
  Building2,
  Mail,
  Phone,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { formatPrice } from '@/lib/format';
import { STATUS_META } from '@/lib/constants';
import { useToast } from '@/components/ToastProvider';

const MAIN_TABS = [
  { id: 'listings', label: 'Listing Requests', icon: Building2 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'inquiries', label: 'Inquiries', icon: MessageSquare },
];

const LISTING_FILTERS = ['pending', 'approved', 'rejected', 'all'];

export default function AdminPage() {
  const { user, profile, loading } = useAuth();
  const { toast } = useToast();

  const [mainTab, setMainTab] = useState('listings');
  const [listingFilter, setListingFilter] = useState('pending');

  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setFetching(true);
    const [p, u, q] = await Promise.all([
      supabase.from('properties').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase
        .from('inquiries')
        .select('*, properties(id, title, city)')
        .order('created_at', { ascending: false }),
    ]);

    const failed = p.error || u.error || q.error;
    if (failed) {
      setError(failed.message);
    } else {
      setError('');
      setProperties(p.data || []);
      setUsers(u.data || []);
      setInquiries(q.data || []);
    }
    setFetching(false);
  }, []);

  useEffect(() => {
    if (profile?.role === 'admin') load();
  }, [profile, load]);

  async function setStatus(id, status) {
    const { error: err } = await supabase.from('properties').update({ status }).eq('id', id);
    if (err) {
      setError(err.message);
      toast(err.message, 'error');
    } else {
      toast(`Property ${status}.`, status === 'approved' ? 'success' : 'info');
      load();
    }
  }

  async function removeProperty(p) {
    if (!confirm(`Permanently delete "${p.title}"?`)) return;
    const { error: err } = await supabase.from('properties').delete().eq('id', p.id);
    if (err) {
      setError(err.message);
      toast(err.message, 'error');
    } else {
      toast('Property deleted.', 'info');
      load();
    }
  }

  async function setRole(id, role) {
    const { error: err } = await supabase.from('profiles').update({ role }).eq('id', id);
    if (err) {
      setError(err.message);
      toast(err.message, 'error');
    } else {
      toast(`User role updated to ${role}.`, 'success');
      load();
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!user || profile?.role !== 'admin') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          {!user
            ? 'Please sign in with an administrator account to access the Admin Panel.'
            : 'Your account does not have administrator privileges (role = admin).'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Browse
          </Link>
          {!user && (
            <Link
              href="/login"
              className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    );
  }

  const nameOf = (ownerId) => users.find((u) => u.id === ownerId)?.full_name || 'Unknown';
  const pendingCount = properties.filter((p) => p.status === 'pending').length;
  const shownListings =
    listingFilter === 'all'
      ? properties
      : properties.filter((p) => p.status === listingFilter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-900 text-amber-400">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Admin Panel</h1>
            <p className="text-sm text-slate-500">
              Approve listings, manage user roles, and monitor platform inquiries.
            </p>
          </div>
        </div>
      </div>

      {/* Primary Section Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3" role="tablist">
        {MAIN_TABS.map(({ id, label, icon: Icon }) => {
          const active = mainTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMainTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                active
                  ? 'bg-brand-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {id === 'listings' && pendingCount > 0 && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-900">
                  {pendingCount}
                </span>
              )}
              {id === 'users' && (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {users.length}
                </span>
              )}
              {id === 'inquiries' && (
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {inquiries.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* TAB 1: Listing Requests */}
      {mainTab === 'listings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {LISTING_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setListingFilter(f)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  listingFilter === f
                    ? 'bg-brand-500 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f} ({f === 'all' ? properties.length : properties.filter((p) => p.status === f).length})
              </button>
            ))}
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {!fetching && shownListings.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No {listingFilter === 'all' ? '' : listingFilter} listings found.
              </div>
            )}
            {shownListings.map((p) => {
              const badge = STATUS_META[p.status] || STATUS_META.pending;
              return (
                <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/properties/${p.id}`}
                        className="block truncate font-display text-base font-bold text-slate-900 hover:text-brand-600"
                      >
                        {p.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {p.city || 'No city'} · {p.property_type} · Owner: {nameOf(p.owner_id)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.badgeClass}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <p className="font-display text-base font-bold text-brand-600">
                    {formatPrice(p.price, p.listing_type)}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {p.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => setStatus(p.id, 'approved')}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}
                    {p.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => setStatus(p.id, 'rejected')}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeProperty(p)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!fetching && shownListings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      No {listingFilter === 'all' ? '' : listingFilter} listings found.
                    </td>
                  </tr>
                )}
                {shownListings.map((p) => {
                  const badge = STATUS_META[p.status] || STATUS_META.pending;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <Link
                          href={`/properties/${p.id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 hover:underline"
                        >
                          {p.title}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {p.city || 'No city'} · {p.property_type} ·{' '}
                          {p.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{nameOf(p.owner_id)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatPrice(p.price, p.listing_type)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.badgeClass}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          {p.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => setStatus(p.id, 'approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}
                          {p.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => setStatus(p.id, 'rejected')}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeProperty(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Users */}
      {mainTab === 'users' && (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {users.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No registered users found.
              </div>
            )}
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {u.full_name || 'Unnamed User'}
                    {u.id === user.id && (
                      <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                        You
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">{u.phone || 'No phone'}</p>
                  <p className="text-[11px] text-slate-400">
                    Joined {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>
                <select
                  value={u.role}
                  disabled={u.id === user.id}
                  onChange={(e) => setRole(u.id, e.target.value)}
                  className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                      No registered users found.
                    </td>
                  </tr>
                )}
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {u.full_name || 'Unnamed User'}
                      {u.id === user.id && (
                        <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                          You
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={u.id === user.id}
                        onChange={(e) => setRole(u.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 3: Inquiries */}
      {mainTab === 'inquiries' && (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {inquiries.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No buyer inquiries have been sent yet.
              </div>
            )}
            {inquiries.map((q) => {
              const name = q.buyer_name || q.sender_name || 'Buyer';
              const phone = q.buyer_phone || q.sender_phone;
              const email = q.buyer_email;
              return (
                <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {q.properties ? (
                        <Link
                          href={`/properties/${q.properties.id}`}
                          className="block truncate font-display text-sm font-bold text-brand-600 hover:underline"
                        >
                          {q.properties.title}
                        </Link>
                      ) : (
                        <span className="text-sm text-slate-400">Deleted property</span>
                      )}
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">{name}</p>
                    </div>
                    {q.notified_at ? (
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Alert Sent
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        Pending
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                    {email && (
                      <a href={`mailto:${email}`} className="inline-flex items-center gap-1 text-brand-600">
                        <Mail className="h-3 w-3" />
                        {email}
                      </a>
                    )}
                    {phone && (
                      <a href={`tel:${phone}`} className="inline-flex items-center gap-1 text-brand-600">
                        <Phone className="h-3 w-3" />
                        {phone}
                      </a>
                    )}
                  </div>

                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 whitespace-pre-line">
                    {q.message}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(q.created_at).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Buyer Contact</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Email Alert</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inquiries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      No buyer inquiries have been sent yet.
                    </td>
                  </tr>
                )}
                {inquiries.map((q) => {
                  const name = q.buyer_name || q.sender_name || 'Buyer';
                  const phone = q.buyer_phone || q.sender_phone;
                  const email = q.buyer_email;
                  return (
                    <tr key={q.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        {q.properties ? (
                          <Link
                            href={`/properties/${q.properties.id}`}
                            className="font-semibold text-slate-900 hover:text-brand-600 hover:underline"
                          >
                            {q.properties.title}
                          </Link>
                        ) : (
                          <span className="text-slate-400">Deleted property</span>
                        )}
                        {q.properties?.city && (
                          <div className="text-xs text-slate-500">{q.properties.city}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{name}</div>
                        <div className="mt-0.5 flex flex-col gap-0.5 text-xs text-slate-500">
                          {email && (
                            <a href={`mailto:${email}`} className="inline-flex items-center gap-1 hover:text-brand-600">
                              <Mail className="h-3 w-3" />
                              {email}
                            </a>
                          )}
                          {phone && (
                            <a href={`tel:${phone}`} className="inline-flex items-center gap-1 hover:text-brand-600">
                              <Phone className="h-3 w-3" />
                              {phone}
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs text-slate-700 whitespace-pre-line">
                        {q.message}
                      </td>
                      <td className="px-4 py-3">
                        {q.notified_at ? (
                          <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            Sent
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(q.created_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
