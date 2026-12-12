import { desc, eq } from 'drizzle-orm';
import { db, schema } from '../db/client';
import { invalidate, useData } from '../store';
import { newId } from './id';
import type { Note } from './types';

export function listNotes(): Note[] {
  const files = db.select().from(schema.noteMedia).all();
  return db.select().from(schema.notes).orderBy(desc(schema.notes.pinned), desc(schema.notes.updatedAt)).all()
    .map((n) => ({ ...n, files: files.filter((f) => f.noteId === n.id).map((f) => f.file) }));
}

export const useNotes = () => useData(listNotes);

export function saveNote(
  input: { title: string; body: string; category: string; pinned: boolean; propertyId: string | null; files: string[] },
  existingId?: string,
): string {
  const id = existingId ?? newId();
  const { files, ...fields } = input;
  const now = Date.now();
  db.transaction((tx) => {
    if (existingId) tx.update(schema.notes).set({ ...fields, updatedAt: now }).where(eq(schema.notes.id, id)).run();
    else tx.insert(schema.notes).values({ ...fields, id, createdAt: now, updatedAt: now }).run();
    tx.delete(schema.noteMedia).where(eq(schema.noteMedia.noteId, id)).run();
    for (const file of files) tx.insert(schema.noteMedia).values({ id: newId(), noteId: id, file }).run();
  });
  invalidate();
  return id;
}

export function deleteNote(id: string) {
  db.delete(schema.notes).where(eq(schema.notes.id, id)).run();
  invalidate();
}
