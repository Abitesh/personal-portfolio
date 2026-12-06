import { WorldReturn } from '@/components/world-return';
import { posterAssets } from '@/content/volleyball-world';
import { SportsImage, AthleteStandIn } from './volleyball-visuals';
import { VolleyballOpening } from './volleyball-opening';
import { VolleyballStory } from './volleyball-story';
import styles from './volleyball-experience.module.css';
import '../world-fullscreen.css';

export function VolleyballWorld() {
  return <div className={`theme-volleyball ${styles.world}`} data-volleyball-world>
    <VolleyballOpening><section id="volleyball-intro" className={styles.poster} data-nav-tone="dark" aria-labelledby="volleyball-title">
      <div className={styles.posterBackground}>{posterAssets.background && <SportsImage asset={posterAssets.background} />}</div>
      <div className={styles.posterSecondary}>{posterAssets.secondary ? <SportsImage asset={posterAssets.secondary} /> : <span>01 / SECONDARY IMAGE SLOT</span>}</div>
      <div className={styles.posterMain}>{posterAssets.main ? <SportsImage asset={posterAssets.main} /> : <AthleteStandIn pose="standing" />}</div>
      <div className={styles.posterForeground}>{posterAssets.foreground ? <SportsImage asset={posterAssets.foreground} /> : <AthleteStandIn pose="spike" />}</div>
      <div className={styles.posterType}><p className={styles.kicker}>ATHLETIC IDENTITY / 01</p><h1 data-poster-heading id="volleyball-title" tabIndex={-1}>VOLLEYBALL</h1><p data-poster-japanese lang="ja" className={styles.japaneseTitle}>バレーボール</p></div>
      <div className={styles.posterFoot}><div><WorldReturn world="volleyball" /><p>{posterAssets.supportingText}</p>{(!posterAssets.main || !posterAssets.foreground) && <small>Personal photograph slots · awaiting approved assets</small>}</div><strong>01</strong></div>
    </section></VolleyballOpening>
    <VolleyballStory />
  </div>;
}
