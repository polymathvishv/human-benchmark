-- ==============================================================================
-- HUMAN BENCHMARK: MINIMUM REACTION TIME LIMIT (50 ms)
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/_/sql
-- Removes existing impossible < 50 ms rows and blocks future inserts < 50 ms.
-- Safe to run multiple times (idempotent).
-- ==============================================================================

-- 1. Remove existing impossible reaction time scores (< 50 ms)
DELETE FROM public.scores
WHERE game_id IN ('reaction-time', 'audio-reaction-time', 'choice-reaction-time')
  AND score < 50;

DELETE FROM public.battle_scores bs
USING public.battle_rooms br
WHERE bs.room_id = br.id
  AND br.game_id IN ('reaction-time', 'audio-reaction-time', 'choice-reaction-time')
  AND bs.score < 50;

-- 2. Database-level CHECK constraint on public.scores
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'scores_reaction_time_min_check'
      AND conrelid = 'public.scores'::regclass
  ) THEN
    ALTER TABLE public.scores
      ADD CONSTRAINT scores_reaction_time_min_check
      CHECK (
        game_id NOT IN ('reaction-time', 'audio-reaction-time', 'choice-reaction-time')
        OR score >= 50
      );
  END IF;
END $$;

-- 3. Trigger on public.battle_scores to enforce >= 50 ms for reaction time rooms
CREATE OR REPLACE FUNCTION public.validate_battle_score_min_limit()
RETURNS TRIGGER AS $$
DECLARE
  v_game_id TEXT;
BEGIN
  SELECT game_id INTO v_game_id
  FROM public.battle_rooms
  WHERE id = NEW.room_id;

  IF v_game_id IN ('reaction-time', 'audio-reaction-time', 'choice-reaction-time')
     AND NEW.score < 50 THEN
    RAISE EXCEPTION 'Reaction time score must be at least 50 ms';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_battle_score_min_limit ON public.battle_scores;

CREATE TRIGGER trg_validate_battle_score_min_limit
  BEFORE INSERT OR UPDATE ON public.battle_scores
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_battle_score_min_limit();
