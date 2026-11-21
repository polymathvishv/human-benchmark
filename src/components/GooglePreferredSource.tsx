import { Star, ExternalLink } from 'lucide-react';
import styles from './GooglePreferredSource.module.css';

interface GooglePreferredSourceProps {
  variant?: 'card' | 'footer' | 'inline';
  className?: string;
}

// Google 4-Color 'G' SVG
function GoogleGLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
      />
    </svg>
  );
}

export default function GooglePreferredSource({
  variant = 'card',
  className = '',
}: GooglePreferredSourceProps) {
  const directPreferenceUrl = 'https://www.google.com/preferences/source?q=humanbenchmark.in';

  if (variant === 'footer') {
    return (
      <div className={`${styles.footerVariant} ${className}`}>
        <div className={styles.footerHeader}>
          <GoogleGLogo className={styles.googleGIconSmall} />
          <span>Google Preferred</span>
        </div>
        <a
          href={directPreferenceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.footerBtn}
          title="Add Human Benchmark as a Preferred Source in Google Search"
        >
          <Star size={13} className={styles.starIcon} />
          <span>Follow on Google</span>
          <ExternalLink size={11} style={{ opacity: 0.6 }} />
        </a>
        <p className={styles.footerDesc}>
          Prioritize our cognitive benchmarks in your Google Search &amp; AI Overviews.
        </p>
      </div>
    );
  }

  return (
    <aside
      className={`${styles.card} ${className}`}
      aria-label="Google Preferred Source recommendation"
    >
      <div className={styles.left}>
        <div className={styles.iconBadge}>
          <GoogleGLogo className={styles.googleGIcon} />
        </div>
        <div className={styles.textGroup}>
          <h4 className={styles.heading}>
            <Star size={16} className={styles.starIcon} />
            Add Human Benchmark as a Preferred Source on Google
          </h4>
          <p className={styles.desc}>
            Prefer our scientific cognitive benchmarks and neuroscience guides in your Google Search results, Top Stories, and Google AI Overviews.
          </p>
        </div>
      </div>

      <div className={styles.actions}>
        {/* Google's official embed tag (renders interactive button when publisher.js loads) */}
        <div
          {...{ 'google-add-preferred-source-btn': '' }}
          data-theme="light"
          data-lang="en"
        />

        {/* Fallback direct link button for instant one-click preference page */}
        <a
          href={directPreferenceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.preferredBtn}
          title="Open Google Preferences to select humanbenchmark.in"
        >
          <GoogleGLogo className={styles.googleGIconSmall} />
          <span>Follow on Google</span>
          <ExternalLink size={13} style={{ opacity: 0.6 }} />
        </a>
      </div>
    </aside>
  );
}
