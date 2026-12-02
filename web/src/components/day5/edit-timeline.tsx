'use client';

import { useState } from 'react';
import { editSteps } from '@/content/day5';
import styles from './editor.module.css';

export function EditTimeline() {
  const [step, select] = useState(0);
  const current = editSteps[step];
  return (
    <div className={styles.timeline}>
      <div className={styles.timelineHead}>
        <strong>Sequence study</strong>
        <span>Illustrative interface</span>
      </div>
      <div className={styles.sequence} aria-label="Editing layers">
        <div className={styles.videoRow}>
          <span>Picture</span>
          {editSteps.map(({ title, clip }, i) => (
            <button key={title} type="button" aria-pressed={i === step} onClick={() => select(i)}>{clip}</button>
          ))}
        </div>
        <div className={styles.motionRow} aria-hidden="true"><span>Motion</span><i /><i /></div>
        <div className={styles.audioRow} aria-hidden="true"><span>Sound</span><i /><i /></div>
        <div className={styles.playhead} style={{ left: `calc(18% + (82% / 4) * ${step + .5})` }} aria-hidden="true" />
      </div>
      <label className={styles.scrub}>
        <span>Move playhead</span>
        <input type="range" min={0} max={editSteps.length - 1} value={step} aria-valuetext={current.title}
          onChange={event => select(Number(event.currentTarget.value))} />
      </label>
      <div className={styles.timelineDetail} aria-live="polite">
        <strong>{current.title}</strong><p>{current.description}</p>
      </div>
    </div>
  );
}
