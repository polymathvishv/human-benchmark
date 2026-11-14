import { useState, useEffect } from 'react';
import {
  X, Gift, Sparkles, Copy, Check, Share2,
  ArrowRight, Zap, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  isUserAdFree,
  getRemainingAdFreeDays,
  formatAdFreeExpiry,
  ensureUserReferralCode
} from '../../services/referralService';
import styles from './ReferralModal.module.css';

export default function ReferralModal() {
  const {
    user,
    profile,
    isReferralModalOpen,
    closeReferralModal,
    openAuthModal,
    refreshProfile
  } = useAuth();

  const [copied, setCopied] = useState(false);
  const [localCode, setLocalCode] = useState<string | null>(profile?.referral_code || null);

  // Sync or auto-assign referral code for logged-in user
  useEffect(() => {
    if (user?.id && isReferralModalOpen) {
      if (profile?.referral_code) {
        setLocalCode(profile.referral_code);
      } else {
        ensureUserReferralCode(user.id, profile).then((assigned) => {
          if (assigned) {
            setLocalCode(assigned);
            refreshProfile();
          }
        });
      }
    }
  }, [user?.id, profile, isReferralModalOpen, refreshProfile]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isReferralModalOpen) {
        closeReferralModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isReferralModalOpen, closeReferralModal]);

  if (!isReferralModalOpen) return null;

  const referralCode = localCode || profile?.referral_code || 'BENCHMARK';
  const referralUrl = `https://humanbenchmark.in/?ref=${referralCode}`;
  const adFreeActive = isUserAdFree(profile);
  const remainingDays = getRemainingAdFreeDays(profile);
  const expiryDate = formatAdFreeExpiry(profile);
  const referralCount = profile?.referral_count || 0;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(referralUrl);
      } else {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = referralUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.warn('Clipboard copy failed:', err);
    }
  };

  const handleWhatsAppShare = () => {
    const message = encodeURIComponent(
      `Think you have fast reflexes and a sharp memory? Test your cognitive reaction time against mine on Human Benchmark!\n\nTake the benchmark here: ${referralUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${message}`, '_blank');
  };

  const handleNativeShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Human Benchmark - Test Your Cognitive Reflexes',
        text: 'Benchmark your reaction time, sequence memory, and focus against global averages!',
        url: referralUrl,
      }).catch((err) => console.debug('Native share cancelled:', err));
    } else {
      handleCopy();
    }
  };

  return (
    <div
      className={`${styles.overlay} ${isReferralModalOpen ? styles.isOpen : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeReferralModal();
      }}
      aria-hidden={!isReferralModalOpen}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="referral-modal-title"
      >
        <button
          className={styles.closeBtn}
          onClick={closeReferralModal}
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        {/* ── NOT LOGGED IN: GUEST PROMPT ── */}
        {!user ? (
          <div>
            <div className={styles.header}>
              <div className={styles.giftBadge}>
                <Gift size={26} />
              </div>
              <h2 id="referral-modal-title" className={styles.title}>
                Get 1 Month Ad-Free
              </h2>
              <p className={styles.subtitle}>
                Invite friends to test their cognitive reflexes. For every friend who signs up and completes 1 benchmark test, you get <strong>30 days of 100% ad-free access</strong> (stackable!).
              </p>
            </div>

            <div className={styles.guestPerks}>
              <div className={styles.guestPerkItem}>
                <Sparkles size={16} className={styles.guestPerkIcon} />
                <span>100% Ad-Free, zero banner distractions</span>
              </div>
              <div className={styles.guestPerkItem}>
                <Gift size={16} className={styles.guestPerkIcon} />
                <span>Earn +30 days for each friend who plays 1 test</span>
              </div>
              <div className={styles.guestPerkItem}>
                <Zap size={16} className={styles.guestPerkIcon} />
                <span>Rewards stack infinitely with multiple friends</span>
              </div>
              <div className={styles.guestPerkItem}>
                <ShieldCheck size={16} className={styles.guestPerkIcon} />
                <span>Always free — no credit card or subscription needed</span>
              </div>
            </div>

            <div className={styles.guestActions}>
              <button
                className={styles.signUpCtaBtn}
                onClick={() => {
                  closeReferralModal();
                  openAuthModal('signup');
                }}
              >
                <span>Create Free Account to Get Link</span>
                <ArrowRight size={16} />
              </button>
              <button
                className={styles.loginCtaLink}
                onClick={() => {
                  closeReferralModal();
                  openAuthModal('login');
                }}
              >
                Already have an account? Sign In
              </button>
            </div>
          </div>
        ) : (
          /* ── LOGGED IN: REFERRAL DASHBOARD ── */
          <div>
            <div className={styles.header}>
              <div className={styles.giftBadge}>
                <Gift size={26} />
              </div>
              <h2 id="referral-modal-title" className={styles.title}>
                Referral Program &amp; Ad-Free
              </h2>
              <p className={styles.subtitle}>
                Share your personal link. When a friend signs up and completes any 1 benchmark test, you instantly receive +30 days ad-free!
              </p>
            </div>

            {/* Current Ad-Free Status Banner */}
            <div className={`${styles.statusBanner} ${adFreeActive ? styles.statusActive : styles.statusInactive}`}>
              <div className={styles.statusLeft}>
                <span className={`${styles.statusBadge} ${adFreeActive ? styles.badgeActive : styles.badgeInactive}`}>
                  {adFreeActive ? (
                    <>
                      <Sparkles size={14} />
                      Ad-Free Active
                    </>
                  ) : (
                    'Standard Account (Ads Enabled)'
                  )}
                </span>
                <span className={styles.statusDetail}>
                  {adFreeActive
                    ? `Valid through ${expiryDate}`
                    : 'Invite friends to unlock 30 days ad-free!'}
                </span>
              </div>

              {adFreeActive && (
                <div className={styles.statusRightDays}>
                  <span className={styles.daysNumber}>{remainingDays}</span>
                  <span className={styles.daysLabel}>Days Left</span>
                </div>
              )}
            </div>

            {/* Stats Row */}
            <div className={styles.statsRow}>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{referralCount}</span>
                <span className={styles.statLabel}>Friends Referred</span>
              </div>
              <div className={styles.statCard}>
                <span className={styles.statValue}>{referralCount * 30}</span>
                <span className={styles.statLabel}>Ad-Free Days Earned</span>
              </div>
            </div>

            {/* Referral Link Box */}
            <div className={styles.linkCard}>
              <span className={styles.linkLabel}>Your Referral Link</span>
              <div className={styles.linkInputRow}>
                <input
                  type="text"
                  readOnly
                  value={referralUrl}
                  className={styles.linkText}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  type="button"
                  className={`${styles.copyBtnSmall} ${copied ? styles.copiedActive : ''}`}
                  onClick={handleCopy}
                  aria-label="Copy referral link"
                >
                  {copied ? (
                    <>
                      <Check size={14} />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className={styles.shareButtonsRow}>
                <button
                  type="button"
                  className={styles.whatsappBtn}
                  onClick={handleWhatsAppShare}
                >
                  <Share2 size={16} />
                  <span>Share on WhatsApp</span>
                </button>
                <button
                  type="button"
                  className={styles.copyMainBtn}
                  onClick={handleNativeShare}
                >
                  <Copy size={16} />
                  <span>{copied ? 'Link Copied!' : 'Copy Link'}</span>
                </button>
              </div>
            </div>

            {/* How It Works */}
            <div className={styles.howItWorks}>
              <span className={styles.howTitle}>How It Works</span>
              <div className={styles.stepItem}>
                <span className={styles.stepNum}>1</span>
                <span>Share your referral link with friends, gamers, or colleagues.</span>
              </div>
              <div className={styles.stepItem}>
                <span className={styles.stepNum}>2</span>
                <span>Your friend signs up and completes any 1 benchmark test.</span>
              </div>
              <div className={styles.stepItem}>
                <span className={styles.stepNum}>3</span>
                <span>You immediately receive +30 days ad-free added to your account (stackable!).</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
