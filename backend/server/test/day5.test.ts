import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateReceiptCarbon, prepareItemsWithCarbon } from '../src/services/carbon.service';
import { matchProduct } from '../src/services/product-matching.service';
import { normalizeProductName } from '../src/services/product-normalizer';

test('normalizes common OCR product variations', () => {
  for (const value of ['AMUL MILK', 'Amul Milk', 'amul-milk', 'Amul   Milk']) {
    assert.equal(normalizeProductName(value), 'amul milk');
  }
  assert.equal(normalizeProductName('Amul Taaza Milk 1L'), 'amul taaza milk');
});

test('matches exact, keyword, category fallback, and unknown products', () => {
  assert.equal(matchProduct('milk').matchedProduct, 'milk');
  assert.equal(matchProduct('Amul Taaza Milk 1L').matchedProduct, 'milk');
  assert.equal(matchProduct('Amul Taaza 1 Ltr').matchedProduct, 'milk');
  assert.equal(matchProduct('fresh greens', 'vegetables').category, 'vegetables');
  assert.equal(matchProduct('mystery object').category, 'other');
  assert.ok(matchProduct('milk').confidence > 0);
});

test('calculates decimal, zero, estimated, and multiple item carbon', () => {
  const report = calculateReceiptCarbon([
    { name: 'Milk', quantity: 2, category: 'milk' },
    { name: 'Rice', quantity: 0.5, category: 'rice', quantityEstimated: true },
  ]);
  assert.equal(report.itemBreakdown[0].carbonFootprint, 3.8);
  assert.equal(report.itemBreakdown[1].quantityEstimated, true);
  assert.equal(report.totalCO2, 5.15);

  const estimated = prepareItemsWithCarbon([{ name: 'Milk', quantity: 1, price: 2, category: 'milk', quantityEstimated: true }])[0];
  assert.equal(estimated.quantityEstimated, true);
  assert.equal(estimated.unit, 'kg');
});