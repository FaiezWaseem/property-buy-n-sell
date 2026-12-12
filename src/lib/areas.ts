export type Area = { name: string; city: string; lat?: number; lng?: number };

const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9؀-ۿ ]/g, '');
const key = (text: string) => squash(text).replace(/ /g, '');

export const sameArea = (a: string, b: string) => key(a) === key(b);

/** The pieces a typed word may start: "13/D-1" offers "13", "d", "1" and "13d1". */
const starts = (name: string) => [
  ...name.toLowerCase().split(/[^a-z0-9\u0600-\u06ff]+/),
  ...squash(name).split(' '),
];

/** Every typed word must begin a word of the name, so "block h" does not match the h in "North". */
export function searchAreas<T extends { name: string }>(areas: T[], query: string): T[] {
  const words = squash(query).split(' ').filter(Boolean);
  if (!words.length) return areas;
  return areas.filter((a) => {
    const pieces = starts(a.name);
    return words.every((w) => pieces.some((piece) => piece.startsWith(w)));
  });
}

/**
 * Choosing an area also finds its blocks and sectors ("North Nazimabad - Block H"), but not other
 * areas that merely contain the words ("Nazimabad" is not "North Nazimabad").
 */
export function inArea(propertyArea: string, chosen: string): boolean {
  const area = propertyArea.trim().toLowerCase();
  const wanted = chosen.trim().toLowerCase();
  return !wanted || area === wanted || area.startsWith(`${wanted} - `);
}
