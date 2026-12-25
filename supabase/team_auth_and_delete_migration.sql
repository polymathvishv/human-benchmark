-- ==============================================================================
-- HUMAN BENCHMARK: TEAM CREATOR AUTH & DELETE MIGRATION
-- Run this in your Supabase SQL Editor AFTER:
--   1. supabase/team_battles_migration.sql
--   2. supabase/global_teams_migration.sql
-- https://supabase.com/dashboard/project/_/sql
-- Safe to run multiple times (idempotent).
-- ==============================================================================

-- 1. Track which Human Benchmark user created each team
--    (Existing/seeded teams stay NULL; only their creator can delete a team.)
ALTER TABLE public.battle_teams
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_battle_teams_created_by
  ON public.battle_teams (created_by);

-- 2. Replace open INSERT policy with authenticated-only creator policy
DROP POLICY IF EXISTS "Anyone can create a battle team" ON public.battle_teams;
DROP POLICY IF EXISTS "Authenticated users can create a battle team" ON public.battle_teams;

CREATE POLICY "Authenticated users can create a battle team"
  ON public.battle_teams FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

-- 3. Allow ONLY the team creator to delete their own team
DROP POLICY IF EXISTS "Team creators can delete their own battle teams" ON public.battle_teams;

CREATE POLICY "Team creators can delete their own battle teams"
  ON public.battle_teams FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- NOTE:
-- - "Battle teams are readable by everyone" (SELECT) remains open so guests can browse teams.
-- - public.battle_scores SELECT and INSERT remain open so guests WITHOUT an account
--   can still join any existing team and submit scores.
-- - public.battle_scores.team_id uses ON DELETE SET NULL, so deleting a team keeps
--   individual player scores intact in the room's "All Players" leaderboard.
