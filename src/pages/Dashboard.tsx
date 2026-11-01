import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap, Grid3x3, Target, Hash, MessageSquare, Keyboard,
  Smile, Smartphone, Layers, ChevronDown, Sparkles, Brain, Award,
  BookOpen, ArrowRight, BarChart3, Headphones, GitFork, Palette, Boxes, Binary, Eye
} from 'lucide-react';
import { getHighScore } from '../hooks/useHighScore';
import { SCIENCE_ARTICLES } from '../data/scienceArticles';
import SEO from '../components/SEO';
import styles from './Dashboard.module.css';

const GAMES = [
  {
    id: 'reaction-time',
    name: 'Reaction Time',
    description: 'Test your visual reflexes and reaction speed.',
    icon: Zap,
    color: '#ef4444',
    formatScore: (s: number) => `${s} ms`
  },
  {
    id: 'audio-reaction-time',
    name: 'Audio Reaction Time',
    description: 'Test your auditory reflex speed with an instant 880Hz beep.',
    icon: Headphones,
    color: '#8b5cf6',
    formatScore: (s: number) => `${s} ms`
  },
  {
    id: 'choice-reaction-time',
    name: 'Choice Reaction Time',
    description: "Measure decision overhead across 4 options using Hick's Law.",
    icon: GitFork,
    color: '#06b6d4',
    formatScore: (s: number) => `${s} ms`
  },
  {
    id: 'stroop-test',
    name: 'Stroop Test',
    description: 'Test executive inhibition and selective attention under cognitive conflict.',
    icon: Palette,
    color: '#f43f5e',
    formatScore: (s: number) => `${s} ms`
  },
  {
    id: 'sequence-memory',
    name: 'Sequence Memory',
    description: 'Remember an increasingly long pattern of button presses.',
    icon: Grid3x3,
    color: '#3b82f6',
    formatScore: (s: number) => `Level ${s}`
  },
  {
    id: 'aim-trainer',
    name: 'Aim Trainer',
    description: 'How quickly and accurately can you hit all 30 targets?',
    icon: Target,
    color: '#22c55e',
    formatScore: (s: number) => `${s} ms`
  },
  {
    id: 'number-memory',
    name: 'Number Memory',
    description: 'Remember the longest sequence of numbers you can.',
    icon: Hash,
    color: '#a855f7',
    formatScore: (s: number) => `Level ${s}`
  },
  {
    id: 'verbal-memory',
    name: 'Verbal Memory',
    description: 'Keep as many distinct words in short-term working memory.',
    icon: MessageSquare,
    color: '#f59e0b',
    formatScore: (s: number) => `${s} words`
  },
  {
    id: 'chimp-test',
    name: 'Chimp Test',
    description: 'Test your working memory against primate capabilities.',
    icon: Smile,
    color: '#ec4899',
    formatScore: (s: number) => `Level ${s}`
  },
  {
    id: 'visual-memory',
    name: 'Visual Memory',
    description: 'Remember an increasingly large spatial board of squares.',
    icon: Layers,
    color: '#14b8a6',
    formatScore: (s: number) => `Level ${s}`
  },
  {
    id: 'corsi-block-test',
    name: 'Corsi Block-Tapping',
    description: 'Test visuospatial memory span on an asymmetric 3D block board.',
    icon: Boxes,
    color: '#0284c7',
    formatScore: (s: number) => `Span ${s}`
  },
  {
    id: 'dual-n-back',
    name: 'Dual N-Back',
    description: 'Track spatial positions and spoken letters simultaneously to expand fluid intelligence.',
    icon: Binary,
    color: '#a855f7',
    formatScore: (s: number) => `${s} pts`
  },
  {
    id: 'schulte-table',
    name: 'Schulte Table',
    description: 'Measure peripheral vision, visual search speed, and attention stability.',
    icon: Eye,
    color: '#06b6d4',
    formatScore: (s: number) => `${Number(s).toFixed(2)}s`
  },
  {
    id: 'typing',
    name: 'Typing Test',
    description: 'Measure how many words per minute (WPM) you type.',
    icon: Keyboard,
    color: '#6366f1',
    formatScore: (s: number) => `${s} WPM`
  },
  {
    id: 'mobile-typing',
    name: 'Mobile Typing',
    description: 'Test your true smartphone touchscreen typing speed.',
    icon: Smartphone,
    color: '#0ea5e9',
    formatScore: (s: number) => `${s} WPM`
  }
];

