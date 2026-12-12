import { useMemo } from 'react';
import { create } from 'zustand';
import { emptyFilters, type Filters } from '../lib/filters';

type AppState = {
  /** Bumped after every write so screens re-read the database. */
  version: number;
  filters: Filters;
  compareIds: string[];
  setFilters: (patch: Partial<Filters>) => void;
  resetFilters: () => void;
  toggleCompare: (id: string) => void;
  setCompare: (ids: string[]) => void;
};

export const useStore = create<AppState>((set) => ({
  version: 0,
  filters: emptyFilters,
  compareIds: [],
  setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  resetFilters: () => set({ filters: emptyFilters }),
  toggleCompare: (id) =>
    set((s) => ({
      compareIds: s.compareIds.includes(id) ? s.compareIds.filter((x) => x !== id) : [...s.compareIds, id],
    })),
  setCompare: (compareIds) => set({ compareIds }),
}));

export const invalidate = () => useStore.setState((s) => ({ version: s.version + 1 }));

/** Synchronous SQLite read that re-runs after writes. The data set is one person's catalogue, so it stays small. */
export function useData<T>(read: () => T, deps: unknown[] = []): T {
  const version = useStore((s) => s.version);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(read, [version, ...deps]);
}
