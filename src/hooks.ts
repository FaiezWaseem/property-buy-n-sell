import { activeFilterCount, applyFilters, type Filters } from './lib/filters';
import { useProperties } from './services/properties';
import { useSettings } from './services/settings';
import type { PropertyFull } from './services/types';
import { nextVisitByProperty, useVisits } from './services/visits';
import { useStore } from './store';

/** The catalogue narrowed by the shared filters, plus optional screen-local overrides. */
export function useFiltered(query: string, subset?: (p: PropertyFull) => boolean, override?: Partial<Filters>) {
  const all = useProperties();
  const stored = useStore((s) => s.filters);
  const { areaUnit, marlaSqft } = useSettings();
  const visits = useVisits();
  const filters = { ...stored, ...override };
  const list = applyFilters(subset ? all.filter(subset) : all, filters, query, {
    areaUnit, marlaSqft, nextVisit: nextVisitByProperty(visits),
  });
  return { all, list, filters, filterCount: activeFilterCount(stored) };
}
