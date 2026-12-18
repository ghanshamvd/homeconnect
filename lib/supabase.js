import { createClient } from '@supabase/supabase-js';

// Strip accidental /rest/v1 suffix if copied from Supabase's Data API URL field
const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');

export const supabase = createClient(
  supabaseUrl,
  (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim()
);
