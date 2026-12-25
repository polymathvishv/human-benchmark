-- ==============================================================================
-- HUMAN BENCHMARK: GLOBAL PERMANENT TEAMS MIGRATION
-- Run this in your Supabase SQL Editor AFTER team_battles_migration.sql:
-- https://supabase.com/dashboard/project/_/sql
-- Safe to run multiple times (idempotent).
-- ==============================================================================

-- 1. Allow permanent battle rooms (expires_at = NULL for team rooms)
ALTER TABLE public.battle_rooms
  ALTER COLUMN expires_at DROP NOT NULL;

-- 2. Add optional battle title (e.g. 'India vs USA', 'Gujarat vs Maharashtra')
--    and public discovery flag (so global team fights appear on /teams & /battle)
ALTER TABLE public.battle_rooms
  ADD COLUMN IF NOT EXISTS title TEXT;

ALTER TABLE public.battle_rooms
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT true;

-- Convert all existing team rooms to permanent (no 48-hour expiry)
UPDATE public.battle_rooms
SET expires_at = NULL
WHERE mode = 'team' AND expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_battle_rooms_public_mode
  ON public.battle_rooms (mode, is_public, created_at DESC);

-- 3. Give every team a unique shareable team_code (e.g. 'IND4K9')
--    so players can paste a team code to jump directly into that team
ALTER TABLE public.battle_teams
  ADD COLUMN IF NOT EXISTS team_code TEXT;

-- Backfill any existing teams missing a team_code
UPDATE public.battle_teams
SET team_code = UPPER(SUBSTRING(MD5(RANDOM()::TEXT || id::TEXT) FROM 1 FOR 6))
WHERE team_code IS NULL OR TRIM(team_code) = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_battle_teams_code
  ON public.battle_teams (UPPER(team_code))
  WHERE team_code IS NOT NULL;

-- 4. Guard room_code / team_code search performance
CREATE INDEX IF NOT EXISTS idx_battle_teams_name_lower
  ON public.battle_teams (LOWER(TRIM(name)));

-- ==============================================================================
-- OPTIONAL: Launch Famous Global Team Fights (Permanent, Unlimited Players)
-- Uncomment and run once if you want these live immediately on /teams!
-- ==============================================================================
/*
DO $$
DECLARE
  r_ind_usa UUID;
  r_ind_pak UUID;
  r_guj_mh  UUID;
BEGIN
  -- 1. India vs USA (Reaction Time)
  INSERT INTO public.battle_rooms (room_code, host_name, game_id, game_name, mode, max_players, expires_at, title, is_public)
  VALUES ('INDUSA01', 'Human Benchmark', 'reaction-time', 'Reaction Time', 'team', NULL, NULL, 'India vs USA', true)
  ON CONFLICT (room_code) DO NOTHING;
  SELECT id INTO r_ind_usa FROM public.battle_rooms WHERE room_code = 'INDUSA01';
  IF r_ind_usa IS NOT NULL THEN
    INSERT INTO public.battle_teams (room_id, name, color, team_code) VALUES
      (r_ind_usa, 'India', '#f97316', 'IND101'),
      (r_ind_usa, 'USA',   '#3b82f6', 'USA101')
    ON CONFLICT DO NOTHING;
  END IF;

  -- 2. India vs Pakistan (Reaction Time)
  INSERT INTO public.battle_rooms (room_code, host_name, game_id, game_name, mode, max_players, expires_at, title, is_public)
  VALUES ('INDPAK01', 'Human Benchmark', 'reaction-time', 'Reaction Time', 'team', NULL, NULL, 'India vs Pakistan', true)
  ON CONFLICT (room_code) DO NOTHING;
  SELECT id INTO r_ind_pak FROM public.battle_rooms WHERE room_code = 'INDPAK01';
  IF r_ind_pak IS NOT NULL THEN
    INSERT INTO public.battle_teams (room_id, name, color, team_code) VALUES
      (r_ind_pak, 'India',    '#f97316', 'IND202'),
      (r_ind_pak, 'Pakistan', '#10b981', 'PAK202')
    ON CONFLICT DO NOTHING;
  END IF;

  -- 3. Gujarat vs Maharashtra (Reaction Time)
  INSERT INTO public.battle_rooms (room_code, host_name, game_id, game_name, mode, max_players, expires_at, title, is_public)
  VALUES ('GUJMAH01', 'Human Benchmark', 'reaction-time', 'Reaction Time', 'team', NULL, NULL, 'Gujarat vs Maharashtra', true)
  ON CONFLICT (room_code) DO NOTHING;
  SELECT id INTO r_guj_mh FROM public.battle_rooms WHERE room_code = 'GUJMAH01';
  IF r_guj_mh IS NOT NULL THEN
    INSERT INTO public.battle_teams (room_id, name, color, team_code) VALUES
      (r_guj_mh, 'Gujarat',     '#f59e0b', 'GUJ303'),
      (r_guj_mh, 'Maharashtra', '#8b5cf6', 'MAH303')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
*/
