// Replace only with owner-approved, optimized runtime derivatives. No roster,
// official anime artwork, personal photographs or measurements are inferred.
export type VisualAsset = { src: string; alt: string; position?: string; fit?: 'cover' | 'contain'; scale?: number };
export type CourtFilm = { sources: readonly { src: string; type: 'video/mp4' | 'video/webm' }[]; poster?: VisualAsset; captions?: { src: string; language: string; label: string }; volume?: number; label?: string; fit?: 'cover' | 'contain' };
export type Team = 'A' | 'B';
export type Zone = 1 | 2 | 3 | 4 | 5 | 6;
export type PlayerId = `${Team}${Zone}`;
export type Player = {
  id: PlayerId; team: Team; zone: Zone; role?: string; name?: string; japaneseName?: string;
  image?: VisualAsset; description?: string; stats?: { max: number; axes: readonly { label: string; value: number }[] };
  jersey: { dominant: string; secondary: string };
  introduction?: CourtFilm;
  palette: { court: string; profile: string; accent: string; ink: string; courtInk: string; marker: string; markerInk: string };
  approved: boolean;
};
// Original review colours, not official team or character colours. Replace each
// tuple from the approved jersey reference; the backgrounds derive from it.
const jerseys = [
  ['#14283e','#e3a15b'], ['#eee8dc','#85b5c7'], ['#34445e','#b6c5d4'],
  ['#713d3b','#e4b38b'], ['#e8d8b6','#526e65'], ['#283f36','#c5d9b8'],
  ['#331f2a','#d29b91'], ['#f1ede6','#6ba6a5'], ['#35446a','#c6cde7'],
  ['#f0d6a0','#784335'], ['#3d4d56','#b8d1dd'], ['#d7c4da','#62456b'],
] as const;
export function jerseyInk(hex: string) {
  const components = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255);
  const linear = components.map(n => n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4);
  const luminance = .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
  return luminance >= .20 ? '#111111' : luminance > .179 ? '#000000' : '#ffffff';
}
export function jerseyPalette(dominant: string, secondary: string): Player['palette'] {
  const ink = jerseyInk(dominant);
  return { profile: dominant, court: secondary, ink, courtInk: jerseyInk(secondary), accent: ink, marker: '#fff4df', markerInk: '#14283e' };
}
// Owner-supplied metadata goes here by stable court ID. The identity and
// jersey-derived backgrounds cannot be overwritten by unrelated media fields.
type RosterDetails = Partial<Omit<Player,'id'|'team'|'zone'|'jersey'|'palette'>> & { paletteOverrides?: Partial<Pick<Player['palette'],'accent'|'ink'|'courtInk'|'marker'|'markerInk'>> };
const rosterDetails: Partial<Record<PlayerId,RosterDetails>> = {};
const zones = [1, 2, 3, 4, 5, 6] as const;
export const players: readonly Player[] = (['A', 'B'] as const).flatMap((team,t) => zones.map((zone,i) => {
  const [dominant,secondary] = jerseys[t*6+i];
  const id:PlayerId=`${team}${zone}`;
  const {paletteOverrides,...details}=rosterDetails[id]??{};
  return { id, team, zone, jersey:{dominant,secondary}, palette:{...jerseyPalette(dominant,secondary),...paletteOverrides}, approved:false,...details };
}));
export const ballAssets: Record<Team, { label: string; image?: VisualAsset }> = {
  A: { label: 'Mikasa V200W' }, B: { label: 'Molten 500-series' },
};
export const openingCourtFilm: CourtFilm | undefined = undefined;
export const courtAssets: { still?: VisualAsset; overhead?: VisualAsset; courtFrame?: { ratio: number; left: number; top: number; width: number; height: number } } = {};
export const posterAssets: { background?: VisualAsset; secondary?: VisualAsset; main?: VisualAsset; foreground?: VisualAsset; supportingText: string } = {
  supportingText: 'Outside hitter / Former setter',
};
export const jerseyAssets: { left?: VisualAsset; right?: VisualAsset; spike?: VisualAsset; background?: VisualAsset; number: string; leftText: string; rightText: string } = {
  number: '1', leftText: 'THE APPROACH', rightText: 'THE ATTACK',
};
export type JourneyPhoto = { id: string; label: string; image?: VisualAsset; x: number; y: number; w: number; h: number; speed: number; layer: number; entryX: number; entryY: number; exitX: number; exitY: number; scale: number; start?: number; end?: number };
export type Rally = { reveal: 'pop' | 'horizontal' | 'character-rise'; id: string; title: string; note: string; photos: readonly JourneyPhoto[] };
const photo = (id: string, label: string, x: number, y: number, w: number, h: number, speed: number, layer = 1): JourneyPhoto => ({ id, label, x, y, w, h, speed, layer, entryX: 8 + speed * 10, entryY: speed * 4, exitX: -12 - speed * 10, exitY: -speed * 5, scale: .96 });
export const rally: readonly Rally[] = [
  { id: 'serve', reveal: 'pop', title: 'SERVE', note: 'The first contact sets the rhythm.', photos: [photo('serve-main','Serve / action photograph',49,13,38,69,.3),photo('serve-detail','Toss / detail',87,56,11,30,.7,2)] },
  { id: 'receive', reveal: 'horizontal', title: 'RECEIVE', note: 'Read the flight. Control the first pass.', photos: [photo('receive-main','Receive / action photograph',8,11,37,75,.24),photo('receive-detail','Platform / detail',48,17,23,28,.75,2)] },
  { id: 'set', reveal: 'pop', title: 'SET', note: 'The moment between decision and release.', photos: [photo('set-main','Set / action photograph',22,15,49,53,.42),photo('set-detail','Hands / detail',76,13,18,29,.8,2)] },
  { id: 'attack', reveal: 'horizontal', title: 'ATTACK', note: 'Approach, timing and the contact above the net.', photos: [photo('attack-main','Attack / action photograph',48,12,40,70,.36),photo('attack-detail','Approach / detail',8,18,18,30,.68,2)] },
  { id: 'block', reveal: 'pop', title: 'BLOCK', note: 'Read the hitter and close the space.', photos: [photo('block-main','Block / action photograph',9,10,35,74,.33),photo('block-detail','Net / detail',48,19,25,32,.72,2)] },
  { id: 'dig', reveal: 'character-rise', title: 'DIG', note: 'Keep the rally alive.', photos: [photo('dig-main','Dig / action photograph',21,16,53,53,.38),photo('dig-detail','Floor defence / detail',79,15,17,29,.66,2)] },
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
