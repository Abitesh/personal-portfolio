'use client';

import { useState } from 'react';
import { court, courtLineup, positions } from '@/content/day5';
import styles from './volleyball.module.css';

export function CourtRoles() {
  const [zone, select] = useState(4);
  const [withLibero, showLibero] = useState(false);
  const players = courtLineup(withLibero);
  const role = players.find(player => player.zone === zone)?.role ?? 'outside';
  const position = positions[role];
  return (
    <div className={styles.formation}>
      <div>
        <div className={styles.courtBoundary}>
          <span>Net</span><span>9 × 9 m · One half</span>
        </div>
        <div className={styles.halfCourt} role="group" aria-label="Six active positions">
          {players.map(player => (
            <button type="button" key={player.zone} aria-pressed={player.zone === zone} data-position={player.zone}
              aria-label={`Zone ${player.zone}, ${positions[player.role].label}`} onClick={() => select(player.zone)}>
              <small>{player.zone}</small><strong>{positions[player.role].short}</strong>
            </button>
          ))}
        </div>
        <button type="button" className={styles.libero} aria-pressed={withLibero}
          onClick={() => { showLibero(!withLibero); select(6); }}>Libero replacement</button>
        <p className={styles.ruleStatus} role="status">{withLibero ? 'Libero replaces the back-row middle in zone 6. Six players on court.' : 'Standard 5–1 rotation example. Six players on court.'}</p>
      </div>
      <div className={styles.role} aria-live="polite">
        <p className="eyebrow">Zone {zone}</p>
        <h3>{position.label}</h3>
        <p>{position.detail}</p>
        <p><small>Haikyu role inspiration · {position.reference}</small></p>
        <p className={styles.rules}>This snapshot shows one rotation. Players move into tactical positions during play while front- and back-row restrictions still apply.</p>
        <a href={court.rules}>FIVB indoor rules ↗</a>
      </div>
    </div>
  );
}
