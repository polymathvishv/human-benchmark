import { supabase } from '../lib/supabase';
import { isValidGameScore } from './scoreService';

export type BattleMode = 'solo' | 'team';

export const MIN_TEAMS_PER_BATTLE = 2;

export interface BattleTeamColor {
  id: string;
  label: string;
  hex: string;
}

export const TEAM_COLORS: readonly BattleTeamColor[] = [
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'blue', label: 'Blue', hex: '#3b82f6' },
  { id: 'rose', label: 'Rose', hex: '#f43f5e' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'orange', label: 'Orange', hex: '#f97316' },
  { id: 'pink', label: 'Pink', hex: '#ec4899' },
  { id: 'teal', label: 'Teal', hex: '#14b8a6' },
  { id: 'indigo', label: 'Indigo', hex: '#6366f1' },
  { id: 'red', label: 'Red', hex: '#ef4444' },
  { id: 'yellow', label: 'Yellow', hex: '#eab308' },
  { id: 'lime', label: 'Lime', hex: '#84cc16' },
  { id: 'sky', label: 'Sky', hex: '#0ea5e9' },
  { id: 'purple', label: 'Purple', hex: '#a855f7' },
  { id: 'fuchsia', label: 'Fuchsia', hex: '#d946ef' },
  { id: 'gold', label: 'Gold', hex: '#fbbf24' },
  { id: 'slate', label: 'Slate', hex: '#94a3b8' },
] as const;

const ALLOWED_TEAM_COLOR_SET = new Set<string>(TEAM_COLORS.map(c => c.hex.toLowerCase()));

export function sanitizeTeamColor(color: string | null | undefined): string {
  if (!color) return TEAM_COLORS[0].hex;
  const normalized = color.trim().toLowerCase();
  return ALLOWED_TEAM_COLOR_SET.has(normalized) ? normalized : TEAM_COLORS[0].hex;
}

/**
 * Display title for a battle room. Falls back to team names when no custom title is set
 * (e.g. "Alpha vs SUNDAY Reaction Time Team Battle").
 */
export function formatBattleRoomTitle(
  customTitle: string | null | undefined,
  gameName: string,
  mode: BattleMode,
  teamNames: string[] = []
): string {
  const trimmed = customTitle?.trim();
  if (trimmed) return trimmed;
  if (mode !== 'team') return `${gameName} Battle`;

  const names = teamNames.map(n => n.trim()).filter(Boolean);
  if (names.length === 0) return `${gameName} Team Battle`;
  if (names.length === 1) return `${names[0]} ${gameName} Team Battle`;
  if (names.length <= 3) return `${names.join(' vs ')} ${gameName} Team Battle`;
  return `${names[0]} vs ${names[1]} (+${names.length - 2} more) ${gameName} Team Battle`;
}

export const BATTLE_GAME_PATHS: Record<string, string> = {
  'reaction-time': '/reaction-time',
  'audio-reaction-time': '/audio-reaction-time',
  'choice-reaction-time': '/choice-reaction-time',
  'stroop-test': '/stroop-test',
  'aim-trainer': '/aim-trainer',
  'typing': '/typing',
  'mobile-typing': '/mobile-typing',
  'sequence-memory': '/sequence-memory',
  'visual-memory': '/visual-memory',
  'corsi-block-test': '/corsi-block-test',
  'dual-n-back': '/dual-n-back',
  'schulte-table': '/schulte-table',
  'number-memory': '/number-memory',
  'verbal-memory': '/verbal-memory',
  'chimp-test': '/chimp-test',
};

const LOWER_IS_BETTER_GAMES = new Set<string>([
  'reaction-time',
  'audio-reaction-time',
  'choice-reaction-time',
  'stroop-test',
  'aim-trainer',
  'schulte-table',
]);

export interface BattleTeamDraft {
  name: string;
  color: string;
}

