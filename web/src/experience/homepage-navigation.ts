// Explicit homepage navigation is distinct from history/spiral restoration.
// The short-lived intent survives a client-side route change, not a reload.
export type HomepageDestination = 'home' | 'worlds';
export const homepageNavigationEvent = 'portfolio:homepage-navigation';
let pending: HomepageDestination | null = null;

export function homepageHref(destination: HomepageDestination) {
  return destination === 'home' ? '/' : '/#worlds';
}

export function matchesHomepageDestination(destination: HomepageDestination, location: Pick<Location, 'pathname' | 'hash' | 'search'>) {
  return location.pathname === '/' && (destination === 'worlds' ? location.hash === '#worlds' : !location.hash && !location.search);
}

export function isOrdinaryLinkClick(event: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'defaultPrevented'>) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function cancelHomepageNavigation() { pending = null; }

export function takeHomepageNavigation() {
  const destination = pending;
  pending = null;
  return destination && matchesHomepageDestination(destination, window.location) ? destination : null;
}

export function navigateHomepage(destination: HomepageDestination, push: (href: string) => void) {
  const href = homepageHref(destination);
  pending = destination;
  if (window.location.pathname !== '/') {
    push(href);
    return;
  }
  // Keep the old entry (including its hub state) for browser Back. Next's native
  // history integration preserves its own routing metadata for the new entry.
  if (window.location.pathname + window.location.search + window.location.hash !== href ||
      (destination === 'home' && (window.scrollY > 1 || history.state?.day3Hub))) {
    history.pushState(null, '', href);
  }
  window.dispatchEvent(new Event(homepageNavigationEvent));
}

// Absolute position deliberately ignores document-wide scroll-padding: the
// Worlds index already has editorial top padding and must clear the cinematic.
export function landHomepageDestination(destination: HomepageDestination) {
  if (!matchesHomepageDestination(destination, window.location)) return false;
  const index = destination === 'worlds' ? document.getElementById('worlds') : null;
  if (destination === 'worlds' && !index) return false;
  const top = index ? window.scrollY + index.getBoundingClientRect().top : 0;
  if (Math.abs(window.scrollY - top) > .5) window.scrollTo({ top, behavior: 'instant' });
  return true;
}
