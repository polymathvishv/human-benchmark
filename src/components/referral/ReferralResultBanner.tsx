import { Gift, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isUserAdFree, getRemainingAdFreeDays } from '../../services/referralService';
import styles from './ReferralResultBanner.module.css';

export default function ReferralResultBanner() {
  const { user, profile, openReferralModal } = useAuth();
  const adFree = Boolean(user && isUserAdFree(profile));
  const remainingDays = getRemainingAdFreeDays(profile);

  return (
    <div className={`${styles.banner} ${adFree ? styles.bannerActive : ''}`}>
      <div className={styles.content}>
        <div className={`${styles.iconWrapper} ${adFree ? styles.iconWrapperActive : ''}`}>
          {adFree ? <Sparkles size={20} /> : <Gift size={20} />}
        </div>
        <div className={styles.textBlock}>
          <div className={`${styles.title} ${adFree ? styles.titleActive : ''}`}>
            {adFree ? `✨ Ad-Free Active (${remainingDays} days left)` : 'Get 1 Month Ad-Free'}
          </div>
          <p className={`${styles.desc} ${adFree ? styles.descActive : ''}`}>
            {adFree
              ? 'Invite more friends to stack +30 days on your account.'
              : 'Invite a friend to test their reflexes. When they play 1 test, you get 30 days ad-free!'}
          </p>
        </div>
      </div>

      <button
        type="button"
        className={`${styles.ctaBtn} ${adFree ? styles.ctaBtnActive : ''}`}
        onClick={openReferralModal}
        aria-label="Get 1 Month Ad-Free"
      >
        <span>Get 1 Month Ad-Free</span>
        <ArrowRight size={14} />
      </button>
    </div>
  );
}

