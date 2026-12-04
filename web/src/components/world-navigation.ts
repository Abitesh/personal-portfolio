// Keep route-specific labels independent of the shared navigation component.
export const chapterLinks: Readonly<Record<string, readonly { label: string; id: string }[]>> = {
  '/designer': [
    { label: 'The Designer', id: 'the-designer' }, { label: 'Posters', id: 'posters' },
    { label: 'UI/UX', id: 'interfaces' }, { label: 'Branding', id: 'identity' },
    { label: 'Leadership', id: 'leadership' }, { label: 'Process', id: 'process' },
  ],
  '/editor': [
    { label: 'Studio', id: 'motion-studio' }, { label: 'Showreel', id: 'showreel' },
    { label: 'Timeline', id: 'editing-timeline' }, { label: 'Edits', id: 'selected-edits' },
    { label: 'Workflow', id: 'editing-process' },
  ],
  '/volleyball': [
    { label: 'Volleyball', id: 'volleyball-intro' }, { label: 'Positions', id: 'positions' },
    { label: 'Outside Hitter', id: 'outside-hitter' }, { label: 'Journey', id: 'volleyball-journey' },
    { label: 'Highlights', id: 'highlights' },
  ],
  '/developer': [
    { label: 'Workbench', id: 'workbench' }, { label: 'Sneak-Peek', id: 'sneak-peek' },
    { label: 'Projects', id: 'projects' }, { label: 'Technical interests', id: 'technical-interests' },
  ],
};
