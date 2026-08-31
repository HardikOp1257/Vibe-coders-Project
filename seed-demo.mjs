/**
 * CarbonTrack Demo Seed Script
 * Creates a demo user + realistic receipt history across multiple months
 */

import fetch from 'node:http';
import https from 'node:https';

const BASE_URL = 'http://localhost:5000/api';

async function api(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const payload = body ? JSON.stringify(body) : null;

    const options = {
      hostname: url.hostname,
      port: url.port || 5000,
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };

    const req = fetch.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ── Demo Receipts Dataset ──────────────────────────────────────────────────────
function buildReceipts() {
  const now = new Date();

  const makeDate = (monthsAgo, day) => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - monthsAgo);
    d.setDate(day);
    return d.toISOString().split('T')[0];
  };

  return [
    // ─ Current Month ──────────────────────────────────────────────────────────
    {
      merchant: 'Big Basket',
      date: makeDate(0, 5),
      total: 1250.75,
      category: 'groceries',
      items: [
        { name: 'Amul Milk 1L', quantity: 6, price: 62, category: 'dairy' },
        { name: 'Bread Whole Wheat', quantity: 2, price: 45, category: 'bakery' },
        { name: 'Tomatoes', quantity: 1, price: 40, category: 'vegetables' },
        { name: 'Chicken Breast 500g', quantity: 2, price: 220, category: 'meat' },
        { name: 'Rice 5kg', quantity: 1, price: 280, category: 'grains' },
        { name: 'Olive Oil 500ml', quantity: 1, price: 380, category: 'condiments' },
      ],
    },
    {
      merchant: 'DMart',
      date: makeDate(0, 12),
      total: 875.50,
      category: 'groceries',
      items: [
        { name: 'Eggs (12 pack)', quantity: 2, price: 120, category: 'dairy' },
        { name: 'Butter 100g', quantity: 3, price: 55, category: 'dairy' },
        { name: 'Orange Juice 1L', quantity: 2, price: 95, category: 'beverages' },
        { name: 'Cheese Slice', quantity: 1, price: 145, category: 'dairy' },
        { name: 'Potatoes 2kg', quantity: 1, price: 60, category: 'vegetables' },
        { name: 'Lentils 1kg', quantity: 2, price: 85, category: 'grains' },
      ],
    },
    {
      merchant: 'Reliance Fresh',
      date: makeDate(0, 18),
      total: 560.00,
      category: 'groceries',
      items: [
        { name: 'Amul Taaza Milk 500ml', quantity: 8, price: 30, category: 'dairy' },
        { name: 'Spinach', quantity: 2, price: 25, category: 'vegetables' },
        { name: 'Yogurt 400g', quantity: 3, price: 52, category: 'dairy' },
        { name: 'Mutton 500g', quantity: 1, price: 320, category: 'meat' },
      ],
    },

    // ─ 1 Month Ago ────────────────────────────────────────────────────────────
    {
      merchant: 'Big Basket',
      date: makeDate(1, 3),
      total: 1450.00,
      category: 'groceries',
      items: [
        { name: 'Chicken Wings 1kg', quantity: 2, price: 280, category: 'meat' },
        { name: 'Whole Milk 1L', quantity: 5, price: 65, category: 'dairy' },
        { name: 'Banana', quantity: 2, price: 45, category: 'fruits' },
        { name: 'Brown Bread', quantity: 3, price: 48, category: 'bakery' },
        { name: 'Cheddar Cheese 200g', quantity: 2, price: 180, category: 'dairy' },
        { name: 'Oats 1kg', quantity: 1, price: 120, category: 'grains' },
      ],
    },
    {
      merchant: 'Spencer\'s',
      date: makeDate(1, 10),
      total: 2100.00,
      category: 'meat',
      items: [
        { name: 'Lamb Chops 1kg', quantity: 2, price: 680, category: 'meat' },
        { name: 'Beef Mince 500g', quantity: 2, price: 320, category: 'meat' },
        { name: 'Pork Sausages', quantity: 1, price: 280, category: 'meat' },
        { name: 'Butter 250g', quantity: 2, price: 110, category: 'dairy' },
      ],
    },
    {
      merchant: 'Nature\'s Basket',
      date: makeDate(1, 20),
      total: 680.50,
      category: 'groceries',
      items: [
        { name: 'Almond Milk 1L', quantity: 2, price: 175, category: 'beverages' },
        { name: 'Tofu 400g', quantity: 3, price: 90, category: 'grains' },
        { name: 'Quinoa 500g', quantity: 1, price: 220, category: 'grains' },
      ],
    },

    // ─ 2 Months Ago ───────────────────────────────────────────────────────────
    {
      merchant: 'More Supermarket',
      date: makeDate(2, 7),
      total: 980.00,
      category: 'groceries',
      items: [
        { name: 'Chicken Curry Cut 1kg', quantity: 2, price: 260, category: 'meat' },
        { name: 'Coconut Milk 400ml', quantity: 4, price: 70, category: 'beverages' },
        { name: 'Basmati Rice 2kg', quantity: 2, price: 160, category: 'grains' },
        { name: 'Paneer 200g', quantity: 3, price: 85, category: 'dairy' },
      ],
    },
    {
      merchant: 'Big Bazaar',
      date: makeDate(2, 15),
      total: 1800.00,
      category: 'electronics',
      items: [
        { name: 'USB Cable', quantity: 2, price: 350, category: 'electronics' },
        { name: 'Phone Case', quantity: 1, price: 250, category: 'electronics' },
        { name: 'Earphones', quantity: 1, price: 800, category: 'electronics' },
        { name: 'Screen Protector', quantity: 2, price: 200, category: 'electronics' },
      ],
    },

    // ─ 3 Months Ago ───────────────────────────────────────────────────────────
    {
      merchant: 'DMart',
      date: makeDate(3, 5),
      total: 750.00,
      category: 'groceries',
      items: [
        { name: 'Skim Milk 1L', quantity: 4, price: 58, category: 'dairy' },
        { name: 'Lentils 500g', quantity: 3, price: 75, category: 'grains' },
        { name: 'Cauliflower', quantity: 2, price: 35, category: 'vegetables' },
        { name: 'Tuna Can 180g', quantity: 4, price: 90, category: 'meat' },
        { name: 'Pasta 500g', quantity: 2, price: 65, category: 'grains' },
      ],
    },
    {
      merchant: 'Hypercity',
      date: makeDate(3, 22),
      total: 1350.00,
      category: 'groceries',
      items: [
        { name: 'Minced Beef 500g', quantity: 3, price: 300, category: 'meat' },
        { name: 'Full Cream Milk 2L', quantity: 3, price: 145, category: 'dairy' },
        { name: 'Greek Yogurt 500g', quantity: 2, price: 160, category: 'dairy' },
        { name: 'Broccoli', quantity: 3, price: 50, category: 'vegetables' },
      ],
    },

    // ─ 4 Months Ago ───────────────────────────────────────────────────────────
    {
      merchant: 'Reliance Smart',
      date: makeDate(4, 10),
      total: 620.00,
      category: 'groceries',
      items: [
        { name: 'Soymilk 1L', quantity: 3, price: 80, category: 'beverages' },
        { name: 'Brown Rice 1kg', quantity: 2, price: 90, category: 'grains' },
        { name: 'Chickpeas 500g', quantity: 2, price: 65, category: 'grains' },
        { name: 'Cabbage', quantity: 1, price: 30, category: 'vegetables' },
        { name: 'Green Tea 100g', quantity: 1, price: 140, category: 'beverages' },
      ],
    },
    {
      merchant: 'Metro Cash & Carry',
      date: makeDate(4, 25),
      total: 3200.00,
      category: 'meat',
      items: [
        { name: 'Whole Chicken 1.5kg', quantity: 4, price: 420, category: 'meat' },
        { name: 'Salmon Fillet 500g', quantity: 2, price: 480, category: 'meat' },
        { name: 'Cream Cheese 250g', quantity: 3, price: 185, category: 'dairy' },
        { name: 'Butter Salted 500g', quantity: 2, price: 185, category: 'dairy' },
      ],
    },
  ];
}

