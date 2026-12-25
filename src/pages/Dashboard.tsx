import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap, Grid3x3, Target, Hash, MessageSquare, Keyboard,
  Smile, Smartphone, Layers, ChevronDown, Sparkles, Brain, Award,
  BookOpen, ArrowRight, BarChart3, Headphones, GitFork, Palette, Boxes,
  Binary, Eye, Shield, Infinity as InfinityIcon
} from 'lucide-react';
import { getHighScore } from '../hooks/useHighScore';
import { SCIENCE_ARTICLES } from '../data/scienceArticles';
import SEO from '../components/SEO';
import styles from './Dashboard.module.css';

type CategoryId = 'all' | 'speed' | 'memory' | 'attention' | 'typing';

interface GameItem {
  id: string;
  name: string;
  description: string;
  icon: typeof Zap;
  color: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  duration: string;
  formatScore: (s: number) => string;
}

const CATEGORIES: Array<{ id: CategoryId; label: string }> = [
  { id: 'all', label: 'All Tests' },
  { id: 'speed', label: 'Speed & Reflex' },
  { id: 'memory', label: 'Working Memory' },
  { id: 'attention', label: 'Attention & Vision' },
  { id: 'typing', label: 'Typing' },
];

const GAMES: GameItem[] = [
  {
    id: 'reaction-time',
    name: 'Reaction Time',
    description: 'Test your visual reflexes and simple response latency in milliseconds.',
    icon: Zap,
    color: '#ef4444',
    category: 'speed',
    categoryLabel: 'Speed',
    duration: '~30s',
    formatScore: (s: number) => `${s} ms`,
  },
  {
    id: 'audio-reaction-time',
    name: 'Audio Reaction Time',
    description: 'Measure auditory reflex speed with a pure 880Hz tone stimulus.',
    icon: Headphones,
    color: '#8b5cf6',
    category: 'speed',
    categoryLabel: 'Speed',
    duration: '~30s',
    formatScore: (s: number) => `${s} ms`,
  },
  {
    id: 'choice-reaction-time',
    name: 'Choice Reaction Time',
    description: "Quantify decision overhead across 4 targets using Hick's Law.",
    icon: GitFork,
    color: '#06b6d4',
    category: 'speed',
    categoryLabel: 'Speed',
    duration: '~1 min',
    formatScore: (s: number) => `${s} ms`,
  },
  {
    id: 'aim-trainer',
    name: 'Aim Trainer',
    description: 'Hit 30 targets as rapidly and precisely as possible.',
    icon: Target,
    color: '#10b981',
    category: 'speed',
    categoryLabel: 'Speed',
    duration: '~45s',
    formatScore: (s: number) => `${s} ms`,
  },
  {
    id: 'stroop-test',
    name: 'Stroop Test',
    description: 'Measure executive inhibition and selective attention under conflict.',
    icon: Palette,
    color: '#f43f5e',
    category: 'attention',
    categoryLabel: 'Attention',
    duration: '~1 min',
    formatScore: (s: number) => `${s} ms`,
  },
  {
    id: 'schulte-table',
    name: 'Schulte Table',
    description: 'Train peripheral vision, visual search velocity, and focus stability.',
    icon: Eye,
    color: '#0891b2',
    category: 'attention',
    categoryLabel: 'Vision',
    duration: '~30s',
    formatScore: (s: number) => `${Number(s).toFixed(2)}s`,
  },
  {
    id: 'sequence-memory',
    name: 'Sequence Memory',
    description: 'Recall an increasingly long pattern of illuminated squares in order.',
    icon: Grid3x3,
    color: '#3b82f6',
    category: 'memory',
    categoryLabel: 'Memory',
    duration: '~2 min',
    formatScore: (s: number) => `Level ${s}`,
  },
  {
    id: 'visual-memory',
    name: 'Visual Memory',
    description: 'Memorize expanding spatial grids of highlighted squares.',
    icon: Layers,
    color: '#14b8a6',
    category: 'memory',
    categoryLabel: 'Memory',
    duration: '~2 min',
    formatScore: (s: number) => `Level ${s}`,
  },
  {
    id: 'corsi-block-test',
    name: 'Corsi Block-Tapping',
    description: 'Clinical visuospatial memory span on an asymmetric 3D block board.',
    icon: Boxes,
    color: '#0284c7',
    category: 'memory',
    categoryLabel: 'Memory',
    duration: '~2 min',
    formatScore: (s: number) => `Span ${s}`,
  },
  {
    id: 'dual-n-back',
    name: 'Dual N-Back',
    description: 'Track spatial positions and spoken letters simultaneously.',
    icon: Binary,
    color: '#7c3aed',
    category: 'memory',
    categoryLabel: 'Memory',
    duration: '~2 min',
    formatScore: (s: number) => `${s} pts`,
  },
  {
    id: 'number-memory',
    name: 'Number Memory',
    description: 'Hold and recall the longest digit sequence you can remember.',
    icon: Hash,
    color: '#a855f7',
    category: 'memory',
    categoryLabel: 'Memory',
    duration: '~2 min',
    formatScore: (s: number) => `Level ${s}`,
  },
  {
    id: 'verbal-memory',
    name: 'Verbal Memory',
    description: 'Keep as many distinct words active in recognition memory.',
    icon: MessageSquare,
    color: '#f59e0b',
    category: 'memory',
    categoryLabel: 'Memory',
    duration: '~2 min',
    formatScore: (s: number) => `${s} words`,
  },
  {
    id: 'chimp-test',
    name: 'Chimp Test',
    description: 'Benchmark photographic memory against primate research norms.',
    icon: Smile,
    color: '#ec4899',
    category: 'memory',
    categoryLabel: 'Memory',
    duration: '~2 min',
    formatScore: (s: number) => `Level ${s}`,
  },
  {
    id: 'typing',
    name: 'Typing Test',
    description: 'Measure desktop words per minute (WPM) and character accuracy.',
    icon: Keyboard,
    color: '#6366f1',
    category: 'typing',
    categoryLabel: 'Typing',
    duration: '~1 min',
    formatScore: (s: number) => `${s} WPM`,
  },
  {
    id: 'mobile-typing',
    name: 'Mobile Typing',
    description: 'Test your true smartphone touchscreen thumb typing speed.',
    icon: Smartphone,
    color: '#0ea5e9',
    category: 'typing',
    categoryLabel: 'Typing',
    duration: '~1 min',
    formatScore: (s: number) => `${s} WPM`,
  },
];

