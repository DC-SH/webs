-- Cleanup helpers (safe-ish defaults)
-- Adjust retention days before running.
-- Run in Supabase SQL Editor.

-- Retention (days)
-- Change these values as needed.
-- Note: Supabase SQL Editor doesn't support variables in all modes, so keep them inline.

-- 1) Delete read notifications older than 30 days
delete from public.notifications
where is_read = true
  and created_at < (now() - interval '30 days');

-- 2) Delete completed quiz attempts older than 180 days
delete from public.quiz_attempts
where is_completed = true
  and coalesce(submitted_at, started_at) < (now() - interval '180 days');

-- 3) Delete submissions older than 365 days (keep if you need long-term records)
delete from public.submissions
where submitted_at < (now() - interval '365 days');

-- 4) Optional: Vacuum (Supabase may restrict this)
-- vacuum analyze;

