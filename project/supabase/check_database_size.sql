-- Database size overview
-- Run in Supabase SQL Editor.

select
  pg_database.datname as database,
  pg_size_pretty(pg_database_size(pg_database.datname)) as db_size
from pg_database
where pg_database.datname = current_database();

select
  n.nspname as schema,
  c.relname as table,
  pg_size_pretty(pg_total_relation_size(c.oid)) as total_size,
  pg_size_pretty(pg_relation_size(c.oid)) as table_size,
  pg_size_pretty(pg_total_relation_size(c.oid) - pg_relation_size(c.oid)) as index_size
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind = 'r'
  and n.nspname = 'public'
order by pg_total_relation_size(c.oid) desc;

