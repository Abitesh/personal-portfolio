import { interval } from './about-motion';

export const roadsideBookScale = .29;
const lastSpread = 2;
const length = { opening: 1820, turning: 930, closing: 1460 };
type Direction = -1 | 1;
type Side = 'before' | 'after';
type Pose =
  | { phase: 'road'; side: Side }
  | { phase: 'opening' | 'closing'; started: number; spread: number; side: Side }
  | { phase: 'read'; spread: number }
  | { phase: 'turning'; started: number; from: number; to: number };

export function bookInteraction() {
  let pose: Pose = {phase:'road', side:'before'};

  function advance(direction: Direction, now: number) {
    if (pose.phase === 'road') {
      if ((pose.side === 'before' && direction < 0) || (pose.side === 'after' && direction > 0)) return false;
      pose = {phase:'opening', started:now, spread:direction > 0 ? 0 : lastSpread, side:pose.side};
    } else if (pose.phase === 'read') {
      const next = pose.spread + direction;
      if (next < 0 || next > lastSpread) {
        pose = {phase:'closing', started:now, spread:pose.spread, side:direction < 0 ? 'before' : 'after'};
      } else {
        pose = {phase:'turning', started:now, from:pose.spread, to:next};
      }
    } else return false;
    return true;
  }

  function read(now: number) {
    const elapsed = 'started' in pose ? now - pose.started : 0;
    if (pose.phase === 'opening' && elapsed >= length.opening) pose = {phase:'read', spread:pose.spread};
    if (pose.phase === 'turning' && elapsed >= length.turning) pose = {phase:'read', spread:pose.to};
    if (pose.phase === 'closing' && elapsed >= length.closing) pose = {phase:'road', side:pose.side};

    let hinge = 0, zoom = 0, left = 0, right = 0, turn = 0, turningFrom = -1, spread = 0;
    switch (pose.phase) {
      case 'opening':
        spread = pose.spread;
        hinge = interval(elapsed, 0, 595);
        zoom = interval(elapsed, 820, 1435);
        left = interval(elapsed, 1435, 1624);
        right = interval(elapsed, 1630, 1820);
        break;
      case 'read':
        spread = pose.spread;
        hinge = zoom = left = right = 1;
        break;
      case 'turning': {
        hinge = zoom = 1;
        const progress = interval(elapsed, 0, 680);
        spread = progress < .5 ? pose.from : pose.to;
        turningFrom = progress < 1 ? Math.min(pose.from, pose.to) : -1;
        turn = pose.to > pose.from ? progress : 1 - progress;
        left = progress < 1 ? 1 : interval(elapsed, 680, 811);
        right = progress < 1 ? 1 : interval(elapsed, 785, 930);
        break;
      }
      case 'closing':
        spread = pose.spread;
        left = 1 - interval(elapsed, 0, 175);
        right = 1 - interval(elapsed, 0, 175);
        zoom = 1 - interval(elapsed, 200, 812);
        hinge = 1 - interval(elapsed, 841, 1460);
        break;
    }
    const busy = pose.phase !== 'road' && pose.phase !== 'read';
    return { phase:pose.phase, open:pose.phase === 'read' || pose.phase === 'turning',
      parked:pose.phase !== 'road', busy, hinge, zoom, left, right, turn, turningFrom, spread };
  }

  return {
    advance, read,
    side: () => pose.phase === 'road' ? pose.side : undefined,
    reset: (side: Side) => { pose = {phase:'road', side}; },
  };
}

// Momentum events belong to the gesture that started them. A pause, a real
// reversal or a pronounced new impulse after a weak tail starts a fresh gesture.
export function bookWheelGate() {
  let lastAt = -Infinity, acceptedAt = -Infinity, direction: Direction = 1;
  let lastMagnitude = 0, accumulated = 0, used = false;
  function consume(delta: number, now: number) {
    const sign: Direction = delta < 0 ? -1 : 1;
    const magnitude = Math.abs(delta);
    if (now - lastAt >= 145 || (sign !== direction && magnitude >= 9) ||
        (now - acceptedAt > 360 && lastMagnitude < 8 && magnitude >= 26 && magnitude > lastMagnitude * 3)) {
      used = false;
      accumulated = 0;
    }
    if (sign !== direction) accumulated = 0;
    lastAt = now;
    lastMagnitude = magnitude;
    direction = sign;
    accumulated += magnitude;
    if (used || accumulated < 30) return undefined;
    used = true;
    acceptedAt = now;
    return sign;
  }
  return { consume, hold: (now: number) => { used = true; lastAt = acceptedAt = now; } };
}
