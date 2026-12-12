import { parseNumber } from './format.ts';

/** South Asian units: 1 Lac = 100,000; 1 Cr = 100 Lac; 1 Arab = 100 Cr. */
export const AMOUNT_UNITS = [
  { value: '', label: 'Rs', factor: 1 },
  { value: 'lac', label: 'Lac', factor: 100_000 },
  { value: 'cr', label: 'Cr', factor: 10_000_000 },
  { value: 'arab', label: 'Arab', factor: 1_000_000_000 },
];

const factorOf = (unit: string) => AMOUNT_UNITS.find((u) => u.value === unit)?.factor ?? 1;

/** The largest unit the amount reaches. */
export const unitFor = (amount: number) => [...AMOUNT_UNITS].reverse().find((u) => Math.abs(amount) >= u.factor)?.value ?? '';

/** What was typed in a unit, as a full rupee figure. Unreadable text passes through so validation can flag it. */
export function fromUnitText(text: string, unit: string): string {
  const factor = factorOf(unit);
  const n = parseNumber(text);
  return factor === 1 || n == null ? text : String(Math.round(n * factor * 100) / 100);
}

export function toUnitText(full: string, unit: string): string {
  const factor = factorOf(unit);
  const n = parseNumber(full);
  return factor === 1 || n == null ? full : String(n / factor);
}
