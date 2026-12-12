import { z } from 'zod';
import { parseNumber } from '../../lib/format';
import type { Settings } from '../../services/settings';
import type { PropertyInput } from '../../services/types';

const numeric = (check: (n: number) => boolean = (n) => n >= 0, message = 'Enter a positive number') =>
  z.string().refine((s) => {
    const n = parseNumber(s);
    return s.trim() === '' || (n != null && check(n));
  }, message);

const count = numeric((n) => Number.isInteger(n) && n >= 0 && n <= 1000, 'Enter a whole number');
const phone = z.string().refine((s) => /^[+\d\s()-]*$/.test(s), 'Digits, spaces, + ( ) - only');

// Everything is optional so incomplete listings can be saved; only the format is checked.
export const formSchema = z
  .object({
    title: z.string(), type: z.string(), purpose: z.string(), price: numeric(), currency: z.string(),
    negotiable: z.boolean(), bedrooms: count, bathrooms: numeric((n) => n >= 0 && n <= 1000), floors: count,
    yearBuilt: numeric((n) => Number.isInteger(n) && n >= 1700 && n <= new Date().getFullYear() + 10, 'Enter a four-digit year'),
    country: z.string(), state: z.string(), city: z.string(), area: z.string(), society: z.string(), block: z.string(),
    street: z.string(), houseNo: z.string(), landmark: z.string(), postalCode: z.string(),
    lat: numeric((n) => Math.abs(n) <= 90, 'Between -90 and 90'),
    lng: numeric((n) => Math.abs(n) <= 180, 'Between -180 and 180'),
    isExact: z.boolean(),
    platform: z.string(), url: z.string().refine((s) => !/\s/.test(s.trim()), 'A link cannot contain spaces'),
    discoveredAt: z.number().nullable(), sourceNotes: z.string(),
    contactName: z.string(), contactPhone: phone, contactWhatsapp: phone, contactType: z.string(),
    agency: z.string(), contactNotes: z.string(),
    plotArea: numeric(), coveredArea: numeric(), areaUnit: z.string(), condition: z.string(), furnishing: z.string(),
    amenityIds: z.array(z.string()), description: z.string().max(1000, 'Keep it under 1000 characters'),
    personalNotes: z.string(), advantages: z.string(), disadvantages: z.string(),
    renovationCost: numeric(), otherCosts: numeric(), rating: z.number(), status: z.string(),
    media: z.array(z.object({ kind: z.enum(['photo', 'video', 'screenshot']), file: z.string(), isCover: z.boolean() })),
  })
  .refine((v) => (v.lat.trim() === '') === (v.lng.trim() === ''), { path: ['lng'], message: 'Enter both or neither' });

export type FormValues = z.infer<typeof formSchema>;

export const STEP_FIELDS: (keyof FormValues)[][] = [
  ['title', 'price', 'bedrooms', 'bathrooms', 'floors', 'yearBuilt'],
  ['lat', 'lng', 'url', 'contactPhone', 'contactWhatsapp'],
  ['plotArea', 'coveredArea', 'description', 'renovationCost', 'otherCosts'],
];

export const emptyForm = (s: Settings): FormValues => ({
  title: '', type: 'house', purpose: 'sale', price: '', currency: s.currency, negotiable: true, bedrooms: '',
  bathrooms: '', floors: '', yearBuilt: '', country: s.country, state: '', city: s.city, area: '', society: '',
  block: '', street: '', houseNo: '', landmark: '', postalCode: '', lat: '', lng: '', isExact: false, platform: '',
  url: '', discoveredAt: Date.now(), sourceNotes: '', contactName: '', contactPhone: '', contactWhatsapp: '',
  contactType: '', agency: '', contactNotes: '', plotArea: '', coveredArea: '', areaUnit: s.areaUnit, condition: '',
  furnishing: '', amenityIds: [], description: '', personalNotes: '', advantages: '', disadvantages: '',
  renovationCost: '', otherCosts: '', rating: 0, status: 'Newly Added', media: [],
});

const text = (n: number | null) => (n == null ? '' : String(n));

export function toForm(p: PropertyInput): FormValues {
  const l = p.location;
  return {
    title: p.title, type: p.type, purpose: p.purpose, price: text(p.price), currency: p.currency,
    negotiable: p.negotiable, bedrooms: text(p.bedrooms), bathrooms: text(p.bathrooms), floors: text(p.floors),
    yearBuilt: text(p.yearBuilt), country: l.country, state: l.state, city: l.city, area: l.area, society: l.society,
    block: l.block, street: l.street, houseNo: l.houseNo, landmark: l.landmark, postalCode: l.postalCode,
    lat: text(l.lat), lng: text(l.lng), isExact: l.isExact, platform: p.source.platform, url: p.source.url,
    discoveredAt: p.source.discoveredAt, sourceNotes: p.source.notes, contactName: p.contact.name,
    contactPhone: p.contact.phone, contactWhatsapp: p.contact.whatsapp, contactType: p.contact.type,
    agency: p.contact.agency, contactNotes: p.contact.notes, plotArea: text(p.plotArea),
    coveredArea: text(p.coveredArea), areaUnit: p.areaUnit, condition: p.condition, furnishing: p.furnishing,
    amenityIds: p.amenityIds, description: p.description, personalNotes: p.personalNotes,
    advantages: p.advantages, disadvantages: p.disadvantages, renovationCost: text(p.renovationCost),
    otherCosts: text(p.otherCosts), rating: p.rating, status: p.status, media: p.media,
  };
}

export function fromForm(v: FormValues, isDraft: boolean): PropertyInput {
  const n = parseNumber;
  const whole = (s: string) => {
    const value = n(s);
    return value == null ? null : Math.round(value);
  };
  const t = (s: string) => s.trim();
  const lat = n(v.lat);
  const lng = n(v.lng);
  return {
    title: t(v.title), type: v.type, purpose: v.purpose, price: n(v.price), currency: v.currency,
    negotiable: v.negotiable, bedrooms: whole(v.bedrooms), bathrooms: n(v.bathrooms), floors: whole(v.floors),
    yearBuilt: whole(v.yearBuilt), plotArea: n(v.plotArea), coveredArea: n(v.coveredArea), areaUnit: v.areaUnit,
    condition: v.condition, furnishing: v.furnishing, description: t(v.description),
    personalNotes: t(v.personalNotes), advantages: t(v.advantages), disadvantages: t(v.disadvantages),
    renovationCost: n(v.renovationCost), otherCosts: n(v.otherCosts), rating: v.rating, status: v.status, isDraft,
    location: {
      country: t(v.country), state: t(v.state), city: t(v.city), area: t(v.area), society: t(v.society),
      block: t(v.block), street: t(v.street), houseNo: t(v.houseNo), landmark: t(v.landmark),
      postalCode: t(v.postalCode), lat: lat != null && lng != null ? lat : null,
      lng: lat != null && lng != null ? lng : null, isExact: v.isExact,
    },
    source: { platform: v.platform, url: t(v.url), discoveredAt: v.discoveredAt, notes: t(v.sourceNotes) },
    contact: {
      name: t(v.contactName), phone: t(v.contactPhone), whatsapp: t(v.contactWhatsapp), type: v.contactType,
      agency: t(v.agency), notes: t(v.contactNotes),
    },
    media: v.media,
    amenityIds: v.amenityIds,
  };
}
