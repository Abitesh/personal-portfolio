import { editing, personal, type ApprovedFilm, type LocalFilm } from './day5';

export type EditComposition = {
  id: string; title: string; description: string; photoHeading: string;
  photograph?: { src: string; alt: string; position: string; scale?: number };
  photoAlt: string; photoPosition: string;
  preview: LocalFilm; full: ApprovedFilm; aspectRatio: string;
  left: string; right: string; leftInk: string; rightInk: string; accent: string;
  placeholder: boolean;
  project?: (typeof editing.projects)[number];
};
const seeds = [
  ['first-cut', 'The First Cut', 'AUTHENTIC.', 'A placeholder for the opening edit and its creative context.', '#e5d9f3', '#302044', '#a991e6'],
  ['in-motion', 'In Motion', 'EXPRESSIVE.', 'A placeholder for a motion-led edit and its visual approach.', '#f1d7dc', '#43263f', '#e6a8bb'],
  ['beyond-frame', 'Beyond the Frame', 'CURIOUS.', 'A placeholder for a composition exploring framing and perspective.', '#d6e2ee', '#20344e', '#9fcae9'],
  ['different-rhythm', 'A Different Rhythm', 'INSTINCTIVE.', 'A placeholder for a pacing-led edit and its editorial decisions.', '#e8dfc9', '#3d3047', '#dbbd81'],
  ['final-frame', 'The Final Frame', 'EVOLVING.', 'A placeholder for the closing edit and its final treatment.', '#ded4ed', '#392657', '#bda5ef'],
] as const;
export const editorEdits: readonly EditComposition[] = seeds.map(([id, title, photoHeading, description, left, right, accent], i) => {
  const project = editing.projects[i];
  const base = `/editor-demo/${id}`;
  return {
    id: project?.id ?? id, title: project?.title ?? title, description: project?.context ?? description, photoHeading,
    photoAlt: `Photograph ${String(i + 1).padStart(2, '0')} — awaiting approved portrait`, photoPosition: '50% 50%',
    preview: { sources: [{ src: `${base}-preview.mp4`, type: 'video/mp4' }], poster: `${base}.jpg` },
    full: project?.film ?? (i === 0 ? editing.reel : undefined) ?? { sources: [{ src: `${base}-full.mp4`, type: 'video/mp4' }], poster: `${base}.jpg` },
    aspectRatio: '16 / 9', left, right, leftInk: '#271d38', rightInk: '#fff9ff', accent, placeholder: true, project,
  };
});
// Only owner-approved details belong here. No recipient or phone is fabricated.
export const editorContact: { email?: string; phone?: string } = { email: personal.contact.email };
