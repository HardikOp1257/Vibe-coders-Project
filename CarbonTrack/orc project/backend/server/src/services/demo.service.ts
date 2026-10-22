import User from '../models/User';
import Receipt from '../models/Receipt';
import { generateToken } from './auth.service';
import { createReceipt } from './receipt.service';
import { buildDemoReceipts, DEMO_EMAIL, DEMO_PASSWORD, DEMO_NAME } from './demo-data';

export interface DemoLoginResult {
  token: string;
  user: { id: string; name: string; email: string; createdAt?: Date; updatedAt?: Date };
}

/**
 * Finds or creates the dedicated demo user account.
 */
export async function ensureDemoUser() {
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
  }
  return user;
}

/**
 * Seeds demo receipts idempotently. Receipts already present for the demo
 * user (matched by merchant + date) are skipped, so repeated calls do not
 * create duplicates.
 */
export async function seedDemoReceipts(userId: string): Promise<{
  created: number;
  skipped: number;
  total: number;
}> {
  const receipts = buildDemoReceipts();

  const existing = await Receipt.find({ userId }).select('merchant date').lean();
  const existingKeys = new Set(
    existing.map((r) => `${r.merchant.trim().toLowerCase()}__${r.date.toISOString().split('T')[0]}`)
  );

  let created = 0;
  let skipped = 0;
  for (const receipt of receipts) {
    const key = `${receipt.merchant.trim().toLowerCase()}__${receipt.date}`;
    if (existingKeys.has(key)) {
      skipped += 1;
      continue;
    }
    await createReceipt({ userId, ...receipt });
    created += 1;
  }

  return { created, skipped, total: receipts.length };
}

/**
 * Resets demo data: deletes every receipt belonging to the demo account and
 * re-seeds the dataset. This affects demo records exclusively.
 */
export async function resetDemoData(userId: string): Promise<{ deleted: number; seeded: number }> {
  const deleted = (await Receipt.deleteMany({ userId })).deletedCount;
  const { created } = await seedDemoReceipts(userId);
  return { deleted, seeded: created };
}

/**
 * Demo login: ensures the demo account exists, seeds demo receipts idempotently,
 * and returns a token for the demo account. Never touches real user data.
 */
export async function loginDemo(): Promise<DemoLoginResult> {
  const user = await ensureDemoUser();
  await seedDemoReceipts(user._id.toString());
  const token = generateToken(user._id.toString());
  return {
    token,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
  };
}
