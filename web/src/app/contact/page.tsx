import { profile } from '@/content/portfolio';

export const metadata = { title: 'Contact' };
export default function Contact() {
  return <section className="editorial-section text-page"><p className="eyebrow">次の章 / CONTACT</p><h1 className="display">The next <em>chapter.</em></h1><p>Professional contact details are awaiting approval. In the meantime, explore my public GitHub profile.</p><a className="button" href={profile.github}>GitHub ↗</a></section>;
}
