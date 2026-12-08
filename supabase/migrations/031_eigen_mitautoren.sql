-- 031: Mitautorinnen und Mitautoren beim eigenen Material (08.12.2026)
-- Bis zu drei registrierte Konten: [{ id, name, email }]. Geschrieben wird die
-- Form nur serverseitig (lib/mitautoren.ts). Idempotent.
alter table public.einheit_feedbacks
  add column if not exists eigen_mitautoren jsonb not null default '[]';

notify pgrst, 'reload schema';
