import { useState, useEffect, useCallback } from 'react';
import { saveCloudScore, isValidGameScore } from '../services/scoreService';
import { supabase } from '../lib/supabase';
import { checkAndProcessReferralReward } from '../services/referralService';

const isBrowser = typeof window !== 'undefined';

function readValidLocalScore(gameId: string): number | null {
  if (!isBrowser) return null;
  const saved = localStorage.getItem(`hb-score-${gameId}`);
  if (saved === null) return null;
  const num = Number(saved);
  return isValidGameScore(gameId, num) ? num : null;
}

export function useHighScore(gameId: string, isHigherBetter: boolean = true) {
  const [highScore, setHighScore] = useState<number | null>(() => readValidLocalScore(gameId));

  // Listen for sync events (when cloud scores are merged or migrated)
  useEffect(() => {
    const handleSync = () => {
      setHighScore(readValidLocalScore(gameId));
    };

    window.addEventListener('hb-scores-synced', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('hb-scores-synced', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [gameId]);

  const saveScore = useCallback((newScore: number) => {
    // Reject impossible scores (e.g. < 50 ms on reaction time tests)
    if (!isValidGameScore(gameId, newScore)) return;

    // Process referral reward check whenever a user finishes a test
    if (isBrowser) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user?.id) {
          checkAndProcessReferralReward(session.user.id);
        }
      }).catch((err) => {
        console.warn('Could not check session for referral reward:', err);
      });
    }

    setHighScore((prev) => {
      let isNewHigh = false;
      if (prev === null) {
        isNewHigh = true;
      } else if (isHigherBetter) {
        isNewHigh = newScore > prev;
      } else {
        isNewHigh = newScore < prev;
      }

      if (isNewHigh) {
        localStorage.setItem(`hb-score-${gameId}`, newScore.toString());
        localStorage.setItem(`hb-score-ts-${gameId}`, Date.now().toString());

        // Asynchronously save to cloud if logged in
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session?.user?.id) {
            saveCloudScore(session.user.id, gameId, newScore);
          }
        }).catch((err) => {
          console.warn('Could not check session for cloud score save:', err);
        });

        return newScore;
      }
      return prev;
    });
  }, [gameId, isHigherBetter]);

  return { highScore, saveScore };
}

export function getHighScore(gameId: string): number | null {
  return readValidLocalScore(gameId);
}


