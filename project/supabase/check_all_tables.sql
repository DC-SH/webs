-- Quick connectivity + row counts for core tables (public schema)
-- Run in Supabase SQL Editor.

select 'profiles' as table_name, count(*) as row_count from public.profiles
union all select 'system_settings', count(*) from public.system_settings
union all select 'subjects', count(*) from public.subjects
union all select 'student_subjects', count(*) from public.student_subjects
union all select 'quizzes', count(*) from public.quizzes
union all select 'questions', count(*) from public.questions
union all select 'quiz_attempts', count(*) from public.quiz_attempts
union all select 'assignments', count(*) from public.assignments
union all select 'submissions', count(*) from public.submissions
union all select 'notifications', count(*) from public.notifications
order by table_name;

