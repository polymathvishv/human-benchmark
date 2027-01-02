import { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Swords, Copy, Check, Play, Loader2, Trophy, Clock, ArrowRight, Share2,
  Shield, Plus, Users, Infinity as InfinityIcon, X, Lock, Trash2, Pencil
} from 'lucide-react';
import {
  fetchBattleRoom,
  fetchBattleRoomBySlug,
  subscribeToBattleRoom,
  createBattleTeam,
  updateBattleTeam,
  deleteBattleTeam,
  formatBattleScore,
  formatBattleAverage,
  formatBattleRoomTitle,
  getTeamBattlePath,
  isLowerBetter,
  getRoomTimeRemaining,
  BATTLE_GAME_PATHS,
  MIN_TEAMS_PER_BATTLE,
  TEAM_COLORS,
} from '../services/battleService';
import type { BattleRoomWithScores } from '../services/battleService';
import { setBattleContext } from '../hooks/useBattleAutoSubmit';
import { useAuth } from '../context/AuthContext';
import BattleShareModal from '../components/share/BattleShareModal';
import { buildBattleInviteMessage, getBattleShareUrl } from '../services/shareService';
import SEO from '../components/SEO';
import styles from './BattleRoomPage.module.css';

const AVATAR_COLORS = [
  'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
  'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
  'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
  'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
  'linear-gradient(135deg, #06b6d4 0%, #10b981 100%)',
  'linear-gradient(135deg, #f97316 0%, #facc15 100%)',
  'linear-gradient(135deg, #e11d48 0%, #f97316 100%)',
  'linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%)',
  'linear-gradient(135deg, #14b8a6 0%, #a855f7 100%)',
  'linear-gradient(135deg, #6366f1 0%, #ec4899 100%)',
];

function getRelativeTime(dateString: string): string {
  const diff = Date.now() - new Date(dateString).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  return `${hours}h ago`;
}

