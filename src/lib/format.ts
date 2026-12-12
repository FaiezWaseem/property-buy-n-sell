import { unitLabel } from './area.ts';

const SYMBOLS: Record<string, string> = {
  USD: '$', PKR: 'Rs ', AED: 'AED ', SAR: 'SAR ', GBP: '£', EUR: '€', INR: '₹', CAD: 'C$', AUD: 'A$',
};

// Three decimals keep a price such as 1.235 Cr exact to the thousand.
const trim = (n: number) => String(Math.round(n * 1000) / 1000);

const LARGE_UNITS: Record<string, [number, string][]> = {
  PKR: [[1e9, 'Arab'], [1e7, 'Cr'], [1e5, 'Lac']],
  INR: [[1e7, 'Crore'], [1e5, 'Lakh']],
};

export function formatNumber(n: number, decimals = 2): string {
  const factor = 10 ** decimals;
  const [int, frac] = String(Math.round(n * factor) / factor).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac ? `${grouped}.${frac}` : grouped;
}

/** PKR and INR quote large amounts the way listings there do. */
export function formatMoney(amount: number | null | undefined, currency: string): string {
  if (amount == null) return 'Price not set';
  const symbol = SYMBOLS[currency] ?? `${currency} `;
  const large = LARGE_UNITS[currency]?.find(([size]) => Math.abs(amount) >= size);
  if (large) return `${symbol}${trim(amount / large[0])} ${large[1]}`;
  // Per-area rents are small: keep the cents rather than rounding 0.82 up to 1.
  return `${symbol}${formatNumber(amount, Math.abs(amount) < 100 && !Number.isInteger(amount) ? 2 : 0)}`;
}

export const formatPrice = (p: { price: number | null; currency: string; purpose: string }) =>
  p.price == null ? 'Price not set' : `${formatMoney(p.price, p.currency)}${p.purpose === 'rent' ? '/mo' : ''}`;

export const formatArea = (value: number | null | undefined, unit: string) =>
  value == null ? null : `${formatNumber(value)} ${unitLabel(unit)}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const formatDate = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};

export const formatTime = (ms: number) => {
  const d = new Date(ms);
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export const formatVisitDate = (ms: number) => {
  const d = new Date(ms);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()} • ${formatTime(ms)}`;
};

export const monthTitle = (year: number, month: number) => `${MONTHS[month]} ${year}`;

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export const parseNumber = (text: string): number | null => {
  const cleaned = text.replace(/,/g, '').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
};