const FAQS = [
  {
    q: 'What is the Human Benchmark test suite?',
    a: 'Human Benchmark is a premier collection of online cognitive, perceptual, and motor performance tests. It accurately measures essential human capabilities like visual reaction time, short-term working memory, verbal recall, target aim, and typing speed.',
  },
  {
    q: 'What are typical human benchmark scores for reaction time?',
    a: 'The global median reaction time for human benchmark tests is approximately 273–284 milliseconds. Top 10% performers consistently achieve reaction times below 200 ms, while competitive gamers and athletes can record reflex speeds in the 150–180 ms range.',
  },
  {
    q: 'How does the Chimp Test work on Human Benchmark?',
    a: 'The Chimp Test evaluates spatial working memory. Based on landmark Kyoto University cognitive research by Tetsuro Matsuzawa showing young chimpanzees outperforming adult humans at photographic number recall, the test flashes numbers on screen and asks you to tap them in numerical order once hidden.',
  },
  {
    q: 'Are the Human Benchmark tests free and available on mobile?',
    a: 'Yes! All Human Benchmark tests are 100% free with no downloads required. The site includes dedicated mobile-friendly tests like the Mobile Typing Test and full responsive support across phones, tablets, and desktop browsers.',
  },
  {
    q: 'How do I save and sync my high scores across devices?',
    a: 'You can create a free account or log in with email to automatically sync your personal best high scores to the cloud, track your percentile ranking, and compete on the real-time Global Leaderboards.',
  },
];

const FEATURED_ARTICLES = SCIENCE_ARTICLES.filter(a => a.featured).slice(0, 4);

