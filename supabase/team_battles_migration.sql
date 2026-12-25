-- ==============================================================================
-- HUMAN BENCHMARK: TEAM BATTLES MIGRATION
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql
-- Safe to run multiple times (idempotent).
-- ==============================================================================

-- 1. Extend battle_rooms to support 'solo' (max 100) and 'team' (unlimited) modes
ALTER TABLE public.battle_rooms
  ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'solo';

-- Add CHECK constraint only if it doesn't exist yet
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'battle_rooms_mode_check'
      AND conrelid = 'public.battle_rooms'::regclass
  ) THEN
    ALTER TABLE public.battle_rooms
      ADD CONSTRAINT battle_rooms_mode_check CHECK (mode IN ('solo', 'team'));
  END IF;
END $$;

-- Allow max_players to be NULL for team rooms (meaning unlimited players)
ALTER TABLE public.battle_rooms
  ALTER COLUMN max_players DROP NOT NULL;

-- 2. Create battle_teams table (unlimited teams per room, unlimited players per team)
CREATE TABLE IF NOT EXISTS public.battle_teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.battle_rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 30),
  color TEXT NOT NULL DEFAULT '#10b981',
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security on battle_teams
ALTER TABLE public.battle_teams ENABLE ROW LEVEL SECURITY;

-- Policies (match existing frictionless no-auth battle rooms model)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'battle_teams'
      AND policyname = 'Battle teams are readable by everyone'
  ) THEN
    CREATE POLICY "Battle teams are readable by everyone"
      ON public.battle_teams FOR SELECT
      USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'battle_teams'
      AND policyname = 'Anyone can create a battle team'
  ) THEN
    CREATE POLICY "Anyone can create a battle team"
      ON public.battle_teams FOR INSERT
      WITH CHECK (true);
  END IF;
END $$;

-- Case-insensitive unique team name per room + fast room lookup index
CREATE UNIQUE INDEX IF NOT EXISTS idx_battle_teams_room_lower_name
  ON public.battle_teams (room_id, LOWER(TRIM(name)));

CREATE INDEX IF NOT EXISTS idx_battle_teams_room
  ON public.battle_teams (room_id);

-- 3. Link battle_scores to an optional team
ALTER TABLE public.battle_scores
  ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES public.battle_teams(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_battle_scores_team
  ON public.battle_scores (team_id);

-- 4. Guard integrity: ensure submitted team_id belongs to the same room_id
CREATE OR REPLACE FUNCTION public.validate_battle_score_team_room()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.team_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.battle_teams t
      WHERE t.id = NEW.team_id
        AND t.room_id = NEW.room_id
    ) THEN
      RAISE EXCEPTION 'Selected team does not belong to this battle room';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_battle_score_team_room ON public.battle_scores;

CREATE TRIGGER trg_validate_battle_score_team_room
  BEFORE INSERT OR UPDATE ON public.battle_scores
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_battle_score_team_room();

-- 5. Enable Supabase Realtime for battle_teams (safe if already added)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'battle_teams'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.battle_teams;
  END IF;
END $$;
