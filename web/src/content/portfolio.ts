export const profile = {
  name: 'Abitesh Pabbulate',
  displayName: 'Abitesh',
  title: 'The World Within',
  tagline: 'One mind. Four worlds.',
  education: 'B.Tech Computer Science and Engineering · NIT Rourkela · Expected 2028',
  interests: 'Backend engineering, LLM applications and retrieval-augmented generation',
  github: 'https://github.com/Abitesh',
} as const;

export const worlds = [
  { slug: 'editor', name: 'Video Editor', japanese: '映像', heading: 'Every frame tells a story.', title: 'The Motion Studio', description: 'Video editing, motion graphics and visual storytelling.', detail: 'After Effects · Premiere Pro · Photoshop · Topaz', pending: 'Showreel and selected edits are awaiting approved media.' },
  { slug: 'designer', name: 'Designer', japanese: '創造', heading: 'Design is my language.', title: 'The Visual Chapters', description: 'Graphic design, visual identities and interfaces.', detail: 'Design Head · 3D Club, NIT Rourkela · Figma, Canva, Photoshop', pending: 'Original posters and UI/UX case studies will be added after review.' },
  { slug: 'developer', name: 'Developer', japanese: '開発', heading: 'Think. Build. Iterate.', title: 'The Builder’s Lab', description: 'Backend systems, AI applications and retrieval-augmented generation.', detail: 'Software engineering · LLM applications · RAG', pending: 'Project descriptions are based on repository documentation; final case studies and screenshots are pending.' },
  { slug: 'volleyball', name: 'Volleyball Player', japanese: '挑戦', heading: 'Beyond the net.', title: 'Beyond the Net', description: 'Institute volleyball player, outside hitter, jersey number 1.', detail: 'NIT Rourkela · Outside hitter · #1', pending: 'Court experience, jersey artwork, tournament details and photographs await review.' },
] as const;

export type World = (typeof worlds)[number];

export const projects = [
  { name: 'Sneak-Peek', description: 'AI desktop assistant exploring contextual intelligence, RAG and transcription.', stack: 'TypeScript · Electron', repo: 'https://github.com/Abitesh/Sneak-Peek' },
  { name: 'Linkship', description: 'URL management and asynchronous analytics with caching and authenticated APIs.', stack: 'Django · Redis · Celery · PostgreSQL', repo: 'https://github.com/Abitesh/Linkship' },
  { name: 'GeoSpatial Dispatch', description: 'Location-based dispatch, spatial queries and live location updates.', stack: 'Java · Spring Boot · PostGIS · WebSockets', repo: 'https://github.com/Abitesh/geospatial-dispatch' },
] as const;