export default function BattleRoomPage() {
  const { roomCode, slug } = useParams<{ roomCode?: string; slug?: string }>();
  const isTeamSlugRoute = Boolean(slug);
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth();
  const preselectedTeamCode = searchParams.get('team')?.trim().toUpperCase() || '';
  const [room, setRoom] = useState<BattleRoomWithScores | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Warning passed from BattlePage if initial teams failed to insert
  const navTeamWarning = (location.state as { teamWarning?: string } | null)?.teamWarning || '';

  // Play form state
  const [playerName, setPlayerName] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [nameError, setNameError] = useState('');

  // Inline create-team form state (for team battle rooms)
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamColor, setNewTeamColor] = useState<string>(TEAM_COLORS[0].hex);
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [teamError, setTeamError] = useState('');

  // Inline edit-team state (room admin only)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamColor, setEditTeamColor] = useState<string>(TEAM_COLORS[0].hex);
  const [savingTeamEdit, setSavingTeamEdit] = useState(false);

  // Inline delete-team state (room admin only)
  const [confirmDeleteTeamId, setConfirmDeleteTeamId] = useState<string | null>(null);
  const [deletingTeamId, setDeletingTeamId] = useState<string | null>(null);
  const [deleteTeamError, setDeleteTeamError] = useState('');

  // Leaderboard tab & filter state (used in team mode)
  const [activeTab, setActiveTab] = useState<'teams' | 'players'>('teams');
  const [teamFilter, setTeamFilter] = useState<string>('all');

  // Share modal state
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Copy link / team code state
  const [copied, setCopied] = useState(false);
  const [copiedTeamCode, setCopiedTeamCode] = useState<string | null>(null);

  // Time remaining
  const [timeRemaining, setTimeRemaining] = useState('');

  const loadRoom = useCallback(async () => {
    if (!slug && !roomCode) return;
    const data = slug
      ? await fetchBattleRoomBySlug(slug)
      : roomCode
        ? await fetchBattleRoom(roomCode)
        : null;
    if (!data) {
      setRoom(null);
      setNotFound(true);
      setLoading(false);
      return;
    }
    setNotFound(false);
    setRoom(data);
    setTimeRemaining(getRoomTimeRemaining(data.expiresAt));
    setLoading(false);

    // Keep default color cycling nicely for the next created team
    if (data.mode === 'team') {
      setNewTeamColor(prev => {
        const isAlreadyUsed = data.teams.some(t => t.color.toLowerCase() === prev.toLowerCase());
        if (!isAlreadyUsed) return prev;
        return TEAM_COLORS[data.teams.length % TEAM_COLORS.length].hex;
      });
    }
  }, [slug, roomCode]);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setSelectedTeamId('');
    setTeamFilter('all');
    loadRoom();
  }, [loadRoom]);

  // If a team room has fewer than 2 teams, auto-open the inline team creator ONLY for the room admin
  useEffect(() => {
    if (
      room &&
      room.mode === 'team' &&
      room.teams.length < MIN_TEAMS_PER_BATTLE &&
      !room.isExpired &&
      user &&
      room.createdBy === user.id
    ) {
      setShowCreateTeam(true);
    }
  }, [room, user]);

  // Subscribe to realtime updates (scores + teams)
  useEffect(() => {
    if (!room?.id) return;
    const unsubscribe = subscribeToBattleRoom(room.id, () => {
      loadRoom();
    });
    return unsubscribe;
  }, [room?.id, loadRoom]);

  // Auto-select team when arriving via ?team=TEAM_CODE link or pasted code
  useEffect(() => {
    if (!room || room.mode !== 'team' || !preselectedTeamCode || selectedTeamId) return;
    const match = room.teams.find(
      t => (t.teamCode || '').toUpperCase() === preselectedTeamCode
    );
    if (match) {
      setSelectedTeamId(match.id);
    }
  }, [room, preselectedTeamCode, selectedTeamId]);

  // If selected or filtered team gets deleted, cleanly reset selections
  useEffect(() => {
    if (!room || room.mode !== 'team') return;
    if (selectedTeamId && !room.teams.some(t => t.id === selectedTeamId)) {
      setSelectedTeamId('');
    }
    if (teamFilter !== 'all' && !room.teams.some(t => t.id === teamFilter)) {
      setTeamFilter('all');
    }
  }, [room, selectedTeamId, teamFilter]);

  // Clear auth-related team creation error once user logs in
  useEffect(() => {
    if (user?.id) {
      setTeamError('');
    }
  }, [user?.id]);

  // Update time remaining every minute (solo rooms only — team rooms never expire)
  useEffect(() => {
    if (!room || room.isPermanent) return;
    const interval = setInterval(() => {
      setTimeRemaining(getRoomTimeRemaining(room.expiresAt));
    }, 60000);
    return () => clearInterval(interval);
  }, [room]);

  const handleCopyTeamInvite = async (teamCode: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!room) return;
    const teamUrl = `${window.location.origin}${getTeamBattlePath(room.roomCode, room.slug, teamCode)}`;
    const matchedTeam = room.teams.find(
      t => (t.teamCode || '').toUpperCase() === teamCode.toUpperCase()
    );
    const inviteText = buildBattleInviteMessage({
      roomCode: room.roomCode,
      slug: room.slug,
      mode: room.mode,
      title: room.title,
      gameName: room.gameName,
      teamNames: room.teams.map(t => t.name),
      targetTeamName: matchedTeam?.name,
      url: teamUrl,
    });
    try {
      await navigator.clipboard.writeText(inviteText);
    } catch {
      const el = document.createElement('textarea');
      el.value = inviteText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedTeamCode(teamCode);
    setTimeout(() => setCopiedTeamCode(null), 2000);
  };

  const handleCopyLink = async () => {
    const textToCopy = room
      ? buildBattleInviteMessage({
          roomCode: room.roomCode,
          slug: room.slug,
          mode: room.mode,
          title: room.title,
          gameName: room.gameName,
          teamNames: room.teams.map(t => t.name),
          url: getBattleShareUrl(room.roomCode, room.slug),
        })
      : window.location.href;
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      const el = document.createElement('textarea');
      el.value = textToCopy;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCreateTeam = async () => {
    if (!room) return;
    if (!user) {
      setTeamError('Please log in as the room admin to add teams.');
      openAuthModal('login');
      return;
    }
    if (room.createdBy !== user.id) {
      setTeamError('Only the room admin can add teams in this battle.');
      return;
    }

    const trimmed = newTeamName.trim();
    if (!trimmed) {
      setTeamError('Please enter a team name.');
      return;
    }

    setCreatingTeam(true);
    setTeamError('');

    const result = await createBattleTeam(room.id, trimmed, newTeamColor, room);
    setCreatingTeam(false);

    if (!result.success) {
      if (result.reason === 'auth_required') {
        setTeamError('Please log in as the room admin to add teams.');
        openAuthModal('login');
        return;
      }
      const messages: Record<string, string> = {
        not_admin: 'Only the room admin can add teams in this battle.',
        expired: 'This battle room has expired.',
        invalid_name: 'Team name must be between 1 and 30 characters.',
        duplicate_name: `A team named "${trimmed}" already exists in this room.`,
        migration_required:
          'Room admin policies are not set up in Supabase yet. Run supabase/room_admin_teams_migration.sql first.',
        error: 'Could not create team. Please try again.',
      };
      setTeamError(messages[result.reason] || 'Could not create team. Please try again.');
      return;
    }

    setNewTeamName('');
    setSelectedTeamId(result.team.id);
    setShowCreateTeam(false);
    setNameError('');
    await loadRoom();
  };

  const handleStartEditTeam = (team: { id: string; name: string; color: string }) => {
    setDeleteTeamError('');
    setConfirmDeleteTeamId(null);
    if (editingTeamId === team.id) {
      setEditingTeamId(null);
      return;
    }
    setEditingTeamId(team.id);
    setEditTeamName(team.name);
    setEditTeamColor(team.color);
  };

  const handleSaveEditTeam = async (teamId: string) => {
    if (!room) return;
    const trimmed = editTeamName.trim();
    if (!trimmed) {
      setDeleteTeamError('Team name cannot be empty.');
      return;
    }
    if (room.teams.some(t => t.id !== teamId && t.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      setDeleteTeamError(`A team named "${trimmed}" already exists in this room.`);
      return;
    }

    setSavingTeamEdit(true);
    setDeleteTeamError('');
    const result = await updateBattleTeam(teamId, { name: trimmed, color: editTeamColor });
    setSavingTeamEdit(false);

    if (!result.success) {
      setDeleteTeamError(result.message);
      if (result.reason === 'auth_required') {
        openAuthModal('login');
      }
      return;
    }

    setEditingTeamId(null);
    await loadRoom();
  };

  const handleDeleteTeam = async (teamId: string) => {
    setDeletingTeamId(teamId);
    setDeleteTeamError('');
    const result = await deleteBattleTeam(teamId);
    setDeletingTeamId(null);

    if (!result.success) {
      setDeleteTeamError(result.message);
      if (result.reason === 'auth_required') {
        openAuthModal('login');
      }
      return;
    }

    setConfirmDeleteTeamId(null);
    if (editingTeamId === teamId) setEditingTeamId(null);
    if (selectedTeamId === teamId) setSelectedTeamId('');
    if (teamFilter === teamId) setTeamFilter('all');
    await loadRoom();
  };

  /**
   * Stores the battle context in sessionStorage, then navigates to the game.
   * When the game finishes, GameResult auto-submits the score via useBattleAutoSubmit.
   */
  const handlePlayTest = () => {
    if (!room) return;

    const isTeamMode = room.mode === 'team';
    const selectedTeam = isTeamMode
      ? room.teams.find(t => t.id === selectedTeamId)
      : undefined;

    if (isTeamMode && room.teams.length < MIN_TEAMS_PER_BATTLE) {
      const canManage = Boolean(user && room.createdBy && room.createdBy === user.id);
      setNameError(
        canManage
          ? `Add at least ${MIN_TEAMS_PER_BATTLE} teams before playing this team battle.`
          : `At least ${MIN_TEAMS_PER_BATTLE} teams are needed before this battle can start. Waiting for the room admin to add teams.`
      );
      return;
    }

    if (isTeamMode && !selectedTeam) {
      const canManage = Boolean(user && room.createdBy && room.createdBy === user.id);
      setNameError(
        canManage
          ? 'Please choose your team above (or add a new team) before playing.'
          : 'Please choose your team above before playing.'
      );
      return;
    }

    const name = playerName.trim();
    if (!name) {
      setNameError('Please enter your name before playing.');
      return;
    }
    if (name.length > 30) {
      setNameError('Name must be 30 characters or less.');
      return;
    }

    // Check if name is already taken
    const nameTaken = room.scores.some(
      s => s.playerName.trim().toLowerCase() === name.toLowerCase()
    );
    if (nameTaken) {
      setNameError(`"${name}" has already submitted a score. Choose a different name.`);
      return;
    }

    setNameError('');

    // Store battle context in sessionStorage — GameResult picks this up after the game
    setBattleContext({
      roomCode: room.roomCode,
      playerName: name,
      gameId: room.gameId,
      ...(selectedTeam
        ? {
            teamId: selectedTeam.id,
            teamName: selectedTeam.name,
            teamColor: selectedTeam.color,
          }
        : {}),
    });

    // Navigate to the actual game
    const gamePath = BATTLE_GAME_PATHS[room.gameId] || '/';
    navigate(gamePath);
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loadingState}>
          <Loader2 size={36} className="spinning" color="#10b981" />
          <p>Loading battle room…</p>
        </div>
      </div>
    );
  }

  if (notFound || !room) {
    return (
      <div className={styles.page}>
        <div className={styles.notFound}>
          <Swords size={52} color="#10b981" style={{ opacity: 0.4 }} />
          <h1 className={styles.notFoundTitle}>Room Not Found</h1>
          <p className={styles.notFoundText}>
            This battle room doesn't exist or may have expired after 48 hours.
          </p>
          <Link to="/battle" className={styles.notFoundBtn}>Create a New Room</Link>
        </div>
      </div>
    );
  }

  const isTeamMode = room.mode === 'team';
  const displayTitle = formatBattleRoomTitle(
    room.title,
    room.gameName,
    room.mode,
    room.teams.map(t => t.name)
  );
  const lowerBetter = isLowerBetter(room.gameId);
  const selectedTeam = isTeamMode ? room.teams.find(t => t.id === selectedTeamId) : undefined;

  // Build quick map of team player counts for the team selector
  const teamCounts = new Map<string, number>();
  for (const standing of room.teamStandings) {
    teamCounts.set(standing.team.id, standing.playerCount);
  }

  const visibleScores =
    isTeamMode && teamFilter !== 'all'
      ? room.scores.filter(s => s.teamId === teamFilter)
      : room.scores;

  const rankedTeamsCount = room.teamStandings.filter(s => s.playerCount > 0).length;
  const isRoomAdmin = Boolean(isTeamMode && user && room.createdBy && room.createdBy === user.id);
  const activeStandings = room.teamStandings.filter(s => s.playerCount > 0 && s.averageScore !== null);
  const leadingStanding = activeStandings[0] || null;
  const runnerUpStanding = activeStandings[1] || null;
  const isReactionGame = ['reaction-time', 'audio-reaction-time', 'choice-reaction-time'].includes(room.gameId);
  const testPath = BATTLE_GAME_PATHS[room.gameId] || '/';

  // Canonical + robots indexing rules:
  // - /teams/:slug is indexable ONLY when public AND (is_featured || is_indexable).
  // - /battle/:roomCode is always noindex, nofollow, canonicalized to /teams/:slug when indexed.
  const isRoomQualifiedForIndex = Boolean(
    isTeamMode && room.isPublic && (room.isFeatured || room.isIndexable)
  );
  const hasSlug = Boolean(room.slug && room.slug.trim());
  const teamCanonicalUrl = hasSlug
    ? `https://humanbenchmark.in/teams/${encodeURIComponent(room.slug!)}`
    : isTeamSlugRoute && slug
      ? `https://humanbenchmark.in/teams/${encodeURIComponent(slug.toLowerCase())}`
      : `https://humanbenchmark.in/battle/${room.roomCode}`;
  const canonicalUrl = isTeamSlugRoute
    ? teamCanonicalUrl
    : isRoomQualifiedForIndex && hasSlug
      ? teamCanonicalUrl
      : `https://humanbenchmark.in/battle/${room.roomCode}`;
  const shouldIndex = isTeamSlugRoute && isRoomQualifiedForIndex;

  const seoTitle = isTeamMode
    ? displayTitle.toLowerCase().includes('team battle')
      ? `${displayTitle} — Live Team Leaderboard | Human Benchmark`
      : `${displayTitle} ${room.gameName} Battle — Live Team Leaderboard | Human Benchmark`
    : `${displayTitle} — ${room.roomCode} | Human Benchmark`;

  const matchupSummaryText = (() => {
    if (!isTeamMode) {
      return `Join this Human Benchmark battle room! Compete on ${room.gameName} with up to ${room.maxPlayers ?? 100} players. Your score is auto-submitted after the test.`;
    }
    if (leadingStanding && runnerUpStanding) {
      return `${leadingStanding.team.name} leads ${runnerUpStanding.team.name} (${formatBattleAverage(room.gameId, leadingStanding.averageScore!)} vs ${formatBattleAverage(room.gameId, runnerUpStanding.averageScore!)}) across ${room.playerCount} players in this permanent ${room.gameName} team battle. Join free and play right away.`;
    }
    if (leadingStanding) {
      return `${leadingStanding.team.name} leads with a ${formatBattleAverage(room.gameId, leadingStanding.averageScore!)} team average across ${room.playerCount} players in this permanent ${room.gameName} team battle. Pick your team and play free with no sign-up required.`;
    }
    return `Join ${displayTitle} — a permanent ${room.gameName} team battle with unlimited players per team. Pick or create a team and compete on the live leaderboard with no account required to play.`;
  })();

  const seoFaqs = isTeamMode
    ? [
        {
          q: 'Can I join this team battle without an account?',
          a: `Yes. Anyone can select an existing team in ${displayTitle}, enter a display name, and submit a ${room.gameName} score with no login required. Only the room admin who created this battle can add, edit, or delete teams.`,
        },
        {
          q: 'How do I share my team code with friends or followers?',
          a: `Click the code badge next to any team in the standings above to copy a direct invite link (?team=CODE). Anyone opening that link or pasting the team code on /teams lands directly in this room with your team pre-selected.`,
        },
        {
          q: 'How are team rankings calculated and updated?',
          a: `Teams are ranked live by their average ${room.gameName} score (${lowerBetter ? 'lower is better' : 'higher is better'}), keeping competition fair regardless of team size. New scores appear automatically in real time${isReactionGame ? ', and reaction scores under 50 ms are rejected to keep rankings authentic' : ''}.`,
        },
      ]
    : [];

  const seoJsonLd = isTeamMode
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: seoTitle,
            description: matchupSummaryText,
            url: canonicalUrl,
            isPartOf: {
              '@type': 'WebSite',
              name: 'Human Benchmark',
              url: 'https://humanbenchmark.in/',
            },
          },
          {
            '@type': 'FAQPage',
            mainEntity: seoFaqs.map(item => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
              },
            })),
          },
        ],
      }
    : undefined;

  return (
    <>
      <SEO
        title={seoTitle}
        description={matchupSummaryText}
        canonical={canonicalUrl}
        jsonLd={seoJsonLd}
      >
        <meta
          name="robots"
          content={
            shouldIndex
              ? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
              : 'noindex, nofollow'
          }
        />
      </SEO>

      <div className={styles.page}>

        {/* ── Room Header ── */}
        <div className={styles.roomHeader}>
          <div className={styles.roomHeaderInner}>
            <div className={styles.roomBreadcrumb}>
              <Link to={isTeamMode ? '/teams' : '/battle'} className={styles.breadcrumbLink}>
                {isTeamMode ? 'Global Teams' : 'Battles'}
              </Link>
              <span className={styles.breadcrumbSep}>/</span>
              <span className={styles.breadcrumbCurrent}>{room.roomCode}</span>
            </div>

            <div className={styles.roomMeta}>
              <div>
                <h1 className={styles.roomTitle}>
                  {isTeamMode ? '🌍' : '⚔️'} {displayTitle}
                </h1>
                <div className={styles.roomTags}>
                  <span className={styles.tag}>
                    <Swords size={11} />
                    {room.roomCode}
                  </span>
                  {isTeamMode && (
                    <span className={`${styles.tag} ${styles.tagBlue}`}>
                      <Shield size={11} />
                      {room.gameName}
                    </span>
                  )}
                  <span className={styles.tag}>
                    Hosted by {room.hostName}
                  </span>
                  {isRoomAdmin && (
                    <span className={`${styles.tag} ${styles.tagBlue}`}>
                      <Lock size={11} />
                      You are Admin
                    </span>
                  )}
                  {isTeamMode ? (
                    <span className={`${styles.tag} ${styles.tagGreen}`}>
                      <InfinityIcon size={12} />
                      {room.playerCount} player{room.playerCount === 1 ? '' : 's'} · {room.teams.length} team{room.teams.length === 1 ? '' : 's'} · Unlimited
                    </span>
                  ) : (
                    <span className={`${styles.tag} ${room.isFull ? styles.tagRed : styles.tagGreen}`}>
                      {room.playerCount} / {room.maxPlayers ?? 100} players
                    </span>
                  )}
                  <span className={`${styles.tag} ${room.isPermanent ? styles.tagGreen : room.isExpired ? styles.tagRed : ''}`}>
                    {room.isPermanent ? <InfinityIcon size={12} /> : <Clock size={11} />}
                    {room.isPermanent ? 'Live Forever' : room.isExpired ? 'Expired' : timeRemaining}
                  </span>
                </div>
              </div>

              <div className={styles.roomActions}>
                <button
                  className={styles.shareLeaderboardBtn}
                  onClick={() => setIsShareOpen(true)}
                >
                  <Share2 size={15} />
                  <span>Share Leaderboard</span>
                </button>
                <button className={styles.copyLinkBtn} onClick={handleCopyLink}>
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copied ? 'Copied!' : 'Copy Room Link'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.content}>

          {navTeamWarning && (
            <div className={styles.warningBanner}>
              ⚠️ {navTeamWarning}
            </div>
          )}

          {/* ── Join / Play Test Card ── */}
          {!room.isExpired && !room.isFull ? (
            <div className={`${styles.submitCard} ${isTeamMode ? styles.submitCardTeam : ''}`}>
              <div className={`${styles.submitCardAccent} ${isTeamMode ? styles.submitCardAccentTeam : ''}`} />
              <div className={styles.submitBody}>
                <h2 className={styles.submitTitle}>
                  {isTeamMode ? '🛡️ Pick Your Team & Join' : '🎮 Join the Battle'}
                </h2>
                <p className={styles.submitSubtitle}>
                  {isTeamMode ? (
                    isRoomAdmin ? (
                      <>
                        Choose a team (or add/edit teams below — <strong>unlimited players</strong> per team), enter your name, and click <strong>Play {room.gameName}</strong>.
                      </>
                    ) : (
                      <>
                        Pick your team below (<strong>unlimited players</strong> per team), enter your name, and click <strong>Play {room.gameName}</strong>. No account required to play!
                      </>
                    )
                  ) : (
                    <>
                      Enter your name below, then click <strong>Play {room.gameName}</strong>.
                      Your score will be automatically submitted to this battle room when you finish the test!
                    </>
                  )}
                </p>

                {/* Team Picker & Admin-Only Team Creator (Team Mode Only) */}
                {isTeamMode && (
                  <div className={styles.teamSection}>
                    <div className={styles.teamSectionHeader}>
                      <span className={styles.fieldLabel}>
                        1. Choose your team {room.teams.length > 0 && `(${room.teams.length})`}
                      </span>
                      {isRoomAdmin ? (
                        <button
                          type="button"
                          className={styles.toggleCreateTeamBtn}
                          onClick={() => {
                            setShowCreateTeam(prev => !prev);
                            setTeamError('');
                          }}
                        >
                          {showCreateTeam ? (
                            <>
                              <X size={13} />
                              Cancel
                            </>
                          ) : (
                            <>
                              <Plus size={13} />
                              Add New Team
                            </>
                          )}
                        </button>
                      ) : (
                        <span
                          className={styles.adminLockedPill}
                          title="Only the room creator (admin) can add, edit, or delete teams."
                        >
                          <Lock size={11} />
                          Admin-managed teams
                        </span>
                      )}
                    </div>

                    {/* Inline Team Creator (Room Admin ONLY) */}
                    {isRoomAdmin && showCreateTeam && (
                      <div className={styles.createTeamPanel}>
                        <div className={styles.createTeamRow}>
                          <input
                            type="text"
                            className={styles.fieldInput}
                            placeholder="Enter new team name (e.g. Lightning Squad)"
                            maxLength={30}
                            value={newTeamName}
                            onChange={e => { setNewTeamName(e.target.value); setTeamError(''); }}
                            onKeyDown={e => e.key === 'Enter' && handleCreateTeam()}
                          />
                          <button
                            type="button"
                            className={styles.createTeamSubmitBtn}
                            onClick={handleCreateTeam}
                            disabled={creatingTeam}
                          >
                            {creatingTeam ? 'Adding…' : 'Add & Select'}
                          </button>
                        </div>

                        <div className={styles.swatchRow}>
                          <span className={styles.swatchLabel}>Color:</span>
                          {TEAM_COLORS.map(c => (
                            <button
                              key={c.id}
                              type="button"
                              className={`${styles.colorSwatch} ${
                                newTeamColor.toLowerCase() === c.hex.toLowerCase()
                                  ? styles.colorSwatchActive
                                  : ''
                              }`}
                              style={{ backgroundColor: c.hex }}
                              onClick={() => setNewTeamColor(c.hex)}
                              title={c.label}
                              aria-label={`Select color ${c.label}`}
                            />
                          ))}
                        </div>

                        {teamError && (
                          <p className={`${styles.submitMsg} ${styles.submitMsgError}`} style={{ textAlign: 'left', marginTop: '0.2rem' }}>
                            {teamError}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Team Selection Cards */}
                    {room.teams.length > 0 ? (
                      <div className={styles.teamPickerGrid}>
                        {room.teams.map(team => {
                          const isSelected = selectedTeamId === team.id;
                          const count = teamCounts.get(team.id) ?? 0;
                          return (
                            <button
                              key={team.id}
                              type="button"
                              className={`${styles.teamOption} ${isSelected ? styles.teamOptionSelected : ''}`}
                              style={
                                isSelected
                                  ? {
                                      borderColor: team.color,
                                      backgroundColor: `${team.color}1f`,
                                    }
                                  : undefined
                              }
                              onClick={() => {
                                setSelectedTeamId(team.id);
                                setNameError('');
                              }}
                            >
                              <span
                                className={styles.teamColorDot}
                                style={{ backgroundColor: team.color }}
                              />
                              <span className={styles.teamOptionInfo}>
                                <span className={styles.teamOptionName}>{team.name}</span>
                                <span className={styles.teamOptionCount}>
                                  {count} player{count === 1 ? '' : 's'} · ∞
                                </span>
                              </span>
                              {isSelected && (
                                <Check
                                  size={16}
                                  style={{ color: team.color, flexShrink: 0 }}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      !showCreateTeam && (
                        <p className={styles.noTeamsText}>
                          {isRoomAdmin
                            ? 'No teams yet — add the first team above to get started!'
                            : 'No teams have been added yet. The room admin can add teams here.'}
                        </p>
                      )
                    )}
                  </div>
                )}

                <div className={styles.joinRow}>
                  <div className={styles.fieldWrap} style={{ flex: 1, minWidth: 200 }}>
                    <label className={styles.fieldLabel}>
                      {isTeamMode ? '2. Your name in this battle' : 'Your name in this battle'}
                    </label>
                    <input
                      type="text"
                      className={styles.fieldInput}
                      placeholder="e.g. Alex"
                      maxLength={30}
                      value={playerName}
                      onChange={e => { setPlayerName(e.target.value); setNameError(''); }}
                      onKeyDown={e => e.key === 'Enter' && handlePlayTest()}
                      autoFocus={!isTeamMode}
                    />
                  </div>
                  <button
                    type="button"
                    className={`${styles.submitBtn} ${styles.playActionBtn}`}
                    onClick={handlePlayTest}
                  >
                    <Play size={16} fill="white" />
                    <span>Play {room.gameName}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>

                {isTeamMode && selectedTeam && (
                  <div className={styles.selectedTeamHint}>
                    <span
                      className={styles.teamColorDotSmall}
                      style={{ backgroundColor: selectedTeam.color }}
                    />
                    <span>
                      Playing for <strong style={{ color: '#fff' }}>{selectedTeam.name}</strong>
                    </span>
                    {selectedTeam.teamCode && (
                      <button
                        type="button"
                        className={styles.inlineTeamCodeBtn}
                        onClick={() => handleCopyTeamInvite(selectedTeam.teamCode!)}
                        title="Copy direct invite link for this team"
                      >
                        {copiedTeamCode === selectedTeam.teamCode ? <Check size={11} /> : <Copy size={11} />}
                        <span>
                          {copiedTeamCode === selectedTeam.teamCode
                            ? 'Team link copied!'
                            : `Code: ${selectedTeam.teamCode}`}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {nameError && (
                  <p className={`${styles.submitMsg} ${styles.submitMsgError}`}>{nameError}</p>
                )}

                <div className={styles.howNote}>
                  ✨ <strong style={{ color: '#34d399' }}>How it works:</strong>{' '}
                  {isTeamMode ? (
                    <>
                      Pick your team, click Play, and finish the {room.gameName} test.
                      Your score is automatically added to your team&apos;s average and the live player board!
                    </>
                  ) : (
                    <>
                      After clicking Play, you&apos;ll be taken to the {room.gameName} test.
                      Complete the test normally — your score will be automatically posted to this leaderboard.
                      No manual entry needed!
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className={styles.infoBox}>
              {room.isExpired ? (
                <>
                  <h3 className={styles.infoBoxTitle}>⏱️ Room Expired</h3>
                  <p className={styles.infoBoxText}>
                    This battle room has expired after 48 hours.{' '}
                    <Link to="/battle" style={{ color: '#34d399' }}>Create a new room →</Link>
                  </p>
                </>
              ) : (
                <>
                  <h3 className={styles.infoBoxTitle}>🔒 Room Full</h3>
                  <p className={styles.infoBoxText}>
                    This room has reached its {room.maxPlayers ?? 100}-player limit. Check out the final leaderboard below!
                  </p>
                </>
              )}
            </div>
          )}

          {/* ── Live Leaderboard ── */}
          <div className={styles.leaderboardCard}>
            <div className={styles.lbHeader}>
              <div className={styles.lbTitle}>
                {!room.isExpired && <div className={styles.lbLiveDot} />}
                {isTeamMode ? 'Live Team Battle Board' : 'Live Leaderboard'}
              </div>
              <div className={styles.lbHeaderActions}>
                <button
                  className={styles.lbShareBtn}
                  onClick={() => setIsShareOpen(true)}
                >
                  <Share2 size={13} />
                  Share Board
                </button>
                <span className={styles.lbCount}>
                  {isTeamMode
                    ? `${room.playerCount} player${room.playerCount === 1 ? '' : 's'} · ∞`
                    : `${room.playerCount} / ${room.maxPlayers ?? 100} entries`}
                </span>
              </div>
            </div>

            {/* Tabs for Team Battle Mode */}
            {isTeamMode && (
              <div className={styles.tabsBar}>
                <button
                  type="button"
                  className={`${styles.tabBtn} ${activeTab === 'teams' ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab('teams')}
                >
                  <Shield size={14} />
                  Team Standings ({room.teams.length})
                </button>
                <button
                  type="button"
                  className={`${styles.tabBtn} ${activeTab === 'players' ? styles.tabBtnActive : ''}`}
                  onClick={() => setActiveTab('players')}
                >
                  <Users size={14} />
                  All Players ({room.playerCount})
                </button>
              </div>
            )}

            {/* ── TEAM STANDINGS VIEW ── */}
            {isTeamMode && activeTab === 'teams' ? (
              room.teamStandings.length === 0 ? (
                <div className={styles.emptyState}>
                  <Shield size={36} style={{ opacity: 0.25, margin: '0 auto 0.75rem', display: 'block' }} />
                  <p>No teams created yet.</p>
                  <p style={{ marginTop: '0.35rem', fontSize: '0.8rem', opacity: 0.6 }}>
                    {isRoomAdmin
                      ? 'Add the first team above and invite unlimited players to join!'
                      : 'The room admin has not added teams yet.'}
                  </p>
                </div>
              ) : (
                <div className={styles.standingsList}>
                  <div className={styles.standingsMetaNote}>
                    Ranked by <strong>team average</strong> ({lowerBetter ? 'lowest average wins' : 'highest average wins'}) — fair for any team size! Tap a team to view its players.
                  </div>

                  {deleteTeamError && (
                    <div className={styles.deleteErrorBanner}>
                      {deleteTeamError}
                    </div>
                  )}

                  {room.teamStandings.map((standing, idx) => {
                    const hasScores = standing.playerCount > 0 && standing.averageScore !== null;
                    const rank = idx + 1;
                    const isWinner = hasScores && rank === 1;
                    const isConfirming = confirmDeleteTeamId === standing.team.id;
                    const isEditing = editingTeamId === standing.team.id;
                    const isDeleting = deletingTeamId === standing.team.id;
                    const rankEmoji = !hasScores
                      ? '—'
                      : rank === 1
                        ? '🥇'
                        : rank === 2
                          ? '🥈'
                          : rank === 3
                            ? '🥉'
                            : `#${rank}`;

                    return (
                      <div
                        key={standing.team.id}
                        className={`${styles.standingRowWrap} ${isWinner ? styles.standingRowWinner : ''}`}
                      >
                        <div className={styles.standingRow}>
                          <button
                            type="button"
                            className={styles.standingMainBtn}
                            onClick={() => {
                              setTeamFilter(standing.team.id);
                              setActiveTab('players');
                            }}
                          >
                            <div className={styles.standingLeft}>
                              <span className={styles.standingRank}>
                                {rankEmoji}
                              </span>
                              <div
                                className={styles.standingColorBar}
                                style={{ backgroundColor: standing.team.color }}
                              />
                              <div className={styles.standingInfo}>
                                <div className={styles.standingNameRow}>
                                  <span className={styles.standingName}>{standing.team.name}</span>
                                  {isWinner && rankedTeamsCount >= 2 && (
                                    <span className={styles.leadingBadge}>Leading</span>
                                  )}
                                </div>
                                <div className={styles.standingSub}>
                                  <span>
                                    <Users size={11} /> {standing.playerCount} player{standing.playerCount === 1 ? '' : 's'}
                                  </span>
                                  {standing.mvpName && standing.bestScore !== null && (
                                    <span>
                                      · Best: {standing.mvpName} ({formatBattleScore(room.gameId, standing.bestScore)})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className={styles.standingRight}>
                              {hasScores && standing.averageScore !== null ? (
                                <>
                                  <span className={styles.standingScore}>
                                    {formatBattleAverage(room.gameId, standing.averageScore)}
                                  </span>
                                  <span className={styles.standingScoreLabel}>Team Avg</span>
                                </>
                              ) : (
                                <span className={styles.standingWaiting}>Waiting for scores</span>
                              )}
                            </div>
                          </button>

                          {(standing.team.teamCode || isRoomAdmin) && (
                            <div className={styles.standingActions}>
                              {standing.team.teamCode && (
                                <button
                                  type="button"
                                  className={styles.standingCodeBadge}
                                  onClick={e => handleCopyTeamInvite(standing.team.teamCode!, e)}
                                  title="Copy direct invite link for this team"
                                >
                                  {copiedTeamCode === standing.team.teamCode ? <Check size={10} /> : <Copy size={10} />}
                                  {copiedTeamCode === standing.team.teamCode ? 'Copied' : standing.team.teamCode}
                                </button>
                              )}
                              {isRoomAdmin && (
                                <>
                                  <button
                                    type="button"
                                    className={styles.editTeamBtn}
                                    onClick={() => handleStartEditTeam(standing.team)}
                                    title={`Edit ${standing.team.name}`}
                                    aria-label={`Edit team ${standing.team.name}`}
                                  >
                                    <Pencil size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.deleteTeamBtn}
                                    onClick={() => {
                                      if (room.teams.length <= MIN_TEAMS_PER_BATTLE) {
                                        setEditingTeamId(null);
                                        setConfirmDeleteTeamId(null);
                                        setDeleteTeamError(
                                          `A team battle must keep at least ${MIN_TEAMS_PER_BATTLE} teams. Edit this team instead, or add another team first.`
                                        );
                                        return;
                                      }
                                      setDeleteTeamError('');
                                      setEditingTeamId(null);
                                      setConfirmDeleteTeamId(isConfirming ? null : standing.team.id);
                                    }}
                                    title={`Delete ${standing.team.name}`}
                                    aria-label={`Delete team ${standing.team.name}`}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        {isRoomAdmin && isEditing && (
                          <div className={styles.editTeamBar}>
                            <div className={styles.createTeamRow}>
                              <input
                                type="text"
                                className={styles.fieldInput}
                                value={editTeamName}
                                maxLength={30}
                                onChange={e => {
                                  setEditTeamName(e.target.value);
                                  setDeleteTeamError('');
                                }}
                                onKeyDown={e => e.key === 'Enter' && handleSaveEditTeam(standing.team.id)}
                                placeholder="Team name"
                              />
                              <button
                                type="button"
                                className={styles.createTeamSubmitBtn}
                                onClick={() => handleSaveEditTeam(standing.team.id)}
                                disabled={savingTeamEdit}
                              >
                                {savingTeamEdit ? 'Saving…' : 'Save'}
                              </button>
                              <button
                                type="button"
                                className={styles.cancelDeleteBtn}
                                onClick={() => setEditingTeamId(null)}
                                disabled={savingTeamEdit}
                              >
                                Cancel
                              </button>
                            </div>
                            <div className={styles.swatchRow}>
                              <span className={styles.swatchLabel}>Color:</span>
                              {TEAM_COLORS.map(c => (
                                <button
                                  key={c.id}
                                  type="button"
                                  className={`${styles.colorSwatch} ${
                                    editTeamColor.toLowerCase() === c.hex.toLowerCase()
                                      ? styles.colorSwatchActive
                                      : ''
                                  }`}
                                  style={{ backgroundColor: c.hex }}
                                  onClick={() => setEditTeamColor(c.hex)}
                                  title={c.label}
                                  aria-label={`Select color ${c.label}`}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {isRoomAdmin && isConfirming && (
                          <div className={styles.confirmDeleteBar}>
                            <span className={styles.confirmDeleteText}>
                              Delete <strong>{standing.team.name}</strong>? Existing player scores will remain in All Players.
                            </span>
                            <div className={styles.confirmDeleteActions}>
                              <button
                                type="button"
                                className={styles.confirmDeleteBtn}
                                onClick={() => handleDeleteTeam(standing.team.id)}
                                disabled={isDeleting}
                              >
                                {isDeleting ? 'Deleting…' : 'Delete Team'}
                              </button>
                              <button
                                type="button"
                                className={styles.cancelDeleteBtn}
                                onClick={() => setConfirmDeleteTeamId(null)}
                                disabled={isDeleting}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              /* ── INDIVIDUAL / ALL PLAYERS VIEW ── */
              <>
                {isTeamMode && room.teams.length > 0 && (
                  <div className={styles.filterBar}>
                    <button
                      type="button"
                      className={`${styles.filterChip} ${teamFilter === 'all' ? styles.filterChipActive : ''}`}
                      onClick={() => setTeamFilter('all')}
                    >
                      All Teams ({room.playerCount})
                    </button>
                    {room.teams.map(team => {
                      const count = teamCounts.get(team.id) ?? 0;
                      const isActive = teamFilter === team.id;
                      return (
                        <button
                          key={team.id}
                          type="button"
                          className={`${styles.filterChip} ${isActive ? styles.filterChipActive : ''}`}
                          style={
                            isActive
                              ? { borderColor: team.color, backgroundColor: `${team.color}22`, color: '#fff' }
                              : undefined
                          }
                          onClick={() => setTeamFilter(team.id)}
                        >
                          <span
                            className={styles.teamColorDotSmall}
                            style={{ backgroundColor: team.color }}
                          />
                          {team.name} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}

                {visibleScores.length === 0 ? (
                  <div className={styles.emptyState}>
                    <Trophy size={36} style={{ opacity: 0.25, margin: '0 auto 0.75rem', display: 'block' }} />
                    <p>
                      {teamFilter !== 'all'
                        ? 'No scores submitted for this team yet.'
                        : 'No scores yet — be the first to play!'}
                    </p>
                    <p style={{ marginTop: '0.35rem', fontSize: '0.8rem', opacity: 0.6 }}>
                      {isTeamMode
                        ? 'Pick your team above and play to post the first score.'
                        : <>Enter your name above and play <strong>{room.gameName}</strong> to kick things off.</>}
                    </p>
                  </div>
                ) : (
                  <table className={styles.lbTable}>
                    <thead className={styles.lbTHead}>
                      <tr>
                        <th className={styles.lbTh}>Rank</th>
                        <th className={styles.lbTh}>Player</th>
                        <th className={styles.lbTh}>Score {lowerBetter ? '(lower is better)' : '(higher is better)'}</th>
                        <th className={styles.lbTh}>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleScores.map((entry, idx) => {
                        const rank = idx + 1;
                        const isWinner = rank === 1;
                        const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                        const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : undefined;

                        return (
                          <tr
                            key={entry.id}
                            className={`${styles.lbRow} ${isWinner ? styles.lbRowWinner : ''}`}
                          >
                            <td className={styles.lbTd}>
                              {rankEmoji ? (
                                <span style={{ fontSize: '1.2rem' }}>{rankEmoji}</span>
                              ) : (
                                <span className={styles.rankPill}>#{rank}</span>
                              )}
                            </td>
                            <td className={styles.lbTd}>
                              <div className={styles.playerWrap}>
                                <div className={styles.playerAvatar} style={{ background: avatarColor }}>
                                  {entry.playerName.charAt(0).toUpperCase()}
                                </div>
                                <div className={styles.playerMeta}>
                                  <span className={styles.playerName}>
                                    {entry.playerName}
                                    {entry.playerName.toLowerCase() === room.hostName.toLowerCase() && (
                                      <span className={styles.hostTag}>Host</span>
                                    )}
                                  </span>
                                  {entry.teamName && (
                                    <span
                                      className={styles.playerTeamBadge}
                                      style={{
                                        borderColor: `${entry.teamColor || '#10b981'}55`,
                                        backgroundColor: `${entry.teamColor || '#10b981'}1c`,
                                        color: entry.teamColor || '#34d399',
                                      }}
                                    >
                                      <span
                                        className={styles.teamColorDotTiny}
                                        style={{ backgroundColor: entry.teamColor || '#10b981' }}
                                      />
                                      {entry.teamName}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className={styles.lbTd}>
                              <span className={styles.scoreText}>
                                {formatBattleScore(room.gameId, entry.score)}
                              </span>
                            </td>
                            <td className={styles.lbTd}>
                              <span className={styles.timeText}>{getRelativeTime(entry.createdAt)}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </div>

          {/* ── Bottom CTAs ── */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => setIsShareOpen(true)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: '1px solid rgba(52,211,153,0.4)',
                color: '#fff', fontSize: '0.85rem', fontWeight: 700,
                padding: '0.65rem 1.25rem', borderRadius: 12, cursor: 'pointer',
                boxShadow: '0 4px 14px 0 rgba(16, 185, 129, 0.35)'
              }}
            >
              <Share2 size={15} />
              Share Leaderboard
            </button>
            <button
              onClick={handleCopyLink}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff', fontSize: '0.85rem', fontWeight: 700,
                padding: '0.65rem 1.25rem', borderRadius: 12, cursor: 'pointer'
              }}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Link Copied!' : 'Copy Room Link'}
            </button>
            <Link to={isTeamMode ? '/teams' : '/battle'} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
              color: '#fff', fontSize: '0.85rem', fontWeight: 700,
              padding: '0.65rem 1.25rem', borderRadius: 12, textDecoration: 'none'
            }}>
              {isTeamMode ? <Shield size={15} /> : <Swords size={15} />}
              {isTeamMode ? 'Browse Global Teams' : 'Create New Battle'}
            </Link>
          </div>

          {/* ── Below-the-Fold SEO Content (Team Battles) ── */}
          {isTeamMode && (
            <section className={styles.seoSection} aria-labelledby="team-battle-overview-heading">
              <div className={styles.seoGrid}>
                <article className={styles.seoCard}>
                  <span className={styles.seoEyebrow}>Live Matchup Summary</span>
                  <h2 id="team-battle-overview-heading" className={styles.seoHeading}>
                    About {displayTitle}
                  </h2>
                  <p className={styles.seoParagraph}>
                    {leadingStanding && runnerUpStanding ? (
                      <>
                        Right now, <strong>{leadingStanding.team.name}</strong> leads{' '}
                        <strong>{runnerUpStanding.team.name}</strong> with a team average of{' '}
                        <strong>{formatBattleAverage(room.gameId, leadingStanding.averageScore!)}</strong>{' '}
                        versus{' '}
                        <strong>{formatBattleAverage(room.gameId, runnerUpStanding.averageScore!)}</strong>{' '}
                        across <strong>{room.playerCount}</strong> total participants and{' '}
                        <strong>{room.teams.length}</strong> teams.
                      </>
                    ) : leadingStanding ? (
                      <>
                        <strong>{leadingStanding.team.name}</strong> currently leads this permanent{' '}
                        <strong>{room.gameName}</strong> rivalry with an average score of{' '}
                        <strong>{formatBattleAverage(room.gameId, leadingStanding.averageScore!)}</strong>{' '}
                        from <strong>{room.playerCount}</strong> participant{room.playerCount === 1 ? '' : 's'}.
                      </>
                    ) : (
                      <>
                        This permanent <strong>{room.gameName}</strong> team battle is live forever with{' '}
                        <strong>{room.teams.length}</strong> team{room.teams.length === 1 ? '' : 's'} and no
                        expiration timer. Be one of the first players to put your team on the board.
                      </>
                    )}{' '}
                    Unlike temporary 48-hour rooms, global team battles never expire and support unlimited
                    players per side.
                  </p>
                </article>

                <article className={styles.seoCard}>
                  <span className={styles.seoEyebrow}>Scoring &amp; Fairness</span>
                  <h2 className={styles.seoHeading}>How Rankings Work</h2>
                  <p className={styles.seoParagraph}>
                    Every team is ranked live by the <strong>mean (average) score</strong> of its submitted
                    players — {lowerBetter ? 'lowest average wins' : 'highest average wins'} — so a smaller
                    squad of sharp players can compete fairly against a massive community. Each player name
                    can submit once per room
                    {isReactionGame
                      ? ', and a 50 ms minimum floor automatically blocks impossible or mistimed clicks on reaction tests'
                      : ', and scores are validated automatically against impossible values'}
                    .
                  </p>
                  <div className={styles.seoLinksRow}>
                    <Link to={testPath} className={styles.seoLinkPill}>
                      Practice {room.gameName} →
                    </Link>
                    <Link to={`/leaderboard?game=${encodeURIComponent(room.gameId)}`} className={styles.seoLinkPill}>
                      Global {room.gameName} Leaderboard
                    </Link>
                    <Link to="/teams" className={styles.seoLinkPill}>
                      All Global Teams
                    </Link>
                  </div>
                </article>
              </div>

              <div className={styles.seoFaqCard}>
                <span className={styles.seoEyebrow}>Quick Answers</span>
                <h2 className={styles.seoHeading}>Frequently Asked Questions</h2>
                <div className={styles.seoFaqList}>
                  {seoFaqs.map((faq, idx) => (
                    <div key={idx} className={styles.seoFaqItem}>
                      <h3 className={styles.seoFaqQ}>{faq.q}</h3>
                      <p className={styles.seoFaqA}>{faq.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

        </div>
      </div>

      {/* ── Share Leaderboard Modal ── */}
      <BattleShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        room={room}
      />
    </>
  );
}
