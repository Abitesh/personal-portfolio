import type { Metadata } from 'next';
import Link from 'next/link';
import { Barlow_Condensed, Bodoni_Moda, Manrope, Noto_Sans_JP } from 'next/font/google';
import type { ReactNode } from 'react';
import { Navigation } from '@/components/navigation';
import './globals.css';

const display = Barlow_Condensed({ subsets: ['latin'], weight: ['700', '900'], variable: '--font-display', display: 'swap' });
const editorial = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--font-editorial', display: 'swap' });
const body = Manrope({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const japanese = Noto_Sans_JP({ weight: '400', preload: false, variable: '--font-japanese', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Abitesh — The World Within', template: '%s | Abitesh' },
  description: 'Abitesh Pabbulate — Computer Science student, developer, designer, editor and volleyball player.',
  robots: { index: false, follow: false }, // Review build: remove only after release approval.
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${editorial.variable} ${body.variable} ${japanese.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <Navigation />
        <main id="main">{children}</main>
        <footer className="site-footer"><span>次の章 / The next chapter</span><Link href="/contact">Contact ↗</Link><Link href="/resume">Recruiter mode ↗</Link></footer>
      </body>
    </html>
  );
}
