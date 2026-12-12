import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { unzip, zip } from 'react-native-zip-archive';
import { db, schema, sqlite } from '../db/client';
import { invalidate } from '../store';
import { directorySize, ensureDirs, mapsDir, mediaDir } from './media';
import { cancelAllReminders, scheduleReminder } from './notifications';
import { deleteAllSavedAreas } from './offlineAreas';
import { addressOf, listProperties, seedAmenities, shortName } from './properties';
import { OPEN_VISIT_STATUSES, listVisits } from './visits';

// Parents before children, so inserts satisfy foreign keys.
const TABLES = [
  'properties', 'property_locations', 'property_sources', 'contacts', 'property_media', 'amenities',
  'property_amenities', 'favourites', 'collections', 'collection_properties', 'notes', 'note_media',
  'visits', 'visit_media', 'visit_checklists', 'price_history', 'settings',
];
const BACKUP_VERSION = 1;
const SAFE_NAME = /^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/;

const path = (entry: File | Directory) => decodeURI(entry.uri.replace(/^file:\/\//, '')).replace(/\/$/, '');

function freshDir(name: string) {
  const dir = new Directory(Paths.cache, name);
  if (dir.exists) dir.delete();
  dir.create({ intermediates: true });
  return dir;
}

async function share(file: File, mimeType: string) {
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: file.name });
}

function writeCacheFile(name: string, content: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(content);
  return file;
}

const dateStamp = () => new Date().toISOString().slice(0, 10);

function dump() {
  const tables: Record<string, Record<string, unknown>[]> = {};
  for (const table of TABLES) tables[table] = sqlite.getAllSync<Record<string, unknown>>(`SELECT * FROM ${table}`);
  return { app: 'my-property-planner', version: BACKUP_VERSION, exportedAt: Date.now(), tables };
}

export async function exportBackup() {
  ensureDirs();
  const staging = freshDir('backup-staging');
  const data = new File(staging, 'data.json');
  data.create();
  data.write(JSON.stringify(dump()));
  const media = new Directory(staging, 'media');
  media.create();
  for (const item of mediaDir.list()) if (item instanceof File) item.copy(new File(media, item.name));
  const archive = new File(Paths.cache, `property-planner-backup-${dateStamp()}.zip`);
  if (archive.exists) archive.delete();
  await zip(path(staging), path(archive));
  staging.delete();
  await share(archive, 'application/zip');
}

/** Replaces everything on this device with the archive's contents. */
export async function restoreBackup(uri: string) {
  ensureDirs();
  const staging = freshDir('restore-staging');
  const source = new File(uri);
  await unzip(path(source), path(staging));

  const data = new File(staging, 'data.json');
  if (!data.exists) throw new Error('This file is not a Property Planner backup.');
  const backup = JSON.parse(await data.text());
  if (backup.app !== 'my-property-planner' || !backup.tables) throw new Error('This file is not a Property Planner backup.');
  if (backup.version > BACKUP_VERSION) throw new Error('This backup was made by a newer version of the app.');

  // Copy media first: if it fails, the current database is still intact.
  const media = new Directory(staging, 'media');
  if (media.exists) {
    for (const item of media.list()) {
      if (!(item instanceof File) || !SAFE_NAME.test(item.name)) continue;
      const target = new File(mediaDir, item.name);
      if (!target.exists) item.copy(target);
    }
  }

  await cancelAllReminders();
  sqlite.withTransactionSync(() => {
    for (const table of [...TABLES].reverse()) sqlite.runSync(`DELETE FROM ${table}`);
    for (const table of TABLES) {
      // Column names come from this database's schema, never from the archive.
      const columns = sqlite.getAllSync<{ name: string }>(`PRAGMA table_info(${table})`).map((c) => c.name);
      for (const row of backup.tables[table] ?? []) {
        const present = columns.filter((c) => c in row);
        sqlite.runSync(
          `INSERT INTO ${table} (${present.join(',')}) VALUES (${present.map(() => '?').join(',')})`,
          present.map((c) => row[c]),
        );
      }
    }
  });
  seedAmenities();
  staging.delete();

  // Reminders live in the OS, not the database, so schedule them again.
  const names = new Map(listProperties().map((p) => [p.id, shortName(p)]));
  for (const v of listVisits()) {
    const id = OPEN_VISIT_STATUSES.includes(v.status)
      ? await scheduleReminder(names.get(v.propertyId) ?? 'Property', v.scheduledAt, v.reminderMinutes)
      : null;
    sqlite.runSync('UPDATE visits SET notification_id = ? WHERE id = ?', [id, v.id]);
  }
  invalidate();
}

