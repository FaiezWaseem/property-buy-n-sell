import type { PropertyFull } from '../services/types';
import { convertArea } from './area';
import { inArea } from './areas';

export type SortKey = 'recent' | 'updated' | 'priceAsc' | 'priceDesc' | 'area' | 'rating' | 'visits';

export const SORTS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'priceAsc', label: 'Price: Low to High' },
  { value: 'priceDesc', label: 'Price: High to Low' },
  { value: 'area', label: 'Area: Largest first' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'visits', label: 'Upcoming visits' },
];

export type Filters = {
  type: string; // '' means any
  purpose: string;
  minPrice: number | null;
  maxPrice: number | null;
  minArea: number | null; // in the preferred area unit
  maxArea: number | null;
  country: string;
  city: string;
  area: string;
  beds: number;
  baths: number;
  floors: number;
  condition: string;
  amenityIds: string[];
  platform: string;
  status: string;
  rating: number;
  hasLocation: boolean;
  hasPhotos: boolean;
  addedWithinDays: number;
  showArchived: boolean;
  sort: SortKey;
};

export const emptyFilters: Filters = {
  type: '', purpose: '', minPrice: null, maxPrice: null, minArea: null, maxArea: null,
  country: '', city: '', area: '', beds: 0, baths: 0, floors: 0, condition: '', amenityIds: [],
  platform: '', status: '', rating: 0, hasLocation: false, hasPhotos: false, addedWithinDays: 0,
  showArchived: false, sort: 'recent',
};

/** Covered area is what a buyer compares; plots fall back to plot area. */
export const primaryArea = (p: Pick<PropertyFull, 'coveredArea' | 'plotArea'>) => p.coveredArea ?? p.plotArea;

export const areaIn = (p: PropertyFull, unit: string, marlaSqft: number) => {
  const value = primaryArea(p);
  return value == null ? null : convertArea(value, p.areaUnit, unit, marlaSqft);
};

export function activeFilterCount(f: Filters): number {
  return (Object.keys(emptyFilters) as (keyof Filters)[]).filter(
    (k) => k !== 'sort' && JSON.stringify(f[k]) !== JSON.stringify(emptyFilters[k]),
  ).length;
}

type Context = { areaUnit: string; marlaSqft: number; now?: number; nextVisit?: Map<string, number> };

export function matchesSearch(p: PropertyFull, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const l = p.location;
  return [p.title, p.description, l.street, l.houseNo, l.area, l.society, l.block, l.city, l.landmark, p.contact.name, p.source.platform]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

const has = (haystack: string, needle: string) => !needle || haystack.toLowerCase().includes(needle.trim().toLowerCase());

export function applyFilters(list: PropertyFull[], f: Filters, query: string, ctx: Context): PropertyFull[] {
  const now = ctx.now ?? Date.now();
  const out = list.filter((p) => {
    const area = areaIn(p, ctx.areaUnit, ctx.marlaSqft);
    return (
      p.isArchived === f.showArchived &&
      matchesSearch(p, query) &&
      (!f.type || p.type === f.type) &&
      (!f.purpose || p.purpose === f.purpose) &&
      (f.minPrice == null || (p.price != null && p.price >= f.minPrice)) &&
      (f.maxPrice == null || (p.price != null && p.price <= f.maxPrice)) &&
      (f.minArea == null || (area != null && area >= f.minArea)) &&
      (f.maxArea == null || (area != null && area <= f.maxArea)) &&
      has(p.location.country, f.country) &&
      has(p.location.city, f.city) &&
      (inArea(p.location.area, f.area) || inArea(p.location.society, f.area)) &&
      (p.bedrooms ?? 0) >= f.beds &&
      (p.bathrooms ?? 0) >= f.baths &&
      (p.floors ?? 0) >= f.floors &&
      (!f.condition || p.condition === f.condition) &&
      f.amenityIds.every((id) => p.amenityIds.includes(id)) &&
      (!f.platform || p.source.platform === f.platform) &&
      (!f.status || p.status === f.status) &&
      p.rating >= f.rating &&
      (!f.hasLocation || (p.location.lat != null && p.location.lng != null)) &&
      (!f.hasPhotos || p.media.some((m) => m.kind === 'photo')) &&
      (!f.addedWithinDays || now - p.createdAt <= f.addedWithinDays * 86_400_000)
    );
  });
  return sortProperties(out, f.sort, ctx);
}

export function sortProperties(list: PropertyFull[], sort: SortKey, ctx: Context): PropertyFull[] {
  // Missing values always sort last, in either direction.
  const by = (value: (p: PropertyFull) => number | null | undefined, direction: 1 | -1) =>
    [...list].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      if (x == null) return y == null ? 0 : 1;
      if (y == null) return -1;
      return (x - y) * direction;
    });
  switch (sort) {
    case 'updated': return by((p) => p.updatedAt, -1);
    case 'priceAsc': return by((p) => p.price, 1);
    case 'priceDesc': return by((p) => p.price, -1);
    case 'area': return by((p) => areaIn(p, ctx.areaUnit, ctx.marlaSqft), -1);
    case 'rating': return by((p) => p.rating, -1);
    case 'visits': return by((p) => ctx.nextVisit?.get(p.id), 1);
    default: return by((p) => p.createdAt, -1);
  }
}
