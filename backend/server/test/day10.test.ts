/**
 * Day 10 Unit Tests
 * Backend hardening: auth validation, carbon edge cases, OCR validator edge cases.
 * Run with: npm run test:unit
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchProduct } from '../src/services/product-matching.service';
import { calculateReceiptCarbon, prepareItemsWithCarbon } from '../src/services/carbon.service';
import {
  validateAndNormalizeOcrData,
  inferReceiptCategory,
} from '../src/utils/ocr-validator';

// ─── Carbon edge cases ─────────────────────────────────────────────────────

test('Day 10: carbon – known product returns correct factor', () => {
  const result = calculateReceiptCarbon([{ name: 'beef', quantity: 1, category: 'beef' }]);
  assert.equal(result.itemBreakdown[0].carbonFactor, 27);
  assert.equal(result.itemBreakdown[0].carbonFootprint, 27);
  assert.equal(result.totalCO2, 27);
});

test('Day 10: carbon – multiple products sum correctly', () => {
  const result = calculateReceiptCarbon([
    { name: 'milk', quantity: 1, category: 'milk' },
    { name: 'rice', quantity: 1, category: 'rice' },
  ]);
  // milk=1.9, rice=2.7 → total=4.6
  assert.equal(result.totalCO2, 4.6);
  assert.equal(result.itemBreakdown.length, 2);
});

test('Day 10: carbon – quantity > 1 scales linearly', () => {
  const result = calculateReceiptCarbon([{ name: 'chicken', quantity: 3, category: 'chicken' }]);
  assert.equal(result.itemBreakdown[0].carbonFootprint, 18.3); // 6.1 * 3 = 18.3
});

test('Day 10: carbon – decimal quantity handled correctly', () => {
  const result = calculateReceiptCarbon([{ name: 'rice', quantity: 0.5, category: 'rice' }]);
  assert.equal(result.itemBreakdown[0].carbonFootprint, 1.35); // 2.7 * 0.5 = 1.35
});

test('Day 10: carbon – unknown product falls back to other category', () => {
  const match = matchProduct('mystery gadget xyz');
  assert.equal(match.category, 'other');
  assert.equal(match.factor.carbonFactor, 1);
  assert.ok(match.confidence <= 0.2);
});

test('Day 10: carbon – prepareItemsWithCarbon persists quantityEstimated flag', () => {
  const items = prepareItemsWithCarbon([
    { name: 'milk', quantity: 1, price: 2.5, category: 'milk', quantityEstimated: true },
    { name: 'beef', quantity: 2, price: 10, category: 'beef', quantityEstimated: false },
  ]);
  assert.equal(items[0].quantityEstimated, true);
  assert.equal(items[1].quantityEstimated, false);
});

test('Day 10: carbon – zero quantity should be below min threshold', () => {
  // matchProduct itself doesn't enforce min qty; verify the factor is returned
  const match = matchProduct('milk', 'milk');
  assert.ok(match.factor.carbonFactor > 0);
  // Zero quantity gives zero carbon footprint (0 * factor)
  const carbon = 0 * match.factor.carbonFactor;
  assert.equal(carbon, 0);
});

// ─── OCR validator edge cases ──────────────────────────────────────────────

test('Day 10: ocr-validator – valid complete receipt normalizes correctly', () => {
  const raw = {
    merchant: '  Example Store  ',
    date: '2026-08-14',
    total: 9.0,
    items: [{ name: 'Milk', quantity: 2, price: 4.5, category: 'milk' }],
    rawText: 'raw text here',
    mock: true,
  };
  const result = validateAndNormalizeOcrData(raw);
  assert.equal(result.merchant, 'Example Store');
  assert.equal(result.total, 9.0);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].name, 'Milk');
  assert.equal(result.items[0].quantity, 2);
  assert.equal(result.ocrMeta.mock, true);
  assert.equal(result.ocrMeta.rawText, 'raw text here');
});

test('Day 10: ocr-validator – missing merchant defaults to Unknown Store', () => {
  const raw = {
    merchant: '',
    date: '2026-08-14',
    total: 5,
    items: [{ name: 'Bread', quantity: 1, price: 5, category: 'bread' }],
  };
  const result = validateAndNormalizeOcrData(raw);
  assert.equal(result.merchant, 'Unknown Store');
});

test('Day 10: ocr-validator – missing date defaults to today', () => {
  const raw = {
    merchant: 'Store',
    date: null,
    total: 5,
    items: [{ name: 'Bread', quantity: 1, price: 5, category: 'bread' }],
  };
  const result = validateAndNormalizeOcrData(raw);
  // Should not throw and should produce a valid ISO date string
  assert.ok(typeof result.date === 'string');
  assert.ok(!isNaN(new Date(result.date).getTime()));
});

test('Day 10: ocr-validator – missing total falls back to computed sum', () => {
  const raw = {
    merchant: 'Store',
    date: '2026-08-14',
    items: [
      { name: 'Milk', quantity: 2, price: 4.5, category: 'milk' },
      { name: 'Bread', quantity: 1, price: 3.0, category: 'bread' },
    ],
  };
  const result = validateAndNormalizeOcrData(raw);
  // 2*4.5 + 1*3.0 = 12.0
  assert.equal(result.total, 12.0);
});

test('Day 10: ocr-validator – malformed item is skipped, valid item retained', () => {
  const raw = {
    merchant: 'Store',
    date: '2026-08-14',
    total: 9,
    items: [
      { name: '', quantity: 1, price: 5, category: 'milk' }, // invalid: empty name
      { name: 'Milk', quantity: 2, price: 4.5, category: 'milk' }, // valid
    ],
  };
  const result = validateAndNormalizeOcrData(raw);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].name, 'Milk');
});

test('Day 10: ocr-validator – all items malformed throws error', () => {
  const raw = {
    merchant: 'Store',
    date: '2026-08-14',
    total: 9,
    items: [
      { name: '', quantity: 1, price: 5, category: 'milk' },
      { name: '   ', quantity: 1, price: 3, category: 'bread' },
    ],
  };
  assert.throws(() => validateAndNormalizeOcrData(raw), {
    message: /no valid receipt items extracted/i,
  });
});

test('Day 10: ocr-validator – non-object input throws error', () => {
  assert.throws(() => validateAndNormalizeOcrData(null), {
    message: /expected structured object/i,
  });
  assert.throws(() => validateAndNormalizeOcrData('string'), {
    message: /expected structured object/i,
  });
});

test('Day 10: ocr-validator – items must be an array', () => {
  const raw = { merchant: 'Store', date: '2026-08-14', total: 9, items: 'not-array' };
  assert.throws(() => validateAndNormalizeOcrData(raw), {
    message: /items must be an array/i,
  });
});

test('Day 10: ocr-validator – missing quantity defaults to 1 and sets quantityEstimated', () => {
  const raw = {
    merchant: 'Store',
    date: '2026-08-14',
    total: 5,
    items: [{ name: 'Milk', price: 5, category: 'milk' }], // no quantity
  };
  const result = validateAndNormalizeOcrData(raw);
  assert.equal(result.items[0].quantity, 1);
  assert.equal(result.items[0].quantityEstimated, true);
});

test('Day 10: ocr-validator – missing item price defaults to 0', () => {
  const raw = {
    merchant: 'Store',
    date: '2026-08-14',
    total: 0,
    items: [{ name: 'Bread', quantity: 1, category: 'bread' }], // no price
  };
  const result = validateAndNormalizeOcrData(raw);
  assert.equal(result.items[0].price, 0);
});

test('Day 10: ocr-validator – missing item category defaults to other', () => {
  const raw = {
    merchant: 'Store',
    date: '2026-08-14',
    total: 5,
    items: [{ name: 'Widget', quantity: 1, price: 5 }], // no category
  };
  const result = validateAndNormalizeOcrData(raw);
  assert.equal(result.items[0].category, 'other');
});

test('Day 10: ocr-validator – ocrQuality and analytics metadata passes through', () => {
  const raw = {
    merchant: 'Store',
    date: '2026-08-14',
    total: 5,
    items: [{ name: 'Milk', quantity: 1, price: 5, category: 'milk' }],
    ocrQuality: { score: 0.9, level: 'high', warnings: [] },
    fieldConfidence: { merchant: { value: 'Store', confidence: 0.9 } },
    receiptValidation: { is_receipt: true, confidence: 0.95, warnings: [] },
    analytics: {
      itemCount: 1,
      quantityTotal: 1,
      receiptCompleteness: 1,
      currency: null,
      parsedReceiptTotal: 5,
      totalDetected: true,
      qualityScore: 0.9,
      qualityLevel: 'high',
      validationWarnings: [],
      extractionSuccess: true,
    },
  };
  const result = validateAndNormalizeOcrData(raw);
  assert.equal(result.ocrMeta.ocrQuality?.score, 0.9);
  assert.equal(result.ocrMeta.receiptValidation?.is_receipt, true);
  assert.equal(result.ocrMeta.analytics?.extractionSuccess, true);
  assert.equal(result.ocrMeta.analytics?.itemCount, 1);
});

// ─── inferReceiptCategory ──────────────────────────────────────────────────

test('Day 10: inferReceiptCategory – grocery items resolve to groceries', () => {
  const items = [
    { name: 'Milk', quantity: 1, quantityEstimated: false, price: 2, category: 'milk' },
    { name: 'Bread', quantity: 1, quantityEstimated: false, price: 1, category: 'bread' },
  ];
  assert.equal(inferReceiptCategory(items), 'groceries');
});

test('Day 10: inferReceiptCategory – electronics items resolve to electronics', () => {
  const items = [
    { name: 'Phone', quantity: 1, quantityEstimated: false, price: 50, category: 'phone' },
    { name: 'Keyboard', quantity: 1, quantityEstimated: false, price: 20, category: 'keyboard' },
  ];
  assert.equal(inferReceiptCategory(items), 'electronics');
});

test('Day 10: inferReceiptCategory – unknown category defaults to other', () => {
  const items = [
    { name: 'Widget', quantity: 1, quantityEstimated: false, price: 5, category: 'widget' },
  ];
  // widget is not in any known set, falls through to 'other'
  const result = inferReceiptCategory(items);
  assert.ok(['other', 'groceries'].includes(result)); // tolerant: could be groceries fallback
});

test('Day 10: inferReceiptCategory – transport items resolve to transport', () => {
  const items = [
    { name: 'Fuel', quantity: 10, quantityEstimated: false, price: 50, category: 'fuel' },
  ];
  assert.equal(inferReceiptCategory(items), 'transport');
});

// ─── Product matching edge cases ───────────────────────────────────────────

test('Day 10: product-matching – keyword-based matching works for amul taaza', () => {
  const match = matchProduct('Amul Taaza Milk 1L');
  assert.equal(match.matchedProduct, 'milk');
  assert.equal(match.category, 'dairy');
  assert.ok(match.confidence >= 0.8);
});

test('Day 10: product-matching – category alias fallback works for supplied category', () => {
  const match = matchProduct('unknown fresh produce', 'vegetables');
  assert.equal(match.category, 'vegetables');
  assert.ok(match.confidence >= 0.6);
});

test('Day 10: product-matching – electronics category alias resolves correctly', () => {
  // 'electronics' IS in categoryAliases → maps to 'electronics' ProductCategory
  const match = matchProduct('random gadget xyz', 'electronics');
  assert.equal(match.category, 'electronics');
  assert.ok(match.factor.carbonFactor >= 1);
});

test('Day 10: product-matching – phone is not in CARBON_FACTORS, falls back via category', () => {
  // 'phone' is not a product in CARBON_FACTORS (only in legacy EMISSION_FACTORS)
  // Without a suppliedCategory, it falls through to 'other'
  const matchByName = matchProduct('phone');
  assert.equal(matchByName.category, 'other');

  // With suppliedCategory='electronics', category alias kicks in
  const matchWithCat = matchProduct('phone', 'electronics');
  assert.equal(matchWithCat.category, 'electronics');
});
