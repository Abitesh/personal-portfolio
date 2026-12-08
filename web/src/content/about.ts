// No autobiographical content is inferred. Each slot can be replaced independently.
export type MemoryPhoto = { id: string; src?: string; alt: string; caption?: string; date?: string; width?: number; height?: number; focal?: string; palette?: string; atmosphere?: string };
export type MemoryEntry = { id: string; title: string; year: string; description: string; cover: MemoryPhoto; photos: MemoryPhoto[] };
const photo = (id: string, alt: string, palette = '#b9b5a0'): MemoryPhoto => ({ id, alt, palette });
export const aboutCopy = { japanese: '私の物語', title: 'Still becoming.', subtitle: 'A collection of memories that made me, me.', floating: ['The beginning', 'A little further', 'A new chapter'], intermediate: ['Somewhere between growing up and finding my own way.', 'The future was beginning to take shape.'] };
const layer = (name: string) => `private:journey-${name}.webp`;
export const environment: Record<string, string | undefined> = Object.fromEntries(
  ['sky', 'clouds', 'mountains', 'hills', 'forest', 'ground', 'path', 'wildflower-border',
    'canopy', 'memory-tree', 'oak', 'cedar', 'shrub', 'flowers', 'birds', 'rocks']
    .map(name => [name, layer(name)]),
);
export const mascots = Object.fromEntries(
  ['opening', 'tree', 'school', 'secondary', 'intermediate', 'btech', 'finale']
    .map(chapter => [chapter, layer(chapter === 'opening' ? 'totoro-white' : chapter === 'tree' ? 'totoro-path' : chapter === 'finale' ? 'totoro-sit' : 'totoro-small')]),
);
// Set photo.src, photo.alt and text independently for each supplied memory.
export const pages = Array.from({length: 6}, (_, page) => ({
  id: `page-${page + 1}`,
  title: `Page ${String(page + 1).padStart(2, '0')}`,
  memories: Array.from({length: 3}, (_, row) => {
    const number = page * 3 + row + 1;
    return {
      photo: photo(`childhood-${number}`, `Childhood photograph ${number} — awaiting owner artwork`),
      text: 'Memory passage pending.',
    };
  }),
}));
export const treeCollections = [1, 2, 3].map(number => {
  const id = `class-${number}`;
  const title = `Class ${number}`;
  return {
    id, title,
    cover: photo(id, `${title} — cover pending`, '#c5bd9d'),
    photos: Array.from({length: 5}, (_, i) =>
      photo(`${id}-memory-${i + 1}`, `${title} / Photograph ${i + 1} — pending`, '#cbc7ac')),
  };
});
export const schoolPortraits = Array.from({length:6},(_,i)=>({photo:photo(`school-${i+1}`,`Classes 4–7 portrait ${i+1} — pending`,['#a5ab91','#b9a88d','#92aab0','#c1aab4','#c3bca0','#9caa94'][i]),title:`Memory ${String(i+1).padStart(2,'0')}`,text:'Personal passage and chronological placement awaiting your writing.'}));
export const secondary = [8,9,10].map((n)=>({title:`Class ${n}`,text:'Photographs and memory notes awaiting owner content.',photos:Array.from({length:3},(_,i)=>photo(`class-${n}-${i+1}`,`Class ${n} / photo ${i+1} — pending`))}));
export const intermediate = Array.from({length:10},(_,i)=>photo(`intermediate-${i+1}`,`Intermediate photograph ${i+1} — pending`,['#c9af8e','#aeb9a4','#b2c2c6'][i%3]));
const chronology = ['Semester 01','Winter Break 01','Semester 02','Summer Break 01','Semester 03','Winter Break 02','Semester 04','Summer Break 02','Semester 05'];
const moods = ['#e9c792','#d8bfce','#adc5d1','#c1c9a0','#e4bda6','#bab3d0','#c2d3bd','#e6cb9e','#b7c5cf'];
export const btech: MemoryEntry[] = chronology.map((title,i)=>({id:title.toLowerCase().replaceAll(' ','-'),title,year:`Year ${i<4?'01':i<8?'02':'03'}`,description:'Personal memory description and dates pending.',cover:photo(`btech-cover-${i+1}`,`${title} — cover pending`,moods[i]),photos:[]}));
export const identityPosters: Record<string, MemoryPhoto> = Object.fromEntries(['editor','designer','developer','volleyball'].map(id=>[id,photo(`poster-${id}`,`${id} poster artwork pending`)]));
export const music: (string|undefined)[] = [undefined,undefined,undefined,undefined,undefined];
export const finaleMusic = 'continue' as 'continue'|'fade';
