'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { formatPrice } from '@/lib/format';

const STATUS_LABEL = {
  pending: 'Waiting for approval',
  approved: 'Live',
  rejected: 'Rejected',
  sold: 'Sold',
  rented: 'Rented',
};

export default function MyListingsPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [fetching, setFetching] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('properties')
      .select('*, property_images(image_url), inquiries(*)')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setItems(data);
    setFetching(false);
  }, [user]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  async function close(p) {
    const status = p.listing_type === 'sale' ? 'sold' : 'rented';
    const { error } = await supabase.from('properties').update({ status }).eq('id', p.id);
    if (error) setError(error.message);
    else load();
  }

  async function remove(p) {
    if (!confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    const { error } = await supabase.from('properties').delete().eq('id', p.id);
    if (error) setError(error.message);
    else load();
  }

  if (loading) return <div className="narrow"><p className="muted">Loading…</p></div>;
  if (!user) {
    return (
      <div className="narrow">
        <h1>My listings</h1>
        <p><Link href="/login">Log in</Link> to see your listings.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="row-between">
        <h1>My listings</h1>
        <Link href="/list-property" className="btn btn-primary">List a property</Link>
      </div>
      {error && <p className="notice notice-error">{error}</p>}
      {!fetching && items.length === 0 && <p className="muted">You have not listed anything yet.</p>}

      <div className="stack">
        {items.map((p) => (
          <article key={p.id} className="panel">
            <div className="row-between">
              <div>
                <h3><Link href={`/properties/${p.id}`}>{p.title}</Link></h3>
                <p className="muted">{formatPrice(p.price, p.listing_type)}{p.city ? `, ${p.city}` : ''}</p>
              </div>
              <span className={`status status-${p.status}`}>{STATUS_LABEL[p.status]}</span>
            </div>

            <div className="actions">
              {p.status === 'approved' && (
                <button className="btn btn-ghost btn-small" onClick={() => close(p)}>
                  Mark as {p.listing_type === 'sale' ? 'sold' : 'rented'}
                </button>
              )}
              <button className="btn btn-danger btn-small" onClick={() => remove(p)}>Delete</button>
            </div>

            <h4>Messages ({p.inquiries.length})</h4>
            {p.inquiries.length === 0 && <p className="muted small">No messages yet.</p>}
            {p.inquiries.map((q) => (
              <div key={q.id} className="inquiry">
                <strong>{q.sender_name}</strong>
                {q.sender_phone && <span className="muted"> · {q.sender_phone}</span>}
                <p>{q.message}</p>
                <span className="muted small">{new Date(q.created_at).toLocaleString()}</span>
              </div>
            ))}
          </article>
        ))}
      </div>
    </div>
  );
}
