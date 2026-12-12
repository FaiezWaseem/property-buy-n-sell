import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inArea, sameArea, searchAreas } from '../src/lib/areas.ts';
import { KARACHI_AREAS } from '../src/data/karachiAreas.ts';
import { convertArea } from '../src/lib/area.ts';
import { fromUnitText, toUnitText, unitFor } from '../src/lib/amount.ts';
import { formatMoney } from '../src/lib/format.ts';
import { monthlyPayment, purchaseCost, rentalYield } from '../src/lib/finance.ts';

test('area conversions honour the regional Marla', () => {
  assert.equal(convertArea(1, 'kanal', 'marla', 225), 20);
  assert.equal(convertArea(10, 'marla', 'sqft', 272.25), 2722.5);
  assert.equal(convertArea(9, 'sqft', 'sqyd', 225), 1);
});

test('mortgage payment', () => {
  assert.equal(Math.round(monthlyPayment(380000, 6.5, 30)), 2402);
  assert.equal(monthlyPayment(1200, 0, 1), 100);
  assert.equal(monthlyPayment(0, 5, 30), 0);
});

test('purchase cost and yield', () => {
  assert.equal(purchaseCost({ price: 100000, transferPct: 2, commissionPct: 1, renovation: 5000, other: 0 }).total, 108000);
  assert.deepEqual(rentalYield(120000, 1000, 2400), { gross: 10, net: 8 });
  assert.deepEqual(rentalYield(0, 1000, 0), { gross: 0, net: 0 });
});

test('money keeps cents only for small fractional amounts', () => {
  assert.equal(formatMoney(0.8236, 'USD'), '$0.82');
  assert.equal(formatMoney(475000.4, 'USD'), '$475,000');
  assert.equal(formatMoney(12500000, 'PKR'), 'Rs 1.25 Cr');
});

test('PKR reads in Lac, Cr and Arab', () => {
  assert.equal(formatMoney(99999, 'PKR'), 'Rs 99,999');
  assert.equal(formatMoney(100000, 'PKR'), 'Rs 1 Lac');
  assert.equal(formatMoney(10000000, 'PKR'), 'Rs 1 Cr');
  assert.equal(formatMoney(1000000000, 'PKR'), 'Rs 1 Arab');
  assert.equal(formatMoney(12350000, 'PKR'), 'Rs 1.235 Cr');
});

test('amounts typed in units become full figures', () => {
  assert.equal(fromUnitText('4.75', 'cr'), '47500000');
  assert.equal(fromUnitText('1.1', 'lac'), '110000');
  assert.equal(fromUnitText('2', 'arab'), '2000000000');
  assert.equal(fromUnitText('', 'cr'), '');
  assert.equal(fromUnitText('abc', 'cr'), 'abc');
  assert.equal(toUnitText('47500000', 'cr'), '4.75');
  assert.equal(unitFor(250000), 'lac');
});

test('area search and filtering', () => {
  const areas = KARACHI_AREAS.map(([name]) => ({ name }));
  assert.deepEqual(searchAreas(areas, 'karachi 11c').map((a) => a.name).length, 3);
  assert.equal(searchAreas(areas, 'gulshan iqbal 13d').length, 2);
  assert.deepEqual(searchAreas(areas, 'nazimabad block h').map((a) => a.name), ['North Nazimabad - Block H']);
  assert.ok(sameArea('north nazimabad block h', 'North Nazimabad - Block H'));
  assert.ok(inArea('North Nazimabad - Block H', 'North Nazimabad'));
  assert.ok(!inArea('North Nazimabad', 'Nazimabad'));
  assert.ok(!inArea('Gulshan-e-Iqbal Town', 'Gulshan-e-Iqbal'));
});

test('built-in areas are unique and inside Karachi', () => {
  assert.equal(new Set(KARACHI_AREAS.map(([name]) => name)).size, KARACHI_AREAS.length);
  for (const [name, lat, lng] of KARACHI_AREAS) assert.ok(lat > 24.7 && lat < 25.2 && lng > 66.8 && lng < 67.4, name);
});