export interface BattleTeam {
  id: string;
  roomId: string;
  name: string;
  color: string;
  teamCode: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface BattleRoom {
  id: string;
  roomCode: string;
  slug: string | null;
  hostName: string;
  title: string | null;
  gameId: string;
  gameName: string;
  mode: BattleMode;
  maxPlayers: number | null; // null means unlimited (team battles)
  isPublic: boolean;
  isFeatured: boolean;
  isIndexable: boolean;
  isPermanent: boolean;
  createdBy: string | null;
  createdAt: string;
  expiresAt: string | null; // null means never expires (team battles)
}

export interface BattleScore {
  id: number;
  roomId: string;
  teamId: string | null;
  teamName: string | null;
  teamColor: string | null;
  playerName: string;
  score: number;
  createdAt: string;
}

export interface BattleTeamStanding {
  team: BattleTeam;
  playerCount: number;
  averageScore: number | null;
  bestScore: number | null;
  mvpName: string | null;
  scores: BattleScore[];
}

export interface BattleRoomWithScores extends BattleRoom {
  scores: BattleScore[];
  teams: BattleTeam[];
  teamStandings: BattleTeamStanding[];
  isExpired: boolean;
  isFull: boolean;
  isUnlimited: boolean;
  playerCount: number;
}

export interface GlobalTeamBattleRoom {
  id: string;
  roomCode: string;
  slug: string | null;
  title: string;
  hostName: string;
  gameId: string;
  gameName: string;
  isFeatured: boolean;
  isIndexable: boolean;
  createdBy: string | null;
  playerCount: number;
  teamCount: number;
  teamStandings: BattleTeamStanding[];
  createdAt: string;
}

export interface GlobalTopTeamEntry {
  teamId: string;
  teamCode: string | null;
  teamName: string;
  teamColor: string;
  createdBy: string | null;
  roomId: string;
  roomCode: string;
  roomSlug: string | null;
  roomTitle: string;
  roomCreatedBy: string | null;
  gameId: string;
  gameName: string;
  playerCount: number;
  averageScore: number | null;
  bestScore: number | null;
  mvpName: string | null;
  createdAt: string;
}

export interface GlobalTeamDirectory {
  rooms: GlobalTeamBattleRoom[];
  topTeams: GlobalTopTeamEntry[];
  totalPlayers: number;
  totalTeams: number;
  migrationNeeded?: boolean;
}

export type CodeLookupResult =
  | { kind: 'room'; roomCode: string; roomSlug?: string | null }
  | { kind: 'team'; roomCode: string; roomSlug?: string | null; teamCode: string; teamName: string }
  | { kind: 'not_found' };

export interface CreateBattleRoomOptions {
  mode?: BattleMode;
  title?: string;
  isPublic?: boolean;
  initialTeams?: BattleTeamDraft[];
}

export type CreateBattleRoomResult =
  | { ok: true; roomCode: string; roomId: string; slug?: string | null; teamWarning?: string }
  | { ok: false; error: 'auth_required' | 'teams_required' | 'migration_required' | 'error'; message: string };

export type CreateBattleTeamResult =
  | { success: true; team: BattleTeam }
  | {
      success: false;
      reason: 'auth_required' | 'not_admin' | 'expired' | 'invalid_name' | 'duplicate_name' | 'migration_required' | 'error';
    };

export type UpdateBattleTeamResult =
  | { success: true; team: BattleTeam }
  | {
      success: false;
      reason: 'auth_required' | 'not_admin' | 'invalid_name' | 'duplicate_name' | 'migration_required' | 'error';
      message: string;
    };

export type DeleteBattleTeamResult =
  | { success: true }
  | {
      success: false;
      reason: 'auth_required' | 'not_admin' | 'min_teams' | 'migration_required' | 'error';
      message: string;
    };

export type SubmitResult =
  | { success: true }
  | {
      success: false;
      reason: 'expired' | 'full' | 'duplicate_name' | 'team_required' | 'invalid_team' | 'invalid_score' | 'error';
    };

function isMissingSchemaError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code && ['42703', '42P01', 'PGRST204', 'PGRST205'].includes(error.code)) {
    return true;
  }
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('battle_teams') ||
    msg.includes('team_id') ||
    msg.includes('team_code') ||
    msg.includes('created_by') ||
    msg.includes('is_public') ||
    msg.includes('is_featured') ||
    msg.includes('is_indexable') ||
    (msg.includes('slug') && (msg.includes('column') || msg.includes('schema cache'))) ||
    (msg.includes('column') && (msg.includes('mode') || msg.includes('title')) && msg.includes('does not exist'))
  );
}

/**
 * Generate a unique alphanumeric code (omitting ambiguous chars 0,O,I,1)
 */
