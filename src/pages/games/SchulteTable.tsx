import { useState, useRef, useEffect, useCallback } from 'react';
import { Eye, Clock, AlertTriangle, Target, Zap } from 'lucide-react';
import styles from './SchulteTable.module.css';
import GameResult from '../../components/GameResult';
import GameInsight from '../../components/GameInsight';
import GamePageLayout from '../../components/GamePageLayout';
import SchulteTableInfo from './SchulteTableInfo';
import { GAME_FAQS } from '../../data/gameFaqs';
import { useHighScore } from '../../hooks/useHighScore';
import soundService from '../../services/soundService';

type GridSize = 4 | 5 | 6;
type DisplayMode = 'standard' | 'ghost';
type GameState = 'waiting' | 'playing' | 'result';

interface SchulteTile {
  num: number;
  isCleared: boolean;
  status: 'normal' | 'success' | 'error';
}

function generateShuffledGrid(size: GridSize): SchulteTile[] {
  const total = size * size;
  const numbers = Array.from({ length: total }, (_, i) => i + 1);

  // Fisher-Yates Shuffle
  for (let i = numbers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }

  return numbers.map((num) => ({
    num,
    isCleared: false,
    status: 'normal',
  }));
}

function calculateSchultePercentile(seconds: number, size: GridSize): { percentile: number; tier: string } {
  // Normalize time relative to 5x5 (25 tiles)
  const totalTiles = size * size;
  const normalizedTime = seconds * (25 / totalTiles);

  let percentile = 50;
  let tier = 'Average Norm';

  if (normalizedTime < 10) {
    percentile = 99;
    tier = 'Elite / Speed Reader';
  } else if (normalizedTime < 12) {
    percentile = Math.round(95 + ((12 - normalizedTime) / 2) * 4);
    tier = 'Elite / Master';
  } else if (normalizedTime < 16) {
    percentile = Math.round(85 + ((16 - normalizedTime) / 4) * 10);
    tier = 'Fast / Superior';
  } else if (normalizedTime < 22) {
    percentile = Math.round(50 + ((22 - normalizedTime) / 6) * 35);
    tier = 'Average Norm';
  } else if (normalizedTime < 30) {
    percentile = Math.round(25 + ((30 - normalizedTime) / 8) * 25);
    tier = 'Developing';
  } else {
    percentile = Math.max(1, Math.round(25 - (normalizedTime - 30) * 1.5));
    tier = 'Beginner';
  }

  return { percentile: Math.min(99, Math.max(1, percentile)), tier };
}

