// Keep route-specific labels independent of the shared navigation component.
export const chapterLinks: Readonly<Record<string, readonly { label: string; id: string }[]>> = {
  '/designer': [
    { label: 'The Designer', id: 'the-designer' }, { label: 'Posters', id: 'posters' },
    { label: 'UI/UX', id: 'interfaces' }, { label: 'Branding', id: 'identity' },
    { label: 'Leadership', id: 'leadership' }, { label: 'Process', id: 'process' },
  ],
  '/editor': [
    { label: 'Studio', id: 'motion-studio' }, { label: 'Editing Journey', id: 'editing-journey' },
    { label: 'Workflow', id: 'editing-process' },
  ],
  '/volleyball': [
    { label: 'Volleyball', id: 'volleyball-intro' }, { label: 'Positions', id: 'positions' },
    { label: 'Jersey', id: 'jersey' }, { label: 'My Journey', id: 'volleyball-journey' },
  ],
  '/about': [
    { label: 'Childhood', id: 'childhood' }, { label: 'School', id: 'school' },
    { label: 'Intermediate', id: 'intermediate' }, { label: 'BTech', id: 'btech' }, { label: 'Four Worlds', id: 'four-worlds' },
  ],
  '/developer': [
    { label: 'Projects', id: 'projects' }, { label: 'Technical interests', id: 'technical-interests' },
  ],
};