function generateCode(length: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Compute ranked team standings using each team's average score
 * so unlimited-size teams compete fairly regardless of headcount.
 */
function computeTeamStandings(
  teams: BattleTeam[],
  sortedScores: BattleScore[],
  gameId: string
): BattleTeamStanding[] {
  const lowerBetter = isLowerBetter(gameId);
  const scoresByTeam = new Map<string, BattleScore[]>();

  for (const s of sortedScores) {
    if (!s.teamId) continue;
    const list = scoresByTeam.get(s.teamId);
    if (list) list.push(s);
    else scoresByTeam.set(s.teamId, [s]);
  }

  const standings: BattleTeamStanding[] = teams.map(team => {
    const teamScores = scoresByTeam.get(team.id) || []; // already sorted best->worst
    const playerCount = teamScores.length;
    if (playerCount === 0) {
      return {
        team,
        playerCount: 0,
        averageScore: null,
        bestScore: null,
        mvpName: null,
        scores: [],
      };
    }

    const total = teamScores.reduce((sum, entry) => sum + entry.score, 0);
    const averageScore = total / playerCount;
    const best = teamScores[0];

    return {
      team,
      playerCount,
      averageScore,
      bestScore: best.score,
      mvpName: best.playerName,
      scores: teamScores,
    };
  });

  return standings.sort((a, b) => {
    if (a.averageScore === null && b.averageScore === null) {
      return new Date(a.team.createdAt).getTime() - new Date(b.team.createdAt).getTime();
    }
    if (a.averageScore === null) return 1;
    if (b.averageScore === null) return -1;

    if (a.averageScore !== b.averageScore) {
      return lowerBetter ? a.averageScore - b.averageScore : b.averageScore - a.averageScore;
    }

    if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
    if (a.bestScore !== null && b.bestScore !== null && a.bestScore !== b.bestScore) {
      return lowerBetter ? a.bestScore - b.bestScore : b.bestScore - a.bestScore;
    }
    return a.team.name.localeCompare(b.team.name);
  });
}

function mapTeamRow(row: {
  id: string;
  room_id: string;
  name: string;
  color: string;
  team_code?: string | null;
  created_by?: string | null;
  created_at: string;
}): BattleTeam {
  return {
    id: row.id,
    roomId: row.room_id,
    name: row.name,
    color: sanitizeTeamColor(row.color),
    teamCode: row.team_code ? row.team_code.toUpperCase() : null,
    createdBy: typeof row.created_by === 'string' ? row.created_by : null,
    createdAt: row.created_at,
  };
}

/**
 * Build the canonical route path for a team battle (prefers /teams/:slug, falls back to /battle/:roomCode).
 */
export function getTeamBattlePath(
  roomCode: string,
  slug?: string | null,
  teamCode?: string | null
): string {
  const base = slug && slug.trim() ? `/teams/${encodeURIComponent(slug.trim())}` : `/battle/${roomCode}`;
  return teamCode ? `${base}?team=${encodeURIComponent(teamCode)}` : base;
}

function slugifySegment(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Generate a collision-free immutable SEO slug for a new team battle room
 * (e.g., "india-vs-usa-reaction-time").
 */
async function generateUniqueTeamSlug(
  title: string | null,
  gameId: string,
  gameName: string,
  teamNames: string[],
  roomCode: string
): Promise<string> {
  const cleanTeamNames = teamNames.map(n => n.trim()).filter(Boolean).slice(0, 2);
  const labelSource = title?.trim() || cleanTeamNames.join(' vs ') || gameName;
  let baseSlug = slugifySegment(labelSource);
  const gameSlug = slugifySegment(gameId || gameName);

  if (!baseSlug) {
    baseSlug = gameSlug || `team-battle-${roomCode.toLowerCase()}`;
  } else if (gameSlug && !baseSlug.includes(gameSlug)) {
    baseSlug = `${baseSlug}-${gameSlug}`;
  }

  baseSlug = baseSlug.slice(0, 80).replace(/^-+|-+$/g, '');
  let candidate = baseSlug;

  const { data: firstHit, error: firstErr } = await supabase
    .from('battle_rooms')
    .select('id')
    .eq('slug', candidate)
    .maybeSingle();

  // If slug column hasn't been migrated yet, skip extra checks and return candidate
  if (firstErr && isMissingSchemaError(firstErr)) return candidate;
  if (!firstHit) return candidate;

  candidate = `${baseSlug}-${roomCode.slice(0, 4).toLowerCase()}`;
  const { data: secondHit } = await supabase
    .from('battle_rooms')
    .select('id')
    .eq('slug', candidate)
    .maybeSingle();

  if (!secondHit) return candidate;
  return `${baseSlug}-${roomCode.toLowerCase()}`;
}

/**
 * Create a new solo (48h, max 100) or team (permanent, unlimited) battle room
 */
export async function createBattleRoom(
  hostName: string,
  gameId: string,
  gameName: string,
  options: CreateBattleRoomOptions = {}
): Promise<CreateBattleRoomResult> {
  const mode: BattleMode = options.mode === 'team' ? 'team' : 'solo';
  const trimmedTitle = options.title?.trim().slice(0, 60) || null;
  const isPublic = mode === 'team' ? (options.isPublic ?? true) : false;

  try {
    // Only authenticated Human Benchmark accounts can create a team battle room / teams
    let currentUserId: string | null = null;
    const preparedTeams: Array<{
      name: string;
      color: string;
      team_code: string;
      created_by: string;
    }> = [];

    if (mode === 'team') {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        return {
          ok: false,
          error: 'auth_required',
          message: 'Please create a free Human Benchmark account (or log in) to make a team.',
        };
      }
      currentUserId = authData.user.id;

      // Require at least 2 unique, non-empty teams BEFORE creating the room
      const seen = new Set<string>();
      for (const draft of options.initialTeams || []) {
        const trimmedName = draft.name.trim();
        if (!trimmedName) continue;
        if (trimmedName.length > 30) {
          return {
            ok: false,
            error: 'teams_required',
            message: `Team name "${trimmedName}" must be 30 characters or less.`,
          };
        }
        const lower = trimmedName.toLowerCase();
        if (seen.has(lower)) {
          return {
            ok: false,
            error: 'teams_required',
            message: `Duplicate team name "${trimmedName}". Please give each team a unique name.`,
          };
        }
        seen.add(lower);
        preparedTeams.push({
          name: trimmedName,
          color: sanitizeTeamColor(draft.color),
          team_code: generateCode(6),
          created_by: currentUserId,
        });
      }

      if (preparedTeams.length < MIN_TEAMS_PER_BATTLE) {
        return {
          ok: false,
          error: 'teams_required',
          message: `Please create at least ${MIN_TEAMS_PER_BATTLE} unique teams to start a team battle.`,
        };
      }
    }

    let roomCode = generateCode(8);
    let attempts = 0;

    while (attempts < 5) {
      const { data: existing } = await supabase
        .from('battle_rooms')
        .select('id')
        .eq('room_code', roomCode)
        .maybeSingle();

      if (!existing) break;
      roomCode = generateCode(8);
      attempts++;
    }

    // Generate immutable SEO slug once at creation for team battles
    let teamSlug: string | null = null;
    if (mode === 'team') {
      teamSlug = await generateUniqueTeamSlug(
        trimmedTitle,
        gameId,
        gameName,
        preparedTeams.map(t => t.name),
        roomCode
      );
    }

    // Team rooms are permanent (expires_at = null, max_players = null) and owned by creator
    const insertPayload: {
      room_code: string;
      slug?: string | null;
      host_name: string;
      title?: string | null;
      game_id: string;
      game_name: string;
      mode: BattleMode;
      max_players: number | null;
      is_public: boolean;
      created_by?: string | null;
      expires_at: string | null;
    } = {
      room_code: roomCode,
      ...(teamSlug ? { slug: teamSlug } : {}),
      host_name: hostName.trim() || 'Host',
      title: trimmedTitle,
      game_id: gameId,
      game_name: gameName,
      mode,
      max_players: mode === 'team' ? null : 100,
      is_public: isPublic,
      ...(mode === 'team' && currentUserId ? { created_by: currentUserId } : {}),
      expires_at:
        mode === 'team'
          ? null
          : new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    };

    let savedSlug: string | null = teamSlug;
    let { data, error } = await supabase
      .from('battle_rooms')
      .insert(insertPayload)
      .select('id, room_code, slug')
      .single();

    // Fallback if seo_team_pages_migration.sql (slug column) hasn't run yet (keep created_by!)
    if (error && mode === 'team' && isMissingSchemaError(error)) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('slug') && !msg.includes('created_by')) {
        savedSlug = null;
        const { slug: _ignoredSlug, ...withoutSlug } = insertPayload;
        void _ignoredSlug;
        const slugFallback = await supabase
          .from('battle_rooms')
          .insert(withoutSlug)
          .select('id, room_code')
          .single();
        data = slugFallback.data ? { ...slugFallback.data, slug: null } : null;
        error = slugFallback.error;
      }
    }

    // Fallback for solo rooms if team migration hasn't run yet
    if (error && mode === 'solo' && isMissingSchemaError(error)) {
      const legacyRetry = await supabase
        .from('battle_rooms')
        .insert({
          room_code: roomCode,
          host_name: hostName.trim() || 'Host',
          game_id: gameId,
          game_name: gameName,
          max_players: 100,
        })
        .select('id, room_code')
        .single();
      data = legacyRetry.data ? { ...legacyRetry.data, slug: null } : null;
      error = legacyRetry.error;
    }

    if (error || !data) {
      if (isMissingSchemaError(error)) {
        return {
          ok: false,
          error: 'migration_required',
          message:
            'Please run supabase/room_admin_teams_migration.sql in your Supabase SQL Editor so team room admins are enforced.',
        };
      }
      console.error('Error creating battle room:', error);
      return { ok: false, error: 'error', message: 'Something went wrong. Please try again.' };
    }

    // Insert validated initial teams with unique shareable team_code + creator ID
    let teamWarning: string | undefined;
    if (mode === 'team' && preparedTeams.length > 0) {
      const validTeams = preparedTeams.map(team => ({
        room_id: data.id,
        ...team,
      }));

      let { error: teamsError } = await supabase.from('battle_teams').insert(validTeams);

      // Fallback if team_code column hasn't been migrated yet (but keep created_by!)
      if (teamsError && isMissingSchemaError(teamsError)) {
        const msg = (teamsError.message || '').toLowerCase();
        if (msg.includes('team_code') && !msg.includes('created_by')) {
          const retryTeams = await supabase.from('battle_teams').insert(
            validTeams.map(({ room_id, name, color, created_by }) => ({
              room_id,
              name,
              color,
              created_by,
            }))
          );
          teamsError = retryTeams.error;
        }
      }

      if (teamsError) {
        console.error('Error creating initial battle teams:', teamsError);
        teamWarning = isMissingSchemaError(teamsError)
          ? 'Room created, but initial teams require running supabase/team_auth_and_delete_migration.sql in your Supabase SQL Editor.'
          : 'Room created, but initial teams could not be saved. You can create them inside the room.';
      }
    }

    return {
      ok: true,
      roomCode: data.room_code,
      roomId: data.id,
      slug: (typeof data.slug === 'string' && data.slug.trim()) ? data.slug.trim() : savedSlug,
      teamWarning,
    };
  } catch (err) {
    console.error('Error in createBattleRoom:', err);
    return { ok: false, error: 'error', message: 'Something went wrong. Please try again.' };
  }
}

