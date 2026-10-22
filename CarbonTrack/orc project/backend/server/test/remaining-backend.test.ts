import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User';
import Receipt from '../src/models/Receipt';
import { calculateCarbonScore, getEnvironmentalImpact } from '../src/services/carbon-score.service';
import { getRecommendations } from '../src/services/recommendation.service';
import { getAllTips, getDailyTip, getCategories, getPersonalizedTips } from '../src/services/eco-tips.service';
import { processAssistantMessage } from '../src/services/assistant.service';

let mongoServer: MongoMemoryServer;
let userIdA: string;
let userIdB: string;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  const userA = await User.create({
    name: 'User Alpha',
    email: 'alpha@example.com',
    password: 'Password123!',
  });
  userIdA = userA._id.toString();

  const userB = await User.create({
    name: 'User Beta',
    email: 'beta@example.com',
    password: 'Password123!',
  });
  userIdB = userB._id.toString();
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('1. Carbon Score & Environmental Impact Unit Tests', () => {
  test('calculateCarbonScore reports no_data for 0 receipts (not excellent)', () => {
    const scoreResult = calculateCarbonScore(0, 0);
    assert.strictEqual(scoreResult.score, null);
    assert.strictEqual(scoreResult.level, 'no_data');
    assert.strictEqual(typeof scoreResult.explanation, 'string');
    assert.strictEqual(scoreResult.baselineKg, 100);
  });

  test('calculateCarbonScore gives excellent only for genuine zero emissions with data', () => {
    const zeroWithData = calculateCarbonScore(0, 3);
    assert.strictEqual(zeroWithData.score, 100);
    assert.strictEqual(zeroWithData.level, 'excellent');
  });

  test('calculateCarbonScore produces deterministic score in 0-100 range', () => {
    const scoreLow = calculateCarbonScore(25, 2);
    assert.ok(scoreLow.score >= 80 && scoreLow.score <= 100);
    assert.strictEqual(scoreLow.level, 'excellent');

    const scoreMedium = calculateCarbonScore(75, 5);
    assert.ok(scoreMedium.score >= 50 && scoreMedium.score <= 80);
    assert.strictEqual(scoreMedium.level, 'good');

    const scoreHigh = calculateCarbonScore(150, 10);
    assert.ok(scoreHigh.score >= 0 && scoreHigh.score < 50);
  });

  test('getEnvironmentalImpact aggregates metrics and equivalencies for user', async () => {
    await Receipt.create({
      userId: userIdA,
      merchant: 'Fresh Grocery',
      date: new Date(),
      total: 50,
      category: 'groceries',
      totalCarbonFootprint: 21.77,
      items: [
        {
          name: 'Amul Taaza Milk',
          normalizedName: 'milk',
          quantity: 2,
          quantityEstimated: false,
          unit: 'l',
          price: 50,
          category: 'dairy',
          matchedProduct: 'milk',
          carbonFactor: 1.9,
          matchingConfidence: 0.9,
          carbonFootprint: 3.8,
        },
      ],
    });

    const impactA = await getEnvironmentalImpact(userIdA);
    assert.strictEqual(impactA.receiptCount, 1);
    assert.strictEqual(impactA.totalCarbonKg, 21.77);
    assert.strictEqual(impactA.equivalencies.treeYearsToAbsorb, 1);
    assert.ok(impactA.equivalencies.kmDrivenByCar > 0);
    assert.ok(impactA.equivalencies.smartphoneCharges > 0);

    const impactB = await getEnvironmentalImpact(userIdB);
    assert.strictEqual(impactB.receiptCount, 0);
    assert.strictEqual(impactB.totalCarbonKg, 0);
    assert.strictEqual(impactB.carbonScore.score, null);
    assert.strictEqual(impactB.carbonScore.level, 'no_data');
  });
});

describe('2. Sustainable Shopping Recommendations Unit Tests', () => {
  test('returns curated recommendations for empty user history', async () => {
    const recs = await getRecommendations(userIdB);
    assert.ok(Array.isArray(recs));
    assert.ok(recs.length >= 2);
    assert.ok(recs.some((r) => r.category === 'meat'));
  });

  test('generates user-specific recommendations from actual receipt categories', async () => {
    const recsA = await getRecommendations(userIdA);
    assert.ok(Array.isArray(recsA));
    assert.ok(recsA.length > 0);
  });
});

describe('3. Eco-Tips Unit Tests', () => {
  test('getAllTips returns dataset and filters by category', () => {
    const all = getAllTips();
    assert.ok(all.length >= 5);

    const dairyTips = getAllTips('dairy');
    assert.ok(dairyTips.every((t) => t.category.toLowerCase() === 'dairy'));
  });

  test('getDailyTip returns deterministic tip for day of year', () => {
    const tip1 = getDailyTip();
    const tip2 = getDailyTip();
    assert.strictEqual(tip1.id, tip2.id);
  });

  test('getCategories returns unique category list', () => {
    const cats = getCategories();
    assert.ok(cats.includes('food'));
    assert.ok(cats.includes('dairy'));
  });

  test('getPersonalizedTips isolates user categories', async () => {
    const tipsA = await getPersonalizedTips(userIdA);
    assert.ok(tipsA.length >= 3);
  });
});

describe('4. AI Assistant Unit Tests', () => {
  test('handles monthly carbon query', async () => {
    const res = await processAssistantMessage(userIdA, 'What is my carbon footprint this month?');
    assert.strictEqual(res.intent, 'monthly_carbon');
    assert.ok(res.message.includes('current month'));
    assert.ok(res.data);
  });

  test('handles carbon score query', async () => {
    const res = await processAssistantMessage(userIdA, 'What is my carbon score?');
    assert.strictEqual(res.intent, 'carbon_score');
    assert.ok(res.message.includes('carbon score'));
  });

  test('handles top category query', async () => {
    const res = await processAssistantMessage(userIdA, 'Which category produces the most emissions?');
    assert.strictEqual(res.intent, 'top_category');
    assert.ok(res.message.includes('dairy'));
  });

  test('handles receipt count query', async () => {
    const res = await processAssistantMessage(userIdA, 'How many receipts did I upload?');
    assert.strictEqual(res.intent, 'receipt_count');
    assert.ok(res.message.includes('1 receipt(s)'));
  });

  test('handles reduction advice query', async () => {
    const res = await processAssistantMessage(userIdA, 'How can I reduce my carbon footprint?');
    assert.strictEqual(res.intent, 'reduction_advice');
    assert.ok(res.message.includes('recommendation'));
  });

  test('handles empty message safely', async () => {
    const res = await processAssistantMessage(userIdA, '   ');
    assert.strictEqual(res.intent, 'unknown');
  });

  test('enforces cross-user isolation for assistant queries', async () => {
    const resB = await processAssistantMessage(userIdB, 'How many receipts did I upload?');
    assert.strictEqual(resB.intent, 'receipt_count');
    assert.ok(resB.message.includes('0 receipt(s)'));
  });
});
