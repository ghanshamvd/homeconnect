'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import PropertyForm from '@/components/PropertyForm';

export default function EditListingPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [property, setProperty] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setState('unauth');
      return;
    }

    let active = true;
    async function load() {
      const { data } = await supabase
        .from('properties')
        .select('*, property_images(id, image_url)')
        .eq('id', id)
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!active) return;
      if (!data) {
        setState('missing');
      } else {
        setProperty(data);
        setState('ready');
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, user, loading]);

  if (state === 'loading' || loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (state === 'unauth') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <Lock className="mx-auto h-10 w-10 text-brand-500" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">Sign in required</h1>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  if (state === 'missing') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Listing not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This listing does not exist or you do not have permission to edit it.
        </p>
        <Link
          href="/my-listings"
          className="mt-5 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to My Listings
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        href="/my-listings"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Listings
      </Link>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Edit Listing</h1>
        <p className="mt-1 text-sm text-slate-500">
          Saving changes resets the listing status to <span className="font-semibold text-amber-700">Pending</span> for admin verification.
        </p>
      </div>
      <PropertyForm user={user} initialProperty={property} />
    </div>
  );
}
