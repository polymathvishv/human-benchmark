import { useEffect, useRef } from 'react';
import { X, Trophy } from 'lucide-react';
import BattleShareCard from './BattleShareCard';
import type { BattleRoomWithScores } from '../../services/battleService';
import { formatBattleScore, formatBattleAverage, formatBattleRoomTitle } from '../../services/battleService';
import { getBattleShareUrl, buildBattleInviteMessage } from '../../services/shareService';
import ImageShareActions from './ImageShareActions';
import styles from './BattleShareModal.module.css';

interface BattleShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: BattleRoomWithScores;
}

export default function BattleShareModal({
  isOpen,
  onClose,
  room,
}: BattleShareModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  const formattedScores = room.scores.map(s => ({
    id: s.id,
    playerName: s.playerName,
    scoreFormatted: formatBattleScore(room.gameId, s.score),
    teamName: s.teamName,
    teamColor: s.teamColor,
  }));

  const formattedTeams = room.teamStandings.map(t => ({
    id: t.team.id,
    name: t.team.name,
    color: t.team.color,
    teamCode: t.team.teamCode,
    playerCount: t.playerCount,
    avgFormatted:
      t.averageScore !== null ? formatBattleAverage(room.gameId, t.averageScore) : null,
  }));

  const shareUrl = getBattleShareUrl(room.roomCode, room.slug);
  const invitationText = buildBattleInviteMessage({
    roomCode: room.roomCode,
    slug: room.slug,
    mode: room.mode,
    title: room.title,
    gameName: room.gameName,
    teamNames: room.teams.map(t => t.name),
    url: shareUrl,
  });

  return (
    <div
      className={`${styles.overlay} ${isOpen ? styles.isOpen : ''}`}
      onClick={handleBackdropClick}
      aria-hidden={!isOpen}
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="battle-share-title"
      >
        <button
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close share dialog"
        >
          <X size={18} />
        </button>

        <div className={styles.header}>
          <h2 id="battle-share-title" className={styles.title}>
            <Trophy size={22} style={{ color: '#34d399' }} />
            Share Battle Leaderboard
          </h2>
          <p className={styles.subtitle}>
            Challenge your friends or group chat to beat this leaderboard!
          </p>
        </div>

        <div className={styles.cardWrapper} style={{ marginBottom: '1.5rem' }}>
          <div ref={cardRef}>
            <BattleShareCard
              roomCode={room.roomCode}
              slug={room.slug}
              title={formatBattleRoomTitle(
                room.title,
                room.gameName,
                room.mode,
                room.teams.map(t => t.name)
              )}
              gameName={room.gameName}
              hostName={room.hostName}
              mode={room.mode}
              isPermanent={room.isPermanent}
              scores={formattedScores}
              teamStandings={formattedTeams}
              maxPlayers={room.maxPlayers}
            />
          </div>
        </div>

        <ImageShareActions
          cardRef={cardRef}
          fileName={`battle-${room.roomCode}-leaderboard.png`}
          invitationText={invitationText}
          shareUrl={shareUrl}
        />
      </div>
    </div>
  );
}

