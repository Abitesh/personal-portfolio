import { projects } from './portfolio';

type CaseStudy = {
  id: string;
  project: (typeof projects)[number];
  question: string;
  architecture: readonly { name: string; description: string }[];
  decision: string;
  challenge: string;
  evidence: string;
  status: string;
};

export const caseStudies = [
  {
    id: 'sneak-peek', project: projects[0],
    question: 'How can a desktop assistant bring the right context into an answer as a conversation unfolds?',
    architecture: [
      { name: 'Capture', description: 'The Electron client brings the conversation and supported transcript or screen context into a request.' },
      { name: 'Plan', description: 'The Intelligence Engine interprets the request and decides which context to consult.' },
      { name: 'Retrieve', description: 'Authorized project and document sources feed the retrieval pipeline and evidence selection.' },
      { name: 'Respond', description: 'A model router selects the provider and the generation controller streams the answer to the client.' },
    ],
    decision: 'The documented Intelligence Engine separates context planning, retrieval and generation.',
    challenge: 'Keeping source boundaries and provenance clear when a request draws from multiple channels.',
    evidence: 'The public README documents the context pipeline. An approved walkthrough and portfolio test run are pending.',
    status: 'Ongoing development',
  },
  {
    id: 'linkship', project: projects[1],
    question: 'How can link resolution stay quick while click analytics are collected?',
    architecture: [
      { name: 'Resolve', description: 'Django checks Redis for a short link with PostgreSQL as the documented store.' },
      { name: 'Redirect', description: 'The request returns an HTTP redirect while analytics are queued.' },
      { name: 'Enrich', description: 'A Celery worker processes and stores click information separately.' },
    ],
    decision: 'The redirect path is separated from background analytics.',
    challenge: 'Maintaining a short redirect path while collecting enough context for analytics.',
    evidence: 'The README documents Django and DRF tests and the request lifecycle. A fresh portfolio run and captures are pending.',
    status: 'Public repository',
  },
  {
    id: 'geospatial-dispatch', project: projects[2],
    question: 'How can dispatch decisions and live trip positions use the same spatial data?',
    architecture: [
      { name: 'Assign', description: 'Spring Boot and PostGIS support spatial assignment in the documented dispatch flow.' },
      { name: 'Route', description: 'OSRM provides routing data for the journey.' },
      { name: 'Track', description: 'WebSocket updates send the active trip position to the passenger interface.' },
    ],
    decision: 'Spatial operations live in PostGIS and live updates use a separate WebSocket channel.',
    challenge: 'Keeping stored agent positions and passenger-facing trip updates aligned.',
    evidence: 'The README documents local setup and the WebSocket sequence. Portfolio test results and captures are pending.',
    status: 'Institute project',
  },
] as const satisfies readonly CaseStudy[];

export type DesignMedia = {
  id: string;
  title: string;
  caption: string;
} & (
  | { study: 'rhythm' | 'halftone'; src?: never }
  | { study?: never; src: string; width: number; height: number; alt: string }
);

export type DesignCase = {
  name: string;
  context: string;
  objective: string;
  role: string;
  direction: string;
  tools: readonly string[];
  process: readonly string[];
  iterations?: readonly string[];
  outcome?: string;
  media: readonly DesignMedia[];
};

export const designChapters: readonly {
  id: string; title: string; index: string; pending: string; cases: readonly DesignCase[];
}[] = [
  { id: 'posters', title: 'Posters & visual communication', index: '02', pending: 'Approved poster artwork and its project context are pending.', cases: [] },
  { id: 'interfaces', title: 'UI / UX design', index: '03', pending: 'Approved interface screens, flows and case notes are pending.', cases: [] },
  { id: 'identity', title: 'Branding & visual identity', index: '04', pending: 'Approved identity systems and social graphics are pending.', cases: [] },
];

export const clubCases: readonly DesignCase[] = [];

export const editorialStudies: readonly DesignMedia[] = [
  { id: 'rhythm', title: 'Panel rhythm', caption: 'An original site illustration using an interrupted grid and a single red accent.', study: 'rhythm' },
  { id: 'halftone', title: 'Ink & halftone', caption: 'An original site illustration using paper, dot texture and strong negative space.', study: 'halftone' },
];
