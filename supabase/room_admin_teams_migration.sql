-- ==============================================================================
-- HUMAN BENCHMARK: ROOM ADMIN (SOLE TEAM MANAGER) MIGRATION
-- Run this in your Supabase SQL Editor AFTER:
--   1. supabase/team_battles_migration.sql
--   2. supabase/global_teams_migration.sql
--   3. supabase/team_auth_and_delete_migration.sql
--   4. supabase/seo_team_pages_migration.sql
-- https://supabase.com/dashboard/project/_/sql
-- Safe to run multiple times (idempotent).
-- ==============================================================================

-- 1. Track the room creator (sole admin) on public.battle_rooms
ALTER TABLE public.battle_rooms
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_battle_rooms_created_by
  ON public.battle_rooms (created_by);

-- 2. Backfill existing team rooms where created_by is NULL using the earliest team creator
--    (automatically assigns rooms created after team_auth_and_delete_migration.sql
--     to the user who launched the first teams in that room).
UPDATE public.battle_rooms br
SET created_by = sub.owner_id
FROM (
  SELECT DISTINCT ON (bt.room_id)
    bt.room_id,
    bt.created_by AS owner_id
  FROM public.battle_teams bt
  WHERE bt.created_by IS NOT NULL
  ORDER BY bt.room_id, bt.created_at ASC
) sub
WHERE br.id = sub.room_id
  AND br.mode = 'team'
  AND br.created_by IS NULL;

-- 3. Tighten battle_rooms INSERT policy:
--    - Guests can still create Solo rooms (mode = 'solo').
--    - Team rooms require a logged-in account and store created_by = auth.uid().
DROP POLICY IF EXISTS "Anyone can create a battle room" ON public.battle_rooms;
DROP POLICY IF EXISTS "Guests can create solo rooms and users can create team rooms" ON public.battle_rooms;

CREATE POLICY "Guests can create solo rooms and users can create team rooms"
  ON public.battle_rooms FOR INSERT
  WITH CHECK (
    (mode = 'solo')
    OR (mode = 'team' AND auth.uid() IS NOT NULL AND created_by = auth.uid())
  );

-- 4. Lock battle_teams INSERT, UPDATE, and DELETE strictly to the room admin
--    (the owner of public.battle_rooms.created_by).
--    No third party — logged in or guest — can add, edit, or delete teams.
--    Because DELETE checks the ROOM admin, the admin can also delete any
--    interfering team previously added by someone else!
DROP POLICY IF EXISTS "Anyone can create a battle team" ON public.battle_teams;
DROP POLICY IF EXISTS "Authenticated users can create a battle team" ON public.battle_teams;
DROP POLICY IF EXISTS "Only room admin can create battle teams" ON public.battle_teams;

CREATE POLICY "Only room admin can create battle teams"
  ON public.battle_teams FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND created_by = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.battle_rooms br
      WHERE br.id = room_id
        AND br.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Only room admin can edit battle teams" ON public.battle_teams;

CREATE POLICY "Only room admin can edit battle teams"
  ON public.battle_teams FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.battle_rooms br
      WHERE br.id = room_id
        AND br.created_by = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.battle_rooms br
      WHERE br.id = room_id
        AND br.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Team creators can delete their own battle teams" ON public.battle_teams;
DROP POLICY IF EXISTS "Only room admin can delete battle teams" ON public.battle_teams;

CREATE POLICY "Only room admin can delete battle teams"
  ON public.battle_teams FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.battle_rooms br
      WHERE br.id = room_id
        AND br.created_by = auth.uid()
    )
  );

-- NOTE:
-- - public.battle_teams SELECT stays open so anyone can browse teams.
-- - public.battle_scores SELECT and INSERT stay open so guests WITHOUT an account
--   can still join any existing team and submit scores.
-- - public.battle_scores.team_id uses ON DELETE SET NULL, so deleting a team keeps
--   individual player scores intact in "All Players".

-- ==============================================================================
-- OPTIONAL: Inspect or Claim Legacy Rooms (where created_by IS NULL)
-- ==============================================================================
/*
-- Check any team rooms that still have no assigned admin:
SELECT room_code, slug, title, host_name, game_name, created_at
FROM public.battle_rooms
WHERE mode = 'team' AND created_by IS NULL
ORDER BY created_at DESC;

-- Claim a specific legacy room using your account email:
UPDATE public.battle_rooms
SET created_by = (SELECT id FROM auth.users WHERE email = 'your-email@example.com' LIMIT 1)
WHERE room_code = 'REPLACE_WITH_ROOM_CODE';
*/
