import type * as schema from '../db/schema';

export type Property = typeof schema.properties.$inferSelect;
export type Location = Omit<typeof schema.propertyLocations.$inferSelect, 'propertyId'>;
export type Source = Omit<typeof schema.propertySources.$inferSelect, 'propertyId'>;
export type Contact = Omit<typeof schema.contacts.$inferSelect, 'propertyId' | 'id'>;
export type Media = typeof schema.propertyMedia.$inferSelect;
export type MediaDraft = { kind: Media['kind']; file: string; isCover: boolean };

export type PropertyFull = Property & {
  location: Location;
  source: Source;
  contact: Contact;
  media: Media[];
  amenityIds: string[];
  isFavourite: boolean;
  collectionIds: string[];
};

export type PropertyInput = Omit<Property, 'id' | 'createdAt' | 'updatedAt' | 'isArchived'> & {
  location: Location;
  source: Source;
  contact: Contact;
  media: MediaDraft[];
  amenityIds: string[];
};

export type Note = typeof schema.notes.$inferSelect & { files: string[] };
export type Visit = typeof schema.visits.$inferSelect;
export type Collection = typeof schema.collections.$inferSelect;
export type PricePoint = typeof schema.priceHistory.$inferSelect;
