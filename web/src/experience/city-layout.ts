/** Original Sakura-dori-inspired composition, not surveyed geography. Units: metres in the foreground. */
export type CityBlock = { x: number; z: number; width: number; depth: number; height: number; threshold: number; tone: number };
export const blocks: readonly CityBlock[] = Array.from({ length: 20 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const row = Math.floor(i / 2);
  const outer = row >= 7;
  const z = outer ? -30 + (row - 7) * 10 : -24 + row * 5.5;
  const width = outer ? 8 : 3.8 + (i % 3) * .7;
  const depth = outer ? 7 : 3.8 + (i % 2) * .6;
  const x = side * (outer ? 17 : 8.4 + (i % 3) * .85);
  const height = outer ? 19 + (i * 7 % 15) : 7 + (i * 7 % 14);
  return { x, z, width, depth, height, threshold: Math.min(.88, Math.hypot(x,z)/40), tone: i % 3 };
});
export const treePositions = Array.from({length: 16}, (_,i) => ({ x: i%2 ? -2.9 : 2.9, z: -23+Math.floor(i/2)*5.5 }));
export function seeded(index: number, salt = 0): number {
  const x = Math.sin((index+1)*127.1 + salt*311.7)*43758.5453123;
  return x-Math.floor(x);
}
