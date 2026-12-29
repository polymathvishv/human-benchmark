-- ==============================================================================
-- HUMAN BENCHMARK: SEO-INDEXABLE TEAM BATTLE PAGES MIGRATION (/teams/:slug)
-- Run this in your Supabase SQL Editor AFTER:
--   1. supabase/team_battles_migration.sql
--   2. supabase/global_teams_migration.sql
--   3. supabase/team_auth_and_delete_migration.sql
-- https://supabase.com/dashboard/project/_/sql
-- Safe to run multiple times (idempotent).
-- ==============================================================================

-- 1. Add immutable SEO slug + curation/indexability flags to battle_rooms
ALTER TABLE public.battle_rooms
  ADD COLUMN IF NOT EXISTS slug TEXT;

ALTER TABLE public.battle_rooms
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;

-- Sticky one-way flag: once approved as true, never automatically flips back to false
-- when scores change or a team is modified/deleted.
ALTER TABLE public.battle_rooms
  ADD COLUMN IF NOT EXISTS is_indexable BOOLEAN NOT NULL DEFAULT false;

-- Unique constraint on slug (allows multiple NULLs for solo rooms)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'battle_rooms_slug_unique'
      AND conrelid = 'public.battle_rooms'::regclass
  ) THEN
    ALTER TABLE public.battle_rooms
      ADD CONSTRAINT battle_rooms_slug_unique UNIQUE (slug);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_battle_rooms_seo_indexable
  ON public.battle_rooms (is_public, is_featured, is_indexable)
  WHERE mode = 'team';

-- 2. Backfill immutable SEO slugs for existing mode = 'team' rows missing one
DO $$
DECLARE
  r RECORD;
  v_team_label TEXT;
  v_base_text TEXT;
  v_base_slug TEXT;
  v_game_slug TEXT;
  v_candidate TEXT;
  v_exists BOOLEAN;
BEGIN
  FOR r IN
    SELECT id, room_code, title, game_id, game_name
    FROM public.battle_rooms
    WHERE mode = 'team'
      AND (slug IS NULL OR TRIM(slug) = '')
    ORDER BY created_at ASC
  LOOP
    -- Build label from title, or up to first 2 team names ("Alpha vs Sunday")
    IF r.title IS NOT NULL AND TRIM(r.title) <> '' THEN
      v_base_text := TRIM(r.title);
    ELSE
      SELECT STRING_AGG(name, ' vs ')
      INTO v_team_label
      FROM (
        SELECT name
        FROM public.battle_teams
        WHERE room_id = r.id
        ORDER BY created_at ASC
        LIMIT 2
      ) t;
      v_base_text := COALESCE(NULLIF(TRIM(v_team_label), ''), r.game_name);
    END IF;

    v_base_slug := TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(v_base_text), '[^a-z0-9]+', '-', 'g'));
    v_game_slug := TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(COALESCE(r.game_id, r.game_name)), '[^a-z0-9]+', '-', 'g'));

    IF v_base_slug = '' THEN
      v_base_slug := v_game_slug;
    ELSIF v_game_slug <> '' AND POSITION(v_game_slug IN v_base_slug) = 0 THEN
      v_base_slug := v_base_slug || '-' || v_game_slug;
    END IF;

    -- Keep slug concise (max 80 chars before optional collision suffix)
    v_base_slug := TRIM(BOTH '-' FROM LEFT(v_base_slug, 80));
    v_candidate := v_base_slug;

    SELECT EXISTS (
      SELECT 1 FROM public.battle_rooms WHERE slug = v_candidate AND id <> r.id
    ) INTO v_exists;

    IF v_exists THEN
      v_candidate := v_base_slug || '-' || LOWER(LEFT(r.room_code, 4));
      SELECT EXISTS (
        SELECT 1 FROM public.battle_rooms WHERE slug = v_candidate AND id <> r.id
      ) INTO v_exists;
      IF v_exists THEN
        v_candidate := v_base_slug || '-' || LOWER(r.room_code);
      END IF;
    END IF;

    UPDATE public.battle_rooms
    SET slug = v_candidate
    WHERE id = r.id;
  END LOOP;
END $$;

-- 3. Accurate SQL view for SEO eligibility & moderation review
--    Computes COUNT(*) directly in Postgres (never hits PostgREST's 1,000-row cap).
CREATE OR REPLACE VIEW public.seo_eligible_team_rooms
WITH (security_invoker = true) AS
WITH team_counts AS (
  SELECT
    bs.room_id,
    bs.team_id,
    COUNT(*)::INT AS team_player_count
  FROM public.battle_scores bs
  WHERE bs.team_id IS NOT NULL
  GROUP BY bs.room_id, bs.team_id
),
room_stats AS (
  SELECT
    br.id AS room_id,
    br.room_code,
    br.slug,
    br.title,
    br.game_id,
    br.game_name,
    br.is_public,
    br.is_featured,
    br.is_indexable,
    br.created_at,
    COALESCE((SELECT COUNT(*)::INT FROM public.battle_scores bs WHERE bs.room_id = br.id), 0) AS total_participants,
    COALESCE((SELECT COUNT(*)::INT FROM public.battle_teams bt WHERE bt.room_id = br.id), 0) AS total_teams,
    COALESCE((SELECT COUNT(*)::INT FROM team_counts tc WHERE tc.room_id = br.id AND tc.team_player_count >= 5), 0) AS active_teams_5plus
  FROM public.battle_rooms br
  WHERE br.mode = 'team'
)
SELECT
  rs.*,
  (
    rs.is_public = true
    AND rs.total_participants >= 50
    AND rs.active_teams_5plus >= 2
  ) AS meets_seo_threshold,
  (
    rs.is_public = true
    AND (rs.is_featured = true OR rs.is_indexable = true)
  ) AS currently_indexable
FROM room_stats rs;

GRANT SELECT ON public.seo_eligible_team_rooms TO anon, authenticated;

-- ==============================================================================
-- OPTIONAL: Mark Official Featured Rivalries as Indexable Immediately
-- Uncomment and run once your curated global rivalries exist in battle_rooms:
-- ==============================================================================
/*
UPDATE public.battle_rooms
SET is_featured = true
WHERE mode = 'team'
  AND is_public = true
  AND (
    room_code IN ('INDUSA01', 'USACHN01', 'BRAARG01')
    OR LOWER(TRIM(COALESCE(title, ''))) IN (
      'usa vs china',
      'india vs usa',
      'brazil vs argentina'
    )
  );
*/

-- ==============================================================================
-- MODERATION WORKFLOW: Review & Approve Qualified User Rooms
-- Non-featured rooms are NEVER auto-promoted blindly.
-- Run this query periodically to review candidates meeting >= 50 participants
-- and >= 2 teams with >= 5 players each:
-- ==============================================================================
/*
SELECT
  slug,
  title,
  game_name,
  room_code,
  total_participants,
  active_teams_5plus,
  total_teams,
  created_at
FROM public.seo_eligible_team_rooms
WHERE meets_seo_threshold = true
  AND currently_indexable = false
ORDER BY total_participants DESC, created_at DESC;

-- Approve a single reviewed room (sticky one-way flag — stays true):
UPDATE public.battle_rooms
SET is_indexable = true
WHERE mode = 'team'
  AND is_public = true
  AND slug = 'replace-with-reviewed-slug';

-- Or verify all currently indexed rooms that appear in /sitemap-teams.xml:
SELECT slug, room_code, title, game_name, is_featured, is_indexable, total_participants, active_teams_5plus
FROM public.seo_eligible_team_rooms
WHERE currently_indexable = true
ORDER BY is_featured DESC, total_participants DESC;
*/
