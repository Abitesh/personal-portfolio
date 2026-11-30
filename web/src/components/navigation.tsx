import Link from 'next/link';

export function Navigation() {
  return (
    <header className="site-header">
      <nav aria-label="Main navigation">
        <Link href="/" className="wordmark" aria-label="Home">序章 <span lang="en">/ INDEX</span></Link>
        <div className="nav-links">
          <Link href="/#worlds">Worlds</Link>
          <Link href="/about">About</Link>
          <Link href="/resume">Resume</Link>
        </div>
      </nav>
    </header>
  );
}
