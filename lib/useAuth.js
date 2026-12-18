'use client';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

// Returns the signed-in user, their profile row (with role) and a loading flag.
export function useAuth() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load(session) {
      const u = session?.user || null;
      if (!active) return;
      setUser(u);
      if (u) {
        const { data } = await supabase.from('profiles').select('*').eq('id', u.id).single();
        if (active) setProfile(data);
      } else {
        setProfile(null);
      }
      if (active) setLoading(false);
    }

    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // defer, so we never run queries inside the auth callback itself
      setTimeout(() => load(session), 0);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { user, profile, loading };
}
