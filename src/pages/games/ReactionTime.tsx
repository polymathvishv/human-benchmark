import { useState, useRef, useEffect } from 'react';
import { Zap, AlertTriangle, Clock, Target, Headphones, GitFork } from 'lucide-react';
import styles from './ReactionTime.module.css';
import GameResult from '../../components/GameResult';
import GameInsight from '../../components/GameInsight';
import GamePageLayout from '../../components/GamePageLayout';
import ReactionTimeInfo from './ReactionTimeInfo';
import ReactionModeToggle from '../../components/ReactionModeToggle';
import { GAME_FAQS } from '../../data/gameFaqs';
import { useHighScore } from '../../hooks/useHighScore';
import soundService from '../../services/soundService';

import { MIN_REACTION_TIME_MS } from '../../services/scoreService';

type GameState = 'waiting' | 'ready' | 'now' | 'too_early' | 'attempt_result' | 'result';

export default function ReactionTime() {
  const [gameState, setGameState] = useState<GameState>('waiting');
  const [score, setScore] = useState<number>(0);
  const [attempts, setAttempts] = useState<number[]>([]);
  const [bestTime, setBestTime] = useState<number>(0);
  const [worstTime, setWorstTime] = useState<number>(0);
  const timeoutRef = useRef<number | null>(null);
  const autoNextTimeoutRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const { saveScore } = useHighScore('reaction-time', false);

  const clearAllTimers = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (autoNextTimeoutRef.current) {
      clearTimeout(autoNextTimeoutRef.current);
      autoNextTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, []);

  const triggerGreen = () => {
    setGameState('now');
    startTimeRef.current = performance.now();
    soundService.playReactionGreen();
  };

  const startNextAttempt = () => {
    clearAllTimers();
    setGameState('ready');
    const randomDelay = Math.floor(Math.random() * 3000) + 2000;
    timeoutRef.current = window.setTimeout(triggerGreen, randomDelay);
  };

  const handleClick = () => {
    if (gameState === 'waiting') {
      setAttempts([]);
      startNextAttempt();
    } else if (gameState === 'ready') {
      clearAllTimers();
      soundService.playReactionEarly();
      setGameState('too_early');
    } else if (gameState === 'now') {
      const endTime = performance.now();
      const rawScore = Math.floor(endTime - startTimeRef.current);

      // Reject physically impossible anticipations (< 50 ms)
      if (rawScore < MIN_REACTION_TIME_MS) {
        clearAllTimers();
        soundService.playReactionEarly();
        setGameState('too_early');
        return;
      }

      // Account for 60ms device latency while enforcing the 50 ms minimum floor
      const currentScore = Math.max(MIN_REACTION_TIME_MS, rawScore - 60);
      const newAttempts = [...attempts, currentScore];
      setAttempts(newAttempts);

      if (newAttempts.length >= 5) {
        clearAllTimers();
        const average = Math.floor(newAttempts.reduce((a, b) => a + b, 0) / newAttempts.length);
        const lowest = Math.min(...newAttempts);
        const highest = Math.max(...newAttempts);
        setScore(average);
        setBestTime(lowest);
        setWorstTime(highest);
        saveScore(average); // Only save average to Supabase
        soundService.playVictory();
        setGameState('result');
      } else {
        setScore(currentScore);
        soundService.playReactionResult();
        setGameState('attempt_result');

        // Automatically turn red after 1 second without requiring a tap
        clearAllTimers();
        autoNextTimeoutRef.current = window.setTimeout(() => {
          startNextAttempt();
        }, 1000);
      }
    } else if (gameState === 'too_early') {
      startNextAttempt();
    } else if (gameState === 'attempt_result') {
      // Allow early tap to skip the remainder of the 1-second delay
      startNextAttempt();
    }
  };

  const getStyles = (): React.CSSProperties => {
    switch (gameState) {
      case 'ready':
        return { backgroundColor: 'var(--game-red)', color: 'white' };
      case 'now':
        return { backgroundColor: 'var(--game-green)', color: 'white' };
      default:
        return {};
    }
  };

  const renderGame = () => {
    if (gameState === 'result') {
      return (
        <GameResult
          score={`${score} ms`}
          label="Average Reaction Time"
          icon={<Zap size={40} />}
          onRetry={() => {
            clearAllTimers();
            setGameState('waiting');
            setScore(0);
            setBestTime(0);
            setWorstTime(0);
            setAttempts([]);
          }}
          shareConfig={{
            gameId: 'reaction-time',
            gameName: 'Reaction Time',
            score: score,
            unit: 'ms',
            isLowerBetter: true,
          }}
        >
          {/* ── Three-stat breakdown ── */}
          <div className={styles.statsRow}>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{score} ms</span>
              <span className={styles.statLabel}>Average</span>
            </div>
            <div className={`${styles.statCard} ${styles.statBest}`}>
              <span className={styles.statValue}>{bestTime} ms</span>
              <span className={styles.statLabel}>Best</span>
            </div>
            <div className={`${styles.statCard} ${styles.statWorst}`}>
              <span className={styles.statValue}>{worstTime} ms</span>
              <span className={styles.statLabel}>Worst</span>
            </div>
          </div>
          <GameInsight 
            score={score} 
            average={273} 
            isHigherBetter={false}
            fact="Visual stimuli take about 20-40ms to reach the brain, and motor commands take another 70-100ms. The average reaction time is 273ms."
            formatScore={(s) => `${s}ms`}
          />
        </GameResult>
      );
    }

    return (
      <div 
        className={`${styles.gameArea} ${gameState === 'ready' || gameState === 'now' ? styles.active : ''}`}
        style={getStyles()}
        onMouseDown={handleClick}
      >
        {gameState === 'waiting' && (
          <div className={styles.content}>
            <Zap size={56} className={styles.icon} />
            <h2>Reaction Time Test</h2>
            <p>When the red box turns green, click as quickly as you can.</p>
            <button className={styles.startButton}>Start Game</button>
          </div>
        )}

        {gameState === 'ready' && (
          <div className={styles.content}>
            <h2>Wait for green...</h2>
          </div>
        )}

        {gameState === 'now' && (
          <div className={styles.content}>
            <h2>Click!</h2>
          </div>
        )}

        {gameState === 'too_early' && (
          <div className={styles.content}>
            <AlertTriangle size={56} className={styles.icon} />
            <h2>Too soon!</h2>
            <p>Click to try again.</p>
          </div>
        )}

        {gameState === 'attempt_result' && (
          <div className={styles.content}>
            <Clock size={56} className={styles.icon} />
            <h2>{score} ms</h2>
            <p>Next round starting in 1s...</p>
            <p className={styles.instruction}>Attempt {attempts.length} of 5</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <GamePageLayout
      path="/reaction-time"
      title="Reaction Time Test"
      seoTitle="Reaction Time Test — Free Online with Global Average | Human Benchmark"
      seoDescription="Test your visual reaction time and reflexes in milliseconds. Measure response speed against global averages and percentiles. Free instant online benchmark."
      subtitle="Click the moment the screen turns green. We average five attempts for your score."
      category="Speed Test"
      headerAccessory={<ReactionModeToggle currentMode="visual" />}
      heroGradient="linear-gradient(135deg, #022c1a 0%, #064e3b 45%, #065f46 75%, #047857 100%)"
      heroTextColor="rgba(167, 243, 208, 0.85)"
      heroAccentColor="rgba(110, 231, 183, 0.7)"
      stats={[
        { value: '284ms', label: 'Global average' },
        { value: '<200ms', label: 'Top 10%' },
        { value: 'Age 24', label: 'Peak speed' },
        { value: 'Free', label: 'No sign-up' },
      ]}
      relatedTests={[
        { name: 'Choice Reaction Time', path: '/choice-reaction-time', icon: <GitFork size={18} />, color: '#06b6d4' },
        { name: 'Audio Reaction Time', path: '/audio-reaction-time', icon: <Headphones size={18} />, color: '#8b5cf6' },
        { name: 'Aim Trainer', path: '/aim-trainer', icon: <Target size={18} />, color: '#22c55e' },
      ]}
      aboutText="The Reaction Time test measures simple visual reaction time — the delay between seeing a stimulus and responding to it. Your result reflects the combined speed of your visual cortex processing the green signal, your brain deciding to act, and your motor cortex firing your hand. The global average is 284 ms. Top performers score under 200 ms. Reaction time peaks around age 24 and gradually slows with age."
      infoContent={<ReactionTimeInfo />}
      faqs={GAME_FAQS['reaction-time']}
    >
      {renderGame()}
    </GamePageLayout>
  );
}
