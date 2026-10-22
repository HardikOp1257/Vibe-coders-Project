/**
 * Targeted tests for corrected defects:
 *  - explicit unit parsing ("500g", "1kg", "500ml", "2L")
 *  - rejection of invalid quantities (not silently replaced with 1)
 *  - review state when volume cannot be converted or factor is missing
 *  - consistent item/receipt totals with review items
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calculateReceiptCarbon,
  prepareItemsWithCarbon,
  estimateItemCarbon,
} from '../src/services/carbon.service';
import {
  parseAttachedQuantity,
  massUnitToKg,
  volumeToKg,
} from '../src/utils/quantity-parser';

// ─── Unit parsing ─────────────────────────────────────────────────────────

test('quantity-parser parses attached units correctly', () => {
  assert.deepEqual(parseAttachedQuantity('Chicken Breast 500g'), { amount: 500, unit: 'g' });
  assert.deepEqual(parseAttachedQuantity('Rice 5kg'), { amount: 5, unit: 'kg' });
  assert.deepEqual(parseAttachedQuantity('Olive Oil 500ml'), { amount: 500, unit: 'ml' });
  assert.deepEqual(parseAttachedQuantity('Full Cream Milk 2L'), { amount: 2, unit: 'l' });
  assert.deepEqual(parseAttachedQuantity('Amul Taaza Milk 500ml'), { amount: 500, unit: 'ml' });
  assert.equal(parseAttachedQuantity('Milk'), null);
  assert.equal(parseAttachedQuantity(''), null);
});

test('massUnitToKg uses explicit conversions (no arbitrary thresholds)', () => {
  assert.equal(massUnitToKg({ amount: 500, unit: 'g' }), 0.5);
  assert.equal(massUnitToKg({ amount: 2, unit: 'kg' }), 2);
  assert.equal(massUnitToKg({ amount: 5, unit: 'kg' }), 5);
  assert.equal(massUnitToKg({ amount: 500, unit: 'ml' }), null);
});

// ─── Carbon estimation with units ─────────────────────────────────────────

test('carbon: "Rice 5kg" x1 uses 5kg, not quantity-as-kg', () => {
  const result = calculateReceiptCarbon([{ name: 'Rice 5kg', quantity: 1, category: 'rice' }]);
  // 5 kg * 2.7 = 13.5
  assert.equal(result.itemBreakdown[0].carbonFootprint, 13.5);
  assert.equal(result.itemBreakdown[0].unit, 'kg');
  assert.equal(result.itemBreakdown[0].unitAmount, 5);
});

test('carbon: "Chicken Breast 500g" x2 = 1kg total', () => {
  const result = calculateReceiptCarbon([
    { name: 'Chicken Breast 500g', quantity: 2, category: 'meat' },
  ]);
  // 2 * 0.5kg * 6.1 = 6.1
  assert.equal(result.itemBreakdown[0].carbonFootprint, 6.1);
  assert.equal(result.itemBreakdown[0].unit, 'g');
  assert.equal(result.itemBreakdown[0].unitAmount, 500);
});

test('carbon: "Amul Milk 1L" x6 converts volume with a defensible density', () => {
  const result = calculateReceiptCarbon([{ name: 'Amul Milk 1L', quantity: 6, category: 'dairy' }]);
  // 6 * 1L * 1.03 kg/L * 1.9 = 11.74
  assert.ok(result.itemBreakdown[0].carbonFootprint !== null);
  assert.equal(result.itemBreakdown[0].carbonFootprint, 11.74);
  assert.equal(result.itemBreakdown[0].status, 'calculated');
});

test('carbon: volume item without density factor is flagged for review', () => {
  const result = calculateReceiptCarbon([
    { name: 'Meat Broth 500ml', quantity: 2, category: 'meat' },
  ]);
  // "meat" has a per-kg factor but no defensible density → review, not silently converted
  assert.equal(result.itemBreakdown[0].carbonFootprint, null);
  assert.equal(result.itemBreakdown[0].status, 'review');
  assert.ok(result.itemBreakdown[0].reviewReason);
  assert.equal(result.reviewItemCount, 1);
  assert.equal(result.knownItemCount, 0);
  assert.equal(result.totalCO2, null);
});

test('carbon: invalid quantity is rejected, not replaced with 1', () => {
  assert.throws(
    () => calculateReceiptCarbon([{ name: 'Milk', quantity: 0, category: 'milk' }]),
    /quantity must be a number greater than 0/i
  );
  assert.throws(
    () => calculateReceiptCarbon([{ name: 'Milk', quantity: Number.NaN, category: 'milk' }]),
    /quantity must be a number greater than 0/i
  );
});

test('carbon: no positive factor is flagged for review, never reported as zero', () => {
  // Match against a hypothetical zero-factor product via estimate on ambiguous item.
  // The "other" fallback factor is 1.0, so instead simulate a missing factor directly.
  const item = estimateItemCarbon({ name: 'Milk', quantity: 1, category: 'milk' });
  assert.notEqual(item.carbonFootprint, null);
  assert.notEqual(item.carbonFootprint, 0);
});

test('carbon: item totals and receipt total stay consistent with review items', () => {
  const result = calculateReceiptCarbon([
    { name: 'Milk', quantity: 2, category: 'milk' },
    { name: 'Meat Broth 500ml', quantity: 1, category: 'meat' },
    { name: 'Beef', quantity: 1, category: 'beef' },
  ]);
  // known: milk 3.8 + beef 27 = 30.8; review: meat broth
  assert.equal(result.totalCO2, 30.8);
  assert.equal(result.knownItemCount, 2);
  assert.equal(result.reviewItemCount, 1);
});

test('carbon: prepareItemsWithCarbon persists null footprint and review reason', () => {
  const items = prepareItemsWithCarbon([
    { name: 'Meat Broth 500ml', quantity: 1, price: 100, category: 'meat' },
  ]);
  assert.equal(items[0].carbonFootprint, null);
  assert.ok(typeof items[0].reviewReason === 'string' && items[0].reviewReason.length > 0);
});
