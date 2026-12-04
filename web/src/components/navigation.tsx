'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const links = [
  { href: '/', label: 'Home' },
  { href: '/#worlds', label: 'Worlds' },
  { href: '/about', label: 'About' },
  { href: '/resume', label: 'Resume' },
];

export function Navigation() {
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus({ preventScroll: true });
    }

    function historyChanged() {
      setOpen(false);
    }

    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    window.addEventListener('popstate', historyChanged);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('popstate', historyChanged);
    };
  }, [open]);

  return (
    <header className="site-header">
      <nav ref={nav} aria-label="Main navigation" onBlur={event => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}>
        <button
          ref={toggle}
          type="button"
          className="menu-toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-controls="site-menu"
          aria-expanded={open}
          onClick={() => setOpen(value => !value)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
        <div id="site-menu" className="site-menu nav-links" hidden={!open}>
          {links.map(({ href, label }) => (
            <Link key={href} href={href} onClick={event => {
              if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                setOpen(false);
              }
            }}>{label}</Link>
          ))}
        </div>
        <noscript>
          <div className="nav-links">
            {links.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          </div>
        </noscript>
      </nav>
    </header>
  );
}
