import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aggregateCategoryCarbon, aggregateMonthlyCarbon } from '../src/services/receipt.service';

test('aggregates monthly carbon chronologically and merges receipts', () => {
  const result = aggregateMonthlyCarbon([
    { date: new Date('2026-03-02T00:00:00Z'), totalCarbonFootprint: 1.25 },
    { date: new Date('2026-01-15T00:00:00Z'), totalCarbonFootprint: 2 },
    { date: new Date('2026-03-20T00:00:00Z'), totalCarbonFootprint: 0.75 },
  ]);

  assert.deepEqual(result, [
    { month: '2026-01', carbon: 2, receipts: 1 },
    { month: '2026-03', carbon: 2, receipts: 2 },
  ]);
});

test('returns empty monthly data and sorted category totals', () => {
  assert.deepEqual(aggregateMonthlyCarbon([]), []);
  assert.deepEqual(
    aggregateCategoryCarbon([
      { category: 'other', totalCarbonFootprint: 1 },
      { category: 'groceries', totalCarbonFootprint: 3.1 },
      { category: 'groceries', totalCarbonFootprint: 0.9 },
    ]),
    [
      { category: 'groceries', carbon: 4 },
      { category: 'other', carbon: 1 },
    ]
  );
});