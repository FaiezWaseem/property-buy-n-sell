import { Asset } from 'expo-asset';
import { like } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { invalidate } from '../store';
import { importFile } from '../services/media';
import { saveNote } from '../services/notes';
import { emptyContact, emptyLocation, emptySource, saveProperty } from '../services/properties';
import { readRaw, writeRaw } from '../services/settings';
import type { PropertyInput } from '../services/types';

const PHOTOS = {
  villa: require('../../assets/seed/villa.jpg'),
  townhomes: require('../../assets/seed/townhomes.jpg'),
  gables: require('../../assets/seed/gables.jpg'),
  modern: require('../../assets/seed/modern.jpg'),
  living: require('../../assets/seed/living.jpg'),
  kitchen: require('../../assets/seed/kitchen.jpg'),
  bedroom: require('../../assets/seed/bedroom.jpg'),
  bathroom: require('../../assets/seed/bathroom.jpg'),
};

type Sample = Partial<PropertyInput> & {
  id: string;
  photos: (keyof typeof PHOTOS)[];
  address: { houseNo: string; street: string; area: string; postalCode: string; lat?: number; lng?: number };
  favourite?: boolean;
  platform: string;
};

// Illustrative Karachi listings: the prices, addresses and contacts are made up.
const SAMPLES: Sample[] = [
  {
    id: 'sample-dha6', title: 'DHA Phase 6 Villa', type: 'house', purpose: 'sale', price: 85_000_000,
    bedrooms: 5, bathrooms: 6, floors: 2, yearBuilt: 2018, plotArea: 500, areaUnit: 'sqyd',
    status: 'Shortlisted', condition: 'Excellent', furnishing: 'Unfurnished', rating: 5, renovationCost: 1_500_000,
    description: 'Modern double-storey house with an open lounge, a large kitchen and a private lawn.',
    advantages: 'Natural light, open layout, quiet street', disadvantages: 'Check documents and water supply',
    amenityIds: ['parking', 'garage', 'garden', 'servant', 'security', 'electricity', 'gas', 'water'],
    photos: ['villa', 'living', 'kitchen', 'bedroom', 'bathroom'], favourite: true, platform: 'Zameen',
    address: { houseNo: '45', street: 'Khayaban-e-Ittehad', area: 'DHA Phase 6', postalCode: '75500', lat: 24.7985, lng: 67.0565 },
  },
  {
    id: 'sample-shahbaz', title: 'Khayaban-e-Shahbaz Townhouse', type: 'house', purpose: 'rent', price: 250_000,
    bedrooms: 4, bathrooms: 4, floors: 2, yearBuilt: 2021, plotArea: 250, areaUnit: 'sqyd', status: 'Interested',
    condition: 'New', furnishing: 'Semi-furnished', rating: 4,
    description: 'Contemporary townhouse with tall windows and covered parking.',
    amenityIds: ['parking', 'balcony', 'terrace', 'security', 'electricity', 'gas', 'water'],
    photos: ['townhomes', 'living', 'kitchen'], favourite: true, platform: 'Facebook Marketplace',
    address: { houseNo: '12', street: 'Khayaban-e-Shahbaz', area: 'DHA Phase 6', postalCode: '75500', lat: 24.8052, lng: 67.0489 },
  },
  {
    id: 'sample-clifton', title: 'Clifton Block 5 Family Home', type: 'house', purpose: 'rent', price: 150_000,
    bedrooms: 3, bathrooms: 3, floors: 2, yearBuilt: 2009, plotArea: 240, areaUnit: 'sqyd', status: 'Contacted',
    condition: 'Good', rating: 3, description: 'Family home on a tree-lined street.',
    amenityIds: ['parking', 'garden', 'electricity', 'gas', 'water'],
    photos: ['gables', 'bedroom', 'bathroom'], favourite: true, platform: 'Property Dealer',
    address: { houseNo: '27', street: 'Street 4', area: 'Clifton Block 5', postalCode: '75600', lat: 24.8138, lng: 67.0305 },
  },
  {
    id: 'sample-seaview', title: 'Sea View Apartment', type: 'apartment', purpose: 'sale', price: 47_500_000,
    bedrooms: 3, bathrooms: 4, floors: 1, yearBuilt: 2022, coveredArea: 2400, areaUnit: 'sqft', status: 'Visit Scheduled',
    condition: 'New', rating: 4, description: 'Apartment near the sea front with a wide balcony.',
    amenityIds: ['elevator', 'security', 'parking', 'balcony', 'west-open', 'electricity', 'gas', 'water'],
    photos: ['modern', 'kitchen', 'living'], favourite: true, platform: 'Referral',
    address: { houseNo: '804', street: 'Abdul Sattar Edhi Avenue', area: 'DHA Phase 5', postalCode: '75500', lat: 24.8010, lng: 67.0345 },
  },
  {
    id: 'sample-plot', title: 'Corner plot, Gulshan-e-Iqbal', type: 'plot', purpose: 'sale', price: 22_500_000,
    plotArea: 120, areaUnit: 'sqyd', status: 'Newly Added',
    description: 'Flat corner plot. Utilities at the boundary. Ownership papers not yet seen.',
    amenityIds: ['corner', 'road-facing'], photos: [], platform: 'WhatsApp',
    address: { houseNo: '', street: '', area: 'Gulshan-e-Iqbal Block 13', postalCode: '75300' },
  },
];

