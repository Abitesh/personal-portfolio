import { profile } from './portfolio';

type FilmSource = { src: string; type: 'video/mp4' | 'video/webm' };

export type LocalFilm = {
  sources: readonly [FilmSource, ...FilmSource[]];
  poster: string;
  captions?: { src: string; label: string; language: string };
  transcript?: string;
};
export type ApprovedFilm = LocalFilm | { external: string };

type VideoProject = {
  id: string;
  title: string;
  category: 'Cinematic edit' | 'Motion graphics' | 'Short form' | 'Experiment' | 'Promotional edit' | 'Other';
  context: string;
  objective: string;
  role: string;
  software: readonly string[];
  footage?: string;
  approach: string;
  style?: string;
  motion?: string;
  before?: ApprovedFilm;
  film: ApprovedFilm;
  outcome?: string;
  rights: string;
};

export const editing: {
  software: readonly string[];
  reel?: ApprovedFilm;
  projects: readonly VideoProject[];
} = {
  software: ['Adobe After Effects', 'Adobe Premiere Pro'],
  projects: [],
};

export const editSteps = [
  { title: 'Gather', description: 'Select the useful moments and organize the material around the idea.', clip: 'Source selects' },
  { title: 'Cut', description: 'Find a rhythm by testing what to reveal, when to hold, and where to cut.', clip: 'Assembly' },
  { title: 'Animate', description: 'Use motion to guide attention and reinforce the pacing of the cut.', clip: 'Motion pass' },
  { title: 'Finish', description: 'Review colour, sound and delivery settings against the intended screen.', clip: 'Finish pass' },
] as const;

export const court = {
  width: 9, length: 18, attack: 3, line: .05,
  netHeight: 2.43, netWidth: 9.5, netDepth: 1,
  postOffset: .65, ballRadius: .105,
  rules: 'https://www.fivb.com/volleyball/the-game/official-volleyball-rules/',
} as const;

export const positions = {
  outside: { label: 'Outside Hitter', short: 'OH', reference: 'Bokuto / Iwaizumi', detail: 'The left-side attacker helps carry serve receive, transitions into the approach and blocks against the opposing right-side attack.' },
  middle: { label: 'Middle Blocker', short: 'MB', reference: 'Suna / Kuroo', detail: 'Reads the setter and closes blocks across the net. On attack the middle works with the setter on quick tempos.' },
  setter: { label: 'Setter', short: 'S', reference: 'Oikawa', detail: 'Usually takes the second contact and distributes to available attackers. A back-row setter still follows back-row attack and blocking restrictions.' },
  opposite: { label: 'Opposite Hitter', short: 'OPP', reference: 'Ushijima', detail: 'Attacks from the right side and often blocks the opponent’s outside hitter. In the rotation the opposite is across from the setter.' },
  libero: { label: 'Libero', short: 'L', reference: 'Nishinoya', detail: 'A defensive specialist who replaces a back-row player for serve receive and floor defence. Under FIVB indoor rules the libero cannot block or complete an attack above the top of the net.' },
} as const;
export type Role = keyof typeof positions;

const lineup = [
  { zone: 4, role: 'outside' }, { zone: 3, role: 'middle' }, { zone: 2, role: 'opposite' },
  { zone: 5, role: 'setter' }, { zone: 6, role: 'middle' }, { zone: 1, role: 'outside' },
] as const satisfies readonly { zone: number; role: Role }[];

export function courtLineup(withLibero: boolean): { zone: number; role: Role }[] {
  return lineup.map(({ zone, role }) => ({ zone, role: withLibero && zone === 6 ? 'libero' : role }));
}

export type PortfolioImage = { src: string; width: number; height: number; alt: string };

type GalleryBase = { id: string; title: string; caption: string };
export type GalleryEntry = GalleryBase & (
  { image: PortfolioImage } | { film: ApprovedFilm } | { study: 'court' | 'attack' }
);

export const sportsStudies: readonly GalleryEntry[] = [
  { id: 'floor', title: 'The playing surface', caption: 'Illustrative court plan showing both halves and the attack lines.', study: 'court' },
  { id: 'pin', title: 'Approach to the pin', caption: 'Illustrative left-side approach pattern for the Outside Hitter.', study: 'attack' },
];

export const volleyball: {
  highlights: readonly GalleryEntry[];
  achievements: readonly { name: string; context: string; source?: string }[];
  journey: readonly { title: string; description: string }[];
} = {
  highlights: [],
  achievements: [],
  journey: [
    { title: 'Setter', description: 'Previous experience distributing the second ball.' },
    { title: 'Outside Hitter · No. 1', description: 'Current primary role in the portfolio.' },
  ],
};

export const personal: {
  milestones: readonly { when: string; title: string; description: string }[];
  photographs: readonly GalleryEntry[];
  resumePdf?: string;
  contact: { github: string; email?: string; linkedin?: string; creative?: readonly { label: string; href: string }[] };
} = {
  milestones: [
    { when: 'University', title: 'Computer science & engineering', description: 'B.Tech at NIT Rourkela, expected graduation 2028.' },
    { when: '2025–2027', title: 'Creative leadership', description: 'Design Head at the 3D Club.' },
    { when: 'Volleyball', title: 'Setter to Outside Hitter', description: 'Past setter experience informs a current Outside Hitter identity, number 1.' },
  ],
  photographs: [],
  contact: { github: profile.github },
};
