import { Share2 } from 'lucide-react';
import styles from './ShareButton.module.css';

interface ShareButtonProps {
  onClick: () => void;
  label?: string;
  variant?: 'primary' | 'secondary';
  className?: string;
}

export default function ShareButton({
  onClick,
  label = 'Share',
  variant = 'primary',
  className = '',
}: ShareButtonProps) {
  const variantClass = variant === 'secondary' ? styles.secondary : styles.primary;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${styles.button} ${variantClass} ${className}`.trim()}
      aria-label="Open share menu"
    >
      <Share2 size={18} className={styles.icon} />
      <span>{label}</span>
    </button>
  );
}
