// Replace only with owner-approved, optimized runtime derivatives. No roster,
// official anime artwork, personal photographs or measurements are inferred.
export type VisualAsset = { src: string; alt: string; position?: string; fit?: 'cover' | 'contain'; scale?: number };
export type CourtFilm = { sources: readonly { src: string; type: 'video/mp4' | 'video/webm' }[]; poster?: VisualAsset; captions?: { src: string; language: string; label: string }; volume?: number; fit?: 'cover' | 'contain' };
export type Team = 'A' | 'B';
export type Zone = 1 | 2 | 3 | 4 | 5 | 6;
export type PlayerId = `${Team}${Zone}`;
export type Player = {
  id: PlayerId; team: Team; zone: Zone; role?: string; name?: string; japaneseName?: string;
  image?: VisualAsset; description?: string; stats?: { max: number; axes: readonly { label: string; value: number }[] };
  palette: { court: string; profile: string; accent: string; ink: string; marker: string; markerInk: string };
  approved: boolean;
};
const palettes = {
  A: { court: '#223953', profile: '#14283e', accent: '#ffc278', ink: '#fff5e6', marker: '#fff4df', markerInk: '#14283e' },
  B: { court: '#4a3031', profile: '#331f2a', accent: '#ffb5a0', ink: '#fff4df', marker: '#fff4df', markerInk: '#331f2a' },
};
const zones = [1, 2, 3, 4, 5, 6] as const;
export const players: readonly Player[] = (['A', 'B'] as const).flatMap(team => zones.map(zone => ({
  id: `${team}${zone}` as PlayerId, team, zone, palette: palettes[team], approved: false,
})));
export const ballAssets: Record<Team, { label: string; image?: VisualAsset }> = {
  A: { label: 'Mikasa V200W' }, B: { label: 'Molten 500-series' },
};
export const courtAssets: { intro?: CourtFilm; still?: VisualAsset; overhead?: VisualAsset; courtFrame?: { ratio: number; left: number; top: number; width: number; height: number }; introCharacter?: VisualAsset } = {};
export const posterAssets: { background?: VisualAsset; secondary?: VisualAsset; main?: VisualAsset; foreground?: VisualAsset; supportingText: string } = {
  supportingText: 'Outside hitter / Former setter',
};
export const jerseyAssets: { left?: VisualAsset; right?: VisualAsset; spike?: VisualAsset; background?: VisualAsset; number: string; leftText: string; rightText: string } = {
  number: '1', leftText: 'THE APPROACH', rightText: 'THE ATTACK',
};
export type JourneyPhoto = { id: string; label: string; image?: VisualAsset; x: number; y: number; w: number; h: number; speed: number; layer: number; entryX: number; entryY: number; exitX: number; exitY: number; scale: number; start?: number; end?: number };
export type Rally = { id: string; title: string; note: string; photos: readonly JourneyPhoto[] };
const photo = (id: string, label: string, x: number, y: number, w: number, h: number, speed: number, layer = 1): JourneyPhoto => ({ id, label, x, y, w, h, speed, layer, entryX: 8 + speed * 10, entryY: speed * 4, exitX: -12 - speed * 10, exitY: -speed * 5, scale: .96 });
export const rally: readonly Rally[] = [
  { id: 'serve', title: 'SERVE', note: 'The first contact sets the rhythm.', photos: [photo('serve-main','Serve / action photograph',49,13,38,69,.3),photo('serve-detail','Toss / detail',87,56,11,30,.7,2)] },
  { id: 'receive', title: 'RECEIVE', note: 'Read the flight. Control the first pass.', photos: [photo('receive-main','Receive / action photograph',8,11,37,75,.24),photo('receive-detail','Platform / detail',48,17,23,28,.75,2)] },
  { id: 'set', title: 'SET', note: 'The moment between decision and release.', photos: [photo('set-main','Set / action photograph',22,15,49,53,.42),photo('set-detail','Hands / detail',76,13,18,29,.8,2)] },
  { id: 'attack', title: 'ATTACK', note: 'Approach, timing and the contact above the net.', photos: [photo('attack-main','Attack / action photograph',48,12,40,70,.36),photo('attack-detail','Approach / detail',8,18,18,30,.68,2)] },
  { id: 'block', title: 'BLOCK', note: 'Read the hitter and close the space.', photos: [photo('block-main','Block / action photograph',9,10,35,74,.33),photo('block-detail','Net / detail',48,19,25,32,.72,2)] },
  { id: 'dig', title: 'DIG', note: 'Keep the rally alive.', photos: [photo('dig-main','Dig / action photograph',21,16,53,53,.38),photo('dig-detail','Floor defence / detail',79,15,17,29,.66,2)] },
];
export const archivePhotos: readonly JourneyPhoto[] = [
  {...photo('archive-01','Training / photograph',5,12,22,33,.45),start:0,end:.48},
  {...photo('archive-02','Attack / photograph',57,12,36,37,.74),start:.06,end:.68},
  {...photo('archive-03','Jersey / portrait',19,38,20,48,.28,2),start:.19,end:.87},
  {...photo('archive-04','Team / photograph',48,55,24,29,.62,3),start:.38,end:1},
];
export const journeyContent: { title: string; point: string; metrics: readonly { label: string; value?: string }[]; finalHeading: string; finalStatement: string; finalImage?: VisualAsset; finalFilm?: CourtFilm } = {
  title: 'ANATOMY OF MY GAME', point: 'POINT', metrics: [{ label: 'Approach' }, { label: 'Take-off' }, { label: 'Contact' }, { label: 'Landing' }],
  finalHeading: 'RISE ABOVE', finalStatement: 'Every rally is another chance to improve.',
};