export default function Dashboard() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const visibleGames =
    activeCategory === 'all'
      ? GAMES
      : GAMES.filter(g => g.category === activeCategory);

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': 'https://humanbenchmark.in/#website',
        url: 'https://humanbenchmark.in/',
        name: 'Human Benchmark',
        alternateName: [
          'Human Benchmark',
          'HumanBenchmark',
          'Human Benchmark Online',
        ],
        description:
          'How fast is your brain? Test your reaction time, sequence memory, aim, and typing speed against global averages with free cognitive benchmarks.',
        potentialAction: [
          {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: 'https://humanbenchmark.in/leaderboard?game={search_term_string}',
            },
            'query-input': 'required name=search_term_string',
          },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': 'https://humanbenchmark.in/#test-list',
        name: 'Human Benchmark Cognitive Tests',
        itemListElement: GAMES.map((game, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: `${game.name} Test`,
          url: `https://humanbenchmark.in/${game.id}`,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': 'https://humanbenchmark.in/#faq',
        mainEntity: FAQS.map(faq => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
      {
        '@type': 'Organization',
        '@id': 'https://humanbenchmark.in/#organization',
        name: 'Human Benchmark',
        url: 'https://humanbenchmark.in/',
        logo: {
          '@type': 'ImageObject',
          url: 'https://humanbenchmark.in/logo.webp',
          width: 512,
          height: 512,
        },
        founder: {
          '@type': 'Person',
          name: 'Vishv Kamani',
          email: 'vishv@humanbenchmark.in',
        },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            email: 'contact@humanbenchmark.in',
            contactType: 'customer support',
          },
          {
            '@type': 'ContactPoint',
            email: 'business@humanbenchmark.in',
            contactType: 'sales',
          },
        ],
        description:
          'Free browser-based cognitive performance testing platform measuring reaction time, memory, typing speed, and motor coordination.',
        inLanguage: 'en',
      },
    ],
  };

  return (
    <>
      <SEO
        title="Human Benchmark - Reaction Time, Memory & Brain Tests"
        description="How fast is your brain? Test your reaction time, sequence memory, aim, and typing speed. Compare your score with global averages. Free instant brain tests."
        jsonLd={schema}
      />

      <div className="main-content-contained">
        <div className={styles.dashboard}>

          {/* ── Precision Lab Hero ── */}
          <section className={styles.hero}>
            <div className={styles.heroDotGrid} aria-hidden="true" />
            <div className={styles.heroGlow} aria-hidden="true" />

            <div className={styles.heroContent}>
              <div className={styles.heroEyebrow}>
                <span className={styles.liveDot} />
                <span>15 Cognitive Benchmarks · Global Percentiles</span>
              </div>

              <h1 className={styles.title}>
                Measure how fast{' '}
                <span className={styles.titleAccent}>your mind really runs.</span>
              </h1>

              <p className={styles.subtitle}>
                Precision browser-based tests for reaction speed, working memory, peripheral vision, and typing — built on peer-reviewed cognitive science.
              </p>

              <div className={styles.heroActions}>
                <Link to="/reaction-time" className={styles.ctaButton}>
                  <Zap size={17} />
                  <span>Start Reaction Test</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/teams" className={styles.ctaSecondary}>
                  <Shield size={16} />
                  <span>Explore Global Teams</span>
                  <span className={styles.ctaBadge}>
                    <InfinityIcon size={11} />
                  </span>
                </Link>
              </div>

              <div className={styles.telemetryStrip}>
                <div className={styles.telemetryItem}>
                  <span className={styles.telemetryVal}>15</span>
                  <span className={styles.telemetryLabel}>Scientific Tests</span>
                </div>
                <div className={styles.telemetryDivider} aria-hidden="true" />
                <div className={styles.telemetryItem}>
                  <span className={styles.telemetryVal}>&lt;1ms</span>
                  <span className={styles.telemetryLabel}>Timer Resolution</span>
                </div>
                <div className={styles.telemetryDivider} aria-hidden="true" />
                <div className={styles.telemetryItem}>
                  <span className={styles.telemetryVal}>100 / ∞</span>
                  <span className={styles.telemetryLabel}>Solo &amp; Team Rooms</span>
                </div>
                <div className={styles.telemetryDivider} aria-hidden="true" />
                <div className={styles.telemetryItem}>
                  <span className={styles.telemetryVal}>26</span>
                  <span className={styles.telemetryLabel}>Research Guides</span>
                </div>
              </div>
            </div>
          </section>

          {/* ── Tests Suite Section ── */}
          <section className={styles.suiteSection} id="tests">
            <div className={styles.suiteHeader}>
              <div>
                <span className={styles.suiteEyebrow}>Benchmark Suite</span>
                <h2 className={styles.suiteTitle}>Choose your test</h2>
              </div>

              <div className={styles.filterPills} role="tablist" aria-label="Filter tests by category">
                {CATEGORIES.map(cat => {
                  const count =
                    cat.id === 'all'
                      ? GAMES.length
                      : GAMES.filter(g => g.category === cat.id).length;
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`${styles.filterPill} ${isActive ? styles.filterPillActive : ''}`}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      <span>{cat.label}</span>
                      <span className={styles.filterCount}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.grid}>
              {visibleGames.map(game => {
                const Icon = game.icon;
                const score = getHighScore(game.id);
                return (
                  <Link
                    to={`/${game.id}`}
                    key={game.id}
                    className={styles.card}
                    style={{ '--card-accent': game.color } as React.CSSProperties}
                  >
                    <div className={styles.cardAccentBar} aria-hidden="true" />

                    <div className={styles.cardTopRow}>
                      <div
                        className={styles.iconWrapper}
                        style={{
                          backgroundColor: `${game.color}14`,
                          color: game.color,
                          borderColor: `${game.color}2a`,
                        }}
                      >
                        <Icon size={22} />
                      </div>
                      <span className={styles.cardCategory}>{game.categoryLabel}</span>
                    </div>

                    <div className={styles.cardBody}>
                      <h3 className={styles.cardTitle}>{game.name}</h3>
                      <p className={styles.cardDesc}>{game.description}</p>
                    </div>

                    <div className={styles.cardFooter}>
                      {score !== null ? (
                        <span className={styles.highScore}>
                          Best: <strong>{game.formatScore(score)}</strong>
                        </span>
                      ) : (
                        <span className={styles.cardDuration}>{game.duration} · Start</span>
                      )}
                      <span className={styles.cardArrow} aria-hidden="true">
                        <ArrowRight size={15} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* ── Team Battles Obsidian Spotlight ── */}
          <section className={styles.battleSpotlight}>
            <div className={styles.battleSpotlightGlow} aria-hidden="true" />
            <div className={styles.battleSpotlightLeft}>
              <div className={styles.battleSpotlightBadge}>
                <Shield size={13} />
                <span>Global · Permanent Teams</span>
              </div>
              <h2 className={styles.battleSpotlightTitle}>
                Compete solo — or rally a global team forever.
              </h2>
              <p className={styles.battleSpotlightDesc}>
                Join permanent public rivalries like <strong>India vs USA</strong> or spin up your own room in seconds. <strong>Team Battles</strong> never expire and support unlimited players ranked live by average score.
              </p>
              <div className={styles.battleSpotlightActions}>
                <Link to="/teams" className={styles.battlePrimaryBtn}>
                  <Shield size={16} />
                  <span>Explore Global Teams</span>
                  <ArrowRight size={15} />
                </Link>
                <Link to="/battle" className={styles.battleSecondaryBtn}>
                  Create a Battle Room
                </Link>
              </div>
            </div>

            <div className={styles.battleMockCard} aria-hidden="true">
              <div className={styles.battleMockHeader}>
                <span className={styles.battleMockLive}>
                  <span className={styles.liveDot} /> Live Team Standings
                </span>
                <span className={styles.battleMockCode}>#HB-TEAM</span>
              </div>
              <div className={styles.battleMockRows}>
                <div className={`${styles.battleMockRow} ${styles.battleMockRowLead}`}>
                  <div className={styles.battleMockTeam}>
                    <span className={styles.battleMockMedal}>🥇</span>
                    <span className={styles.battleMockDot} style={{ background: '#10b981' }} />
                    <div>
                      <div className={styles.battleMockName}>Team Alpha</div>
                      <div className={styles.battleMockMeta}>42 players · ∞ cap</div>
                    </div>
                  </div>
                  <span className={styles.battleMockScore}>214 ms</span>
                </div>
                <div className={styles.battleMockRow}>
                  <div className={styles.battleMockTeam}>
                    <span className={styles.battleMockMedal}>🥈</span>
                    <span className={styles.battleMockDot} style={{ background: '#3b82f6' }} />
                    <div>
                      <div className={styles.battleMockName}>Team Nova</div>
                      <div className={styles.battleMockMeta}>38 players · ∞ cap</div>
                    </div>
                  </div>
                  <span className={styles.battleMockScore}>229 ms</span>
                </div>
                <div className={styles.battleMockRow}>
                  <div className={styles.battleMockTeam}>
                    <span className={styles.battleMockMedal}>🥉</span>
                    <span className={styles.battleMockDot} style={{ background: '#f59e0b' }} />
                    <div>
                      <div className={styles.battleMockName}>Team Apex</div>
                      <div className={styles.battleMockMeta}>51 players · ∞ cap</div>
                    </div>
                  </div>
                  <span className={styles.battleMockScore}>241 ms</span>
                </div>
              </div>
            </div>
          </section>

          {/* ── How It Works ── */}
          <section className={styles.seoSection}>
            <div className={styles.seoHeader}>
              <div className={styles.seoBadge}>
                <BarChart3 size={13} />
                <span>Simple 3-Step Process</span>
              </div>
              <h2 className={styles.seoTitle}>How Human Benchmark Works</h2>
              <p className={styles.seoDescription}>
                Every test on Human Benchmark is designed with scientific methodology in mind. Take a test, get your result, and see exactly where you stand compared to the global population — all in under 60 seconds.
              </p>
            </div>

            <div className={styles.stepsGrid}>
              <div className={styles.stepCard}>
                <div className={styles.stepNumber}>01</div>
                <h3 className={styles.stepTitle}>Take a Cognitive Test</h3>
                <p className={styles.stepText}>
                  Choose from 15 scientifically designed tests covering reaction speed, working memory, spatial recall, verbal recognition, selective attention, peripheral vision, and typing fluency. Each test takes 30–120 seconds using established psychometric paradigms.
                </p>
              </div>
              <div className={styles.stepCard}>
                <div className={styles.stepNumber}>02</div>
                <h3 className={styles.stepTitle}>See Your Percentile Ranking</h3>
                <p className={styles.stepText}>
                  Your score is instantly compared against a global dataset of real test results. See your exact percentile — for example, a 220ms reaction time puts you in the top 15% of all participants worldwide. Trimmed distributions exclude outliers for honest rankings.
                </p>
              </div>
              <div className={styles.stepCard}>
                <div className={styles.stepNumber}>03</div>
                <h3 className={styles.stepTitle}>Track &amp; Compete Globally</h3>
                <p className={styles.stepText}>
                  Create a free account to sync scores across sessions and climb real-time global leaderboards — or share a room link to challenge friends and teams with zero sign-up required.
                </p>
              </div>
            </div>
          </section>

          {/* ── Cognitive Domains Section ── */}
          <section className={styles.seoSection}>
            <div className={styles.seoHeader}>
              <div className={styles.seoBadge}>
                <Brain size={13} />
                <span>Cognitive Performance Suite</span>
              </div>
              <h2 className={styles.seoTitle}>Why Measure Your Brain with Human Benchmark?</h2>
              <p className={styles.seoDescription}>
                Built on established cognitive science paradigms — the same tasks used in university research labs — and calibrated against a continuously growing global dataset.
              </p>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoCard}>
                <div className={styles.infoIconBox} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
                  <Zap size={20} />
                </div>
                <h3 className={styles.infoCardTitle}>Reaction &amp; Motor Speed</h3>
                <p className={styles.infoCardText}>
                  Test how quickly your central nervous system processes visual and auditory stimuli through Reaction Time, Audio RT, Choice RT (Hick&apos;s Law), and Aim Trainer (Fitts&apos;s Law) — mapping your perceptual-motor pathway end to end.
                </p>
              </div>

              <div className={styles.infoCard}>
                <div className={styles.infoIconBox} style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#2563eb' }}>
                  <Layers size={20} />
                </div>
                <h3 className={styles.infoCardTitle}>Working &amp; Spatial Memory</h3>
                <p className={styles.infoCardText}>
                  Explore the limits of short-term recall with Sequence Memory, Visual Memory, Corsi Block-Tapping, Dual N-Back, Number Memory, and the Chimp Test — grounded in Baddeley&apos;s Working Memory Model and Miller&apos;s Law.
                </p>
              </div>

              <div className={styles.infoCard}>
                <div className={styles.infoIconBox} style={{ background: 'rgba(124, 58, 237, 0.1)', color: '#7c3aed' }}>
                  <Award size={20} />
                </div>
                <h3 className={styles.infoCardTitle}>Global Percentile Rankings</h3>
                <p className={styles.infoCardText}>
                  Compare your personal bests against players worldwide on real-time leaderboards. Every score lands on a global percentile curve, with optional cloud sync across all your devices.
                </p>
              </div>
            </div>

            {/* ── Featured Science Articles ── */}
            {FEATURED_ARTICLES.length > 0 && (
              <>
                <div className={styles.seoHeader} style={{ marginTop: '2.5rem' }}>
                  <div className={styles.seoBadge}>
                    <BookOpen size={13} />
                    <span>Science Library</span>
                  </div>
                  <h2 className={styles.seoTitle}>Featured Research Guides</h2>
                  <p className={styles.seoDescription}>
                    Dive deeper into the neuroscience behind our tests. Every article cites peer-reviewed studies and translates lab science into practical insight.
                  </p>
                </div>

                <div className={styles.articlesGrid}>
                  {FEATURED_ARTICLES.map(article => (
                    <Link
                      key={article.slug}
                      to={`/science/${article.slug}`}
                      className={styles.articleCard}
                    >
                      <div className={styles.articleMeta}>
                        <span className={styles.articleCategory}>{article.categoryLabel}</span>
                        <span className={styles.articleRead}>{article.readTime}</span>
                      </div>
                      <h3 className={styles.articleCardTitle}>{article.title}</h3>
                      <p className={styles.articleExcerpt}>{article.excerpt}</p>
                      <span className={styles.articleLink}>
                        Read article <ArrowRight size={14} />
                      </span>
                    </Link>
                  ))}
                </div>

                <div className={styles.sectionCtaRow}>
                  <Link to="/science" className={styles.outlineCtaBtn}>
                    <span>Browse All {SCIENCE_ARTICLES.length} Articles</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </>
            )}

            {/* ── FAQ Section ── */}
            <div className={styles.seoHeader} style={{ marginTop: '2.5rem' }}>
              <div className={styles.seoBadge}>
                <Sparkles size={13} />
                <span>Answers to Common Questions</span>
              </div>
              <h2 className={styles.seoTitle}>Frequently Asked Questions</h2>
            </div>

            <div className={styles.faqContainer}>
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ''}`}>
                    <button
                      type="button"
                      className={styles.faqQuestion}
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${idx}`}
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        size={18}
                        className={`${styles.faqChevron} ${isOpen ? styles.faqChevronOpen : ''}`}
                      />
                    </button>
                    {/* Content always in DOM for crawlers; CSS handles expand/collapse */}
                    <div
                      id={`faq-answer-${idx}`}
                      className={`${styles.faqAnswer} ${isOpen ? styles.faqAnswerOpen : ''}`}
                    >
                      <p>{faq.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ── Disclaimer Banner ── */}
            <div className={styles.disclaimerBanner}>
              <span className={styles.disclaimerIcon}>ℹ️</span>
              <p className={styles.disclaimerText}>
                <strong>Educational &amp; Entertainment Use Only:</strong> All tests on Human Benchmark are
                designed for educational insights and entertainment. They are not clinical instruments
                and do not constitute medical or psychological diagnoses. If you have concerns about
                your cognitive health, please consult a qualified healthcare professional.
              </p>
            </div>
          </section>

        </div>
      </div>
    </>
  );
}
