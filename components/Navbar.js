'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  Menu,
  X,
  PlusCircle,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  Search,
  User,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { useToast } from '@/components/ToastProvider';

export default function Navbar() {
  const { user, profile, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    await supabase.auth.signOut();
    setMenuOpen(false);
    toast('Signed out successfully.', 'info');
    router.push('/');
  }

  const navLinkClass = (href) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return `inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 md:py-2 text-sm font-medium transition-all ${
      active
        ? 'bg-white/15 text-white shadow-inner'
        : 'text-slate-200 hover:bg-white/10 hover:text-white'
    }`;
  };

  return (
    <header className="sticky top-0 z-[1000] border-b border-slate-800/80 bg-brand-900/95 text-white backdrop-blur-md shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-2.5 font-display text-lg sm:text-xl font-bold tracking-tight text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-emerald-600 text-white shadow-md ring-1 ring-white/15">
            <Building2 className="h-5 w-5" />
          </span>
          <span>
            Home<span className="text-teal-300">Connect</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          <Link href="/" className={navLinkClass('/')}>
            <Search className="h-4 w-4" />
            Browse
          </Link>
          <Link href="/list" className={navLinkClass('/list')}>
            <PlusCircle className="h-4 w-4" />
            List Property
          </Link>
          {user && (
            <Link href="/my-listings" className={navLinkClass('/my-listings')}>
              <LayoutDashboard className="h-4 w-4" />
              My Listings
            </Link>
          )}
          {profile?.role === 'admin' && (
            <Link href="/admin" className={navLinkClass('/admin')}>
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              Admin
            </Link>
          )}

          <div className="ml-2 flex items-center gap-2 border-l border-slate-700/80 pl-3">
            {!loading && !user && (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 transition-colors shadow-sm"
                >
                  Sign up
                </Link>
              </>
            )}
            {user && (
              <>
                <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 max-w-[170px]">
                  <User className="h-3.5 w-3.5 text-teal-300 shrink-0" />
                  <span className="truncate">{profile?.full_name || user.email}</span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </>
            )}
          </div>
        </nav>

        {/* Mobile right quick action + menu toggle */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/list"
            onClick={() => setMenuOpen(false)}
            className="inline-flex items-center gap-1 rounded-xl bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Post
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700/80 p-2 text-slate-200 hover:bg-white/10 hover:text-white"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div className="border-t border-slate-800 bg-brand-900 px-4 py-3.5 shadow-xl md:hidden">
          <nav className="flex flex-col gap-1">
            <Link href="/" onClick={() => setMenuOpen(false)} className={navLinkClass('/')}>
              <Search className="h-4 w-4" />
              Browse Properties
            </Link>
            <Link href="/list" onClick={() => setMenuOpen(false)} className={navLinkClass('/list')}>
              <PlusCircle className="h-4 w-4" />
              List a Property
            </Link>
            {user && (
              <Link href="/my-listings" onClick={() => setMenuOpen(false)} className={navLinkClass('/my-listings')}>
                <LayoutDashboard className="h-4 w-4" />
                My Listings
              </Link>
            )}
            {profile?.role === 'admin' && (
              <Link href="/admin" onClick={() => setMenuOpen(false)} className={navLinkClass('/admin')}>
                <ShieldCheck className="h-4 w-4 text-amber-400" />
                Admin Panel
              </Link>
            )}

            <div className="mt-2.5 border-t border-slate-800 pt-3 flex flex-col gap-2">
              {!loading && !user && (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl border border-slate-700 px-3 py-2.5 text-center text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl bg-brand-500 px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-600"
                  >
                    Sign up
                  </Link>
                </div>
              )}
              {user && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {profile?.full_name || 'Account'}
                    </p>
                    <p className="truncate text-xs text-slate-400">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
