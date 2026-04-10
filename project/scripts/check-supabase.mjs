import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env')
  process.exit(1)
}

const supabase = createClient(url, key)

const tables = [
  'profiles',
  'system_settings',
  'subjects',
  'student_subjects',
  'quizzes',
  'questions',
  'quiz_attempts',
  'assignments',
  'submissions',
  'notifications',
]

const results = await Promise.all(
  tables.map(async (t) => {
    const { error } = await supabase.from(t).select('*', { head: true, count: 'exact' }).limit(1)
    return { table: t, ok: !error, error: error?.message }
  }),
)

const ok = results.filter(r => r.ok).length
const bad = results.filter(r => !r.ok)

console.log(`Supabase check: ${ok}/${tables.length} tables reachable`)
bad.forEach(r => console.log(`- ${r.table}: ${r.error}`))

process.exit(bad.length ? 2 : 0)

