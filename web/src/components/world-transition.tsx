'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import { worlds } from '@/content/portfolio';
import { hubStart } from '@/experience/cinematic';
import { markWorldArrival, recordHubEntry } from '@/experience/hub-navigation';
import styles from '@/experience/opening.module.css';
import { brandingEnabled } from './branding/brand';
import brandStyles from './branding/brand.module.css';

export function WorldTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const panelNode = panelRef.current;
    const labelNode = labelRef.current;
    if (!panelNode || !labelNode) return;

    const panel: HTMLDivElement = panelNode;
    const label: HTMLSpanElement = labelNode;

    let animation: Animation | null = null;
    let pending = false;
    let navigating = false;
    let timeout: number | undefined;

    function reset() {
      pending = false;
      navigating = false;
      window.clearTimeout(timeout);
      animation?.cancel();
      animation = null;
      panel.dataset.active = 'false';
    }

    function cancel(event: KeyboardEvent) {
      if (event.key === 'Escape' &&
          animation?.playState === 'running') reset();
    }

    function enter(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return;

      if (!(event.target instanceof Element)) return;

      const link = event.target.closest<HTMLAnchorElement>('a[href]');
      if (!link || link.hasAttribute('download') ||
          (link.target && link.target !== '_self')) return;

      // The first touch on a projected miniature previews it; its next tap or
      // the card's Enter link still uses the exact existing expansion.
      if (link.dataset.hubPreviewOnly === 'true') { event.preventDefault(); return; }
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin ||
          url.pathname === pathname) return;

      const world = worlds.find(
        item => url.pathname === '/' + item.slug
      );
      const aboutEntry = url.pathname === '/about' && link.hasAttribute('data-about-entry');
      if (!world && !aboutEntry) return;

      event.preventDefault();
      event.stopPropagation();
      if (pending) return;
      pending = true;

      const bounds = link.getBoundingClientRect();
      if (aboutEntry) window.dispatchEvent(new Event('portfolio:about-entry'));

      // Only overwrite a remembered hub position when the
      // visitor is actually leaving the visible spiral.
      if (pathname === '/' && world) {
        const region = document.querySelector<HTMLElement>(
          '[data-cinematic-state="ready"]'
        );
        if (region) {
          const position = Number(region.dataset.cinematicProgress);
          const rect = region.getBoundingClientRect();

          if (Number.isFinite(position) &&
              position >= hubStart && position <= 1 &&
              rect.top <= 1 &&
              rect.bottom >= window.innerHeight - 1) {
            recordHubEntry({
              progress: position,
              role: world.slug
            });
          }
        }
      }

      // A modal lives above ordinary page overlays.
      // Close it before expanding the selected world.
      document.querySelectorAll<HTMLDialogElement>(
        'dialog[data-site-menu][open]'
      ).forEach(dialog => dialog.close());

      const move = () => {
        if (!pending || navigating) return;
        navigating = true;
        window.clearTimeout(timeout);

        if (world) markWorldArrival(world.slug);

        try {
          router.push(
            url.pathname + url.search + url.hash,
            { scroll: true }
          );
          timeout = window.setTimeout(reset, 10000);
        } catch {
          reset();
          window.location.assign(url.href);
        }
      };

      if (!panel.animate ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        move();
        return;
      }

      const { x, y, width: w, height: h } = bounds;

      label.textContent = world?.name ?? 'About Me';
      panel.dataset.world = world?.slug ?? 'about';
      panel.dataset.active = 'true';

      try {
        const expansion = panel.animate([
          {
            clipPath:
              `polygon(${x - 10}px ${y + 5}px, ` +
              `${x + w + 15}px ${y - 11}px, ` +
              `${x + w + 5}px ${y + h + 10}px, ` +
              `${x - 15}px ${y + h}px)`,
            opacity: 1
          },
          {
            clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
            opacity: 1
          }
        ], {
          duration: 660,
          easing: 'cubic-bezier(.65,.04,.20,1)',
          fill: 'forwards'
        });

        animation = expansion;
        // A suspended animation must not leave the selected route behind the overlay.
        timeout = window.setTimeout(move, 1200);
        void expansion.finished.then(() => {
          if (animation === expansion) move();
        }, () => {});
      } catch {
        move();
      }
    }

    document.addEventListener('click', enter, true);
    panel.dataset.ready = 'true';
    window.addEventListener('pageshow', reset);
    window.addEventListener('popstate', reset);
    window.addEventListener('keydown', cancel);

    return () => {
      document.removeEventListener('click', enter, true);
      delete panel.dataset.ready;
      window.removeEventListener('pageshow', reset);
      window.removeEventListener('popstate', reset);
      window.removeEventListener('keydown', cancel);
      reset();
    };
  }, [pathname, router]);

  return (
    <div
      ref={panelRef}
      className={styles.transition}
      data-world-transition
      data-active="false"
      aria-hidden="true"
    >
      <span ref={labelRef} />
      {brandingEnabled && <i aria-hidden="true" className={brandStyles.transitionLeaf} data-brand-transition />}
    </div>
  );
}
