'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

// Returns the signed-in user, their profile row (with role), loading flag, and refreshProfile helper.
export function useAuth() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    setProfile(data || null);
    return data || null;
  }, []);

  useEffect(() => {
    let active = true;

    async function load(session) {
      const u = session?.user || null;
      if (!active) return;
      setUser(u);
      if (u) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', u.id)
          .maybeSingle();
        if (active) setProfile(data || null);
      } else {
        setProfile(null);
      }
      if (active) setLoading(false);
    }

    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => load(session), 0);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(() => fetchProfile(user?.id), [fetchProfile, user?.id]);

  return { user, profile, loading, refreshProfile };
}
