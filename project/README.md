# A-LMS (Vite + React + Supabase)

## Setup

1) Install dependencies

```bash
npm install
```

2) Configure env

- Copy `.env.example` → `.env`
- Fill:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

3) Run

```bash
npm run dev
```

## Supabase notes

### Database schema

Apply `supabase/migrations/schema.sql` in Supabase SQL Editor to create tables, RLS, and the signup trigger that creates `public.profiles`.

### Useful SQL helpers

- `supabase/check_all_tables.sql`: quick table row counts
- `supabase/check_database_size.sql`: DB + per-table sizes
- `supabase/cleanup_old_data.sql`: delete old notifications/attempts/submissions (adjust retention first)

### Fix: signed in but profile/role not found

If a user exists in **Auth Users** but `public.profiles` is missing, run this backfill once:

```sql
insert into public.profiles (id, email, full_name, role, is_approved)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.raw_user_meta_data->>'role', 'student'),
  case when coalesce(u.raw_user_meta_data->>'role', 'student') = 'admin' then true else false end
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);
```

Then set admin role (example):

```sql
update public.profiles
set role = 'admin', is_approved = true
where email = 'admin@alms.edu';
```

