import type { ShareConfig } from '../types/share';

const BASE_URL = 'https://humanbenchmark.in';

export const getShareUrl = (gameId: string) => `${BASE_URL}/${gameId}`;

export const getShareMessage = (config: ShareConfig): string => {
  const { gameId, gameName, score, unit, percentile } = config;
  const url = getShareUrl(gameId);
  const rankText = percentile ? `Top ${100 - percentile}% of players.` : '';

  switch (gameId) {
    case 'reaction-time':
      return `⚡ I scored ${score}${unit} in the ${gameName} Test! ${rankText}\nCan you beat me?\n${url}`;
    
    case 'sequence-memory':
    case 'chimp-test':
    case 'visual-memory':
      return `🧠 I reached Level ${score} in ${gameName}! ${rankText}\nThink you have a better memory?\n${url}`;
    
    case 'number-memory':
      return `🔢 I remembered ${score} digits in ${gameName}! ${rankText}\nHow many can you remember?\n${url}`;
      
    case 'verbal-memory':
      return `🗣️ I scored ${score} ${unit} in ${gameName}! ${rankText}\nTest your vocabulary memory:\n${url}`;
      
    case 'typing':
    case 'mobile-typing':
      return `⌨️ I type at ${score} ${unit} in the ${gameName}! ${rankText}\nAre your fingers faster?\n${url}`;
      
    case 'aim-trainer':
      return `🎯 I averaged ${score}${unit} per target in ${gameName}! ${rankText}\nTest your aim:\n${url}`;

    case 'audio-reaction-time':
      return `🎧 I reacted in ${score}${unit} to sound stimuli in ${gameName}! ${rankText}\nTest your audio reflexes:\n${url}`;

    case 'choice-reaction-time':
      return `🔀 I scored ${score}${unit} on Choice Reaction Time (Hick's Law)! ${rankText}\nCan you beat my decision speed?\n${url}`;

    case 'stroop-test':
      return `🎨 I scored ${score}${unit} on the Stroop Effect Test! ${rankText}\nCan your brain overcome cognitive interference?\n${url}`;

    case 'corsi-block-test':
      return `🧱 I reached a Corsi Span of ${score} in the Corsi Block-Tapping Test! ${rankText}\nCan you beat my visuospatial memory?\n${url}`;

    case 'dual-n-back':
      return `🔲 I scored ${score}${unit} on the Dual N-Back Test! ${rankText}\nCan your working memory handle two sensory streams?\n${url}`;

    case 'schulte-table':
      return `👁️ I completed the 5x5 Schulte Table in ${score}${unit}! ${rankText}\nHow fast is your peripheral visual search?\n${url}`;

    default:
      return `🏆 I scored ${score}${unit ? ` ${unit}` : ''} in ${gameName}! ${rankText}\nPlay now on Human Benchmark:\n${url}`;
  }
};

// Approximate error function for standard normal cumulative distribution
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  x = Math.abs(x);

  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const t = 1.0 / (1.0 + p * x);
  const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

  return sign * y;
}

// Normal Cumulative Distribution Function (CDF)
function normalCDF(x: number, mean: number, stdDev: number): number {
  const z = (x - mean) / (stdDev * Math.SQRT2);
  return 0.5 * (1 + erf(z));
}

// Real Human Benchmark distribution benchmarks (mean & standard deviation)
const GAME_DISTRIBUTIONS: Record<string, { mean: number; stdDev: number; isLowerBetter?: boolean }> = {
  'reaction-time': { mean: 273, stdDev: 42, isLowerBetter: true },
  'audio-reaction-time': { mean: 185, stdDev: 21.5, isLowerBetter: true },
  'choice-reaction-time': { mean: 370, stdDev: 55, isLowerBetter: true },
  'stroop-test': { mean: 720, stdDev: 120, isLowerBetter: true },
  'aim-trainer': { mean: 410, stdDev: 75, isLowerBetter: true },
  'typing': { mean: 65, stdDev: 20, isLowerBetter: false },
  'mobile-typing': { mean: 38, stdDev: 12, isLowerBetter: false },
  'sequence-memory': { mean: 7.8, stdDev: 2.4, isLowerBetter: false },
  'number-memory': { mean: 9.0, stdDev: 2.1, isLowerBetter: false },
  'verbal-memory': { mean: 38, stdDev: 22, isLowerBetter: false },
  'chimp-test': { mean: 9.8, stdDev: 2.8, isLowerBetter: false },
  'visual-memory': { mean: 9.5, stdDev: 2.3, isLowerBetter: false },
  'corsi-block-test': { mean: 5.6, stdDev: 1.3, isLowerBetter: false },
  'dual-n-back': { mean: 265, stdDev: 42, isLowerBetter: false },
  'schulte-table': { mean: 20.0, stdDev: 4.2, isLowerBetter: true },
};

