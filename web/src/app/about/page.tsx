import { profile } from '@/content/portfolio';
import Link from 'next/link';

export const metadata = { title: 'About' };
export default function About() {
  return <section className="editorial-section text-page"><p className="eyebrow">ABOUT / 自己紹介</p><h1 className="display">More than <em>one thing.</em></h1><p>I am {profile.name}, a Computer Science and Engineering student at NIT Rourkela. My interests span {profile.interests.toLowerCase()}, graphic design, video editing and volleyball.</p><h2>Education</h2><p>{profile.education}</p><h2>Beyond software</h2><p>Design Head at 3D Club and institute volleyball player (outside hitter, number 1).</p><Link className="button" href="/resume">View recruiter mode ↗</Link></section>;
}