const FAQS = [
  {
    q: "What is the Human Benchmark test suite?",
    a: "Human Benchmark is a premier collection of online cognitive, perceptual, and motor performance tests. It accurately measures essential human capabilities like visual reaction time, short-term working memory, verbal recall, target aim, and typing speed."
  },
  {
    q: "What are typical human benchmark scores for reaction time?",
    a: "The global median reaction time for human benchmark tests is approximately 273–284 milliseconds. Top 10% performers consistently achieve reaction times below 200 ms, while competitive gamers and athletes can record reflex speeds in the 150–180 ms range."
  },
  {
    q: "How does the Chimp Test work on Human Benchmark?",
    a: "The Chimp Test evaluates spatial working memory. Based on landmark Kyoto University cognitive research by Tetsuro Matsuzawa showing young chimpanzees outperforming adult humans at photographic number recall, the test flashes numbers on screen and asks you to tap them in numerical order once hidden."
  },
  {
    q: "Are the Human Benchmark tests free and available on mobile?",
    a: "Yes! All Human Benchmark tests are 100% free with no downloads required. The site includes dedicated mobile-friendly tests like the Mobile Typing Test and full responsive support across phones, tablets, and desktop browsers."
  },
  {
    q: "How do I save and sync my high scores across devices?",
    a: "You can create a free account or log in with email to automatically sync your personal best high scores to the cloud, track your percentile ranking, and compete on the real-time Global Leaderboards."
  }
];

const FEATURED_ARTICLES = SCIENCE_ARTICLES.filter(a => a.featured).slice(0, 4);