/**
 * Generates an accurate percentile rank (1-99) based on standard normal distribution of scores.
 */
export const generateMockPercentile = (score: number, gameId: string, isLowerBetter: boolean = false): number => {
  const dist = GAME_DISTRIBUTIONS[gameId];
  if (!dist) return 50;

  const lowerBetter = dist.isLowerBetter ?? isLowerBetter;
  let cdf = normalCDF(score, dist.mean, dist.stdDev);

  // If lower is better (e.g. reaction time 180ms), lower score means higher performance percentile
  if (lowerBetter) {
    cdf = 1 - cdf;
  }

  const percentile = Math.round(cdf * 100);
  return Math.min(Math.max(percentile, 1), 99);
};

export interface ScoreCardItem {
  gameId: string;
  gameName: string;
  scoreFormatted: string;
  percentile: number;
}

export const getScoreCardShareUrl = () => `${BASE_URL}/dashboard`;

export const getScoreCardShareMessage = (items: ScoreCardItem[], overallPercentile: number): string => {
  const gameEmojis: Record<string, string> = {
    'reaction-time': '⚡',
    'audio-reaction-time': '🎧',
    'choice-reaction-time': '🔀',
    'stroop-test': '🎨',
    'sequence-memory': '🧠',
    'aim-trainer': '🎯',
    'number-memory': '🔢',
    'verbal-memory': '🗣️',
    'chimp-test': '🐵',
    'visual-memory': '👁️',
    'corsi-block-test': '🧱',
    'dual-n-back': '🔲',
    'schulte-table': '👁️',
    'typing': '⌨️',
    'mobile-typing': '📱',
  };

  const lines = items.map(item => {
    const emoji = gameEmojis[item.gameId] || '📊';
    return `${emoji} ${item.gameName}: ${item.scoreFormatted} (Top ${100 - item.percentile}%)`;
  });

  const overallText = overallPercentile > 0 ? `🏆 Overall Rating: Top ${100 - overallPercentile}%\n` : '';

  return `🧠 My Human Benchmark Scorecard:\n\n${lines.join('\n')}\n\n${overallText}\nCan you beat my brain score?\n${getScoreCardShareUrl()}`;
};

export const getBattleShareUrl = (roomCode: string, slug?: string | null) =>
  slug && slug.trim()
    ? `${BASE_URL}/teams/${encodeURIComponent(slug.trim())}`
    : `${BASE_URL}/battle/${roomCode}`;

export interface BattleShareData {
  roomCode: string;
  gameName: string;
  hostName: string;
  scores: Array<{
    playerName: string;
    scoreFormatted: string;
  }>;
}

export const getBattleShareMessage = (data: BattleShareData): string => {
  const { roomCode, gameName, hostName, scores } = data;
  const url = getBattleShareUrl(roomCode);

  let leaderboardText = '';
  if (scores.length > 0) {
    const medals = ['🥇', '🥈', '🥉'];
    const rows = scores.map((s, idx) => {
      const prefix = idx < 3 ? medals[idx] : `#${idx + 1}`;
      return `${prefix} ${s.playerName}: ${s.scoreFormatted}`;
    });
    leaderboardText = `\n\n🏆 Live Leaderboard:\n${rows.join('\n')}`;
  } else {
    leaderboardText = `\n\nNo scores on the board yet — be the first to play!`;
  }

  return `⚔️ ${gameName} Battle!\nRoom: ${roomCode} (Hosted by ${hostName})${leaderboardText}\n\n🎮 Can you top the leaderboard? Join the battle:\n${url}`;
};
