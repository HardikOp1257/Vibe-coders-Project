/**
 * CarbonTrack Demo Seed Script
 *
 * Delegates to the backend demo endpoints so the demo dataset lives in a
 * single place (backend/server/src/services/demo-data.ts) and seeding is
 * idempotent.
 *
 * Usage (backend must be running):
 *   node seed-demo.mjs            # ensure demo account + seed idempotently
 *   node seed-demo.mjs --reset    # delete demo receipts and re-seed
 */

import http from 'node:http';

const BASE_URL = process.env.CARBONTRACK_API_URL || 'http://localhost:5000/api';

function api(method, path, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 5000,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    };

    const req = http.request(options, (res) => {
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
    req.end();
  });
}

async function seed() {
  console.log('\n═══════════════════════════════════════════════════');
  console.log('       CarbonTrack Demo Data Seed Script');
  console.log('═══════════════════════════════════════════════════\n');

  const doReset = process.argv.includes('--reset');

  if (doReset) {
    const loginRes = await api('POST', '/demo/login');
    const token = loginRes.body?.data?.token;
    if (!token) {
      console.error('❌ Demo login failed:', JSON.stringify(loginRes.body));
      process.exit(1);
    }
    const resetRes = await api('POST', '/demo/reset', token);
    if (resetRes.status === 200 && resetRes.body?.success) {
      console.log(`✅ Demo data reset: ${resetRes.body.data.deleted} receipts removed, ${resetRes.body.data.seeded} re-seeded.`);
    } else {
      console.error('❌ Demo reset failed:', JSON.stringify(resetRes.body));
      process.exit(1);
    }
  }

  console.log('1. Preparing demo account & idempotently seeding receipts...');
  const loginRes = await api('POST', '/demo/login');
  if (loginRes.status === 200 && loginRes.body?.success) {
    console.log(`   ✅ Demo account ready (${loginRes.body.data.user.email})`);
  } else {
    console.error('❌ Demo login failed:', JSON.stringify(loginRes.body));
    process.exit(1);
  }

  console.log('\n2. Demo Login Credentials');
  console.log('   Email:    demo@carbontrack.app');
  console.log('   Password: demo1234');
  console.log('\n   👉 Open http://localhost:5173 and choose "Try Demo" to view populated data!');
  console.log('═══════════════════════════════════════════════════\n');
}

seed().catch((err) => {
  console.error('Fatal seed error:', err);
  process.exit(1);
});
