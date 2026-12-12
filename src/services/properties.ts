import { asc, desc, eq } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { AMENITIES } from '../data/constants';
import { invalidate, useData, useStore } from '../store';
import { newId } from './id';
import type { Collection, Contact, Location, PricePoint, PropertyFull, PropertyInput, Source } from './types';

export const emptyLocation: Location = {
  country: '', state: '', city: '', area: '', society: '', block: '', street: '', houseNo: '',
  landmark: '', postalCode: '', lat: null, lng: null, isExact: false,
};
export const emptySource: Source = { platform: '', url: '', discoveredAt: null, notes: '' };
export const emptyContact: Contact = { name: '', phone: '', whatsapp: '', type: '', agency: '', notes: '' };

export function seedAmenities() {
  for (const a of AMENITIES) db.insert(schema.amenities).values(a).onConflictDoNothing().run();
}

function groupBy<T extends { propertyId: string }>(rows: T[]) {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const list = map.get(row.propertyId);
    if (list) list.push(row);
    else map.set(row.propertyId, [row]);
  }
  return map;
}

export function listProperties(): PropertyFull[] {
  const strip = <T extends { propertyId: string }>({ propertyId, ...rest }: T) => rest;
  const locations = new Map(db.select().from(schema.propertyLocations).all().map((r) => [r.propertyId, strip(r)]));
  const sources = new Map(db.select().from(schema.propertySources).all().map((r) => [r.propertyId, strip(r)]));
  const contacts = new Map(db.select().from(schema.contacts).all().map(({ id, ...r }) => [r.propertyId, strip(r)]));
  const media = groupBy(db.select().from(schema.propertyMedia).orderBy(asc(schema.propertyMedia.position)).all());
  const amenities = groupBy(db.select().from(schema.propertyAmenities).all());
  const favourites = new Set(db.select().from(schema.favourites).all().map((r) => r.propertyId));
  const memberships = groupBy(db.select().from(schema.collectionProperties).all());

  return db.select().from(schema.properties).orderBy(desc(schema.properties.createdAt)).all().map((p) => ({
    ...p,
    location: locations.get(p.id) ?? emptyLocation,
    source: sources.get(p.id) ?? emptySource,
    contact: contacts.get(p.id) ?? emptyContact,
    media: media.get(p.id) ?? [],
    amenityIds: (amenities.get(p.id) ?? []).map((a) => a.amenityId),
    isFavourite: favourites.has(p.id),
    collectionIds: (memberships.get(p.id) ?? []).map((m) => m.collectionId),
  }));
}

export const useProperties = () => useData(listProperties);
export const useProperty = (id: string | undefined) => {
  const all = useProperties();
  return all.find((p) => p.id === id);
};

export const coverOf = (p: PropertyFull) =>
  p.media.find((m) => m.isCover && m.kind === 'photo') ?? p.media.find((m) => m.kind === 'photo');