/**
 * Create a new team inside an existing battle room (ONLY the room admin is allowed; enforced by RLS)
 */
export async function createBattleTeam(
  roomId: string,
  name: string,
  color: string,
  currentRoom?: Pick<BattleRoomWithScores, 'isExpired' | 'teams' | 'createdBy'>
): Promise<CreateBattleTeamResult> {
  const trimmedName = name.trim();
  if (!trimmedName || trimmedName.length > 30) {
    return { success: false, reason: 'invalid_name' };
  }

  if (currentRoom?.isExpired) {
    return { success: false, reason: 'expired' };
  }

  if (currentRoom?.teams.some(t => t.name.trim().toLowerCase() === trimmedName.toLowerCase())) {
    return { success: false, reason: 'duplicate_name' };
  }

  try {
    // Only the room admin (battle_rooms.created_by) can add teams
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      return { success: false, reason: 'auth_required' };
    }

    if (currentRoom && currentRoom.createdBy !== authData.user.id) {
      return { success: false, reason: 'not_admin' };
    }

    const teamCode = generateCode(6);
    let { data, error } = await supabase
      .from('battle_teams')
      .insert({
        room_id: roomId,
        name: trimmedName,
        color: sanitizeTeamColor(color),
        team_code: teamCode,
        created_by: authData.user.id,
      })
      .select('id, room_id, name, color, team_code, created_by, created_at')
      .single();

    // Fallback if team_code column hasn't been added yet (still requires created_by)
    if (error && isMissingSchemaError(error)) {
      const msg = (error.message || '').toLowerCase();
      if (msg.includes('team_code') && !msg.includes('created_by')) {
        const retry = await supabase
          .from('battle_teams')
          .insert({
            room_id: roomId,
            name: trimmedName,
            color: sanitizeTeamColor(color),
            created_by: authData.user.id,
          })
          .select('id, room_id, name, color, created_by, created_at')
          .single();
        data = retry.data ? { ...retry.data, team_code: null } : null;
        error = retry.error;
      }
    }

    if (error || !data) {
      if (error?.code === '42501') {
        return { success: false, reason: 'not_admin' };
      }
      if (isMissingSchemaError(error)) {
        return { success: false, reason: 'migration_required' };
      }
      if (error?.code === '23505') {
        return { success: false, reason: 'duplicate_name' };
      }
      console.error('Error creating battle team:', error);
      return { success: false, reason: 'error' };
    }

    return {
      success: true,
      team: mapTeamRow(data),
    };
  } catch (err) {
    console.error('Error in createBattleTeam:', err);
    return { success: false, reason: 'error' };
  }
}

/**
 * Edit an existing team's name or color (ONLY the room admin is allowed; enforced by RLS)
 */
