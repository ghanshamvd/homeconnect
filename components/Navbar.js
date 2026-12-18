'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';

export default function Navbar() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  async function logout() {
    await supabase.auth.signOut();
    router.push('/');
  }

  return (
    <header className="navbar">
      <Link href="/" className="brand">HomeConnect</Link>
      <nav>
        <Link href="/">Browse</Link>
        <Link href="/list-property">List a property</Link>
        {user && <Link href="/my-listings">My listings</Link>}
        {profile?.role === 'admin' && <Link href="/admin">Admin</Link>}
        {!loading && !user && (
          <>
            <Link href="/login">Log in</Link>
            <Link href="/signup" className="btn btn-primary btn-small">Sign up</Link>
          </>
        )}
        {user && <button className="linklike" onClick={logout}>Log out</button>}
      </nav>
    </header>
  );
}
