-- Run once in Supabase -> SQL Editor (for projects created before email alerts)
alter table public.inquiries add column if not exists notified_at timestamptz;
