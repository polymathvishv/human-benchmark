import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Swords, Zap, Grid3x3, Target, Hash, MessageSquare,
  Smile, Layers, Keyboard, Smartphone, Users, Clock, Trophy,
  Headphones, GitFork, Palette, Boxes, Binary, Eye,
  Shield, Plus, X, Infinity as InfinityIcon, Search,
  Globe, Copy, Check, ArrowRight, Flame, Loader2,
  Lock, Trash2, UserPlus, LogIn
} from 'lucide-react';
import {
  createBattleRoom,
  deleteBattleTeam,
  fetchGlobalTeamBattles,
  lookupBattleOrTeamByCode,
  formatBattleAverage,
  getTeamBattlePath,
  MIN_TEAMS_PER_BATTLE,
  TEAM_COLORS,
  type BattleMode,
  type BattleTeamDraft,
  type GlobalTeamDirectory,
} from '../services/battleService';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import styles from './BattlePage.module.css';

interface BattlePageProps {
  defaultMode?: BattleMode;
  isTeamsHub?: boolean;
}

const TESTS = [
  { id: 'reaction-time', name: 'Reaction Time', emoji: '⚡', path: '/reaction-time', icon: Zap, time: '~1 min' },
  { id: 'audio-reaction-time', name: 'Audio Reaction Time', emoji: '🎧', path: '/audio-reaction-time', icon: Headphones, time: '~1 min' },
  { id: 'choice-reaction-time', name: 'Choice Reaction Time', emoji: '🔀', path: '/choice-reaction-time', icon: GitFork, time: '~1 min' },
  { id: 'stroop-test', name: 'Stroop Test', emoji: '🎨', path: '/stroop-test', icon: Palette, time: '~1 min' },
  { id: 'aim-trainer', name: 'Aim Trainer', emoji: '🎯', path: '/aim-trainer', icon: Target, time: '~1 min' },
  { id: 'typing', name: 'Typing Test', emoji: '⌨️', path: '/typing', icon: Keyboard, time: '~1 min' },
  { id: 'mobile-typing', name: 'Mobile Typing', emoji: '📱', path: '/mobile-typing', icon: Smartphone, time: '~1 min' },
  { id: 'sequence-memory', name: 'Sequence Memory', emoji: '🧠', path: '/sequence-memory', icon: Grid3x3, time: '~3 min' },
  { id: 'visual-memory', name: 'Visual Memory', emoji: '👁', path: '/visual-memory', icon: Layers, time: '~3 min' },
  { id: 'corsi-block-test', name: 'Corsi Block-Tapping', emoji: '🧱', path: '/corsi-block-test', icon: Boxes, time: '~2 min' },
  { id: 'dual-n-back', name: 'Dual N-Back', emoji: '🔲', path: '/dual-n-back', icon: Binary, time: '~2 min' },
  { id: 'schulte-table', name: 'Schulte Table', emoji: '👁️', path: '/schulte-table', icon: Eye, time: '~30 sec' },
  { id: 'number-memory', name: 'Number Memory', emoji: '🔢', path: '/number-memory', icon: Hash, time: '~2 min' },
  { id: 'verbal-memory', name: 'Verbal Memory', emoji: '📝', path: '/verbal-memory', icon: MessageSquare, time: '~3 min' },
  { id: 'chimp-test', name: 'Chimp Test', emoji: '🐒', path: '/chimp-test', icon: Smile, time: '~2 min' },
];

const RIVALRY_PRESETS: Array<{ title: string; teams: BattleTeamDraft[] }> = [
  {
    title: 'USA vs China',
    teams: [
      { name: 'USA', color: '#3b82f6' },
      { name: 'China', color: '#f43f5e' },
    ],
  },
  {
    title: 'India vs USA',
    teams: [
      { name: 'India', color: '#f97316' },
      { name: 'USA', color: '#3b82f6' },
    ],
  },
  {
    title: 'Brazil vs Argentina',
    teams: [
      { name: 'Brazil', color: '#10b981' },
      { name: 'Argentina', color: '#06b6d4' },
    ],
  },
];

const HOW_IT_WORKS = [
  {
    n: 1,
    title: 'Pick a live rivalry or create one',
    desc: 'Join famous global battles like India vs USA or launch your own Team Battle (permanent, no 48h limit) or Solo room.',
  },
  {
    n: 2,
    title: 'Share a room or team code',
    desc: 'Every team gets a unique shareable code. Paste it on Instagram, YouTube, or WhatsApp so fans join your exact team in one tap.',
  },
  {
    n: 3,
    title: 'Join & play — room admin controls teams',
    desc: 'Anyone can join an existing team and play without logging in. Only the room creator (admin) can add, edit, or delete teams — no third party can interfere.',
  },
  {
    n: 4,
    title: 'Climb the global Top Teams board',
    desc: 'Teams stay live forever with unlimited players and are ranked fairly by average score in real time.',
  },
];

