import { asc, eq } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { invalidate, useData } from '../store';
import { newId } from './id';
import { cancelReminder, scheduleReminder } from './notifications';
import type { Visit } from './types';

export const OPEN_VISIT_STATUSES = ['Planned', 'Confirmed', 'Rescheduled'];

export const listVisits = (): Visit[] => db.select().from(schema.visits).orderBy(asc(schema.visits.scheduledAt)).all();
export const useVisits = () => useData(listVisits);

export const isUpcoming = (v: Visit) => OPEN_VISIT_STATUSES.includes(v.status) && v.scheduledAt >= Date.now() - 3_600_000;

export function nextVisitByProperty(visits: Visit[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const v of visits) if (isUpcoming(v) && !map.has(v.propertyId)) map.set(v.propertyId, v.scheduledAt);
  return map;
}

export type VisitInput = Pick<
  Visit,
  'propertyId' | 'scheduledAt' | 'status' | 'contactName' | 'contactPhone' | 'observations' | 'reminderMinutes'
>;

export async function saveVisit(input: VisitInput, title: string, existingId?: string): Promise<string> {
  const id = existingId ?? newId();
  const previous = existingId ? db.select().from(schema.visits).where(eq(schema.visits.id, existingId)).get() : undefined;
  await cancelReminder(previous?.notificationId);
  const notificationId = OPEN_VISIT_STATUSES.includes(input.status)
    ? await scheduleReminder(title, input.scheduledAt, input.reminderMinutes)
    : null;
  const now = Date.now();
  if (previous) {
    db.update(schema.visits).set({ ...input, notificationId, updatedAt: now }).where(eq(schema.visits.id, id)).run();
  } else {
    db.insert(schema.visits).values({ ...input, id, notificationId, createdAt: now, updatedAt: now }).run();
  }
  invalidate();
  return id;
}

export async function deleteVisit(visit: Visit) {
  await cancelReminder(visit.notificationId);
  db.delete(schema.visits).where(eq(schema.visits.id, visit.id)).run();
  invalidate();
}

export const listVisitFiles = (visitId: string) =>
  db.select().from(schema.visitMedia).where(eq(schema.visitMedia.visitId, visitId)).all();

export function addVisitFiles(visitId: string, files: string[]) {
  for (const file of files) db.insert(schema.visitMedia).values({ id: newId(), visitId, file }).run();
  invalidate();
}

export function removeVisitFile(id: string) {
  db.delete(schema.visitMedia).where(eq(schema.visitMedia.id, id)).run();
  invalidate();
}

export const listChecklist = (visitId: string) =>
  db.select().from(schema.visitChecklists).where(eq(schema.visitChecklists.visitId, visitId)).all();

export function setChecklist(visitId: string, item: string, score: number, note: string) {
  db.insert(schema.visitChecklists).values({ visitId, item, score, note })
    .onConflictDoUpdate({ target: [schema.visitChecklists.visitId, schema.visitChecklists.item], set: { score, note } })
    .run();
  invalidate();
}