const DAY = 86_400_000;

export async function seedSampleData() {
  if (readRaw('seeded')) return;

  const uris = new Map<string, string>();
  for (const [key, module] of Object.entries(PHOTOS)) {
    const asset = Asset.fromModule(module);
    // Android release builds report bundled images by resource name, which cannot be copied.
    if (asset.localUri && !asset.localUri.startsWith('file:')) {
      asset.localUri = null;
      asset.downloaded = false;
    }
    await asset.downloadAsync(); // copies the bundled file; no network in release builds
    uris.set(key, asset.localUri ?? asset.uri);
  }
  const files = new Map([...uris].map(([key, uri]) => [key, importFile(uri)]));

  const now = Date.now();
  SAMPLES.forEach((s, index) => {
    const { id, photos, address, favourite, platform, ...fields } = s;
    saveProperty(
      {
        title: '', type: 'house', purpose: 'sale', status: 'Newly Added', price: null, currency: 'PKR', negotiable: true,
        bedrooms: null, bathrooms: null, floors: null, yearBuilt: null, plotArea: null, coveredArea: null,
        areaUnit: 'sqft', condition: '', furnishing: '', description: '', personalNotes: '', advantages: '',
        disadvantages: '', rating: 0, renovationCost: null, otherCosts: null, isDraft: false,
        ...fields,
        location: {
          ...emptyLocation, country: 'Pakistan', state: 'Sindh', city: 'Karachi', ...address,
          lat: address.lat ?? null, lng: address.lng ?? null, isExact: address.lat != null,
        },
        source: { ...emptySource, platform, discoveredAt: now - (index + 2) * DAY },
        contact: { ...emptyContact, name: 'Sample Agent', phone: '+92 300 0000000', whatsapp: '+923000000000', type: 'Agent', agency: 'Sample Estate' },
        media: photos.map((p, i) => ({ kind: 'photo' as const, file: files.get(p)!, isCover: i === 0 })),
        amenityIds: s.amenityIds ?? [],
      },
      id,
      now - index * DAY,
    );
    if (favourite) db.insert(schema.favourites).values({ propertyId: id, createdAt: now - index * DAY }).onConflictDoNothing().run();
  });

  const note = (propertyId: string, category: string, body: string, pinned = false) =>
    saveNote({ title: '', body, category, pinned, propertyId, files: [] });
  note('sample-dha6', 'Observation', 'Love the layout and natural light. Check title documents and construction year.', true);
  note('sample-dha6', 'Neighbourhood', 'Quiet street\nPark within walking distance\nAsk about water tanker costs');

  const visit = (id: string, propertyId: string, days: number, hour: number) => {
    const at = new Date(now + days * DAY);
    at.setHours(hour, 0, 0, 0);
    db.insert(schema.visits).values({
      id, propertyId, scheduledAt: at.getTime(), status: 'Planned', contactName: 'Sample Agent',
      contactPhone: '+92 300 0000000', createdAt: now, updatedAt: now,
    }).onConflictDoNothing().run();
  };
  visit('sample-visit-1', 'sample-dha6', 3, 10);
  visit('sample-visit-2', 'sample-seaview', 4, 14);

  writeRaw('seeded', '1');
  invalidate();
}

export function removeSampleData() {
  db.delete(schema.notes).where(like(schema.notes.propertyId, 'sample-%')).run();
  db.delete(schema.properties).where(like(schema.properties.id, 'sample-%')).run();
  invalidate();
}

export const hasSampleData = () =>
  !!db.select().from(schema.properties).where(like(schema.properties.id, 'sample-%')).limit(1).get();
