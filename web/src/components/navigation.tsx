'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cancelHomepageNavigation, isOrdinaryLinkClick, navigateHomepage } from '@/experience/homepage-navigation';
import { chapterLinks } from './world-navigation';
import styles from './navigation-context.module.css';
import { BrandMark, brandingEnabled } from './branding/brand';
import brandStyles from './branding/brand.module.css';
import { useEffect, useRef, useState } from 'react';

const generalLinks = [
  { href: '/', label: 'Home' },
  { href: '/#worlds', label: 'Worlds' },
  { href: '/about', label: 'About' },
  { href: '/resume', label: 'Resume' },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const chapters = chapterLinks[pathname];
  const links = chapters ? [
    ...generalLinks.slice(0, 2),
    ...chapters.map(({ id, label }) => ({ href: `${pathname}#${id}`, label })),
    ...(pathname === '/about' ? [] : [{ href: '/about', label: 'About Me' }]),
  ] : generalLinks;
  const nav = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const chapterFrame = useRef(0);
  const toggle = useRef<HTMLButtonElement>(null);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  useEffect(() => {
    // Inspect the visible section rather than assuming every world has one palette.
    let frame = 0;
    function sample() {
      frame = 0;
      const bar = header.current;
      if (!bar) return;
      if (document.querySelector('[data-book-phase]')) { bar.dataset.tone = 'light'; return; }
      const x = Math.max(0, window.innerWidth - 20);
      const y = Math.min(window.innerHeight - 1, Math.max(24, bar.offsetHeight / 2));
      const underlying = document.elementsFromPoint(x, y).find(el => !el.closest('.site-header'));
      const tone = underlying?.closest<HTMLElement>('[data-nav-tone]')?.dataset.navTone;
      if (tone) { bar.dataset.tone = tone; return; }
      let element = underlying;
      while (element) {
        const style = getComputedStyle(element);
        const rgb = style.backgroundColor.match(/[\d.]+/g)?.map(Number);
        if (rgb && rgb.length >= 3 && (rgb[3] ?? 1) > .8) {
          bar.dataset.tone = (.2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]) > 152 ? 'dark' : 'light';
          return;
        }
        if (style.backgroundImage !== 'none') {
          const ink = style.color.match(/[\d.]+/g)?.map(Number);
          if (ink && ink.length >= 3) {
            bar.dataset.tone = (.2126 * ink[0] + .7152 * ink[1] + .0722 * ink[2]) < 135 ? 'dark' : 'light';
            return;
          }
        }
        element = element.parentElement ?? undefined;
      }
      bar.dataset.tone = 'light';
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(sample); }
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-nav-tone', 'data-book-phase', 'data-cinematic-state'] });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); cancelAnimationFrame(chapterFrame.current); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, [pathname]);

  useEffect(() => {
    const events = ['pointerdown', 'wheel', 'touchstart', 'keydown', 'popstate'] as const;
    for (const event of events) window.addEventListener(event, cancelHomepageNavigation, { passive: true });
    return () => { for (const event of events) window.removeEventListener(event, cancelHomepageNavigation); };
  }, []);

  function navigateChapter(href: string) {
    const url = new URL(href, window.location.href);
    const id = url.hash.slice(1);
    const fromBook = Boolean(document.querySelector('[data-book-phase]'));
    const oldURL = window.location.href;
    if (oldURL !== url.href) window.history.pushState(null, '', url.href);
    // Native same-page history plus a hash notification also covers the book gate.
    window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: url.href }));
    window.dispatchEvent(new CustomEvent('portfolio:chapter', { detail: id }));
    cancelAnimationFrame(chapterFrame.current);
    let attempts = 0;
    function land() {
      if (window.location.pathname !== url.pathname || window.location.hash !== url.hash) return;
      if (document.querySelector('[data-book-phase]') && attempts++ < 60) { chapterFrame.current = requestAnimationFrame(land); return; }
      const destination = document.getElementById(id);
      if (!destination) return;
      const editor = url.pathname === '/editor';
      const volleyball = url.pathname === '/volleyball';
      const direct = editor || volleyball || url.pathname === '/about' || fromBook || id === 'posters' || matchMedia('(prefers-reduced-motion: reduce)').matches;
      // The Studio is sticky within the Editor cover; its wrapper owns the true anchor.
      const landing = editor && id === 'motion-studio' ? destination.closest('[data-editor-cover]') ?? destination :
        volleyball && id === 'jersey' ? destination.closest('[data-volleyball-story]') ?? destination : destination;
      landing.scrollIntoView({ block: 'start', behavior: direct ? 'instant' : 'smooth' });
      if (id === 'posters') window.dispatchEvent(new CustomEvent('portfolio:chapter', { detail: id }));
      if (!destination.hasAttribute('tabindex')) destination.setAttribute('tabindex', '-1');
      destination.focus({ preventScroll: true });
    }
    if (url.pathname === '/editor' || url.pathname === '/volleyball') land();
    else chapterFrame.current = requestAnimationFrame(land);
  }

  useEffect(() => {
    if (!open) return;

    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) {
        setOpenPath(null);
      }
    }

    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpenPath(null);
      toggle.current?.focus({ preventScroll: true });
    }

    function historyChanged() {
      setOpenPath(null);
    }

    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    window.addEventListener('popstate', historyChanged);
    window.addEventListener('portfolio:about-entry', historyChanged);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('popstate', historyChanged);
      window.removeEventListener('portfolio:about-entry', historyChanged);
    };
  }, [open]);

  return (
    <header ref={header} className={`site-header ${styles.header}`} data-home={pathname === '/' ? 'true' : undefined}>
      <nav ref={nav} className={chapters ? styles.contextual : undefined} aria-label="Main navigation" onBlur={event => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
          setOpenPath(null);
        }
      }}>
        <button
          ref={toggle}
          type="button"
          className="menu-toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-controls="site-menu"
          aria-expanded={open}
          onClick={() => setOpenPath(value => value === pathname ? null : pathname)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
        <div id="site-menu" className="site-menu nav-links" hidden={!open}>
          {links.map(({ href, label }) => (
            <Link key={href} href={href} data-about-entry={label === 'About Me' || undefined} onClick={event => {
              if (isOrdinaryLinkClick(event)) {
                cancelAnimationFrame(chapterFrame.current);
                if (href === '/' || href === '/#worlds') {
                  event.preventDefault();
                  navigateHomepage(href === '/' ? 'home' : 'worlds', url => router.push(url, { scroll: false }));
                  toggle.current?.focus({ preventScroll: true });
                } else if (chapters && href.startsWith(`${pathname}#`)) {
                  event.preventDefault(); navigateChapter(href);
                } else cancelHomepageNavigation();
                setOpenPath(null);
              }
            }}>{label}</Link>
          ))}
        </div>
        {brandingEnabled && <Link href="/" aria-label="Abitesh home" className={brandStyles.navLogo} data-brand-nav data-brand-default={pathname === '/editor' ? 'white' : 'black'} onClick={event => {
          if (!isOrdinaryLinkClick(event)) return;
          event.preventDefault();
          cancelAnimationFrame(chapterFrame.current);
          navigateHomepage('home', url => router.push(url, { scroll: false }));
          setOpenPath(null);
        }}><BrandMark mark="clover" variant="contrast" placement="nav" /></Link>}
        <noscript>
          <div className="nav-links">
            {links.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          </div>
        </noscript>
      </nav>
    </header>
  );
}