// ── Main Seed Runner ───────────────────────────────────────────────────────────
async function seed() {
  console.log('\n═══════════════════════════════════════════════════');
  console.log('       CarbonTrack Demo Data Seed Script');
  console.log('═══════════════════════════════════════════════════\n');

  // 1. Register demo user
  console.log('1. Registering demo user...');
  let token;
  const regRes = await api('POST', '/auth/register', {
    name: 'Demo User',
    email: 'demo@carbontrack.app',
    password: 'demo1234',
  });

  const getToken = (res) => res.body?.data?.token || res.body?.token;

  if (regRes.status === 201 && regRes.body.success) {
    token = getToken(regRes);
    console.log('   ✅ Demo user registered successfully!');
  } else if (regRes.status === 409) {
    // Already exists — login instead
    console.log('   ℹ️  User already exists. Logging in...');
    const loginRes = await api('POST', '/auth/login', {
      email: 'demo@carbontrack.app',
      password: 'demo1234',
    });
    if (loginRes.status === 200 && loginRes.body.success) {
      token = getToken(loginRes);
      console.log('   ✅ Logged in successfully!');
    } else {
      console.error('   ❌ Login failed:', loginRes.body);
      process.exit(1);
    }
  } else if (regRes.body.success) {
    // Some backends return 200 for register
    token = getToken(regRes);
    console.log('   ✅ Demo user registered successfully!');
  } else {
    console.error('   ❌ Registration failed:', JSON.stringify(regRes.body));
    process.exit(1);
  }

  // 2. Seed receipts
  const receipts = buildReceipts();
  console.log(`\n2. Seeding ${receipts.length} receipt records...\n`);

  let successCount = 0;
  for (const receipt of receipts) {
    const res = await api('POST', '/receipts', receipt, token);
    if (res.status === 201) {
      const carbon = res.body.data?.receipt?.totalCarbonFootprint ?? '?';
      console.log(`   ✅  ${receipt.merchant.padEnd(22)} ${receipt.date}  →  ${String(carbon).padStart(6)} kg CO₂e`);
      successCount++;
    } else {
      console.log(`   ❌  ${receipt.merchant}: ${JSON.stringify(res.body)}`);
    }
  }

  console.log('\n───────────────────────────────────────────────────');
  console.log(`   Seeded ${successCount}/${receipts.length} receipts successfully!`);

  console.log('\n3. Demo Login Credentials');
  console.log('   Email:    demo@carbontrack.app');
  console.log('   Password: demo1234');
  console.log('\n   👉 Open http://localhost:5173 → Sign In to see populated data!');
  console.log('═══════════════════════════════════════════════════\n');
}

seed().catch((err) => {
  console.error('Fatal seed error:', err);
  process.exit(1);
});