export async function updateBattleTeam(
  teamId: string,
  updates: { name: string; color: string }
): Promise<UpdateBattleTeamResult> {
  const trimmedName = updates.name.trim();
  if (!trimmedName || trimmedName.length > 30) {
    return {
      success: false,
      reason: 'invalid_name',
      message: 'Team name must be between 1 and 30 characters.',
    };
  }

  try {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      return {
        success: false,
        reason: 'auth_required',
        message: 'Please log in as the room admin to edit teams.',
      };
    }

    const { data, error } = await supabase
      .from('battle_teams')
      .update({
        name: trimmedName,
        color: sanitizeTeamColor(updates.color),
      })
      .eq('id', teamId)
      .select('id, room_id, name, color, team_code, created_by, created_at');

    if (error) {
      if (error.code === '23505') {
        return {
          success: false,
          reason: 'duplicate_name',
          message: `A team named "${trimmedName}" already exists in this room.`,
        };
      }
      if (error.code === '42501') {
        return {
          success: false,
          reason: 'not_admin',
          message: 'Only the room admin can edit teams in this battle.',
        };
      }
      if (isMissingSchemaError(error)) {
        return {
          success: false,
          reason: 'migration_required',
          message:
            'Run supabase/room_admin_teams_migration.sql in your Supabase SQL Editor to enable team editing.',
        };
      }
      console.error('Error updating battle team:', error);
      return {
        success: false,
        reason: 'error',
        message: 'Could not update team. Please try again.',
      };
    }

    if (!data || data.length === 0) {
      return {
        success: false,
        reason: 'not_admin',
        message: 'Only the room admin can edit teams in this battle.',
      };
    }

    return {
      success: true,
      team: mapTeamRow(data[0]),
    };
  } catch (err) {
    console.error('Error in updateBattleTeam:', err);
    return {
      success: false,
      reason: 'error',
      message: 'Could not update team. Please try again.',
    };
  }
}

/**
 * Delete a team (ONLY the room admin is allowed — can also remove unwanted third-party teams)
 */
export async function deleteBattleTeam(teamId: string): Promise<DeleteBattleTeamResult> {
  try {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      return {
        success: false,
        reason: 'auth_required',
        message: 'Please log in as the room admin to delete a team.',
      };
    }

    // Keep at least MIN_TEAMS_PER_BATTLE teams in any team battle room
    const { data: teamRow, error: teamLookupError } = await supabase
      .from('battle_teams')
      .select('room_id')
      .eq('id', teamId)
      .maybeSingle();

    if (teamLookupError) {
      console.error('Error checking team room before delete:', teamLookupError);
      return {
        success: false,
        reason: 'error',
        message: 'Could not verify team count. Please try again.',
      };
    }

    if (teamRow?.room_id) {
      const { count, error: countError } = await supabase
        .from('battle_teams')
        .select('id', { count: 'exact', head: true })
        .eq('room_id', teamRow.room_id);

      if (countError) {
        console.error('Error counting teams before delete:', countError);
        return {
          success: false,
          reason: 'error',
          message: 'Could not verify team count. Please try again.',
        };
      }

      if (count !== null && count <= MIN_TEAMS_PER_BATTLE) {
        return {
          success: false,
          reason: 'min_teams',
          message: `A team battle must keep at least ${MIN_TEAMS_PER_BATTLE} teams. Edit this team instead, or add another team first.`,
        };
      }
    }

    // Do NOT filter by team.created_by — RLS enforces battle_rooms.created_by = auth.uid()
    // so the room admin can also remove any interfering team added before this fix.
    const { data, error } = await supabase
      .from('battle_teams')
      .delete()
      .eq('id', teamId)
      .select('id');

    if (error) {
      if (isMissingSchemaError(error)) {
        return {
          success: false,
          reason: 'migration_required',
          message:
            'Run supabase/room_admin_teams_migration.sql in your Supabase SQL Editor to enable admin team deletion.',
        };
      }
      if (error.code === '42501') {
        return {
          success: false,
          reason: 'not_admin',
          message: 'Only the room admin can delete teams in this battle.',
        };
      }
      console.error('Error deleting battle team:', error);
      return {
        success: false,
        reason: 'error',
        message: 'Could not delete team. Please try again.',
      };
    }

    if (!data || data.length === 0) {
      return {
        success: false,
        reason: 'not_admin',
        message: 'Only the room admin can delete teams in this battle.',
      };
    }

    return { success: true };
  } catch (err) {
    console.error('Error in deleteBattleTeam:', err);
    return {
      success: false,
      reason: 'error',
      message: 'Could not delete team. Please try again.',
    };
  }
}

/**
 * Fetch all scores for a room in pages of 1000 so unlimited-player team
 * battles are never truncated by PostgREST's default 1000-row cap.
 */
async function fetchAllRoomScores(roomId: string): Promise<Array<Record<string, unknown>>> {
  const PAGE_SIZE = 1000;
  const allRows: Array<Record<string, unknown>> = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('battle_scores')
      .select('*')
      .eq('room_id', roomId)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      console.error('Error fetching battle scores page:', error);
      break;
    }

    const batch = data || [];
    allRows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return allRows;
}

/**
 * Fetch all scores for a set of room IDs in pages of 1000 (for the global directory).
 */
async function fetchScoresForRooms(roomIds: string[]): Promise<Array<Record<string, unknown>>> {
  if (roomIds.length === 0) return [];
  const PAGE_SIZE = 1000;
  const allRows: Array<Record<string, unknown>> = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('battle_scores')
      .select('*')
      .in('room_id', roomIds)
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      console.error('Error fetching directory scores page:', error);
      break;
    }

    const batch = data || [];
    allRows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return allRows;
}

/**
 * Fetch all public permanent global team battles + Top Teams directory
 */
