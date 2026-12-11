import { DeveloperExperience } from '../developer/developer-experience';

import { DeveloperMediaProvider } from '../developer/developer-media';
import { loadDeveloperContent } from '../developer/developer-private';

export async function DeveloperWorld() {
  const media = await loadDeveloperContent();
  return <DeveloperMediaProvider media={media}><DeveloperExperience /></DeveloperMediaProvider>;
}
