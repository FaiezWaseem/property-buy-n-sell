import { KARACHI_AREAS } from '../data/karachiAreas';
import { sameArea, type Area } from '../lib/areas';
import { useProperties } from './properties';
import { getSettings, updateSettings, useSettings } from './settings';

const BUILT_IN: Area[] = KARACHI_AREAS.map(([name, lat, lng]) => ({ name, lat, lng, city: 'Karachi' }));
const inCity = (area: Area, city: string) => !city.trim() || area.city.trim().toLowerCase() === city.trim().toLowerCase();

export const builtInCount = BUILT_IN.length;

/** Areas to offer for a city: your own first, then built-in ones, then any only found on saved properties. */
export function useAreas(city: string): Area[] {
  const { customAreas } = useSettings();
  const list = [...customAreas, ...BUILT_IN].filter((a) => inCity(a, city));
  for (const p of useProperties()) {
    const used = { name: p.location.area, city: p.location.city };
    if (used.name && inCity(used, city) && !list.some((a) => sameArea(a.name, used.name))) list.push(used);
  }
  return list;
}

/** Returns the stored name, which is the existing one when the area is already known. */
export function addArea(name: string, city: string): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  const { customAreas } = getSettings();
  const existing = [...customAreas, ...BUILT_IN].find((a) => inCity(a, city) && sameArea(a.name, clean));
  if (existing) return existing.name;
  updateSettings({ customAreas: [{ name: clean, city: city.trim() || getSettings().city }, ...customAreas] });
  return clean;
}

export function removeArea(area: Area) {
  updateSettings({ customAreas: getSettings().customAreas.filter((a) => !(a.name === area.name && a.city === area.city)) });
}
