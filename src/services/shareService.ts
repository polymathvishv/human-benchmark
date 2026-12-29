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

type RivalryCategory =
  | 'gender'
  | 'country'
  | 'continent'
  | 'region'
  | 'sports'
  | 'house'
  | 'section'
  | 'campus'
  | 'stream'
  | 'profession'
  | 'political'
  | 'community'
  | 'other';

const GENDER_TERM_SET = new Set([
  'men', 'women', 'man', 'woman', 'boys', 'girls', 'boy', 'girl',
  'guys', 'gals', 'male', 'female', 'males', 'females',
  'ladies', 'gentlemen', 'moms', 'dads', 'mothers', 'fathers',
  'brothers', 'sisters', 'husbands', 'wives', 'bro', 'sis',
]);

const CONTINENT_TERM_SET = new Set([
  'asia', 'europe', 'africa', 'north america', 'south america',
  'oceania', 'antarctica', 'latam', 'mena', 'middle east', 'emea', 'apac',
]);

const COUNTRY_TERM_SET = new Set([
  'india', 'usa', 'us', 'u.s.', 'u.s.a.', 'united states', 'america',
  'china', 'pakistan', 'uk', 'u.k.', 'united kingdom', 'britain', 'england', 'scotland', 'wales',
  'brazil', 'brasil', 'argentina', 'japan', 'korea', 'south korea', 'north korea',
  'germany', 'france', 'italy', 'spain', 'portugal', 'russia', 'ukraine',
  'canada', 'australia', 'new zealand', 'mexico', 'indonesia', 'philippines',
  'vietnam', 'thailand', 'malaysia', 'singapore', 'bangladesh', 'nepal', 'sri lanka',
  'afghanistan', 'turkey', 'turkiye', 'egypt', 'nigeria', 'kenya', 'south africa',
  'saudi arabia', 'uae', 'iran', 'iraq', 'israel', 'poland', 'netherlands', 'holland',
  'sweden', 'norway', 'finland', 'denmark', 'switzerland', 'austria', 'belgium',
  'greece', 'ireland', 'colombia', 'chile', 'peru', 'taiwan', 'hong kong',
  'morocco', 'ghana', 'ethiopia', 'romania', 'czechia', 'hungary',
  'iceland', 'croatia', 'serbia', 'uruguay', 'ecuador', 'qatar', 'kuwait', 'oman',
]);

const REGION_TERM_SET = new Set([
  'gujarat', 'maharashtra', 'delhi', 'mumbai', 'punjab', 'rajasthan', 'karnataka',
  'bengal', 'west bengal', 'tamil nadu', 'kerala', 'bihar', 'haryana', 'telangana',
  'andhra', 'andhra pradesh', 'uttar pradesh', 'madhya pradesh', 'assam', 'odisha', 'goa',
  'jharkhand', 'chhattisgarh', 'uttarakhand', 'himachal', 'kashmir', 'ladakh',
  'bangalore', 'bengaluru', 'hyderabad', 'chennai', 'kolkata', 'pune', 'ahmedabad', 'surat',
  'vadodara', 'rajkot', 'jaipur', 'lucknow', 'indore', 'nagpur', 'bhopal', 'patna', 'chandigarh',
  'california', 'texas', 'florida', 'new york', 'nyc', 'chicago', 'miami', 'boston', 'seattle',
  'la', 'los angeles', 'san francisco', 'atlanta', 'dallas', 'houston', 'ohio', 'georgia',
  'london', 'manchester', 'paris', 'berlin', 'madrid', 'barcelona', 'rome', 'milan',
  'tokyo', 'osaka', 'seoul', 'beijing', 'shanghai', 'toronto', 'vancouver', 'sydney', 'melbourne', 'dubai',
]);

