/**
 * CarbonTrack demo dataset.
 *
 * These are synthetic sample receipts, clearly intended for the dedicated demo
 * account only. Prices are in INR to match the Indian demonstration retailers
 * (Big Basket, DMart, Reliance Fresh, etc.).
 */

export interface DemoReceipt {
  merchant: string;
  monthsAgo: number;
  day: number;
  category: string;
  currency?: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    category: string;
  }>;
}

export const DEMO_RECEIPTS: DemoReceipt[] = [
  // ─ Current Month ─
  {
    merchant: 'Big Basket',
    monthsAgo: 0,
    day: 5,
    category: 'groceries',
    items: [
      { name: 'Amul Milk 1L', quantity: 6, price: 62, category: 'dairy' },
      { name: 'Bread Whole Wheat', quantity: 2, price: 45, category: 'grains' },
      { name: 'Tomatoes', quantity: 1, price: 40, category: 'vegetables' },
      { name: 'Chicken Breast 500g', quantity: 2, price: 220, category: 'meat' },
      { name: 'Rice 5kg', quantity: 1, price: 280, category: 'grains' },
      { name: 'Olive Oil 500ml', quantity: 1, price: 380, category: 'beverages' },
    ],
  },
  {
    merchant: 'DMart',
    monthsAgo: 0,
    day: 12,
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
    monthsAgo: 0,
    day: 18,
    category: 'groceries',
    items: [
      { name: 'Amul Taaza Milk 500ml', quantity: 8, price: 30, category: 'dairy' },
      { name: 'Spinach', quantity: 2, price: 25, category: 'vegetables' },
      { name: 'Yogurt 400g', quantity: 3, price: 52, category: 'dairy' },
      { name: 'Mutton 500g', quantity: 1, price: 320, category: 'meat' },
    ],
  },

  // ─ 1 Month Ago ─
  {
    merchant: 'Big Basket',
    monthsAgo: 1,
    day: 3,
    category: 'groceries',
    items: [
      { name: 'Chicken Wings 1kg', quantity: 2, price: 280, category: 'meat' },
      { name: 'Whole Milk 1L', quantity: 5, price: 65, category: 'dairy' },
      { name: 'Banana', quantity: 2, price: 45, category: 'fruits' },
      { name: 'Brown Bread', quantity: 3, price: 48, category: 'grains' },
      { name: 'Cheddar Cheese 200g', quantity: 2, price: 180, category: 'dairy' },
      { name: 'Oats 1kg', quantity: 1, price: 120, category: 'grains' },
    ],
  },
  {
    merchant: "Spencer's",
    monthsAgo: 1,
    day: 10,
    category: 'groceries',
    items: [
      { name: 'Lamb Chops 1kg', quantity: 2, price: 680, category: 'meat' },
      { name: 'Beef Mince 500g', quantity: 2, price: 320, category: 'meat' },
      { name: 'Pork Sausages', quantity: 1, price: 280, category: 'meat' },
      { name: 'Butter 250g', quantity: 2, price: 110, category: 'dairy' },
    ],
  },
  {
    merchant: "Nature's Basket",
    monthsAgo: 1,
    day: 20,
    category: 'groceries',
    items: [
      { name: 'Almond Milk 1L', quantity: 2, price: 175, category: 'beverages' },
      { name: 'Tofu 400g', quantity: 3, price: 90, category: 'grains' },
      { name: 'Quinoa 500g', quantity: 1, price: 220, category: 'grains' },
    ],
  },

  // ─ 2 Months Ago ─
  {
    merchant: 'More Supermarket',
    monthsAgo: 2,
    day: 7,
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
    monthsAgo: 2,
    day: 15,
    category: 'electronics',
    items: [
      { name: 'USB Cable', quantity: 2, price: 350, category: 'electronics' },
      { name: 'Phone Case', quantity: 1, price: 250, category: 'electronics' },
      { name: 'Earphones', quantity: 1, price: 800, category: 'electronics' },
      { name: 'Screen Protector', quantity: 2, price: 200, category: 'electronics' },
    ],
  },

  // ─ 3 Months Ago ─
  {
    merchant: 'DMart',
    monthsAgo: 3,
    day: 5,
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
    monthsAgo: 3,
    day: 22,
    category: 'groceries',
    items: [
      { name: 'Minced Beef 500g', quantity: 3, price: 300, category: 'meat' },
      { name: 'Full Cream Milk 2L', quantity: 3, price: 145, category: 'dairy' },
      { name: 'Greek Yogurt 500g', quantity: 2, price: 160, category: 'dairy' },
      { name: 'Broccoli', quantity: 3, price: 50, category: 'vegetables' },
    ],
  },

  // ─ 4 Months Ago ─
  {
    merchant: 'Reliance Smart',
    monthsAgo: 4,
    day: 10,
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
    monthsAgo: 4,
    day: 25,
    category: 'groceries',
    items: [
      { name: 'Whole Chicken 1.5kg', quantity: 4, price: 420, category: 'meat' },
      { name: 'Salmon Fillet 500g', quantity: 2, price: 480, category: 'meat' },
      { name: 'Cream Cheese 250g', quantity: 3, price: 185, category: 'dairy' },
      { name: 'Butter Salted 500g', quantity: 2, price: 185, category: 'dairy' },
    ],
  },
];

/**
 * Builds the demo receipts with concrete dates and computed totals.
 * Dates are relative to "now" so the demo always includes current-month data.
 */
export function buildDemoReceipts(): Array<{
  merchant: string;
  date: string;
  total: number;
  category: string;
  currency: string;
  items: Array<{ name: string; quantity: number; price: number; category: string }>;
}> {
  const now = new Date();

  const makeDate = (monthsAgo: number, day: number) => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - monthsAgo);
    d.setDate(day);
    return d.toISOString().split('T')[0];
  };

  return DEMO_RECEIPTS.map((receipt) => {
    const date = makeDate(receipt.monthsAgo, receipt.day);
    const total = Math.round(
      receipt.items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0) * 100
    ) / 100;
    return {
      merchant: receipt.merchant,
      date,
      total,
      category: receipt.category,
      currency: receipt.currency ?? 'INR',
      items: receipt.items,
    };
  });
}

export const DEMO_EMAIL = 'demo@carbontrack.app';
export const DEMO_PASSWORD = 'demo1234';
export const DEMO_NAME = 'Demo User';
