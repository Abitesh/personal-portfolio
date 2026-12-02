import { worlds, type World } from '@/content/portfolio';
import { hubStart } from './cinematic';

export const returnKey = 'day3:last-hub-entry';
const arrivalKey = 'day3:world-arrival';
export type HubEntry = { progress: number; role: World['slug'] };

export function readEntry(value: unknown): HubEntry | null {
  if (!value || typeof value !== 'object') return null;
  const { progress, role } = value as Partial<HubEntry>;
  if (typeof progress !== 'number' || !Number.isFinite(progress) || progress < hubStart || progress > 1 ||
      !role || !worlds.some(world => world.slug === role)) return null;
  return { progress, role };
}

export function readSessionEntry() {
  try {
    return readEntry(JSON.parse(sessionStorage.getItem(returnKey) ?? 'null'));
  } catch {
    return null;
  }
}

export function recordHubEntry(entry: HubEntry) {
  history.replaceState({ ...history.state, day3Hub: entry }, '');
  try { sessionStorage.setItem(returnKey, JSON.stringify(entry)); } catch { /* Optional explicit return. */ }
}

export function markWorldArrival(role: World['slug']) {
  try { sessionStorage.setItem(arrivalKey, role); } catch { /* Optional focus handoff. */ }
}

export function consumeWorldArrival(role: World['slug']) {
  try {
    const value = sessionStorage.getItem(arrivalKey);
    if (value !== role) return false;
    sessionStorage.removeItem(arrivalKey);
    return true;
  } catch {
    return false;
  }
}
