import { useEffect, useRef } from 'react';
import { RotateCcw, Home, Loader2, Swords } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './GameResult.module.css';
import type { ShareConfig } from '../types/share';
import { useShare } from '../hooks/useShare';
import ShareButton from './share/ShareButton';
import ShareModal from './share/ShareModal';
import { useBattleAutoSubmit } from '../hooks/useBattleAutoSubmit';
import SignUpPromptBanner from './SignUpPromptBanner';
import ReferralResultBanner from './referral/ReferralResultBanner';

interface GameResultProps {
  score: string | number;
  label: string;
  onRetry: () => void;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  shareConfig: ShareConfig;
}

const STICKY_HEADER_OFFSET = 72;

function alignGameBoxIfNeeded(element: HTMLElement | null, maxTopVisible: number): void {
  if (!element || typeof window === 'undefined') return;
  const gameBox = (element.closest('[data-game-box="true"]') as HTMLElement | null) || element;
  const rect = gameBox.getBoundingClientRect();

  if (rect.top < STICKY_HEADER_OFFSET || rect.top > maxTopVisible) {
    window.scrollBy({
      top: rect.top - STICKY_HEADER_OFFSET,
      behavior: 'auto',
    });
  }
}

export default function GameResult({ score, label, onRetry, icon, children, shareConfig }: GameResultProps) {
  const { isOpen, openShare, closeShare } = useShare();
  const resultRef = useRef<HTMLDivElement>(null);

  // Auto-submit to battle room if in battle mode
  const numericScore = typeof shareConfig.score === 'number' ? shareConfig.score : null;
  const { status: battleStatus, context: battleContext, roomCode: battleRoomCode } = useBattleAutoSubmit(shareConfig.gameId, numericScore);

  // Keep the score + Try Again header framed inside the viewport if the player
  // scrolled slightly while interacting with a tall mobile test grid.
  useEffect(() => {
    alignGameBoxIfNeeded(resultRef.current, Math.max(STICKY_HEADER_OFFSET + 1, window.innerHeight - 180));
  }, []);

  const handleRetryClick = () => {
    alignGameBoxIfNeeded(resultRef.current, window.innerHeight * 0.45);
    onRetry();
  };

  const renderBattleBanner = () => {
    if (battleStatus === 'none' || battleStatus === 'idle' || battleStatus === 'wrong_game') return null;

    const teamChip = battleContext?.teamName ? (
      <span
        className={styles.battleTeamChip}
        style={{
          borderColor: `${battleContext.teamColor || '#10b981'}66`,
          backgroundColor: `${battleContext.teamColor || '#10b981'}1a`,
          color: '#065f46',
        }}
      >
        <span
          className={styles.battleTeamDot}
          style={{ backgroundColor: battleContext.teamColor || '#10b981' }}
        />
        Team: {battleContext.teamName}
      </span>
    ) : null;

    if (battleStatus === 'submitting') {
      return (
        <div className={`${styles.battleBanner} ${styles.battleBannerSubmitting}`}>
          <span className={styles.battleBannerIcon}>
            <Loader2 size={20} className="spinning" />
          </span>
          <div className={styles.battleBannerText}>
            <div className={styles.battleBannerTitle}>Submitting to Battle Room…</div>
            <div>Your score is being posted to the live leaderboard.</div>
            {teamChip}
          </div>
        </div>
      );
    }

    if (battleStatus === 'success') {
      return (
        <div className={`${styles.battleBanner} ${styles.battleBannerSuccess}`}>
          <span className={styles.battleBannerIcon}>{battleContext?.teamName ? '🛡️' : '⚔️'}</span>
          <div className={styles.battleBannerText}>
            <div className={styles.battleBannerTitle}>
              {battleContext?.teamName ? 'Score submitted to Team Battle!' : 'Score submitted to Battle!'}
            </div>
            <div>Your result has been posted to the live leaderboard.</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              {teamChip}
              <Link
                to={`/battle/${battleRoomCode}`}
                className={styles.battleRoomLink}
              >
                <Swords size={13} />
                View Battle Leaderboard →
              </Link>
            </div>
          </div>
        </div>
      );
    }

    if (battleStatus === 'error') {
      return (
        <div className={`${styles.battleBanner} ${styles.battleBannerError}`}>
          <span className={styles.battleBannerIcon}>⚠️</span>
          <div className={styles.battleBannerText}>
            <div className={styles.battleBannerTitle}>Battle submission failed</div>
            <div>
              The room may be full or expired.{' '}
              {battleRoomCode && (
                <Link to={`/battle/${battleRoomCode}`} style={{ color: 'inherit', fontWeight: 700 }}>
                  Check the room →
                </Link>
              )}
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div ref={resultRef} className={`${styles.resultContainer} glass`}>
      {/* Primary Game Box Summary & Controls (always visible without scrolling) */}
      <div className={styles.primaryBox}>
        {icon && (
          <div className={styles.iconWrapper}>
            {icon}
          </div>
        )}
        <h2 className={styles.score}>{score}</h2>
        <p className={styles.label}>{label}</p>

        <div className={styles.actions}>
          <button type="button" onClick={handleRetryClick} className={styles.retryBtn}>
            <RotateCcw size={20} />
            <span>Try Again</span>
          </button>
          <div className={styles.secondaryActions}>
            <ShareButton onClick={openShare} variant="secondary" className={styles.shareBtn} />
            <Link to="/" className={styles.homeBtn}>
              <Home size={18} />
              <span>Dashboard</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Detailed Insights, Stats, and Banners below the primary game box */}
      <div className={styles.detailsSection}>
        {renderBattleBanner()}

        {children && (
          <div className={styles.insightContainer}>
            {children}
          </div>
        )}

        {/* Sign-up prompt for guest users */}
        <SignUpPromptBanner />

        {/* Referral Program Banner: Get 1 Month Ad-Free */}
        <ReferralResultBanner />
      </div>

      <ShareModal
        isOpen={isOpen}
        onClose={closeShare}
        config={{ ...shareConfig, icon }}
      />
    </div>
  );
}
