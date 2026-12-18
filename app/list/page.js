'use client';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import PropertyForm from '@/components/PropertyForm';

export default function ListPropertyPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">Sign in to list a property</h1>
        <p className="mt-2 text-sm text-slate-600">
          You must be logged in to submit a listing, upload photos, and pin your property on the map.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sign up
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">List a Property</h1>
        <p className="mt-1 text-sm text-slate-500">
          New submissions start as <span className="font-semibold text-amber-700">Pending</span> and go live as soon as an admin approves them.
        </p>
      </div>
      <PropertyForm user={user} />
    </div>
  );
}
