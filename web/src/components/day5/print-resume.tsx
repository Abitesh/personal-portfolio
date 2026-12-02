'use client';

export function PrintResume() {
  return <button type="button" className="button secondary" onClick={() => window.print()}>Print resume</button>;
}