export async function exportJson() {
  await share(writeCacheFile(`properties-${dateStamp()}.json`, JSON.stringify(listProperties(), null, 2)), 'application/json');
}

export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  return rows
    .map((row) =>
      row
        .map((value) => {
          let text = value == null ? '' : String(value);
          // Keep spreadsheet apps from running text copied from a listing as a formula.
          if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
          return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        })
        .join(','),
    )
    .join('\r\n');
}

export async function exportCsv() {
  const header = [
    'Title', 'Type', 'Purpose', 'Status', 'Price', 'Currency', 'Negotiable', 'Bedrooms', 'Bathrooms', 'Floors',
    'Year built', 'Plot area', 'Covered area', 'Area unit', 'Address', 'City', 'Latitude', 'Longitude', 'Source',
    'Listing URL', 'Contact', 'Phone', 'WhatsApp', 'Rating', 'Description', 'Notes', 'Added',
  ];
  const rows = listProperties().map((p) => [
    p.title, p.type, p.purpose, p.status, p.price, p.currency, p.negotiable, p.bedrooms, p.bathrooms, p.floors,
    p.yearBuilt, p.plotArea, p.coveredArea, p.areaUnit, addressOf(p), p.location.city, p.location.lat, p.location.lng,
    p.source.platform, p.source.url, p.contact.name, p.contact.phone, p.contact.whatsapp, p.rating, p.description,
    p.personalNotes, new Date(p.createdAt).toISOString(),
  ]);
  await share(writeCacheFile(`properties-${dateStamp()}.csv`, toCsv([header, ...rows])), 'text/csv');
}

export function storageUsage() {
  ensureDirs();
  // Recent writes sit in the write-ahead log until SQLite folds them into the main file.
  const database = ['planner.db', 'planner.db-wal']
    .map((name) => new File(Paths.document, 'SQLite', name))
    .reduce((sum, file) => sum + (file.exists ? (file.size ?? 0) : 0), 0);
  return { media: directorySize(mediaDir), maps: directorySize(mapsDir), database };
}

/** Deletes files no record or draft refers to. Run at startup, when no form holds unsaved picks. */
export function sweepUnusedMedia() {
  ensureDirs();
  const used = new Set<string>();
  for (const table of ['property_media', 'note_media', 'visit_media']) {
    for (const row of sqlite.getAllSync<{ file: string }>(`SELECT file FROM ${table}`)) used.add(row.file);
  }
  const draft = sqlite.getFirstSync<{ value: string }>("SELECT value FROM settings WHERE key = 'formDraft'")?.value ?? '';
  for (const item of mediaDir.list()) {
    if (item instanceof File && !used.has(item.name) && !draft.includes(item.name)) item.delete();
  }
}

export async function deleteAllData() {
  await cancelAllReminders();
  await deleteAllSavedAreas();
  db.transaction((tx) => {
    tx.delete(schema.properties).run();
    tx.delete(schema.collections).run();
    tx.delete(schema.notes).run();
    tx.delete(schema.settings).run();
  });
  // Seed marker must survive, or sample data would come back on next launch.
  db.insert(schema.settings).values({ key: 'seeded', value: '1' }).run();
  for (const dir of [mediaDir, mapsDir]) if (dir.exists) dir.delete();
  ensureDirs();
  invalidate();
}
