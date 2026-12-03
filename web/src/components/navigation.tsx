'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { worlds } from '@/content/portfolio';

export function Navigation() {
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  function show() {
    if (!menu.current || menu.current.open) return;
    menu.current.showModal();
    setOpen(true);
  }

  function close() {
    menu.current?.close();
  }

  return (
    <>
      <header className="site-header">
        <nav aria-label="Main navigation">
          <button
            type="button"
            className="menu-toggle"
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-controls="site-menu"
            aria-expanded={open}
            onClick={show}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
          <noscript>
            <div className="nav-links">
              <Link href="/">Home</Link>
              <Link href="/#worlds">Worlds</Link>
              <Link href="/about">About</Link>
              <Link href="/resume">Resume</Link>
            </div>
          </noscript>
        </nav>
      </header>

      <dialog
        id="site-menu"
        ref={menu}
        className="site-menu"
        data-site-menu
        aria-labelledby="site-menu-title"
        onClose={() => setOpen(false)}
        onClick={event => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className="site-menu-inner">
          <div className="site-menu-heading">
            <h2 id="site-menu-title">Menu</h2>
            <button
              type="button"
              aria-label="Close navigation"
              onClick={close}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>

          <nav aria-label="Portfolio navigation" onClick={event => {
            if (event.target instanceof Element &&
                event.target.closest('a')) close();
          }}>
            <Link href="/">Home</Link>
            <Link href="/#worlds">Worlds</Link>
            <div className="site-menu-worlds">
              {worlds.map(world => (
                <Link
                  href={'/' + world.slug}
                  key={world.slug}
                  prefetch={false}
                  className={'theme-' + world.slug}
                >
                  {world.name}
                  <span aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
            <Link href="/about">About</Link>
            <Link href="/resume">Resume</Link>
          </nav>
        </div>
      </dialog>
    </>
  );
}
