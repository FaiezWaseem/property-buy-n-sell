import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const id = () => text('id').primaryKey();
const stamp = (name: string) => integer(name).notNull();

export const properties = sqliteTable('properties', {
  id: id(),
  title: text('title').notNull().default(''),
  type: text('type').notNull().default('house'),
  purpose: text('purpose').notNull().default('sale'),
  status: text('status').notNull().default('Newly Added'),
  price: real('price'),
  currency: text('currency').notNull().default('USD'),
  negotiable: integer('negotiable', { mode: 'boolean' }).notNull().default(false),
  bedrooms: integer('bedrooms'),
  bathrooms: real('bathrooms'),
  floors: integer('floors'),
  yearBuilt: integer('year_built'),
  plotArea: real('plot_area'),
  coveredArea: real('covered_area'),
  areaUnit: text('area_unit').notNull().default('sqft'),
  condition: text('condition').notNull().default(''),
  furnishing: text('furnishing').notNull().default(''),
  description: text('description').notNull().default(''),
  personalNotes: text('personal_notes').notNull().default(''),
  advantages: text('advantages').notNull().default(''),
  disadvantages: text('disadvantages').notNull().default(''),
  rating: integer('rating').notNull().default(0),
  renovationCost: real('renovation_cost'),
  otherCosts: real('other_costs'),
  isDraft: integer('is_draft', { mode: 'boolean' }).notNull().default(false),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: stamp('created_at'),
  updatedAt: stamp('updated_at'),
});

const propertyRef = () =>
  text('property_id')
    .notNull()
    .references(() => properties.id, { onDelete: 'cascade' });

export const propertyLocations = sqliteTable('property_locations', {
  propertyId: propertyRef().primaryKey(),
  country: text('country').notNull().default(''),
  state: text('state').notNull().default(''),
  city: text('city').notNull().default(''),
  area: text('area').notNull().default(''),
  society: text('society').notNull().default(''),
  block: text('block').notNull().default(''),
  street: text('street').notNull().default(''),
  houseNo: text('house_no').notNull().default(''),
  landmark: text('landmark').notNull().default(''),
  postalCode: text('postal_code').notNull().default(''),
  lat: real('lat'),
  lng: real('lng'),
  isExact: integer('is_exact', { mode: 'boolean' }).notNull().default(false),
});

export const propertySources = sqliteTable('property_sources', {
  propertyId: propertyRef().primaryKey(),
  platform: text('platform').notNull().default(''),
  url: text('url').notNull().default(''),
  discoveredAt: integer('discovered_at'),
  notes: text('notes').notNull().default(''),
});

export const contacts = sqliteTable('contacts', {
  id: id(),
  propertyId: propertyRef(),
  name: text('name').notNull().default(''),
  phone: text('phone').notNull().default(''),
  whatsapp: text('whatsapp').notNull().default(''),
  type: text('type').notNull().default(''),
  agency: text('agency').notNull().default(''),
  notes: text('notes').notNull().default(''),
});

export const propertyMedia = sqliteTable('property_media', {
  id: id(),
  propertyId: propertyRef(),
  kind: text('kind', { enum: ['photo', 'video', 'screenshot'] }).notNull(),
  file: text('file').notNull(),
  isCover: integer('is_cover', { mode: 'boolean' }).notNull().default(false),
  position: integer('position').notNull().default(0),
  createdAt: stamp('created_at'),
});

export const amenities = sqliteTable('amenities', {
  id: id(),
  name: text('name').notNull(),
});

export const propertyAmenities = sqliteTable(
  'property_amenities',
  {
    propertyId: propertyRef(),
    amenityId: text('amenity_id')
      .notNull()
      .references(() => amenities.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.amenityId] })],
);

export const favourites = sqliteTable('favourites', {
  propertyId: propertyRef().primaryKey(),
  createdAt: stamp('created_at'),
});

export const collections = sqliteTable('collections', {
  id: id(),
  name: text('name').notNull(),
  createdAt: stamp('created_at'),
});

export const collectionProperties = sqliteTable(
  'collection_properties',
  {
    collectionId: text('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    propertyId: propertyRef(),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.propertyId] })],
);

export const notes = sqliteTable('notes', {
  id: id(),
  propertyId: text('property_id').references(() => properties.id, { onDelete: 'set null' }),
  title: text('title').notNull().default(''),
  body: text('body').notNull().default(''),
  category: text('category').notNull().default('General'),
  pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
  createdAt: stamp('created_at'),
  updatedAt: stamp('updated_at'),
});

export const noteMedia = sqliteTable('note_media', {
  id: id(),
  noteId: text('note_id')
    .notNull()
    .references(() => notes.id, { onDelete: 'cascade' }),
  file: text('file').notNull(),
});

export const visits = sqliteTable('visits', {
  id: id(),
  propertyId: propertyRef(),
  scheduledAt: stamp('scheduled_at'),
  status: text('status').notNull().default('Planned'),
  contactName: text('contact_name').notNull().default(''),
  contactPhone: text('contact_phone').notNull().default(''),
  observations: text('observations').notNull().default(''),
  reminderMinutes: integer('reminder_minutes'),
  notificationId: text('notification_id'),
  createdAt: stamp('created_at'),
  updatedAt: stamp('updated_at'),
});

export const visitMedia = sqliteTable('visit_media', {
  id: id(),
  visitId: text('visit_id')
    .notNull()
    .references(() => visits.id, { onDelete: 'cascade' }),
  file: text('file').notNull(),
});

export const visitChecklists = sqliteTable(
  'visit_checklists',
  {
    visitId: text('visit_id')
      .notNull()
      .references(() => visits.id, { onDelete: 'cascade' }),
    item: text('item').notNull(),
    score: integer('score').notNull().default(0),
    note: text('note').notNull().default(''),
  },
  (t) => [primaryKey({ columns: [t.visitId, t.item] })],
);

export const priceHistory = sqliteTable('price_history', {
  id: id(),
  propertyId: propertyRef(),
  price: real('price').notNull(),
  currency: text('currency').notNull(),
  recordedAt: stamp('recorded_at'),
  note: text('note').notNull().default(''),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