const SPORTS_TERM_SET = new Set([
  'csk', 'mi', 'rcb', 'kkr', 'srh', 'rr', 'dc', 'pbks', 'gt', 'lsg',
  'chennai super kings', 'mumbai indians', 'royal challengers', 'knight riders',
  'sunrisers', 'rajasthan royals', 'delhi capitals', 'punjab kings', 'gujarat titans', 'super giants',
  'lakers', 'celtics', 'warriors', 'bulls', 'heat', 'knicks', 'nets', 'bucks', 'suns', 'nuggets',
  'mavericks', 'mavs', 'sixers', '76ers', 'clippers', 'spurs', 'rockets', 'raptors', 'thunder',
  'chiefs', 'eagles', 'cowboys', 'patriots', 'packers', '49ers', 'steelers', 'bills', 'ravens',
  'real madrid', 'madrid', 'barca', 'barcelona', 'arsenal', 'liverpool', 'chelsea',
  'man utd', 'man united', 'manchester united', 'man city', 'manchester city', 'tottenham',
  'psg', 'bayern', 'bayern munich', 'dortmund', 'juventus', 'juve', 'ac milan', 'inter', 'inter milan',
  'ferrari', 'red bull', 'mercedes', 'mclaren', 'aston martin',
]);

const STREAM_TERM_SET = new Set([
  'science', 'commerce', 'humanities', 'arts', 'engineering', 'medical', 'med', 'pre-med',
  'law', 'management', 'mba', 'bba', 'bca', 'mca', 'btech', 'b.tech', 'mtech', 'm.tech',
  'bsc', 'b.sc', 'msc', 'm.sc', 'ba', 'b.a.', 'bcom', 'b.com', 'mbbs', 'bds',
  'cs', 'cse', 'it', 'ece', 'eee', 'mech', 'mechanical', 'civil', 'chemical', 'aerospace',
  'finance', 'accounting', 'economics', 'psychology', 'sociology', 'philosophy',
  'biology', 'bio', 'physics', 'chemistry', 'chem', 'math', 'maths', 'mathematics', 'stem',
  'history', 'geography', 'literature', 'political science', 'pcm', 'pcb', 'pcbm',
]);

const PROFESSION_TERM_SET = new Set([
  'engineer', 'engineers', 'doctor', 'doctors', 'lawyer', 'lawyers', 'advocate', 'advocates',
  'teacher', 'teachers', 'professor', 'professors', 'developer', 'developers', 'dev', 'devs',
  'coder', 'coders', 'programmer', 'programmers', 'designer', 'designers',
  'accountant', 'accountants', 'ca', 'pilot', 'pilots', 'nurse', 'nurses',
  'artist', 'artists', 'writer', 'writers', 'author', 'authors', 'athlete', 'athletes',
  'gamer', 'gamers', 'student', 'students', 'founder', 'founders', 'entrepreneur', 'entrepreneurs',
  'marketer', 'marketers', 'analyst', 'analysts', 'banker', 'bankers', 'chef', 'chefs',
  'architect', 'architects', 'scientist', 'scientists', 'researcher', 'researchers',
  'police', 'army', 'navy', 'airforce', 'trader', 'traders', 'investor', 'investors',
  'freelancer', 'freelancers', 'youtuber', 'youtubers', 'creator', 'creators',
  'consultant', 'consultants', 'manager', 'managers', 'surgeon', 'surgeons',
  'dentist', 'dentists', 'pharmacist', 'pharmacists', 'journalist', 'journalists',
  'musician', 'musicians', 'photographer', 'photographers', 'sales', 'hr', 'marketing',
]);

const POLITICAL_TERM_SET = new Set([
  'left', 'right', 'center', 'centre', 'left wing', 'right wing', 'centrist', 'centrists',
  'liberal', 'liberals', 'conservative', 'conservatives', 'progressive', 'progressives',
  'libertarian', 'libertarians', 'socialist', 'socialists', 'capitalist', 'capitalists',
  'democrat', 'democrats', 'republican', 'republicans', 'gop', 'dnc',
  'labour', 'labor', 'tory', 'tories', 'green', 'greens', 'reform',
  'bjp', 'congress', 'inc', 'aap', 'tmc', 'dmk', 'aiadmk', 'sp', 'bsp', 'jdu', 'rjd',
  'shiv sena', 'ncp', 'nda', 'india alliance', 'upa',
  'afd', 'cdu', 'spd', 'likud', 'anc', 'ldp', 'ndp', 'bloc', 'cpi', 'cpim',
]);