export async function fetchGlobalTeamBattles(): Promise<GlobalTeamDirectory> {
  try {
    let { data: roomRows, error: roomsError } = await supabase
      .from('battle_rooms')
      .select('*')
      .eq('mode', 'team')
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(100);

    // Fallback if is_public column hasn't been added yet
    if (roomsError && isMissingSchemaError(roomsError)) {
      const msg = (roomsError.message || '').toLowerCase();
      if (msg.includes('is_public')) {
        const retry = await supabase
          .from('battle_rooms')
          .select('*')
          .eq('mode', 'team')
          .order('created_at', { ascending: false })
          .limit(100);
        roomRows = retry.data;
        roomsError = retry.error;
      }
    }

    if (roomsError) {
      if (isMissingSchemaError(roomsError)) {
        return { rooms: [], topTeams: [], totalPlayers: 0, totalTeams: 0, migrationNeeded: true };
      }
      console.error('Error fetching global team battles:', roomsError);
      return { rooms: [], topTeams: [], totalPlayers: 0, totalTeams: 0 };
    }

    const roomsList = roomRows || [];
    if (roomsList.length === 0) {
      return { rooms: [], topTeams: [], totalPlayers: 0, totalTeams: 0 };
    }

    const roomIds = roomsList.map(r => String(r.id));

    const [teamsRes, scoreRows] = await Promise.all([
      supabase
        .from('battle_teams')
        .select('*')
        .in('room_id', roomIds)
        .order('created_at', { ascending: true }),
      fetchScoresForRooms(roomIds),
    ]);

    if (teamsRes.error && !isMissingSchemaError(teamsRes.error)) {
      console.error('Error fetching directory teams:', teamsRes.error);
    }

    const teamsByRoom = new Map<string, BattleTeam[]>();
    const teamMap = new Map<string, BattleTeam>();
    for (const row of teamsRes.data || []) {
      const mapped = mapTeamRow(row);
      teamMap.set(mapped.id, mapped);
      const list = teamsByRoom.get(mapped.roomId);
      if (list) list.push(mapped);
      else teamsByRoom.set(mapped.roomId, [mapped]);
    }

    const scoresByRoom = new Map<string, BattleScore[]>();
    const roomGameMap = new Map<string, string>(roomsList.map(r => [String(r.id), String(r.game_id)]));

    for (const s of scoreRows) {
      const rId = String(s.room_id);
      const gameId = roomGameMap.get(rId) || '';
      const numScore = Number(s.score);
      if (!isValidGameScore(gameId, numScore)) continue;

      const teamId = typeof s.team_id === 'string' ? s.team_id : null;
      const team = teamId ? teamMap.get(teamId) : undefined;
      const mappedScore: BattleScore = {
        id: Number(s.id),
        roomId: rId,
        teamId,
        teamName: team?.name ?? null,
        teamColor: team?.color ?? null,
        playerName: String(s.player_name),
        score: numScore,
        createdAt: String(s.created_at),
      };
      const list = scoresByRoom.get(rId);
      if (list) list.push(mappedScore);
      else scoresByRoom.set(rId, [mappedScore]);
    }

    const globalRooms: GlobalTeamBattleRoom[] = [];
    const topTeams: GlobalTopTeamEntry[] = [];
    let totalPlayers = 0;

    for (const r of roomsList) {
      const rId = String(r.id);
      const gameId = String(r.game_id);
      const gameName = String(r.game_name);
      const roomTeams = teamsByRoom.get(rId) || [];
      const roomTitle = formatBattleRoomTitle(
        typeof r.title === 'string' ? r.title : null,
        gameName,
        'team',
        roomTeams.map(t => t.name)
      );
      const lowerBetter = isLowerBetter(gameId);
      const roomScores = (scoresByRoom.get(rId) || []).sort((a, b) => {
        if (a.score !== b.score) return lowerBetter ? a.score - b.score : b.score - a.score;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });

      const standings = computeTeamStandings(roomTeams, roomScores, gameId);
      totalPlayers += roomScores.length;

      const roomSlug = typeof r.slug === 'string' && r.slug.trim() ? r.slug.trim() : null;
      const roomCreatedBy = typeof r.created_by === 'string' ? r.created_by : null;
      globalRooms.push({
        id: rId,
        roomCode: String(r.room_code),
        slug: roomSlug,
        title: roomTitle,
        hostName: String(r.host_name || 'Host'),
        gameId,
        gameName,
        isFeatured: Boolean(r.is_featured),
        isIndexable: Boolean(r.is_indexable),
        createdBy: roomCreatedBy,
        playerCount: roomScores.length,
        teamCount: roomTeams.length,
        teamStandings: standings,
        createdAt: String(r.created_at),
      });

      for (const st of standings) {
        topTeams.push({
          teamId: st.team.id,
          teamCode: st.team.teamCode,
          teamName: st.team.name,
          teamColor: st.team.color,
          createdBy: st.team.createdBy,
          roomId: rId,
          roomCode: String(r.room_code),
          roomSlug,
          roomTitle,
          roomCreatedBy,
          gameId,
          gameName,
          playerCount: st.playerCount,
          averageScore: st.averageScore,
          bestScore: st.bestScore,
          mvpName: st.mvpName,
          createdAt: st.team.createdAt,
        });
      }
    }

    // Sort rooms by most active players first, then newest
    globalRooms.sort((a, b) => {
      if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Sort top teams by most active players first, then newest
    topTeams.sort((a, b) => {
      if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return {
      rooms: globalRooms,
      topTeams,
      totalPlayers,
      totalTeams: topTeams.length,
    };
  } catch (err) {
    console.error('Error in fetchGlobalTeamBattles:', err);
    return { rooms: [], topTeams: [], totalPlayers: 0, totalTeams: 0 };
  }
}

/**
 * Look up a battle room OR a specific team by pasted code (room code or team code)
 */
export async function lookupBattleOrTeamByCode(rawCode: string): Promise<CodeLookupResult> {
  const code = rawCode.trim().toUpperCase().replace(/^#/, '');
  if (!code) return { kind: 'not_found' };

  try {
    // 1. Check battle_rooms.room_code
    let { data: room, error: roomErr } = await supabase
      .from('battle_rooms')
      .select('room_code, slug')
      .eq('room_code', code)
      .maybeSingle();

    if (roomErr && isMissingSchemaError(roomErr)) {
      const retry = await supabase
        .from('battle_rooms')
        .select('room_code')
        .eq('room_code', code)
        .maybeSingle();
      room = retry.data ? { ...retry.data, slug: null } : null;
    }

    if (room?.room_code) {
      return {
        kind: 'room',
        roomCode: room.room_code,
        roomSlug: typeof room.slug === 'string' && room.slug.trim() ? room.slug.trim() : null,
      };
    }

    // 2. Check battle_teams.team_code
    const { data: team, error: teamError } = await supabase
      .from('battle_teams')
      .select('room_id, name, team_code')
      .eq('team_code', code)
      .maybeSingle();

    if (!teamError && team?.room_id) {
      let { data: parentRoom, error: parentErr } = await supabase
        .from('battle_rooms')
        .select('room_code, slug')
        .eq('id', team.room_id)
        .maybeSingle();

      if (parentErr && isMissingSchemaError(parentErr)) {
        const retryParent = await supabase
          .from('battle_rooms')
          .select('room_code')
          .eq('id', team.room_id)
          .maybeSingle();
        parentRoom = retryParent.data ? { ...retryParent.data, slug: null } : null;
      }

      if (parentRoom?.room_code) {
        return {
          kind: 'team',
          roomCode: parentRoom.room_code,
          roomSlug:
            typeof parentRoom.slug === 'string' && parentRoom.slug.trim()
              ? parentRoom.slug.trim()
              : null,
          teamCode: (team.team_code || code).toUpperCase(),
          teamName: team.name,
        };
      }
    }

    return { kind: 'not_found' };
  } catch (err) {
    console.error('Error in lookupBattleOrTeamByCode:', err);
    return { kind: 'not_found' };
  }
}

/**
 * Internal helper to hydrate teams, scores, and computed standings for a battle_rooms row.
 */
async function buildBattleRoomWithScores(room: Record<string, unknown>): Promise<BattleRoomWithScores> {
  const roomId = String(room.id);
  const gameId = String(room.game_id);
  const gameName = String(room.game_name);
  const mode: BattleMode = room.mode === 'team' ? 'team' : 'solo';

  const [scoreRows, teamsResult] = await Promise.all([
    fetchAllRoomScores(roomId),
    mode === 'team'
      ? supabase
          .from('battle_teams')
          .select('*')
          .eq('room_id', roomId)
          .order('created_at', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (teamsResult.error && !isMissingSchemaError(teamsResult.error)) {
    console.error('Error fetching battle teams:', teamsResult.error);
  }

  const mappedTeams: BattleTeam[] = (teamsResult.data || []).map(t => mapTeamRow(t));
  const teamMap = new Map<string, BattleTeam>(mappedTeams.map(t => [t.id, t]));

  // Team battle rooms are ALWAYS permanent (no 48-hour limit)
  const isPermanent = mode === 'team' || room.expires_at === null;
  const maxPlayersRaw = room.max_players === null || room.max_players === undefined ? null : Number(room.max_players);
  const expiresAtRaw = typeof room.expires_at === 'string' ? room.expires_at : null;

  const mappedRoom: BattleRoom = {
    id: roomId,
    roomCode: String(room.room_code),
    slug: typeof room.slug === 'string' && room.slug.trim() ? room.slug.trim() : null,
    hostName: String(room.host_name || 'Host'),
    title: typeof room.title === 'string' && room.title.trim() ? room.title.trim() : null,
    gameId,
    gameName,
    mode,
    maxPlayers: mode === 'team' ? null : (maxPlayersRaw ?? 100),
    isPublic: mode === 'team' ? (typeof room.is_public === 'boolean' ? room.is_public : true) : false,
    isFeatured: Boolean(room.is_featured),
    isIndexable: Boolean(room.is_indexable),
    isPermanent,
    createdBy: typeof room.created_by === 'string' ? room.created_by : null,
    createdAt: String(room.created_at),
    expiresAt: isPermanent ? null : expiresAtRaw,
  };

  const mappedScores: BattleScore[] = scoreRows
    .filter(s => isValidGameScore(gameId, Number(s.score)))
    .map(s => {
      const teamId = typeof s.team_id === 'string' ? s.team_id : null;
      const team = teamId ? teamMap.get(teamId) : undefined;
      return {
        id: Number(s.id),
        roomId: String(s.room_id),
        teamId,
        teamName: team?.name ?? null,
        teamColor: team?.color ?? null,
        playerName: String(s.player_name),
        score: Number(s.score),
        createdAt: String(s.created_at),
      };
    });

  const lowerBetter = isLowerBetter(gameId);
  const sortedScores = [...mappedScores].sort((a, b) => {
    if (a.score !== b.score) {
      return lowerBetter ? a.score - b.score : b.score - a.score;
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  const teamStandings =
    mode === 'team' ? computeTeamStandings(mappedTeams, sortedScores, gameId) : [];

  const now = new Date();
  const isExpired = isPermanent
    ? false
    : mappedRoom.expiresAt
      ? new Date(mappedRoom.expiresAt) < now
      : false;
  const playerCount = sortedScores.length;
  const isUnlimited = mode === 'team' || mappedRoom.maxPlayers === null;
  const isFull = !isUnlimited && playerCount >= (mappedRoom.maxPlayers ?? 100);

  return {
    ...mappedRoom,
    scores: sortedScores,
    teams: mappedTeams,
    teamStandings,
    isExpired,
    isFull,
    isUnlimited,
    playerCount,
  };
}

/**
 * Fetch a battle room, its teams, and all its scores by room code
 */
export async function fetchBattleRoom(roomCode: string): Promise<BattleRoomWithScores | null> {
  try {
    const { data: room, error: roomError } = await supabase
      .from('battle_rooms')
      .select('*')
      .eq('room_code', roomCode.toUpperCase())
      .maybeSingle();

    if (roomError || !room) {
      if (roomError) console.error('Room not found:', roomError);
      return null;
    }

    return await buildBattleRoomWithScores(room as Record<string, unknown>);
  } catch (err) {
    console.error('Error in fetchBattleRoom:', err);
    return null;
  }
}

/**
 * Fetch a permanent team battle room by its immutable SEO slug (/teams/:slug)
 */
export async function fetchBattleRoomBySlug(rawSlug: string): Promise<BattleRoomWithScores | null> {
  const normalized = rawSlug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,120}$/.test(normalized)) return null;

  try {
    const { data: room, error: roomError } = await supabase
      .from('battle_rooms')
      .select('*')
      .eq('slug', normalized)
      .maybeSingle();

    if (roomError || !room) {
      if (roomError && !isMissingSchemaError(roomError)) {
        console.error('Room not found by slug:', roomError);
      }
      return null;
    }

    return await buildBattleRoomWithScores(room as Record<string, unknown>);
  } catch (err) {
    console.error('Error in fetchBattleRoomBySlug:', err);
    return null;
  }
}

/**
 * Submit a score to a battle room (optionally tagged with a teamId)
 */
export async function submitBattleScore(
  roomId: string,
  playerName: string,
  score: number,
  currentRoom: BattleRoomWithScores,
  teamId?: string | null
): Promise<SubmitResult> {
  try {
    if (currentRoom.isExpired) return { success: false, reason: 'expired' };
    if (currentRoom.isFull) return { success: false, reason: 'full' };
    if (!isValidGameScore(currentRoom.gameId, score)) return { success: false, reason: 'invalid_score' };

    const trimmedName = playerName.trim();
    const nameExists = currentRoom.scores.some(
      s => s.playerName.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (nameExists) return { success: false, reason: 'duplicate_name' };

    if (currentRoom.mode === 'team') {
      if (currentRoom.teams.length < MIN_TEAMS_PER_BATTLE) {
        return { success: false, reason: 'team_required' };
      }
      if (!teamId) return { success: false, reason: 'team_required' };
      const teamExists = currentRoom.teams.some(t => t.id === teamId);
      if (!teamExists) return { success: false, reason: 'invalid_team' };
    }

    const insertPayload: {
      room_id: string;
      player_name: string;
      score: number;
      team_id?: string | null;
    } = {
      room_id: roomId,
      player_name: trimmedName,
      score,
    };

    if (teamId) {
      insertPayload.team_id = teamId;
    }

    const { error } = await supabase.from('battle_scores').insert(insertPayload);

    if (error) {
      if (error.code === '23505') return { success: false, reason: 'duplicate_name' };
      console.error('Error submitting battle score:', error);
      return { success: false, reason: 'error' };
    }

    return { success: true };
  } catch (err) {
    console.error('Error in submitBattleScore:', err);
    return { success: false, reason: 'error' };
  }
}

/**
 * Subscribe to real-time score and team updates for a battle room
 */
export function subscribeToBattleRoom(roomId: string, onUpdate: () => void): () => void {
  const channel = supabase
    .channel(`battle-room-${roomId}-${Date.now()}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'battle_scores',
        filter: `room_id=eq.${roomId}`,
      },
      () => onUpdate()
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'battle_teams',
        filter: `room_id=eq.${roomId}`,
      },
      () => onUpdate()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Format a single player's score based on the game type
 */
export function formatBattleScore(gameId: string, score: number): string {
  switch (gameId) {
    case 'reaction-time':
    case 'audio-reaction-time':
    case 'choice-reaction-time':
    case 'stroop-test':
    case 'aim-trainer':
      return `${Math.round(score)} ms`;
    case 'schulte-table':
      return `${Number(score).toFixed(2)} s`;
    case 'typing':
    case 'mobile-typing':
      return `${Math.round(score)} WPM`;
    case 'verbal-memory':
      return `${Math.round(score)} words`;
    case 'number-memory':
    case 'sequence-memory':
    case 'visual-memory':
    case 'chimp-test':
      return `Level ${Math.round(score)}`;
    case 'corsi-block-test':
      return `Span ${Math.round(score)}`;
    case 'dual-n-back':
      return `${Math.round(score)} pts`;
    default:
      return `${score}`;
  }
}

/**
 * Format a team's average score cleanly
 */
export function formatBattleAverage(gameId: string, avg: number): string {
  switch (gameId) {
    case 'reaction-time':
    case 'audio-reaction-time':
    case 'choice-reaction-time':
    case 'stroop-test':
    case 'aim-trainer':
      return `${avg.toFixed(1).replace(/\.0$/, '')} ms`;
    case 'schulte-table':
      return `${avg.toFixed(2)} s`;
    case 'typing':
    case 'mobile-typing':
      return `${avg.toFixed(1).replace(/\.0$/, '')} WPM`;
    case 'verbal-memory':
      return `${avg.toFixed(1).replace(/\.0$/, '')} words`;
    case 'number-memory':
    case 'sequence-memory':
    case 'visual-memory':
    case 'chimp-test':
      return `Level ${avg.toFixed(1).replace(/\.0$/, '')}`;
    case 'corsi-block-test':
      return `Span ${avg.toFixed(1).replace(/\.0$/, '')}`;
    case 'dual-n-back':
      return `${avg.toFixed(1).replace(/\.0$/, '')} pts`;
    default:
      return `${avg.toFixed(1).replace(/\.0$/, '')}`;
  }
}

/**
 * Is a lower score better for this game?
 */
export function isLowerBetter(gameId: string): boolean {
  return LOWER_IS_BETTER_GAMES.has(gameId);
}

/**
 * Get time remaining string for a room
 */
export function getRoomTimeRemaining(expiresAt: string | null): string {
  if (!expiresAt) return 'Live Forever';
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
}