export default function Dashboard() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://humanbenchmark.in/#website",
        "url": "https://humanbenchmark.in/",
        "name": "Human Benchmark",
        "alternateName": [
          "Human Benchmark",
          "HumanBenchmark",
          "Human Benchmark Online"
        ],
        "description": "How fast is your brain? Test your reaction time, sequence memory, aim, and typing speed against global averages with free cognitive benchmarks.",
        "potentialAction": [
          {
            "@type": "SearchAction",
            "target": {
              "@type": "EntryPoint",
              "urlTemplate": "https://humanbenchmark.in/leaderboard?game={search_term_string}"
            },
            "query-input": "required name=search_term_string"
          }
        ]
      },
      {
        "@type": "ItemList",
        "@id": "https://humanbenchmark.in/#test-list",
        "name": "Human Benchmark Cognitive Tests",
        "itemListElement": GAMES.map((game, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "name": `${game.name} Test`,
          "url": `https://humanbenchmark.in/${game.id}`
        }))
      },
      {
        "@type": "FAQPage",
        "@id": "https://humanbenchmark.in/#faq",
        "mainEntity": FAQS.map(faq => ({
          "@type": "Question",
          "name": faq.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.a
          }
        }))
      },
      {
        "@type": "Organization",
        "@id": "https://humanbenchmark.in/#organization",
        "name": "Human Benchmark",
        "url": "https://humanbenchmark.in/",
        "logo": {
          "@type": "ImageObject",
          "url": "https://humanbenchmark.in/logo.webp",
          "width": 512,
          "height": 512
        },
        "founder": {
          "@type": "Person",
          "name": "Vishv Kamani",
          "email": "vishv@humanbenchmark.in"
        },
        "contactPoint": [
          {
            "@type": "ContactPoint",
            "email": "contact@humanbenchmark.in",
            "contactType": "customer support"
          },
          {
            "@type": "ContactPoint",
            "email": "business@humanbenchmark.in",
            "contactType": "sales"
          }
        ],
        "description": "Free browser-based cognitive performance testing platform measuring reaction time, memory, typing speed, and motor coordination.",
        "inLanguage": "en"
      }
    ]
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
          
          {/* ── Hero ── */}
          <div className={styles.hero}>
            <Zap className={styles.heroIcon} />
            <h1 className={styles.title}>Human Benchmark</h1>
            <p className={styles.subtitle}>
              Measure your brain's abilities with cognitive benchmarks, reaction tests, and global leaderboards.
            </p>
            <Link to="/reaction-time" className={styles.ctaButton}>Get Started</Link>
          </div>

          {/* ── Tests Grid ── */}
          <div className={styles.grid}>
            {GAMES.map((game) => {
              const Icon = game.icon;
              const score = getHighScore(game.id);
              return (
                <Link to={`/${game.id}`} key={game.id} className={`${styles.card} glass`}>
                  <div className={styles.iconWrapper} style={{ backgroundColor: `${game.color}20`, color: game.color }}>
                    <Icon size={32} />
                  </div>
                  <h2 className={styles.cardTitle}>{game.name}</h2>
                  <p className={styles.cardDesc}>{game.description}</p>
                  {score !== null && (
                    <div className={styles.highScore}>
                      Best: {game.formatScore(score)}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>

          {/* ── How It Works ── */}
          <section className={styles.seoSection}>
            <div className={styles.seoHeader}>
              <div className={styles.seoBadge}>
                <BarChart3 size={14} />
                <span>Simple 3-Step Process</span>
              </div>
              <h2 className={styles.seoTitle}>How Human Benchmark Works</h2>
              <p className={styles.seoDescription}>
                Every test on Human Benchmark is designed with scientific methodology in mind. Take a test, get your result, and see exactly where you stand compared to the global population — all in under 60 seconds.
              </p>
            </div>

            <div className={styles.stepsGrid}>
              <div className={`${styles.stepCard} glass`}>
                <div className={styles.stepNumber}>1</div>
                <h3 className={styles.stepTitle}>Take a Cognitive Test</h3>
                <p className={styles.stepText}>
                  Choose from 9 scientifically designed tests covering reaction speed, working memory, spatial recall, verbal recognition, motor accuracy, and typing fluency. Each test takes 30–90 seconds and uses established psychometric paradigms adapted for the web.
                </p>
              </div>
              <div className={`${styles.stepCard} glass`}>
                <div className={styles.stepNumber}>2</div>
                <h3 className={styles.stepTitle}>See Your Percentile Ranking</h3>
                <p className={styles.stepText}>
                  Your score is instantly compared against a global dataset of real test results. See your exact percentile — for example, a 220ms reaction time puts you in the top 15% of all participants worldwide. We use trimmed statistical distributions to exclude outliers and provide honest rankings.
                </p>
              </div>
              <div className={`${styles.stepCard} glass`}>
                <div className={styles.stepNumber}>3</div>
                <h3 className={styles.stepTitle}>Track Your Improvement</h3>
                <p className={styles.stepText}>
                  Create a free account to save your scores, track progress across sessions, and compete on the real-time global leaderboard. Research shows that consistent practice on cognitive tasks produces measurable improvement — our platform makes it easy to verify that for yourself.
                </p>
              </div>
            </div>
          </section>

          {/* ── SEO Guide & Cognitive Information Section ── */}
          <section className={styles.seoSection}>
            <div className={styles.seoHeader}>
              <div className={styles.seoBadge}>
                <Brain size={14} />
                <span>Cognitive Performance Suite</span>
              </div>
              <h2 className={styles.seoTitle}>Why Measure Your Brain with Human Benchmark?</h2>
              <p className={styles.seoDescription}>
                Human Benchmark is the standard online platform for quantifying cognitive reflexes, perceptual speed, and memory capacity. Unlike casual quiz apps, our tests are built on established cognitive science paradigms — the same ones used in university research labs — and calibrated against a continuously growing global dataset.
              </p>
            </div>

            <div className={styles.infoGrid}>
              <div className={`${styles.infoCard} glass`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <Zap size={22} color="#ef4444" />
                  <h3 className={styles.infoCardTitle} style={{ margin: 0 }}>Reaction & Motor Speed</h3>
                </div>
                <p className={styles.infoCardText}>
                  Test how quickly your central nervous system processes visual stimuli through the Reaction Time Test and Aim Trainer. The Reaction Time Test measures simple visual reaction time — the interval between seeing a green screen and clicking — averaging five attempts to reduce noise. The Aim Trainer quantifies hand-eye coordination using Fitts's Law principles. Together, these tests map the speed of your entire perceptual-motor pathway, from photon hitting retina to finger depressing mouse button.
                </p>
              </div>

              <div className={`${styles.infoCard} glass`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <Layers size={22} color="#3b82f6" />
                  <h3 className={styles.infoCardTitle} style={{ margin: 0 }}>Working & Spatial Memory</h3>
                </div>
                <p className={styles.infoCardText}>
                  Explore the limits of your short-term recall with Sequence Memory, Visual Memory, Number Memory, and the Chimp Test. These tests are based on Baddeley's Working Memory Model and decades of cognitive psychology research. The average adult can hold 7 ± 2 items in working memory (Miller's Law). Our tests find your personal ceiling and track how it changes with practice, sleep, and time of day.
                </p>
              </div>

              <div className={`${styles.infoCard} glass`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <Award size={22} color="#a855f7" />
                  <h3 className={styles.infoCardTitle} style={{ margin: 0 }}>Global Percentile Rankings</h3>
                </div>
                <p className={styles.infoCardText}>
                  Compare your personal bests against thousands of players worldwide on real-time leaderboards. Every score is placed on a percentile curve built from actual test data collected globally. When you see that your reaction time is in the 80th percentile, it means you outperformed 80% of all recorded attempts. Sync your scorecard across all your devices with cloud backups.
                </p>
              </div>
            </div>

            {/* ── Featured Science Articles ── */}
            {FEATURED_ARTICLES.length > 0 && (
              <>
                <div className={styles.seoHeader} style={{ marginTop: '2rem' }}>
                  <div className={styles.seoBadge}>
                    <BookOpen size={14} />
                    <span>Science Library</span>
                  </div>
                  <h2 className={styles.seoTitle}>Featured Articles</h2>
                  <p className={styles.seoDescription}>
                    Dive deeper into the neuroscience behind our tests. Each article is based on peer-reviewed research and written to be accessible to a general audience.
                  </p>
                </div>

                <div className={styles.articlesGrid}>
                  {FEATURED_ARTICLES.map((article) => (
                    <Link
                      key={article.slug}
                      to={`/science/${article.slug}`}
                      className={`${styles.articleCard} glass`}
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

                <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                  <Link to="/science" className={styles.ctaButton} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', padding: '0.625rem 1.75rem' }}>
                    Browse All 26 Articles <ArrowRight size={16} />
                  </Link>
                </div>
              </>
            )}

            {/* ── FAQ Section ── */}
            <div className={styles.seoHeader} style={{ marginTop: '2rem' }}>
              <div className={styles.seoBadge}>
                <Sparkles size={14} />
                <span>Answers to Common Questions</span>
              </div>
              <h2 className={styles.seoTitle}>Frequently Asked Questions</h2>
            </div>

            <div className={styles.faqContainer}>
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className={`${styles.faqItem} glass`}>
                    <button
                      className={styles.faqQuestion}
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${idx}`}
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        size={18}
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s ease',
                          opacity: 0.7,
                          flexShrink: 0
                        }}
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
