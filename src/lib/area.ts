export const AREA_UNITS = [
  { value: 'sqft', label: 'Sqft' },
  { value: 'sqyd', label: 'Sqyd' },
  { value: 'sqm', label: 'Sqm' },
  { value: 'marla', label: 'Marla' },
  { value: 'kanal', label: 'Kanal' },
  { value: 'acre', label: 'Acre' },
] as const;

export type AreaUnit = (typeof AREA_UNITS)[number]['value'];

/** Marla size varies by region; 1 Kanal is always 20 Marla. */
export const MARLA_SIZES = [225, 250, 272.25];

export function sqftPer(unit: string, marlaSqft: number): number {
  switch (unit) {
    case 'sqyd': return 9;
    case 'sqm': return 10.7639104;
    case 'marla': return marlaSqft;
    case 'kanal': return marlaSqft * 20;
    case 'acre': return 43560;
    default: return 1;
  }
}

export const convertArea = (value: number, from: string, to: string, marlaSqft: number) =>
  (value * sqftPer(from, marlaSqft)) / sqftPer(to, marlaSqft);

export const unitLabel = (unit: string) => AREA_UNITS.find((u) => u.value === unit)?.label ?? unit;