export default function SchulteTable() {
  const [gridSize, setGridSize] = useState<GridSize>(5);
  const [showCenterDot, setShowCenterDot] = useState<boolean>(true);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('standard');
  const [gameState, setGameState] = useState<GameState>('waiting');

  const [tiles, setTiles] = useState<SchulteTile[]>([]);
  const [currentTarget, setCurrentTarget] = useState<number>(1);
  const [mistakesCount, setMistakesCount] = useState<number>(0);
  const [elapsedDisplay, setElapsedDisplay] = useState<string>('0.00s');

  // Result metrics
  const [finalTimeSec, setFinalTimeSec] = useState<number>(0);
  const [avgMsPerTile, setAvgMsPerTile] = useState<number>(0);
  const [percentileRank, setPercentileRank] = useState<number>(50);
  const [performanceTier, setPerformanceTier] = useState<string>('Average Norm');

  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<number | null>(null);
  const feedbackTimersRef = useRef<number[]>([]);

  // High score tracking: lower completion time (in seconds) is better!
  const { saveScore } = useHighScore('schulte-table', false);

  const clearAllTimers = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    feedbackTimersRef.current.forEach((t) => clearTimeout(t));
    feedbackTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const handleStartTest = useCallback(() => {
    soundService.unlockAudioContext();
    clearAllTimers();

    const newTiles = generateShuffledGrid(gridSize);
    setTiles(newTiles);
    setCurrentTarget(1);
    setMistakesCount(0);
    setElapsedDisplay('0.00s');
    setGameState('playing');

    startTimeRef.current = performance.now();

    // Start live stopwatch HUD
    timerIntervalRef.current = window.setInterval(() => {
      const now = performance.now();
      const diffSec = (now - startTimeRef.current) / 1000;
      setElapsedDisplay(`${diffSec.toFixed(2)}s`);
    }, 45);
  }, [clearAllTimers, gridSize]);

  const handleTileClick = (index: number) => {
    if (gameState !== 'playing') return;
    soundService.unlockAudioContext();

    const clickedTile = tiles[index];
    const totalTiles = gridSize * gridSize;

    if (clickedTile.num === currentTarget) {
      // ── CORRECT TILE ──
      soundService.playTileCorrect();

      const nextTarget = currentTarget + 1;

      // Update tile status to success flash (and cleared in ghost mode)
      setTiles((prev) => {
        const updated = [...prev];
        updated[index] = {
          ...updated[index],
          isCleared: true,
          status: 'success',
        };
        return updated;
      });

      // Clear flash after 150ms
      const flashTimer = window.setTimeout(() => {
        setTiles((prev) => {
          if (!prev[index]) return prev;
          const updated = [...prev];
          updated[index] = { ...updated[index], status: 'normal' };
          return updated;
        });
      }, 150);
      feedbackTimersRef.current.push(flashTimer);

      if (currentTarget === totalTiles) {
        // ── TEST COMPLETED! ──
        clearAllTimers();
        const endTime = performance.now();
        const rawDurationSec = (endTime - startTimeRef.current) / 1000;
        const finalSec = parseFloat(rawDurationSec.toFixed(2));
        const avgMs = Math.round((rawDurationSec * 1000) / totalTiles);

        const { percentile, tier } = calculateSchultePercentile(finalSec, gridSize);

        setFinalTimeSec(finalSec);
        setAvgMsPerTile(avgMs);
        setPercentileRank(percentile);
        setPerformanceTier(tier);

        // Save official benchmark score only for 5x5 standard grid
        if (gridSize === 5) {
          saveScore(finalSec);
        }

        soundService.playVictory();
        setGameState('result');
      } else {
        setCurrentTarget(nextTarget);
      }
    } else {
      // ── MISTAKE / MISCLICK ──
      soundService.playTileWrong();
      setMistakesCount((m) => m + 1);

      // Flash clicked tile red
      setTiles((prev) => {
        const updated = [...prev];
        updated[index] = { ...updated[index], status: 'error' };
        return updated;
      });

      const errorTimer = window.setTimeout(() => {
        setTiles((prev) => {
          if (!prev[index]) return prev;
          const updated = [...prev];
          updated[index] = { ...updated[index], status: 'normal' };
          return updated;
        });
      }, 220);
      feedbackTimersRef.current.push(errorTimer);
    }
  };

  // Keyboard shortcut listener for Space / Enter (Start & Try Again)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (gameState === 'waiting' || gameState === 'result') {
          e.preventDefault();
          handleStartTest();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleStartTest]);

  const totalTiles = gridSize * gridSize;

  const renderGameContent = () => {
    // ── RESULTS SCREEN (Matching Stroop Test Scorecard Style) ──
    if (gameState === 'result') {
      const scanRatePerSec = (totalTiles / finalTimeSec).toFixed(2);
      const accuracyPercent = Math.max(0, Math.round(((totalTiles - mistakesCount) / totalTiles) * 100));

      return (
        <GameResult
          score={`${finalTimeSec.toFixed(2)} s`}
          label={`Schulte Table (${gridSize}×${gridSize})`}
          icon={<Eye size={40} />}
          onRetry={handleStartTest}
          shareConfig={{
            gameId: 'schulte-table',
            gameName: 'Schulte Table Test',
            score: finalTimeSec,
            unit: 's',
            isLowerBetter: true,
            percentile: percentileRank,
          }}
        >
          {/* ── 4-Stat Performance Grid ── */}
          <div className={styles.statsRow}>
            <div className={`${styles.statCard} ${styles.statTime}`}>
              <span className={styles.statValue}>{finalTimeSec.toFixed(2)} s</span>
              <span className={styles.statLabel}>Completion Time</span>
            </div>
            <div className={`${styles.statCard} ${styles.statPace}`}>
              <span className={styles.statValue}>{avgMsPerTile} ms</span>
              <span className={styles.statLabel}>Avg Pace per Tile</span>
            </div>
            <div className={`${styles.statCard} ${styles.statMistakes}`}>
              <span className={styles.statValue}>{mistakesCount}</span>
              <span className={styles.statLabel}>Mistakes / Misclicks</span>
            </div>
            <div className={`${styles.statCard} ${styles.statPercentile}`}>
              <span className={styles.statValue}>Top {Math.max(1, 100 - percentileRank)}%</span>
              <span className={styles.statLabel}>{percentileRank}th Percentile</span>
            </div>
          </div>

          {/* ── Neuroscience & Visual Search Breakdown Card ── */}
          <div className={styles.neuroCard}>
            <div className={styles.neuroHeader}>
              <div className={styles.neuroTitle}>
                <Eye size={18} color="#0284c7" />
                <span>Visual Search Speed &amp; Peripheral Span</span>
              </div>
              <span className={styles.neuroBadge}>
                {gridSize}×{gridSize} Grid ({totalTiles} Numbers) • {performanceTier}
              </span>
            </div>

            <div className={styles.neuroGrid}>
              <div className={styles.neuroMetric}>
                <span className={styles.neuroMetricLabel}>Visual Search Rate</span>
                <span className={styles.neuroMetricValue} style={{ color: '#0f766e' }}>
                  {scanRatePerSec} tiles/s
                </span>
              </div>
              <div className={styles.neuroMetric}>
                <span className={styles.neuroMetricLabel}>Search Accuracy</span>
                <span className={styles.neuroMetricValue} style={{ color: mistakesCount === 0 ? '#15803d' : '#b45309' }}>
                  {accuracyPercent}% ({mistakesCount} errors)
                </span>
              </div>
              <div className={styles.neuroMetric}>
                <span className={styles.neuroMetricLabel}>Ocular Processing Tier</span>
                <span className={styles.neuroMetricValue} style={{ color: '#0369a1' }}>
                  {percentileRank >= 85 ? 'Parafoveal Parallel' : 'Saccadic Sequential'}
                </span>
              </div>
            </div>

            <p className={styles.neuroExplanation}>
              Your completion speed reflects how efficiently your <strong>parafoveal visual field</strong> and frontal eye fields locate targets without relying on slow saccadic jumps.
              Clinical testing shows that pairing <strong>40mg natural caffeine with 60mg L-Theanine</strong> improves Schulte Table search speed by <strong>+13.33%</strong> and Stroop Test high-attention state speed by <strong>+16.09%</strong> through alpha-wave promotion and adenosine receptor blockade.
            </p>
          </div>

          <GameInsight
            score={finalTimeSec}
            average={20.0}
            isHigherBetter={false}
            fact="Speed readers and fighter pilots utilize wide-angle peripheral vision to scan 5×5 Schulte Tables in under 12 seconds, taking in entire paragraphs in a single glance without line-by-line ocular drift."
            formatScore={(s) => `${Number(s).toFixed(2)}s`}
          />
        </GameResult>
      );
    }

    // ── PRE-TEST START SCREEN ──
    if (gameState === 'waiting') {
      return (
        <div className={styles.startScreen}>
          <div className={styles.iconWrapper}>
            <Eye size={44} />
          </div>
          <h2>Schulte Table Test</h2>
          <p>
            Measure and train your <strong>peripheral vision span</strong>, visual search speed, and attentional stability. Click numbers in ascending order from 1 to {totalTiles} as fast as you can.
          </p>

          {/* Difficulty Grid Selector */}
          <div className={styles.optionSection}>
            <span className={styles.optionLabel}>Select Grid Size:</span>
            <div className={styles.tabsRow}>
              <button
                type="button"
                className={`${styles.tabBtn} ${gridSize === 4 ? styles.tabBtnActive : ''}`}
                onClick={() => setGridSize(4)}
              >
                <span className={styles.tabBtnTitle}>4×4 (Easy)</span>
                <span className={styles.tabBtnDesc}>16 Numbers</span>
              </button>

              <button
                type="button"
                className={`${styles.tabBtn} ${gridSize === 5 ? styles.tabBtnActive : ''}`}
                onClick={() => setGridSize(5)}
              >
                <span className={styles.tabBtnTitle}>5×5 Standard ★</span>
                <span className={styles.tabBtnDesc}>25 Numbers (Official)</span>
              </button>

              <button
                type="button"
                className={`${styles.tabBtn} ${gridSize === 6 ? styles.tabBtnActive : ''}`}
                onClick={() => setGridSize(6)}
              >
                <span className={styles.tabBtnTitle}>6×6 (Hard)</span>
                <span className={styles.tabBtnDesc}>36 Numbers</span>
              </button>
            </div>
          </div>

          {/* Feature Toggles Row */}
          <div className={styles.togglesContainer}>
            {/* Center Focus Dot Toggle */}
            <div
              className={`${styles.toggleCard} ${showCenterDot ? styles.toggleCardActive : ''}`}
              onClick={() => setShowCenterDot((prev) => !prev)}
              role="button"
              tabIndex={0}
            >
              <div className={styles.toggleInfo}>
                <span className={styles.toggleTitle}>
                  <Target size={15} color="#06b6d4" /> Center Focus Dot
                </span>
                <span className={styles.toggleDesc}>Fix eyes on center dot for peripheral vision</span>
              </div>
              <div className={`${styles.toggleSwitch} ${showCenterDot ? styles.toggleSwitchActive : ''}`}>
                <div className={`${styles.toggleThumb} ${showCenterDot ? styles.toggleThumbActive : ''}`} />
              </div>
            </div>

            {/* Display Mode Toggle */}
            <div
              className={`${styles.toggleCard} ${displayMode === 'ghost' ? styles.toggleCardActive : ''}`}
              onClick={() => setDisplayMode((prev) => (prev === 'standard' ? 'ghost' : 'standard'))}
              role="button"
              tabIndex={0}
            >
              <div className={styles.toggleInfo}>
                <span className={styles.toggleTitle}>
                  <Zap size={15} color="#38bdf8" /> Clear on Click
                </span>
                <span className={styles.toggleDesc}>
                  {displayMode === 'ghost' ? 'Numbers fade out when found' : 'Numbers stay visible throughout'}
                </span>
              </div>
              <div className={`${styles.toggleSwitch} ${displayMode === 'ghost' ? styles.toggleSwitchActive : ''}`}>
                <div className={`${styles.toggleThumb} ${displayMode === 'ghost' ? styles.toggleThumbActive : ''}`} />
              </div>
            </div>
          </div>

          <button className={styles.startBtn} onClick={handleStartTest}>
            Start Schulte Table
          </button>
        </div>
      );
    }

    // ── ACTIVE GAMEPLAY STAGE ──
    const gridClass = gridSize === 4 ? styles.grid4 : gridSize === 5 ? styles.grid5 : styles.grid6;

    return (
      <div className={styles.playArea}>
        {/* HUD Header */}
        <div className={styles.hudHeader}>
          <div className={styles.hudGroup}>
            <div className={styles.hudTargetBadge}>
              <Target size={16} />
              <span>Next: {currentTarget}</span>
            </div>
          </div>

          <div className={styles.hudGroup}>
            <div className={styles.hudTimerBadge}>
              <Clock size={15} color="#38bdf8" />
              <span>{elapsedDisplay}</span>
            </div>

            <div className={`${styles.hudMistakesBadge} ${mistakesCount > 0 ? styles.hudMistakesError : ''}`}>
              <AlertTriangle size={14} />
              <span>{mistakesCount} misclick{mistakesCount !== 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        {/* Schulte Grid Container */}
        <div className={styles.tableContainer}>
          {/* Optional Center Fixation Dot for training gaze stability */}
          {showCenterDot && <div className={styles.centerFixationDot} aria-hidden="true" />}

          <div className={`${styles.grid} ${gridClass}`}>
            {tiles.map((tile, idx) => {
              const isClearedGhost = displayMode === 'ghost' && tile.isCleared;
              const isSuccess = tile.status === 'success';
              const isError = tile.status === 'error';

              return (
                <button
                  key={`${tile.num}-${idx}`}
                  type="button"
                  className={`${styles.tile} ${isSuccess ? styles.tileSuccess : ''} ${
                    isError ? styles.tileError : ''
                  } ${isClearedGhost ? styles.tileClearedGhost : ''}`}
                  disabled={isClearedGhost}
                  onClick={() => handleTileClick(idx)}
                  aria-label={`Number ${tile.num}`}
                >
                  {!isClearedGhost && tile.num}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <GamePageLayout
      path="/schulte-table"
      title="Schulte Table Test"
      seoTitle="Schulte Table Test — Peripheral Vision & Visual Search Speed | Human Benchmark"
      seoDescription="Measure peripheral vision, visual search speed, and attention stability with the free online Schulte Table Test. Features 4x4, 5x5, and 6x6 grids, center focus dot, and global percentiles."
      subtitle="Measure peripheral vision, visual search speed, and attention stability. Locate numbers 1 through 25 in ascending order while keeping gaze centered."
      category="Attention & Speed"
      heroGradient="linear-gradient(135deg, #083344 0%, #0e7490 45%, #06b6d4 100%)"
      heroTextColor="rgba(207, 250, 254, 0.85)"
      heroAccentColor="rgba(103, 232, 249, 0.7)"
      stats={[
        { value: '< 12s', label: 'Elite Speed Reader (Top 1%)' },
        { value: '16–22s', label: 'Average Adult (50th %ile)' },
        { value: '5×5 (1–25)', label: 'Standard Benchmark' },
        { value: 'Free', label: 'No Sign-Up' },
      ]}
      relatedTests={[
        { name: 'Stroop Test', path: '/stroop-test', icon: <Zap size={18} />, color: '#f43f5e' },
        { name: 'Aim Trainer', path: '/aim-trainer', icon: <Target size={18} />, color: '#22c55e' },
        { name: 'Visual Memory', path: '/visual-memory', icon: <Eye size={18} />, color: '#14b8a6' },
      ]}
      aboutText="The Schulte Table Test was developed by German psychiatrist Walter Schulte in 1962 to evaluate peripheral vision span, visual search velocity, and attention stability. By training the brain to absorb numbers through wide-angle parafoveal scanning rather than horizontal ocular saccades, the test serves as the foundational psychometric tool for speed reading, aviation, and elite cognitive performance."
      infoContent={<SchulteTableInfo />}
      faqs={GAME_FAQS['schulte-table']}
    >
      <div className={styles.container}>{renderGameContent()}</div>
    </GamePageLayout>
  );
}
