import { between, beat } from './cinematic';

const hold = 26;
const redAt = (lap: number) => lap * .39;

export function crossingTrafficClock(seconds: number, lap: number) {
  const cycle = lap + hold;
  const leg = seconds % cycle;
  return Math.floor(seconds / cycle) * lap + leg - Math.min(hold, Math.max(0, leg - redAt(lap)));
}

export function crossingStep(seconds: number, lap: number, delay: number) {
  const cycle = lap + hold;
  const leg = seconds % cycle - redAt(lap) - .55 - delay;
  const reverse = Math.floor(seconds / cycle) % 2 === 1;
  const journey = between(leg, 0, 23);
  const motion = beat(leg, 0, .55) * (1 - beat(leg, 22.5, 23));
  return { t: reverse ? 1 - journey : journey, distanceFactor: journey, reverse, motion };
}
