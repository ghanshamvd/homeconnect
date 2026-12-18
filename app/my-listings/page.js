'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  PlusCircle,
  Pencil,
  Trash2,
  CheckCircle,
  Mail,
  Phone,
  MessageSquare,
  Lock,
  Building2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { formatPrice } from '@/lib/format';
import { STATUS_META } from '@/lib/constants';
import { useToast } from '@/components/ToastProvider';

export default function MyListingsPage() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [fetching, setFetching] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    if (!user) return;
    setFetching(true);
    const { data, error: fetchError } = await supabase
      .from('properties')
      .select('*, property_images(image_url), inquiries(*)')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setError('');
      setItems(data || []);
    }
    setFetching(false);
  }, [user]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  async function markClosed(p) {
    const nextStatus = p.listing_type === 'sale' ? 'sold' : 'rented';
    setBusyId(p.id);
    const { error: updateErr } = await supabase
      .from('properties')
      .update({ status: nextStatus })
      .eq('id', p.id);
    setBusyId(null);

    if (updateErr) {
      setError(updateErr.message);
      toast(updateErr.message, 'error');
    } else {
      toast(`Listing marked as ${nextStatus}.`, 'success');
      load();
    }
  }

  async function remove(p) {
    if (!confirm(`Delete "${p.title}"? This will also delete its photos and inquiries.`)) return;
    setBusyId(p.id);
    const { error: delErr } = await supabase.from('properties').delete().eq('id', p.id);
    setBusyId(null);

    if (delErr) {
      setError(delErr.message);
      toast(delErr.message, 'error');
    } else {
      toast('Listing deleted.', 'info');
      load();
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">Sign in to view your dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">
          Manage your submitted properties and read buyer inquiries.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
        >
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">My Listings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track approval status, edit or close listings, and respond to buyer inquiries.
          </p>
        </div>
        <Link
          href="/list"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600"
        >
          <PlusCircle className="h-4 w-4" />
          List a Property
        </Link>
      </div>

      {!fetching && items.length > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Total Listings', items.length, 'text-slate-900'],
            ['Approved Live', items.filter((i) => i.status === 'approved').length, 'text-emerald-700'],
            ['Pending Review', items.filter((i) => i.status === 'pending').length, 'text-amber-700'],
            [
              'Total Inquiries',
              items.reduce((sum, i) => sum + (i.inquiries?.length || 0), 0),
              'text-brand-600',
            ],
          ].map(([label, val, color]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className={`mt-1 font-display text-2xl font-bold ${color}`}>{val}</p>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      {!fetching && items.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Building2 className="h-6 w-6" />
          </div>
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">No properties listed yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Post your first home, flat, villa, plot, or commercial space in minutes.
          </p>
          <Link
            href="/list"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
          >
            <PlusCircle className="h-4 w-4" />
            Create First Listing
          </Link>
        </div>
      )}

      <div className="space-y-5">
        {items.map((p) => {
          const badge = STATUS_META[p.status] || STATUS_META.pending;
          const thumb = p.property_images?.[0]?.image_url;
          const inquiries = p.inquiries || [];

          return (
            <article
              key={p.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {thumb ? (
                      <img src={thumb} alt={p.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                        No photo
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.badgeClass}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {p.property_type} · {p.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                      <Link href={`/properties/${p.id}`} className="hover:text-brand-600 hover:underline">
                        {p.title}
                      </Link>
                    </h2>
                    <p className="text-sm font-semibold text-brand-600">
                      {formatPrice(p.price, p.listing_type)}
                      {p.city && <span className="font-normal text-slate-500"> · {p.city}</span>}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {p.status === 'approved' && (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => markClosed(p)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                      Mark {p.listing_type === 'sale' ? 'Sold' : 'Rented'}
                    </button>
                  )}
                  <Link
                    href={`/my-listings/${p.id}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5 text-brand-600" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => remove(p)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Inquiries section */}
              <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <MessageSquare className="h-3.5 w-3.5 text-brand-500" />
                  Buyer Inquiries ({inquiries.length})
                </h3>

                {inquiries.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">No inquiries received for this property yet.</p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-200/80 rounded-xl border border-slate-200 bg-white">
                    {inquiries.map((q) => {
                      const name = q.buyer_name || q.sender_name || 'Interested Buyer';
                      const phone = q.buyer_phone || q.sender_phone;
                      const email = q.buyer_email;
                      return (
                        <div key={q.id} className="p-3.5 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">{name}</span>
                            <span className="text-xs text-slate-400">
                              {new Date(q.created_at).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                            {phone && (
                              <a href={`tel:${phone}`} className="inline-flex items-center gap-1 hover:text-brand-600">
                                <Phone className="h-3 w-3" />
                                {phone}
                              </a>
                            )}
                            {email && (
                              <a href={`mailto:${email}`} className="inline-flex items-center gap-1 hover:text-brand-600">
                                <Mail className="h-3 w-3" />
                                {email}
                              </a>
                            )}
                          </div>
                          <p className="whitespace-pre-line text-sm text-slate-700">{q.message}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