const COMMUNITY_TERM_SET = new Set([
  'hindu', 'hindus', 'muslim', 'muslims', 'christian', 'christians', 'sikh', 'sikhs',
  'buddhist', 'buddhists', 'jain', 'jains', 'jewish', 'jews', 'atheist', 'atheists',
  'agnostic', 'agnostics', 'catholic', 'catholics', 'protestant', 'protestants',
  'sunni', 'shia', 'parsi', 'parsis', 'zoroastrian', 'zoroastrians',
  'brahmin', 'brahmins', 'kshatriya', 'vaishya', 'patel', 'patels', 'maratha', 'marathas',
  'rajput', 'rajputs', 'jat', 'jats', 'yadav', 'yadavs', 'gujjar', 'reddy', 'nair',
  'iyer', 'iyengar', 'baniya', 'kayastha', 'thakur', 'sindhi',
  'black', 'white', 'brown', 'latino', 'latina', 'hispanic', 'arab', 'arabs', 'desi',
  'caucasian', 'native', 'indigenous', 'east asian', 'south asian', 'southeast asian',
  'tamil', 'telugu', 'bengali', 'marathi', 'gujarati', 'punjabi', 'hindi', 'kannada', 'malayalam', 'urdu',
]);

const HOUSE_REGEX = /\b(house|houses|gryffindor|slytherin|ravenclaw|hufflepuff|ashoka|tagore|shivaji|raman|teresa)\b/i;
const SECTION_REGEX = /\b(section|sec|division|div|cohort|group|room|batch|period|block)\s*[-#]?\s*[a-z0-9]{1,3}\b|\b(9|10|11|12)[a-f]\b/i;
const CAMPUS_REGEX = /\b(college|university|univ|school|academy|institute|hostel|dorm|campus|alumni|fresher|freshers|senior|seniors|junior|juniors|class of|dept|department|faculty|iit|nit|iim|iiit|bits|mit|harvard|stanford|oxford|cambridge)\b/i;
const SPORTS_REGEX = /\b(ipl|nba|nfl|mlb|nhl|epl|f1|fifa|uefa|premier league|la liga|serie a|bundesliga|fc|sc|united|city|rovers|kings|royals|titans|riders|giants|eagles|tigers|lions|warriors|bulls|celtics|lakers)\b/i;
const POLITICAL_REGEX = /\b(left\s*wing|right\s*wing|wing|party|parties|ideology|political|election)\b/i;
const GENDER_REGEX = /\b(gender|men|women|boys|girls|male|female|guys|gals|moms|dads|brothers|sisters)\b/i;
const REGION_REGEX = /\b(state|city|province|district|county|town|north|south|east|west)\b/i;

function normalizeSide(name: string): string {
  return name.trim().toLowerCase().replace(/^team\s+/i, '').replace(/\s+/g, ' ');
}

function classifyRivalry(sides: string[], titleContext: string): RivalryCategory {
  const normalizedSides = sides.map(normalizeSide).filter(Boolean);
  const combined = `${titleContext} ${normalizedSides.join(' ')}`.toLowerCase();

  const matchesSet = (set: Set<string>, minMatches: number) => {
    const hits = normalizedSides.filter(s => set.has(s)).length;
    return hits >= minMatches;
  };

  if (matchesSet(GENDER_TERM_SET, 2) || (normalizedSides.length >= 2 && matchesSet(GENDER_TERM_SET, 1) && GENDER_REGEX.test(titleContext))) {
    return 'gender';
  }
  if (matchesSet(CONTINENT_TERM_SET, 2) || (matchesSet(CONTINENT_TERM_SET, 1) && normalizedSides.some(s => CONTINENT_TERM_SET.has(s) || COUNTRY_TERM_SET.has(s)))) {
    return 'continent';
  }
  if (matchesSet(COUNTRY_TERM_SET, 2)) return 'country';
  if (matchesSet(REGION_TERM_SET, 2) || (matchesSet(REGION_TERM_SET, 1) && REGION_REGEX.test(combined))) {
    return 'region';
  }
  if (HOUSE_REGEX.test(combined)) return 'house';
  if (SECTION_REGEX.test(combined)) return 'section';
  if (matchesSet(SPORTS_TERM_SET, 2) || (matchesSet(SPORTS_TERM_SET, 1) && SPORTS_REGEX.test(combined)) || /\b(ipl|nba|nfl|mlb|nhl|epl|f1|premier league|la liga)\b/i.test(titleContext)) {
    return 'sports';
  }
  if (matchesSet(STREAM_TERM_SET, 2)) return 'stream';
  if (CAMPUS_REGEX.test(combined)) return 'campus';
  if (matchesSet(PROFESSION_TERM_SET, 2)) return 'profession';
  if (matchesSet(POLITICAL_TERM_SET, 2) || (matchesSet(POLITICAL_TERM_SET, 1) && POLITICAL_REGEX.test(combined))) {
    return 'political';
  }
  if (matchesSet(COMMUNITY_TERM_SET, 2)) return 'community';

  // Fallback checks when only title has the category cue (e.g., "Left vs Right", "College Showdown")
  if (POLITICAL_REGEX.test(titleContext)) return 'political';
  if (SPORTS_REGEX.test(titleContext)) return 'sports';
  if (GENDER_REGEX.test(titleContext) && normalizedSides.length === 2) return 'gender';
  if (matchesSet(COUNTRY_TERM_SET, 1)) return 'country';

  return 'other';
}

export interface BattleInviteOptions {
  roomCode: string;
  slug?: string | null;
  mode: 'solo' | 'team';
  title?: string | null;
  gameName: string;
  teamNames?: string[];
  /** When copying an invite link for a specific team (?team=CODE) */
  targetTeamName?: string;
  /** Optional explicit share URL (defaults to canonical /teams/:slug or /battle/:roomCode) */
  url?: string;
  /** Whether to append the URL line at the end (default true) */
  includeUrl?: boolean;
}

/**
 * Build a context-aware invitation message for Copy Room Link / Share buttons
 * covering countries, continents, states/cities, sports leagues, houses, sections,
 * colleges, academic streams, professions, genders, political views, communities,
 * and a strong fallback for any custom team battle.
 */
export function buildBattleInviteMessage(options: BattleInviteOptions): string {
  const {
    roomCode,
    slug,
    mode,
    title,
    gameName,
    teamNames = [],
    targetTeamName,
    includeUrl = true,
  } = options;

  const targetUrl = options.url || getBattleShareUrl(roomCode, slug);
  const appendUrl = (text: string) => (includeUrl ? `${text}\n👉 ${targetUrl}` : text);

  if (mode !== 'team') {
    return appendUrl(
      `⚔️ Think you can beat the board? Join my live ${gameName} battle (Room: ${roomCode}) and claim #1!`
    );
  }

  // Extract matchup sides from team names first, falling back to splitting "A vs B" title
  let sides = teamNames.map(n => n.trim()).filter(Boolean);
  const customTitle = title?.trim() || '';
  if (sides.length < 2 && /\bvs\.?\b/i.test(customTitle)) {
    sides = customTitle
      .split(/\s+vs\.?\s+/i)
      .map(part => part.replace(/\b(team battle|battle)\b/gi, '').trim())
      .filter(Boolean);
  }

  // Clean matchup label without repeating the game name twice
  const cleanTitle = customTitle
    ? customTitle
    : sides.length >= 2
      ? sides.slice(0, 3).join(' vs ')
      : gameName;
  const battleLabel = cleanTitle.toLowerCase().includes(gameName.toLowerCase())
    ? cleanTitle
    : `${cleanTitle} ${gameName} battle`;

  const category = classifyRivalry(sides, customTitle);
  const teamA = sides[0] || '';
  const teamB = sides[1] || '';

  // Specific team invite (?team=CODE)
  if (targetTeamName?.trim()) {
    const mine = targetTeamName.trim();
    const opponent =
      sides.length === 2
        ? sides.find(s => s.toLowerCase() !== mine.toLowerCase()) || ''
        : '';
    const rivalLabel = opponent || (sides.length >= 3 ? `the other ${sides.length - 1} teams` : 'the rivals');

    const teamMessages: Record<RivalryCategory, string> = {
      country: `🌍 Your country needs you! Join ${mine} in the ${battleLabel} and help prove your nation is faster.`,
      continent: `🌐 Represent ${mine}! Your continent needs your score in the ${battleLabel}.`,
      region: `📍 Represent ${mine}! Boost your hometown's average in the ${battleLabel}.`,
      gender: `⚡ Can you beat ${opponent || 'the other gender'}? Join ${mine} in the ${battleLabel} and represent your side!`,
      sports: `🏟️ ${mine} fans, assemble! Help beat ${rivalLabel} in the ${battleLabel}.`,
      house: `🛡️ For ${mine}! Help your house outscore ${rivalLabel} in the ${battleLabel}.`,
      section: `📚 Can you compete with ${rivalLabel}? Join ${mine} in the ${battleLabel} and lift your section's average!`,
      campus: `🎓 ${mine} needs you! Join the ${battleLabel} and put your campus ahead of ${rivalLabel}.`,
      stream: `🧠 Rep ${mine}! Show ${rivalLabel} which field really thinks fastest in the ${battleLabel}.`,
      profession: `💼 Represent ${mine}! Show ${rivalLabel} how fast your career crew really is in the ${battleLabel}.`,
      political: `⚖️ Friendly reflex showdown! Join ${mine} in the ${battleLabel} and see how your side stacks up on the board.`,
      community: `🤝 Join ${mine} in the friendly ${battleLabel} and add your best score to the live community average!`,
      other: opponent
        ? `🏆 Can you compete with ${opponent}? Join ${mine} in the ${battleLabel} and help your team take #1!`
        : sides.length >= 3
          ? `🏆 Your team needs you! Join ${mine} in the ${battleLabel} and outscore the other ${sides.length - 1} teams!`
          : `🛡️ Join ${mine} in the ${battleLabel} and help push your team to the top!`,
    };

    return appendUrl(teamMessages[category]);
  }

  // Whole-room invite ("Copy Room Link")
  const roomMessages: Record<RivalryCategory, string> = {
    country: `🌍 Your country needs your participation! Pick your side in the ${battleLabel} and see which nation tops the live leaderboard.`,
    continent: `🌐 Continents collide! Pick your continent in the ${battleLabel} and help push it to #1.`,
    region: `📍 Your state or city needs your participation! Pick your side in the ${battleLabel} and climb to #1.`,
    gender: `⚡ Can you beat the other gender? Jump into the ${battleLabel} and see which side is faster on the live leaderboard!`,
    sports: `🏟️ Game on, fans! Rep your club in the ${battleLabel} and prove which fanbase has the sharpest reflexes.`,
    house: `🛡️ House pride is on the line! Pick your house in the ${battleLabel} and claim bragging rights on the live board.`,
    section:
      sides.length === 2
        ? `📚 ${teamA} vs ${teamB} — can you compete with ${teamB} or carry ${teamA} to #1 in this live ${gameName} battle?`
        : `📚 Bragging rights are up for grabs! Pick your section in the ${battleLabel} (${sides.length} competing live).`,
    campus: `🎓 Campus bragging rights are on the line! Pick your side in the ${battleLabel} and prove who runs fastest.`,
    stream: `🧠 Time to settle the debate! Pick your stream in the ${battleLabel} and see which field thinks fastest.`,
    profession: `💼 Battle of the professions! Jump into the ${battleLabel} and see which career tops the live leaderboard.`,
    political: `⚖️ Forget the debates — settle it with pure reflexes! Pick your side in the ${battleLabel} on the live board.`,
    community: `🤝 Friendly community showdown! Join the ${battleLabel} and see how fast your community scores on the live board.`,
    other:
      sides.length === 2
        ? `🏆 ${teamA} vs ${teamB} — can you compete with ${teamB} or carry ${teamA} to #1? Jump into this live ${gameName} battle!`
        : sides.length >= 3
          ? `🏆 ${sides.length} teams battling live! Pick your side in the ${battleLabel} and help claim #1.`
          : `🛡️ Join the ${battleLabel}! Pick or create a team and compete live with unlimited players.`,
  };

  return appendUrl(roomMessages[category]);
}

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
