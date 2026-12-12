import { eq } from 'drizzle-orm';
import { db, schema } from '../db/client';
import type { Area } from '../lib/areas';
import { invalidate, useData } from '../store';

export type Settings = {
  name: string;
  currency: string;
  country: string;
  city: string;
  areaUnit: string;
  marlaSqft: number;
  notifications: boolean;
  listView: boolean;
  offlineMap: string; // file name inside the maps folder, '' for none
  onlineMap: boolean; // free online streets when no map file is selected
  customStatuses: string[];
  customAreas: Area[];
  transferPct: number;
  commissionPct: number;
  decisionDone: string[];
};

export const DEFAULT_SETTINGS: Settings = {
  name: '', currency: 'PKR', country: 'Pakistan', city: 'Karachi', areaUnit: 'sqft', marlaSqft: 225,
  notifications: true, listView: false, offlineMap: '', onlineMap: true, customStatuses: [], customAreas: [], transferPct: 2,
  commissionPct: 1, decisionDone: [],
};

export function readRaw(key: string): string | undefined {
  return db.select().from(schema.settings).where(eq(schema.settings.key, key)).get()?.value;
}

export function writeRaw(key: string, value: string | null) {
  if (value == null) {
    db.delete(schema.settings).where(eq(schema.settings.key, key)).run();
  } else {
    db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } }).run();
  }
}

export function getSettings(): Settings {
  const stored = readRaw('preferences');
  if (!stored) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function updateSettings(patch: Partial<Settings>) {
  writeRaw('preferences', JSON.stringify({ ...getSettings(), ...patch }));
  invalidate();
}

export const useSettings = () => useData(getSettings);
