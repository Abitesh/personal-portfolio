'use client';
import { useState, type FormEvent } from 'react';
import { editorContact } from '@/content/editor-journey';
import { inquiryURL } from './journey-motion';
import styles from './editing-journey.module.css';
import { BrandMark } from '@/components/branding/brand';

export function EditorContact() {
  const [notice, setNotice] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    if (!editorContact.email) { setNotice('Contact details are pending approval. No inquiry has been sent.'); return; }
    window.location.href = inquiryURL(editorContact.email, email);
    setNotice('Your email app can open the draft. Send it there when ready.');
  }
  return <section id="editor-contact" className={styles.contact} data-nav-tone="light" aria-labelledby="editor-contact-title">
    <div className={styles.tech} aria-hidden="true"><svg viewBox="0 0 1000 500" preserveAspectRatio="none"><path d="M0 440 C200 440 230 120 390 120 S650 390 770 220 S900 60 1000 60"/><path d="M0 310 H160 V200 H340 V350 H590 V150 H800 V280 H1000" strokeDasharray="6 10"/>{[160,340,590,800].map((x,i)=><rect key={x} x={x-5} y={[200,350,150,280][i]-5} width="10" height="10" transform={`rotate(45 ${x} ${[200,350,150,280][i]})`}/>)}</svg></div>
    <div className={styles.contactPanel}>
      <p className="eyebrow">Available for projects</p><h2 id="editor-contact-title">Want an edit?</h2><p className={styles.contactSub}>Let&apos;s make the cut.</p>
      <p>Have something in mind? Let&apos;s turn your idea into a story.</p>
      <form onSubmit={submit}><label htmlFor="editor-email">Your email address</label><div className={styles.contactForm}><input id="editor-email" type="email" name="email" required autoComplete="email" placeholder="you@example.com"/><button type="submit">Get Started</button></div></form>
      <p role="status">{notice || (!editorContact.email ? 'Recipient pending approval. No message will be sent.' : 'Opens a draft in your email app.')}</p>
      <div className={styles.contactLinks}>{editorContact.email ? <a href={`mailto:${editorContact.email}`}>Email</a> : <span>Email · pending</span>}{editorContact.phone ? <a href={`tel:${editorContact.phone}`}>Phone</a> : <span>Phone · pending</span>}</div>
      <BrandMark mark="signature" variant="white" placement="editor" />
    </div>
  </section>;
}
