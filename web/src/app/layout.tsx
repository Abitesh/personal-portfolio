import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Navigation } from '@/components/navigation';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-900.css';
import '@fontsource-variable/bodoni-moda/standard.css';
import '@fontsource-variable/bodoni-moda/standard-italic.css';
import '@fontsource-variable/manrope';
import '@fontsource/noto-sans-jp/400.css';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Abitesh — The World Within', template: '%s | Abitesh' },
  description: 'Abitesh Pabbulate — Computer Science student, developer, designer, editor and volleyball player.',
  robots: { index: false, follow: false }, // Review build: remove only after release approval.
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <Navigation />
        <main id="main">{children}</main>
        <footer className="site-footer"><span>次の章 / The next chapter</span><Link href="/contact">Contact ↗</Link><Link href="/resume">Recruiter mode ↗</Link></footer>
      </body>
    </html>
  );
}