function createDefaultTeams(): BattleTeamDraft[] {
  return [
    { name: '', color: TEAM_COLORS[0].hex },
    { name: '', color: TEAM_COLORS[1].hex },
  ];
}

export default function BattlePage({ defaultMode = 'team', isTeamsHub = false }: BattlePageProps) {
  const navigate = useNavigate();
  const { user, profile, openAuthModal } = useAuth();

  // Directory & discovery state
  const [directory, setDirectory] = useState<GlobalTeamDirectory | null>(null);
  const [loadingDir, setLoadingDir] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [confirmDeleteTeamId, setConfirmDeleteTeamId] = useState<string | null>(null);
  const [deletingTeamId, setDeletingTeamId] = useState<string | null>(null);
  const [dirActionError, setDirActionError] = useState('');

  // Join by pasted Room/Team Code state
  const [joinCode, setJoinCode] = useState('');
  const [joiningCode, setJoiningCode] = useState(false);
  const [codeError, setCodeError] = useState('');

  // Create room form state
  const [mode, setMode] = useState<BattleMode>(defaultMode);
  const [hostName, setHostName] = useState('');
  const [battleTitle, setBattleTitle] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [teamDrafts, setTeamDrafts] = useState<BattleTeamDraft[]>(createDefaultTeams);
  const [openColorPickerIdx, setOpenColorPickerIdx] = useState<number | null>(null);
  const [selectedTest, setSelectedTest] = useState<typeof TESTS[0] | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Sync mode if switching between /teams and /battle
  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  const loadDirectory = useCallback(async () => {
    setLoadingDir(true);
    const data = await fetchGlobalTeamBattles();
    setDirectory(data);
    setLoadingDir(false);
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  // Clear auth-related form errors once the user signs in
  useEffect(() => {
    if (user?.id) {
      setError('');
    }
  }, [user?.id]);

  const handleDeleteGlobalTeam = async (teamId: string) => {
    setDeletingTeamId(teamId);
    setDirActionError('');
    const result = await deleteBattleTeam(teamId);
    setDeletingTeamId(null);

    if (!result.success) {
      setDirActionError(result.message);
      if (result.reason === 'auth_required') {
        openAuthModal('login');
      }
      return;
    }

    setConfirmDeleteTeamId(null);
    await loadDirectory();
  };

  const handleJoinByCode = async () => {
    const raw = joinCode.trim();
    if (!raw) {
      setCodeError('Paste a Room Code or Team Code first.');
      return;
    }

    setJoiningCode(true);
    setCodeError('');
    const result = await lookupBattleOrTeamByCode(raw);
    setJoiningCode(false);

    if (result.kind === 'room') {
      navigate(getTeamBattlePath(result.roomCode, result.roomSlug));
    } else if (result.kind === 'team') {
      navigate(getTeamBattlePath(result.roomCode, result.roomSlug, result.teamCode));
    } else {
      setCodeError(`No battle room or team found for "${raw.toUpperCase()}".`);
    }
  };

  const handleCopyTeamCode = async (code: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const el = document.createElement('textarea');
      el.value = code;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleApplyPreset = (preset: { title: string; teams: BattleTeamDraft[] }) => {
    setMode('team');
    setBattleTitle(preset.title);
    setTeamDrafts(preset.teams.map(t => ({ ...t })));
    if (!selectedTest) {
      setSelectedTest(TESTS[0]); // Reaction Time default
    }
    setIsPublic(true);
    setError('');
  };

  const handleAddTeamDraft = () => {
    if (!user) {
      setError('You need a free Human Benchmark account to create a team.');
      openAuthModal('signup');
      return;
    }
    const nextColor = TEAM_COLORS[teamDrafts.length % TEAM_COLORS.length].hex;
    setTeamDrafts(prev => [...prev, { name: '', color: nextColor }]);
  };

  const handleRemoveTeamDraft = (index: number) => {
    setTeamDrafts(prev =>
      prev.length > MIN_TEAMS_PER_BATTLE ? prev.filter((_, i) => i !== index) : prev
    );
    setOpenColorPickerIdx(prev => (prev === index ? null : prev !== null && prev > index ? prev - 1 : prev));
  };

  const handleTeamNameChange = (index: number, value: string) => {
    setTeamDrafts(prev => prev.map((t, i) => (i === index ? { ...t, name: value } : t)));
    setError('');
  };

  const handleSelectTeamColor = (index: number, hex: string) => {
    setTeamDrafts(prev => prev.map((t, i) => (i === index ? { ...t, color: hex } : t)));
    setOpenColorPickerIdx(null);
  };

  const handleCreate = async () => {
    if (mode === 'team' && !user) {
      setError('You need a free Human Benchmark account to create a team.');
      openAuthModal('signup');
      return;
    }

    if (!selectedTest) {
      setError('Please select a test to battle on.');
      return;
    }

    if (mode === 'team') {
      const nonEmptyNames = teamDrafts.map(t => t.name.trim()).filter(Boolean);
      const lowerSet = new Set<string>();
      for (const name of nonEmptyNames) {
        if (name.length > 30) {
          setError(`Team name "${name}" must be 30 characters or less.`);
          return;
        }
        const lower = name.toLowerCase();
        if (lowerSet.has(lower)) {
          setError(`Duplicate team name "${name}". Please give each team a unique name.`);
          return;
        }
        lowerSet.add(lower);
      }

      if (nonEmptyNames.length < MIN_TEAMS_PER_BATTLE) {
        setError(`Please create at least ${MIN_TEAMS_PER_BATTLE} teams to start a team battle.`);
        return;
      }
    }

    setCreating(true);
    setError('');

    const fallbackHost =
      profile?.username || user?.user_metadata?.username || 'Host';

    const result = await createBattleRoom(
      hostName.trim() || fallbackHost,
      selectedTest.id,
      selectedTest.name,
      {
        mode,
        title: mode === 'team' ? battleTitle.trim() || undefined : undefined,
        isPublic: mode === 'team' ? isPublic : false,
        initialTeams: mode === 'team' ? teamDrafts : undefined,
      }
    );

    setCreating(false);
    if (!result.ok) {
      setError(result.message);
      if (result.error === 'auth_required') {
        openAuthModal('signup');
      }
      return;
    }

    navigate(getTeamBattlePath(result.roomCode, result.slug), {
      state: result.teamWarning ? { teamWarning: result.teamWarning } : undefined,
    });
  };

  // Client-side instant search & game filter
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredRooms = useMemo(() => {
    const rooms = directory?.rooms || [];
    return rooms.filter(room => {
      if (gameFilter !== 'all' && room.gameId !== gameFilter) return false;
      if (!normalizedQuery) return true;
      return (
        room.title.toLowerCase().includes(normalizedQuery) ||
        room.gameName.toLowerCase().includes(normalizedQuery) ||
        room.roomCode.toLowerCase().includes(normalizedQuery) ||
        room.hostName.toLowerCase().includes(normalizedQuery) ||
        room.teamStandings.some(
          st =>
            st.team.name.toLowerCase().includes(normalizedQuery) ||
            (st.team.teamCode || '').toLowerCase().includes(normalizedQuery)
        )
      );
    });
  }, [directory, gameFilter, normalizedQuery]);

  const filteredTopTeams = useMemo(() => {
    const teams = directory?.topTeams || [];
    return teams
      .filter(team => {
        if (gameFilter !== 'all' && team.gameId !== gameFilter) return false;
        if (!normalizedQuery) return true;
        return (
          team.teamName.toLowerCase().includes(normalizedQuery) ||
          team.roomTitle.toLowerCase().includes(normalizedQuery) ||
          team.gameName.toLowerCase().includes(normalizedQuery) ||
          team.roomCode.toLowerCase().includes(normalizedQuery) ||
          (team.teamCode || '').toLowerCase().includes(normalizedQuery)
        );
      })
      .slice(0, 12);
  }, [directory, gameFilter, normalizedQuery]);

  const availableGameFilters = useMemo(() => {
    const rooms = directory?.rooms || [];
    const seen = new Map<string, string>();
    for (const r of rooms) {
      if (!seen.has(r.gameId)) seen.set(r.gameId, r.gameName);
    }
    return Array.from(seen.entries());
  }, [directory]);

  const pageUrl = isTeamsHub ? 'https://humanbenchmark.in/teams' : 'https://humanbenchmark.in/battle';
  const pageTitle = isTeamsHub
    ? 'Global Teams — Join India vs USA & More | Human Benchmark'
    : 'Cognitive Test Battles & Global Teams | Human Benchmark';

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: pageTitle,
    description:
      'Join permanent global team battles like USA vs China, India vs USA, and Brazil vs Argentina with unlimited players per team. No sign-in required to play.',
    url: pageUrl,
  };

  return (
    <>
      <SEO
        title={pageTitle}
        description="Join live permanent global team battles with unlimited players per team — USA vs China, India vs USA, Brazil vs Argentina, and more — or launch your own room across 15 tests."
        canonical={pageUrl}
        jsonLd={schema}
      />

      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className={styles.heroGrid} />
        <div className={styles.heroInner}>
          <div className={styles.heroBadge}>
            <Globe size={12} />
            Global Permanent Teams · No Time Limit
          </div>
          <h1 className={styles.heroTitle}>
            {isTeamsHub ? 'Global Team Battles' : 'Cognitive Test Battles'}
          </h1>
          <p className={styles.heroSubtitle}>
            Represent your country, region, or squad in permanent battles like <strong>USA vs China</strong>, <strong>India vs USA</strong>, and <strong>Brazil vs Argentina</strong> — with <strong>unlimited players</strong> and zero time limit.
          </p>
          <div className={styles.heroTags}>
            <a href="#live-battles" className={styles.heroTag}>Live Rivalries</a>
            <a href="#top-teams" className={styles.heroTag}>Top Teams</a>
            <a href="#create" className={styles.heroTag}>Create Team / Room</a>
            <Link to="/leaderboard" className={styles.heroTag}>Global Leaderboards</Link>
          </div>
        </div>
      </section>

      {/* ── Stats Strip ── */}
      <div className={styles.statsStrip}>
        <div className={styles.statsGrid}>
          <div>
            <div className={styles.statNumber}>∞</div>
            <div className={styles.statLabel}>Team lifetime &amp; size</div>
          </div>
          <div>
            <div className={styles.statNumber}>{loadingDir ? '—' : directory?.rooms.length ?? 0}</div>
            <div className={styles.statLabel}>Live global battles</div>
          </div>
          <div>
            <div className={styles.statNumber}>{loadingDir ? '—' : directory?.totalTeams ?? 0}</div>
            <div className={styles.statLabel}>Global teams</div>
          </div>
          <div>
            <div className={styles.statNumber}>{loadingDir ? '—' : directory?.totalPlayers ?? 0}</div>
            <div className={styles.statLabel}>Scores submitted</div>
          </div>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className={styles.mainArea}>
        <div className={styles.mainInner}>

          {/* ── Search Teams & Join by Code Bar ── */}
          <section className={styles.discoveryBar}>
            <div className={styles.discoveryGrid}>
              {/* Live Search */}
              <div className={styles.discoveryBox}>
                <label htmlFor="global-team-search" className={styles.formLabel}>
                  Search teams &amp; global battles
                </label>
                <div className={styles.searchInputWrap}>
                  <Search size={16} className={styles.searchInputIcon} />
                  <input
                    id="global-team-search"
                    type="text"
                    className={styles.discoveryInput}
                    placeholder="Search India, USA, Gujarat, Reaction Time…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className={styles.clearSearchBtn}
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Paste Room Code or Team Code */}
              <div className={styles.discoveryBox}>
                <label htmlFor="join-by-code-input" className={styles.formLabel}>
                  Have a room or team code?
                </label>
                <div className={styles.codeJoinRow}>
                  <input
                    id="join-by-code-input"
                    type="text"
                    className={styles.codeInput}
                    placeholder="Paste code (e.g. IND101 or INDUSA01)"
                    maxLength={12}
                    value={joinCode}
                    onChange={e => {
                      setJoinCode(e.target.value.toUpperCase());
                      setCodeError('');
                    }}
                    onKeyDown={e => e.key === 'Enter' && handleJoinByCode()}
                  />
                  <button
                    type="button"
                    className={styles.codeJoinBtn}
                    onClick={handleJoinByCode}
                    disabled={joiningCode}
                  >
                    {joiningCode ? <Loader2 size={15} className="spinning" /> : <ArrowRight size={15} />}
                    <span>Join</span>
                  </button>
                </div>
                {codeError && <p className={styles.codeErrorMsg}>{codeError}</p>}
              </div>
            </div>

            {availableGameFilters.length > 1 && (
              <div className={styles.gameFilterStrip}>
                <button
                  type="button"
                  className={`${styles.gameFilterChip} ${gameFilter === 'all' ? styles.gameFilterChipActive : ''}`}
                  onClick={() => setGameFilter('all')}
                >
                  All Tests
                </button>
                {availableGameFilters.map(([gId, gName]) => (
                  <button
                    key={gId}
                    type="button"
                    className={`${styles.gameFilterChip} ${gameFilter === gId ? styles.gameFilterChipActive : ''}`}
                    onClick={() => setGameFilter(gId)}
                  >
                    {gName}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* ── Live Permanent Team Battles Directory ── */}
          <section id="live-battles" className={styles.directorySection}>
            <div className={styles.directoryHeader}>
              <div>
                <p className={styles.sectionLabel}>Always Open · Never Expires</p>
                <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                  Live Global Team Battles
                </h2>
              </div>
              <span className={styles.permanentPill}>
                <InfinityIcon size={12} /> Live Forever
              </span>
            </div>

            {directory?.migrationNeeded && (
              <div className={styles.migrationNote}>
                Run <code>supabase/team_battles_migration.sql</code>, <code>supabase/global_teams_migration.sql</code>, and <code>supabase/team_auth_and_delete_migration.sql</code> in your Supabase SQL Editor to enable live global teams.
              </div>
            )}

            {loadingDir ? (
              <div className={styles.dirLoading}>
                <Loader2 size={24} className="spinning" color="#34d399" />
                <span>Loading battle rooms…</span>
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className={styles.dirEmpty}>
                <Swords size={34} style={{ opacity: 0.35 }} />
                <p className={styles.dirEmptyTitle}>
                  {normalizedQuery || gameFilter !== 'all'
                    ? 'No global battle rooms match your search.'
                    : 'Ready to launch the first global battle?'}
                </p>
                <p className={styles.dirEmptySub}>
                  Click any rivalry preset in the form below to create a permanent room right now.
                </p>
              </div>
            ) : (
              <div className={styles.roomsGrid}>
                {filteredRooms.map(room => (
                  <Link
                    key={room.id}
                    to={getTeamBattlePath(room.roomCode, room.slug)}
                    className={styles.roomCard}
                  >
                    <div className={styles.roomCardTop}>
                      <div className={styles.roomCardBadges}>
                        <span className={styles.roomLiveBadge}>
                          <span className={styles.roomLiveDot} />
                          Live Forever
                        </span>
                        <span className={styles.roomCodeTag}>{room.roomCode}</span>
                      </div>
                      <span className={styles.roomGameTag}>{room.gameName}</span>
                    </div>

                    <h3 className={styles.roomCardTitle}>{room.title}</h3>

                    <div className={styles.roomCardTeams}>
                      {room.teamStandings.length === 0 ? (
                        <span className={styles.roomNoTeams}>No teams yet — room admin can add teams.</span>
                      ) : (
                        room.teamStandings.slice(0, 3).map(st => (
                          <div key={st.team.id} className={styles.roomTeamPreviewRow}>
                            <span className={styles.roomTeamPreviewLeft}>
                              <span
                                className={styles.topTeamDot}
                                style={{ backgroundColor: st.team.color }}
                              />
                              <span className={styles.roomTeamPreviewName}>{st.team.name}</span>
                              <span className={styles.roomTeamPreviewCnt}>({st.playerCount})</span>
                            </span>
                            <span className={styles.roomTeamPreviewAvg}>
                              {st.averageScore !== null
                                ? formatBattleAverage(room.gameId, st.averageScore)
                                : '—'}
                            </span>
                          </div>
                        ))
                      )}
                      {room.teamStandings.length > 3 && (
                        <span className={styles.roomMoreTeams}>
                          +{room.teamStandings.length - 3} more teams
                        </span>
                      )}
                    </div>

                    <div className={styles.roomCardFooter}>
                      <span className={styles.roomCardPlayers}>
                        <Users size={13} /> {room.playerCount} players · ∞
                      </span>
                      <span className={styles.roomCardJoin}>
                        Join &amp; Pick Team <ArrowRight size={14} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* ── Top Global Teams ── */}
          <section id="top-teams" className={styles.directorySection}>
            <div className={styles.directoryHeader}>
              <div>
                <p className={styles.sectionLabel}>
                  <Flame size={12} style={{ verticalAlign: '-1px', marginRight: '0.3rem' }} />
                  Global Leaderboard
                </p>
                <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                  Top Global Teams
                </h2>
              </div>
              <a href="#create" className={styles.headerCtaLink}>
                <Plus size={14} />
                Create a Team
              </a>
            </div>

            {dirActionError && (
              <div className={styles.dirErrorBanner}>
                {dirActionError}
              </div>
            )}

            {loadingDir ? (
              <div className={styles.dirLoading}>
                <Loader2 size={24} className="spinning" color="#34d399" />
                <span>Loading global teams…</span>
              </div>
            ) : filteredTopTeams.length === 0 ? (
              <div className={styles.dirEmpty}>
                <Globe size={34} style={{ opacity: 0.35 }} />
                <p className={styles.dirEmptyTitle}>
                  {normalizedQuery || gameFilter !== 'all'
                    ? 'No teams match your search.'
                    : 'No global teams live yet.'}
                </p>
                <p className={styles.dirEmptySub}>
                  {normalizedQuery || gameFilter !== 'all'
                    ? 'Try clearing your filter or create your own battle below.'
                    : 'Use the 1-click presets below to launch USA vs China, India vs USA, Brazil vs Argentina, and more!'}
                </p>
              </div>
            ) : (
              <div className={styles.topTeamsGrid}>
                {filteredTopTeams.map((team, idx) => {
                  const rank = idx + 1;
                  const rankBadge = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
                  const joinUrl = getTeamBattlePath(team.roomCode, team.roomSlug, team.teamCode);
                  const isOwner = Boolean(
                    user && team.roomCreatedBy && team.roomCreatedBy === user.id
                  );
                  const isConfirming = confirmDeleteTeamId === team.teamId;
                  const isDeleting = deletingTeamId === team.teamId;

                  return (
                    <div key={team.teamId} className={styles.topTeamCard}>
                      <div
                        className={styles.topTeamAccent}
                        style={{ backgroundColor: team.teamColor }}
                      />
                      <div className={styles.topTeamHead}>
                        <div className={styles.topTeamTitleGroup}>
                          <span className={styles.topTeamRank}>{rankBadge}</span>
                          <span
                            className={styles.topTeamDot}
                            style={{ backgroundColor: team.teamColor }}
                          />
                          <div className={styles.topTeamNameWrap}>
                            <span className={styles.topTeamNameRow}>
                              <span className={styles.topTeamName}>{team.teamName}</span>
                              {isOwner && <span className={styles.ownerBadge}>Yours</span>}
                            </span>
                            <span className={styles.topTeamRoom}>
                              {team.roomTitle} · {team.gameName}
                            </span>
                          </div>
                        </div>

                        {team.teamCode && (
                          <button
                            type="button"
                            className={styles.teamCodePill}
                            onClick={e => handleCopyTeamCode(team.teamCode!, e)}
                            title="Copy team code"
                          >
                            {copiedCode === team.teamCode ? <Check size={11} /> : <Copy size={11} />}
                            <span>{team.teamCode}</span>
                          </button>
                        )}
                      </div>

                      <div className={styles.topTeamStats}>
                        <div className={styles.topTeamStat}>
                          <span className={styles.topTeamStatVal}>
                            {team.playerCount} <span className={styles.infTiny}>/ ∞</span>
                          </span>
                          <span className={styles.topTeamStatLbl}>Players</span>
                        </div>
                        <div className={styles.topTeamStat}>
                          <span className={styles.topTeamStatValAccent}>
                            {team.averageScore !== null
                              ? formatBattleAverage(team.gameId, team.averageScore)
                              : '—'}
                          </span>
                          <span className={styles.topTeamStatLbl}>Team Avg</span>
                        </div>
                      </div>

                      {isConfirming ? (
                        <div className={styles.cardConfirmDelete}>
                          <span className={styles.cardConfirmText}>Delete {team.teamName}?</span>
                          <div className={styles.cardConfirmActions}>
                            <button
                              type="button"
                              className={styles.confirmDeleteBtn}
                              onClick={() => handleDeleteGlobalTeam(team.teamId)}
                              disabled={isDeleting}
                            >
                              {isDeleting ? 'Deleting…' : 'Delete'}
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
                      ) : (
                        <div className={styles.topTeamFooterRow}>
                          <Link to={joinUrl} className={styles.topTeamPlayBtn}>
                            <span>Play for {team.teamName}</span>
                            <ArrowRight size={14} />
                          </Link>
                          {isOwner && (
                            <button
                              type="button"
                              className={styles.cardDeleteIconBtn}
                              onClick={() => {
                                const parentRoom = directory?.rooms.find(r => r.id === team.roomId);
                                if (parentRoom && parentRoom.teamCount <= MIN_TEAMS_PER_BATTLE) {
                                  setDirActionError(
                                    `A team battle must keep at least ${MIN_TEAMS_PER_BATTLE} teams. Open the room to edit this team, or add another team first.`
                                  );
                                  setConfirmDeleteTeamId(null);
                                  return;
                                }
                                setDirActionError('');
                                setConfirmDeleteTeamId(team.teamId);
                              }}
                              title="Delete your team"
                              aria-label={`Delete team ${team.teamName}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ── Create + How It Works ── */}
          <section id="create" className={styles.createGrid}>

            {/* Form */}
            <div>
              <p className={styles.sectionLabel}>Launch Your Own</p>
              <h2 className={styles.sectionTitle}>Create a Battle Room</h2>

              <div className={styles.formCard}>
                <div className={styles.formCardAccent} />
                <div className={styles.formBody}>

                  {/* Battle Mode Toggle */}
                  <div>
                    <label className={styles.formLabel}>Battle mode</label>
                    <div className={styles.modeGrid}>
                      <button
                        id="battle-mode-team"
                        type="button"
                        className={`${styles.modeCard} ${mode === 'team' ? styles.modeCardActiveTeam : ''}`}
                        onClick={() => { setMode('team'); setError(''); }}
                      >
                        <div className={styles.modeCardTop}>
                          <span className={`${styles.modeCardIcon} ${styles.modeCardIconTeam}`}>
                            <Shield size={16} />
                          </span>
                          <span className={`${styles.modeLimitBadge} ${styles.modeLimitBadgeTeam}`}>
                            <InfinityIcon size={11} /> Forever
                          </span>
                        </div>
                        <span className={styles.modeCardTitle}>Team Battle</span>
                        <span className={styles.modeCardDesc}>Permanent room, unlimited players &amp; shareable team codes.</span>
                      </button>

                      <button
                        id="battle-mode-solo"
                        type="button"
                        className={`${styles.modeCard} ${mode === 'solo' ? styles.modeCardActive : ''}`}
                        onClick={() => { setMode('solo'); setError(''); }}
                      >
                        <div className={styles.modeCardTop}>
                          <span className={styles.modeCardIcon}>
                            <Users size={16} />
                          </span>
                          <span className={styles.modeLimitBadge}>48h · Max 100</span>
                        </div>
                        <span className={styles.modeCardTitle}>Solo Battle</span>
                        <span className={styles.modeCardDesc}>Quick private room for up to 100 individual players.</span>
                      </button>
                    </div>
                  </div>

                  {/* Account required notice for Team Battles */}
                  {mode === 'team' && !user && (
                    <div className={styles.authNoticeCard}>
                      <div className={styles.authNoticeIcon}>
                        <Lock size={16} />
                      </div>
                      <div className={styles.authNoticeBody}>
                        <p className={styles.authNoticeTitle}>
                          Account required to create a team
                        </p>
                        <p className={styles.authNoticeText}>
                          Create a free Human Benchmark account to launch a team battle and make teams — only you can delete the teams you create. Players without an account can still join and play for any existing team!
                        </p>
                        <div className={styles.authNoticeActions}>
                          <button
                            type="button"
                            className={styles.authPrimaryBtn}
                            onClick={() => openAuthModal('signup')}
                          >
                            <UserPlus size={14} />
                            Create Free Account
                          </button>
                          <button
                            type="button"
                            className={styles.authSecondaryBtn}
                            onClick={() => openAuthModal('login')}
                          >
                            <LogIn size={14} />
                            Log In
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Quick Global Rivalry Presets (Team Mode) */}
                  {mode === 'team' && (
                    <div>
                      <label className={styles.formLabel}>Quick global rivalry presets</label>
                      <div className={styles.presetsRow}>
                        {RIVALRY_PRESETS.map(preset => (
                          <button
                            key={preset.title}
                            type="button"
                            className={styles.presetChip}
                            onClick={() => handleApplyPreset(preset)}
                          >
                            <Globe size={12} />
                            <span>{preset.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Battle Title (Team Mode) */}
                  {mode === 'team' && (
                    <div>
                      <label htmlFor="battle-title" className={styles.formLabel}>
                        Battle title (optional)
                      </label>
                      <input
                        id="battle-title"
                        type="text"
                        className={styles.nameInput}
                        placeholder="e.g. USA vs China, India vs USA, or Brazil vs Argentina"
                        maxLength={60}
                        value={battleTitle}
                        onChange={e => setBattleTitle(e.target.value)}
                      />
                    </div>
                  )}

                  {/* Host name */}
                  <div>
                    <label htmlFor="battle-host-name" className={styles.formLabel}>Your name</label>
                    <input
                      id="battle-host-name"
                      type="text"
                      className={styles.nameInput}
                      placeholder={profile?.username || user?.user_metadata?.username || 'e.g. Alex'}
                      maxLength={30}
                      value={hostName}
                      onChange={e => setHostName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleCreate()}
                    />
                  </div>

                  {/* Team Builder (shown when Team Battle is selected) */}
                  {mode === 'team' && (
                    <div className={styles.teamsBuilder}>
                      <div className={styles.teamsBuilderHeader}>
                        <label className={styles.formLabel} style={{ marginBottom: 0 }}>
                          Create teams (min {MIN_TEAMS_PER_BATTLE} required)
                        </label>
                        <span className={styles.unlimitedHint}>
                          <InfinityIcon size={11} /> Unlimited players · No expiry
                        </span>
                      </div>

                      <div className={styles.teamDraftList}>
                        {teamDrafts.map((draft, idx) => {
                          const colorObj = TEAM_COLORS.find(
                            c => c.hex.toLowerCase() === draft.color.toLowerCase()
                          );
                          const isPickerOpen = openColorPickerIdx === idx;
                          return (
                            <div key={idx} className={styles.teamDraftItem}>
                              <div className={styles.teamDraftRow}>
                                <button
                                  type="button"
                                  className={`${styles.colorCycleBtn} ${isPickerOpen ? styles.colorCycleBtnActive : ''}`}
                                  style={{ backgroundColor: draft.color }}
                                  onClick={() => setOpenColorPickerIdx(isPickerOpen ? null : idx)}
                                  title={`Team color: ${colorObj?.label || 'Custom'} (click to pick from ${TEAM_COLORS.length} colors)`}
                                  aria-label={`Choose color for team ${idx + 1}`}
                                  aria-expanded={isPickerOpen}
                                />
                                <input
                                  type="text"
                                  className={styles.teamNameInput}
                                  placeholder={
                                    idx === 0
                                      ? 'Team 1 name (e.g. India)'
                                      : idx === 1
                                        ? 'Team 2 name (e.g. USA)'
                                        : `Team ${idx + 1} name`
                                  }
                                  aria-required={idx < MIN_TEAMS_PER_BATTLE}
                                  maxLength={30}
                                  value={draft.name}
                                  onChange={e => handleTeamNameChange(idx, e.target.value)}
                                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                                />
                                {teamDrafts.length > MIN_TEAMS_PER_BATTLE && (
                                  <button
                                    type="button"
                                    className={styles.removeTeamBtn}
                                    onClick={() => handleRemoveTeamDraft(idx)}
                                    aria-label={`Remove team ${idx + 1}`}
                                    title="Remove team"
                                  >
                                    <X size={15} />
                                  </button>
                                )}
                              </div>

                              {isPickerOpen && (
                                <div
                                  className={styles.colorSwatchGrid}
                                  role="listbox"
                                  aria-label={`Select color for team ${idx + 1}`}
                                >
                                  {TEAM_COLORS.map(c => {
                                    const isSelected = c.hex.toLowerCase() === draft.color.toLowerCase();
                                    return (
                                      <button
                                        key={c.id}
                                        type="button"
                                        className={`${styles.colorSwatchOption} ${isSelected ? styles.colorSwatchOptionActive : ''}`}
                                        style={{ backgroundColor: c.hex }}
                                        onClick={() => handleSelectTeamColor(idx, c.hex)}
                                        title={c.label}
                                        aria-label={c.label}
                                        aria-selected={isSelected}
                                        role="option"
                                      />
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        className={styles.addTeamBtn}
                        onClick={handleAddTeamDraft}
                      >
                        <Plus size={14} />
                        Add Another Team
                      </button>

                      <p className={styles.teamsHelperText}>
                        At least {MIN_TEAMS_PER_BATTLE} unique teams are required to launch a team battle. You can add more teams anytime.
                      </p>

                      {/* Public Directory Toggle */}
                      <label className={styles.publicToggleRow}>
                        <input
                          type="checkbox"
                          checked={isPublic}
                          onChange={e => setIsPublic(e.target.checked)}
                          className={styles.publicCheckbox}
                        />
                        <span>
                          <strong>List publicly on Global Teams page</strong> so anyone can discover, search, and join.
                        </span>
                      </label>
                    </div>
                  )}

                  {/* Test Picker */}
                  <div>
                    <label className={styles.formLabel}>Choose a test</label>
                    <div className={styles.testGrid}>
                      {TESTS.map(test => (
                        <button
                          key={test.id}
                          type="button"
                          className={`${styles.testBtn} ${selectedTest?.id === test.id ? styles.testBtnActive : ''}`}
                          onClick={() => { setSelectedTest(test); setError(''); }}
                          title={test.time}
                        >
                          <span className={styles.testBtnEmoji}>{test.emoji}</span>
                          <span>{test.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {error && <p className={styles.createError}>{error}</p>}

                  <button
                    id="create-battle-btn"
                    className={`${styles.createBtn} ${mode === 'team' && !user ? styles.createBtnLocked : ''}`}
                    onClick={handleCreate}
                    disabled={creating}
                  >
                    {creating
                      ? 'Creating room…'
                      : mode === 'team'
                        ? user
                          ? '🌍 Create Global Team Battle'
                          : (
                              <>
                                <Lock size={16} />
                                <span>Sign Up to Create Team Battle</span>
                              </>
                            )
                        : '⚔️ Create Solo Battle Room'}
                  </button>
                </div>
              </div>
            </div>

            {/* How It Works */}
            <div id="how-it-works">
              <p className={styles.sectionLabel}>How It Works</p>
              <h2 className={styles.sectionTitle}>Go Global in Seconds</h2>

              <div className={styles.howSteps}>
                {HOW_IT_WORKS.map(step => (
                  <div key={step.n} className={styles.howStep}>
                    <span className={styles.stepNumber}>{step.n}</span>
                    <div>
                      <p className={styles.stepTitle}>{step.title}</p>
                      <p className={styles.stepDesc}>{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── Battle Room Rules ── */}
          <section>
            <p className={styles.sectionLabel}>Battle Rules</p>
            <h2 className={styles.sectionTitle}>What You Need to Know</h2>
            <div className={styles.rulesGrid}>
              {[
                {
                  icon: <InfinityIcon size={18} color="#34d399" />,
                  title: 'Teams: Live forever',
                  desc: 'The 48-hour limit is removed for Team Battles. Global fights stay live permanently.',
                },
                {
                  icon: <Shield size={18} color="#60a5fa" />,
                  title: 'Teams: Unlimited players',
                  desc: 'Start with at least 2 teams and add unlimited teams or members per team, ranked fairly by average score.',
                },
                {
                  icon: <Globe size={18} color="#34d399" />,
                  title: 'Shareable team codes',
                  desc: 'Every team gets a short unique code (e.g. IND101). Paste it on social media or in the search bar above to jump straight in.',
                },
                {
                  icon: <Clock size={18} color="#fbbf24" />,
                  title: 'Solo rooms: 48h · Max 100',
                  desc: 'Classic private Solo Battle rooms stay open for 48 hours and hold up to 100 individual scores.',
                },
                {
                  icon: <Lock size={18} color="#93c5fd" />,
                  title: 'Room admin controls teams',
                  desc: 'Only the creator (admin) of a Team Battle can add, edit, or delete teams — no third party can interfere. Anyone can join & play without an account.',
                },
                {
                  icon: <Trophy size={18} color="#34d399" />,
                  title: 'One score per name',
                  desc: 'Each player name can submit once per room. Scores under 50 ms on reaction tests are rejected automatically.',
                },
              ].map((rule, i) => (
                <div key={i} className={styles.ruleCard}>
                  <div className={styles.ruleCardHeader}>
                    {rule.icon}
                    <span className={styles.ruleCardTitle}>{rule.title}</span>
                  </div>
                  <p className={styles.ruleCardDesc}>{rule.desc}</p>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
    </>
  );
}
