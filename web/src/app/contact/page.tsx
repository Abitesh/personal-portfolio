import Link from 'next/link';
import { personal } from '@/content/day5';
import styles from '@/components/day5/shared.module.css';
import { BrandMark } from '@/components/branding/brand';

export const metadata = { title: 'Contact' };
export default function Contact() {
  const { contact } = personal;
  return (
    <section className={styles.contact}>
      <div><p className="eyebrow"><span lang="ja">次の章</span> / Contact</p>
        <h1 className="display">The next <em>chapter.</em></h1>
        <BrandMark mark="signature" variant="primary" placement="contact" />
      </div>
      <div>
        <h2>Find me here.</h2>
        <ul>
          {contact.email && <li><a href={`mailto:${contact.email}`}>Email <span>{contact.email} ↗</span></a></li>}
          <li><a href={contact.github}>GitHub <span>Abitesh ↗</span></a></li>
          {contact.linkedin && <li><a href={contact.linkedin}>LinkedIn <span>↗</span></a></li>}
          {contact.creative?.map(link => <li key={link.href}><a href={link.href}>{link.label} <span>↗</span></a></li>)}
          <li><Link href="/resume">Resume <span>↗</span></Link></li>
          <li><Link href="/#worlds">Explore the worlds <span>↗</span></Link></li>
        </ul>
      </div>
    </section>
  );
}
