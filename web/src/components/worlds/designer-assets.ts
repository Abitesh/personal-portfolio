/** Explicit private runtime identifiers; no filesystem paths reach the browser. */
export type DesignerAsset = { src: string; width: number; height: number };
export type DesignerAssets = Readonly<Record<string, DesignerAsset | undefined>>;

// Sampled from the supplied poster previews, then restrained for white metadata
// contrast. The existing arrival and travel controllers consume the same fields.
export const posterArtwork = [
  { id: 'poster-01.webp', sourceWidth: 2245, sourceHeight: 3179, edge: '#415963', title: 'Earned. Not Given.', description: 'An athletic editorial composition about effort and preparation.', background: '#244552', accent: '#427385', ink: '#ffffff' },
  { id: 'poster-02.webp', sourceWidth: 2244, sourceHeight: 2044, edge: '#536c80', title: 'Go Slow', description: 'A mountain portrait with a quiet blue editorial composition.', background: '#416b85', accent: '#50798f', ink: '#ffffff' },
  { id: 'poster-03.webp', sourceWidth: 2208, sourceHeight: 2942, edge: '#263546', title: 'Hachiman', description: 'Anime-inspired graphic design featuring Hachiman from Oregairu.', background: '#202c3b', accent: '#41566e', ink: '#ffffff' },
  { id: 'poster-04.webp', sourceWidth: 2245, sourceHeight: 3179, edge: '#302d2a', title: 'Dream Bigger', description: 'A typographic personal portrait exploring ambition.', background: '#332921', accent: '#9a5229', ink: '#ffffff' },
  { id: 'poster-05.webp', sourceWidth: 2245, sourceHeight: 3179, edge: '#44563b', title: 'Lost in Thought', description: 'A waterfall portrait exploring stillness and uncertainty.', background: '#283e31', accent: '#57714a', ink: '#ffffff' },
] as const;

export const apparelArtwork = [
  { id: 'apparel-01.webp', title: 'Luzer — deer / skull' },
  { id: 'apparel-02.webp', title: 'Icarus' },
  { id: 'apparel-03.webp', title: 'Fearless — tiger' },
  { id: 'apparel-04.webp', title: 'Discipline' },
  { id: 'apparel-05.webp', title: 'Luzer — skull' },
  { id: 'apparel-06.webp', title: 'Japanese wave' },
  { id: 'apparel-07.webp', title: 'Owl' },
  { id: 'apparel-08.webp', title: 'Japanese koi' },
  { id: 'apparel-09.webp', title: 'Bear' },
] as const;

export const processArtwork = [
  { id: 'dream-before', asset: 'process-before.webp', title: 'Dream Bigger — Before', caption: 'The unfinished composition: DREAM typography, paper textures, palette, drafts and notes.' },
  { id: 'dream-after', asset: 'process-after.webp', title: 'Dream Bigger — After', caption: 'The developed composition adds the monochrome portrait and BIGGER typography.' },
] as const;
