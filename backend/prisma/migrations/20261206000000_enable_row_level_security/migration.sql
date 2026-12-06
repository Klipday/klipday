-- Defense in depth for Supabase: the app reaches Postgres only through Prisma as the table owner
-- (which bypasses RLS), so enabling RLS with zero policies blocks the anon/authenticated roles
-- from reading or writing any table if the Supabase Data API is ever exposed.
-- New tables are NOT covered automatically: every migration that creates a table must also run
-- ALTER TABLE ... ENABLE ROW LEVEL SECURITY for it.
DO $$
DECLARE
  target_table text;
BEGIN
  FOR target_table IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target_table);
  END LOOP;
END $$;