export const addressOf = (p: PropertyFull) => {
  const l = p.location;
  const street = [l.houseNo, l.street].filter(Boolean).join(' ');
  return [street, l.block, l.society, l.area, l.city, [l.state, l.postalCode].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ');
};

export const shortName = (p: PropertyFull) =>
  p.title || [p.location.houseNo, p.location.street].filter(Boolean).join(' ') || p.location.area || 'Untitled property';

export function toInput(p: PropertyFull): PropertyInput {
  const { id, createdAt, updatedAt, isArchived, isFavourite, collectionIds, media, ...rest } = p;
  return { ...rest, media: media.map(({ kind, file, isCover }) => ({ kind, file, isCover })) };
}

export function saveProperty(input: PropertyInput, existingId?: string, createdAt = Date.now()): string {
  const id = existingId ?? newId();
  const { location, source, contact, media, amenityIds, ...fields } = input;
  const now = Date.now();

  db.transaction((tx) => {
    const previous = tx.select().from(schema.properties).where(eq(schema.properties.id, id)).get();
    if (previous) {
      tx.update(schema.properties).set({ ...fields, updatedAt: now }).where(eq(schema.properties.id, id)).run();
    } else {
      tx.insert(schema.properties).values({ ...fields, id, isArchived: false, createdAt, updatedAt: createdAt }).run();
    }
    if (fields.price != null && (previous?.price !== fields.price || previous?.currency !== fields.currency)) {
      tx.insert(schema.priceHistory)
        .values({ id: newId(), propertyId: id, price: fields.price, currency: fields.currency, recordedAt: now })
        .run();
    }

    tx.delete(schema.propertyLocations).where(eq(schema.propertyLocations.propertyId, id)).run();
    tx.insert(schema.propertyLocations).values({ ...location, propertyId: id }).run();
    tx.delete(schema.propertySources).where(eq(schema.propertySources.propertyId, id)).run();
    tx.insert(schema.propertySources).values({ ...source, propertyId: id }).run();
    tx.delete(schema.contacts).where(eq(schema.contacts.propertyId, id)).run();
    tx.insert(schema.contacts).values({ ...contact, id: newId(), propertyId: id }).run();

    tx.delete(schema.propertyMedia).where(eq(schema.propertyMedia.propertyId, id)).run();
    media.forEach((m, position) => {
      tx.insert(schema.propertyMedia).values({ ...m, id: newId(), propertyId: id, position, createdAt: now }).run();
    });

    tx.delete(schema.propertyAmenities).where(eq(schema.propertyAmenities.propertyId, id)).run();
    for (const amenityId of amenityIds) tx.insert(schema.propertyAmenities).values({ propertyId: id, amenityId }).run();
  });

  invalidate();
  return id;
}

/** Media files are shared with the copy; unreferenced files are only swept at startup. */
export function duplicateProperty(p: PropertyFull): string {
  const input = toInput(p);
  return saveProperty({ ...input, title: `${shortName(p)} (copy)`, status: 'Newly Added' });
}

export function updateProperty(id: string, patch: Partial<typeof schema.properties.$inferInsert>) {
  db.update(schema.properties).set({ ...patch, updatedAt: Date.now() }).where(eq(schema.properties.id, id)).run();
  invalidate();
}

export function deleteProperty(id: string) {
  db.delete(schema.properties).where(eq(schema.properties.id, id)).run();
  useStore.setState((s) => ({ compareIds: s.compareIds.filter((x) => x !== id) }));
  invalidate();
}

export function toggleFavourite(p: PropertyFull) {
  if (p.isFavourite) db.delete(schema.favourites).where(eq(schema.favourites.propertyId, p.id)).run();
  else db.insert(schema.favourites).values({ propertyId: p.id, createdAt: Date.now() }).onConflictDoNothing().run();
  invalidate();
}

export const listPriceHistory = (propertyId: string): PricePoint[] =>
  db.select().from(schema.priceHistory).where(eq(schema.priceHistory.propertyId, propertyId))
    .orderBy(desc(schema.priceHistory.recordedAt)).all();

export const listCollections = (): Collection[] =>
  db.select().from(schema.collections).orderBy(asc(schema.collections.createdAt)).all();

export function createCollection(name: string): string {
  const id = newId();
  db.insert(schema.collections).values({ id, name, createdAt: Date.now() }).run();
  invalidate();
  return id;
}

export function deleteCollection(id: string) {
  db.delete(schema.collections).where(eq(schema.collections.id, id)).run();
  invalidate();
}

export function setMembership(collectionId: string, propertyId: string, member: boolean) {
  if (member) {
    db.insert(schema.collectionProperties).values({ collectionId, propertyId }).onConflictDoNothing().run();
  } else {
    const rows = db.select().from(schema.collectionProperties)
      .where(eq(schema.collectionProperties.collectionId, collectionId)).all()
      .filter((r) => r.propertyId !== propertyId);
    db.transaction((tx) => {
      tx.delete(schema.collectionProperties).where(eq(schema.collectionProperties.collectionId, collectionId)).run();
      for (const row of rows) tx.insert(schema.collectionProperties).values(row).run();
    });
  }
  invalidate();
}
