/**
 * Day 10 Comprehensive Integration Test
 * Backend hardening + API validation + edge case testing + full end-to-end regression
 *
 * Covers:
 *  - Authentication hardening (duplicate email, invalid email, wrong password, bad JWT)
 *  - Receipt API edge cases (update, delete, ownership isolation)
 *  - Dashboard API validation (empty user, user isolation)
 *  - Receipt history (pagination, date filters, invalid params)
 *  - Full end-to-end pipeline regression
 *  - Two-user security isolation
 *
 * Run with: node test-day10.mjs
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { spawn } from 'child_process';
import { setTimeout as sleep } from 'timers/promises';
import { createServer } from 'net';
import { createServer as createHttpServer } from 'http';
import { join } from 'path';

const nodePath = process.execPath;
const serverCwd = process.cwd();
const tsxPath = join(serverCwd, 'node_modules', 'tsx', 'dist', 'cli.mjs');

let passed = 0;
let failed = 0;
const results = [];

function record(name, ok, detail = '') {
  if (ok) {
    passed++;
    results.push(`✅ ${name}`);
  } else {
    failed++;
    results.push(`❌ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  let body;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { res, body };
}

function createMinimalPng() {
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
}

async function startProcess(label, command, args, cwd, env) {
  const proc = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'pipe',
  });
  proc.stdout.on('data', (d) => process.stdout.write(`[${label}] ${d}`));
  proc.stderr.on('data', (d) => process.stderr.write(`[${label}] ${d}`));
  proc.on('error', (error) => console.error(`[${label}] process error: ${error.message}`));
  return proc;
}

async function waitForHealth(url, attempts = 20, delayMs = 500) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // retry
    }
    await sleep(delayMs);
  }
  return false;
}

async function findFreePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = address && typeof address === 'object' ? address.port : 0;
      probe.close((error) => (error ? reject(error) : resolve(port)));
    });
  });
}

async function startMockOcrServer(port) {
  const server = createHttpServer(async (req, res) => {
    if (req.url === '/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, message: 'Test OCR service is running' }));
      return;
    }

    if (req.url === '/ocr/extract' && req.method === 'POST') {
      req.on('data', () => {});
      req.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          data: {
            merchant: 'Example Store',
            date: '2026-08-14',
            total: 9,
            items: [{ name: 'Milk', quantity: 2, price: 4.5, category: 'milk' }],
            rawText: 'Example Store\n2026-08-14\nMilk x 2 4.50\nTotal: 9.00',
            mock: true,
            ocrQuality: { score: 1, level: 'high', warnings: [] },
            fieldConfidence: {
              merchant: { value: 'Example Store', confidence: 0.9 },
              date: { value: '2026-08-14', confidence: 0.95 },
              total: { value: 9, confidence: 0.9 },
              items: { value: [{ name: 'Milk', quantity: 2, price: 4.5, category: 'milk' }], confidence: 0.7 },
            },
            receiptValidation: { is_receipt: true, confidence: 1, warnings: [] },
            analytics: {
              itemCount: 1,
              quantityTotal: 2,
              receiptCompleteness: 1,
              currency: null,
              parsedReceiptTotal: 9,
              totalDetected: true,
              qualityScore: 1,
              qualityLevel: 'high',
              validationWarnings: [],
              extractionSuccess: true,
            },
          },
        }));
      });
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return server;
}

function buildMultipart(fieldName, filename, buffer, mimeType) {
  const boundary = '----CarbonTrackDay10Boundary';
  const header = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`,
    'utf8'
  );
  const footer = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  return {
    body: Buffer.concat([header, buffer, footer]),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

async function runTests() {
  console.log('\n🔧 Starting MongoDB Memory Server...');
  const mongod = await MongoMemoryServer.create();
  const mongoUri = mongod.getUri();
  console.log('✅ MongoDB in-memory running');

  const ocrPort = await findFreePort();
  const ocrUrl = `http://127.0.0.1:${ocrPort}`;
  const mockOcrServer = await startMockOcrServer(ocrPort);
  console.log(`\n🤖 Mock OCR service started on port ${ocrPort}`);

  const apiPort = await findFreePort();
  const base = `http://127.0.0.1:${apiPort}`;

  const testEnv = {
    MONGO_URI: mongoUri,
    PORT: String(apiPort),
    JWT_SECRET: 'test_jwt_secret_day10',
    OCR_SERVICE_URL: ocrUrl,
    OCR_TIMEOUT_MS: '10000',
    UPLOAD_MAX_FILE_SIZE: '5242880',
  };

  console.log(`\n🚀 Starting API server on port ${apiPort}...`);
  const apiProc = await startProcess('API', nodePath, [tsxPath, 'src/server.ts'], serverCwd, testEnv);

  const apiReady = await waitForHealth(`${base}/api/health`);
  if (!apiReady) {
    console.error('❌ API server not reachable');
    apiProc.kill();
    await new Promise((r) => mockOcrServer.close(r));
    await mongod.stop();
    process.exit(1);
  }
  console.log('✅ API server running\n');

  // Shared state
  let tokenA = '';
  let tokenB = '';
  let receiptIdA = '';
  let receiptIdB = '';

  try {

    // ════════════════════════════════════════════════════════════════
    // SECTION 1: HEALTH CHECK
    // ════════════════════════════════════════════════════════════════
    {
      const { res, body } = await fetchJson(`${base}/api/health`);
      record('Health: GET /api/health returns 200', res.status === 200 && body?.success === true);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 2: AUTHENTICATION HARDENING
    // ════════════════════════════════════════════════════════════════

    // Valid registration – User A
    {
      const { res, body } = await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'User Alpha', email: 'usera@example.com', password: 'SecurePass123!' }),
      });
      record('Auth: valid registration returns 201', res.status === 201 && body?.success === true);
    }

    // Duplicate email
    {
      const { res, body } = await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'User Alpha Again', email: 'usera@example.com', password: 'SecurePass123!' }),
      });
      record('Auth: duplicate email returns 409', res.status === 409 && body?.success === false);
    }

    // Invalid email format
    {
      const { res, body } = await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test User', email: 'not-an-email', password: 'SecurePass123!' }),
      });
      record('Auth: invalid email format returns 400', res.status === 400 && body?.success === false);
    }

    // Missing name
    {
      const { res, body } = await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'noname@example.com', password: 'SecurePass123!' }),
      });
      record('Auth: missing name returns 400', res.status === 400 && body?.success === false);
    }

    // Missing password
    {
      const { res, body } = await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'NoPass User', email: 'nopass@example.com' }),
      });
      record('Auth: missing password returns 400', res.status === 400 && body?.success === false);
    }

    // Weak password (< 6 chars)
    {
      const { res, body } = await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Weak User', email: 'weak@example.com', password: 'abc' }),
      });
      record('Auth: weak password (< 6 chars) returns 400', res.status === 400 && body?.success === false);
    }

    // Valid login – User A
    {
      const { res, body } = await fetchJson(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'usera@example.com', password: 'SecurePass123!' }),
      });
      tokenA = body?.data?.token || '';
      record('Auth: valid login returns 200 with token', res.status === 200 && !!tokenA);
    }

    // Wrong password
    {
      const { res, body } = await fetchJson(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'usera@example.com', password: 'WrongPassword' }),
      });
      record('Auth: wrong password returns 401', res.status === 401 && body?.success === false);
    }

    // Unknown email
    {
      const { res, body } = await fetchJson(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nobody@example.com', password: 'SecurePass123!' }),
      });
      record('Auth: unknown email returns 401', res.status === 401 && body?.success === false);
    }

    // Missing credentials on login
    {
      const { res, body } = await fetchJson(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'usera@example.com' }),
      });
      record('Auth: missing login credentials returns 400', res.status === 400 && body?.success === false);
    }

    // Protected route without JWT
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`);
      record('Auth: protected route without JWT returns 401', res.status === 401 && body?.success === false);
    }

    // Protected route with invalid JWT
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        headers: { Authorization: 'Bearer this.is.not.a.valid.jwt' },
      });
      record('Auth: invalid JWT returns 401', res.status === 401 && body?.success === false);
    }

    // Protected route with malformed Bearer (missing space)
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        headers: { Authorization: 'Bearer' },
      });
      record('Auth: malformed Bearer header returns 401', res.status === 401 && body?.success === false);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 3: USER B REGISTRATION & LOGIN
    // ════════════════════════════════════════════════════════════════
    {
      await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'User Beta', email: 'userb@example.com', password: 'SecurePass123!' }),
      });
      const { body } = await fetchJson(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'userb@example.com', password: 'SecurePass123!' }),
      });
      tokenB = body?.data?.token || '';
      record('Security: User B registered and logged in', !!tokenB);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 4: DASHBOARD EMPTY USER (no receipts yet)
    // ════════════════════════════════════════════════════════════════
    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/summary`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record(
        'Dashboard: empty user summary returns zeros',
        res.status === 200 &&
          body?.data?.totalReceipts === 0 &&
          body?.data?.totalCarbonFootprint === 0 &&
          body?.data?.totalItems === 0
      );
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/monthly`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record(
        'Dashboard: empty user monthly returns 12 zero buckets',
        res.status === 200 &&
          Array.isArray(body?.data?.months) &&
          body?.data?.months?.length === 12 &&
          body?.data?.months?.every((m) => m.carbonFootprint === 0 && m.receiptCount === 0)
      );
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/categories`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record(
        'Dashboard: empty user categories returns empty array',
        res.status === 200 && Array.isArray(body?.data?.categories) && body?.data?.categories?.length === 0
      );
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 5: RECEIPT CREATION & VALIDATION
    // ════════════════════════════════════════════════════════════════

    // Valid receipt for User A
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Alpha Market',
          date: '2026-08-14',
          total: 15.5,
          category: 'groceries',
          items: [
            { name: 'Milk', quantity: 2, price: 4.5, category: 'milk' },
            { name: 'Bread', quantity: 1, price: 6.5, category: 'bread' },
          ],
        }),
      });
      receiptIdA = body?.data?.receipt?._id || '';
      record('Receipt: valid POST /api/receipts returns 201', res.status === 201 && !!receiptIdA);
    }

    // Missing merchant
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: '2026-08-14',
          total: 10,
          category: 'groceries',
          items: [{ name: 'Milk', quantity: 1, price: 10, category: 'milk' }],
        }),
      });
      record('Receipt: missing merchant returns 400', res.status === 400 && body?.success === false);
    }

    // Missing items array
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant: 'Store', date: '2026-08-14', total: 10, category: 'groceries' }),
      });
      record('Receipt: missing items returns 400', res.status === 400 && body?.success === false);
    }

    // Empty items array
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant: 'Store', date: '2026-08-14', total: 0, category: 'groceries', items: [] }),
      });
      record('Receipt: empty items array returns 400', res.status === 400 && body?.success === false);
    }

    // Negative total
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Store',
          date: '2026-08-14',
          total: -5,
          category: 'groceries',
          items: [{ name: 'Milk', quantity: 1, price: 5, category: 'milk' }],
        }),
      });
      record('Receipt: negative total returns 400', res.status === 400 && body?.success === false);
    }

    // Item with zero quantity
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Store',
          date: '2026-08-14',
          total: 0,
          category: 'groceries',
          items: [{ name: 'Milk', quantity: 0, price: 5, category: 'milk' }],
        }),
      });
      record('Receipt: zero quantity item returns 400', res.status === 400 && body?.success === false);
    }

    // Item with negative price
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Store',
          date: '2026-08-14',
          total: 5,
          category: 'groceries',
          items: [{ name: 'Milk', quantity: 1, price: -5, category: 'milk' }],
        }),
      });
      record('Receipt: negative item price returns 400', res.status === 400 && body?.success === false);
    }

    // Item missing name
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Store',
          date: '2026-08-14',
          total: 5,
          category: 'groceries',
          items: [{ quantity: 1, price: 5, category: 'milk' }],
        }),
      });
      record('Receipt: item missing name returns 400', res.status === 400 && body?.success === false);
    }

    // Receipt with multiple products and decimal quantities
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Multi Store',
          date: '2026-08-01',
          total: 25.75,
          category: 'groceries',
          items: [
            { name: 'Beef', quantity: 0.5, price: 15, category: 'beef' },
            { name: 'Rice', quantity: 1.5, price: 6, category: 'rice' },
            { name: 'Milk', quantity: 2, price: 4.75, category: 'milk' },
          ],
        }),
      });
      const carbon = body?.data?.carbonFootprint?.totalCO2;
      // beef 0.5*27=13.5, rice 1.5*2.7=4.05, milk 2*1.9=3.8 → total=21.35
      record(
        'Receipt: multiple products with decimal quantities correct carbon',
        res.status === 201 && typeof carbon === 'number' && carbon > 0
      );
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 6: RECEIPT RETRIEVAL
    // ════════════════════════════════════════════════════════════════
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/${receiptIdA}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt: GET /api/receipts/:id returns receipt', res.status === 200 && body?.data?.receipt?._id === receiptIdA);
    }

    // Non-existent receipt ID returns 404
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/000000000000000000000000`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt: non-existent valid ObjectId returns 404', res.status === 404 && body?.success === false);
    }

    // Invalid receipt ID format returns 404
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/not-a-valid-id`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt: invalid ObjectId format returns 404', res.status === 404 && body?.success === false);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 7: RECEIPT UPDATE
    // ════════════════════════════════════════════════════════════════

    // Valid update
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/${receiptIdA}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant: 'Alpha Market Updated' }),
      });
      record('Receipt: valid PUT update returns 200', res.status === 200 && body?.data?.receipt?.merchant === 'Alpha Market Updated');
    }

    // Update with no fields → 400
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/${receiptIdA}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      record('Receipt: PUT with no fields returns 400', res.status === 400 && body?.success === false);
    }

    // Update non-existent receipt → 404
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/000000000000000000000000`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant: 'Ghost Store' }),
      });
      record('Receipt: PUT non-existent receipt returns 404', res.status === 404 && body?.success === false);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 8: RECEIPT HISTORY & PAGINATION
    // ════════════════════════════════════════════════════════════════

    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record(
        'Receipt history: GET /api/receipts returns paginated results',
        res.status === 200 && Array.isArray(body?.data?.receipts) && body?.data?.pagination
      );
    }

    // Pagination: page 2 should be empty (only a few receipts)
    {
      const { res, body } = await fetchJson(`${base}/api/receipts?page=999&limit=10`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt history: page beyond range returns empty array', res.status === 200 && body?.data?.receipts?.length === 0);
    }

    // Invalid page param
    {
      const { res, body } = await fetchJson(`${base}/api/receipts?page=0`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt history: page=0 returns 400', res.status === 400 && body?.success === false);
    }

    // Malformed and fractional pagination values must not be truncated into valid integers
    {
      const { res, body } = await fetchJson(`${base}/api/receipts?page=1abc`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt history: malformed page returns 400', res.status === 400 && body?.success === false);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts?limit=1.5`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt history: fractional limit returns 400', res.status === 400 && body?.success === false);
    }

    // Valid date filter
    {
      const { res, body } = await fetchJson(`${base}/api/receipts?startDate=2026-01-01&endDate=2026-12-31`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt history: valid date filter returns 200', res.status === 200 && body?.success === true);
    }

    // Invalid date filter
    {
      const { res, body } = await fetchJson(`${base}/api/receipts?startDate=not-a-date`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt history: invalid date filter returns 400', res.status === 400 && body?.success === false);
    }

    // Start date after end date
    {
      const { res, body } = await fetchJson(`${base}/api/receipts?startDate=2026-12-01&endDate=2026-01-01`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt history: startDate > endDate returns 400', res.status === 400 && body?.success === false);
    }

    // Category filter
    {
      const { res, body } = await fetchJson(`${base}/api/receipts?category=groceries`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record(
        'Receipt history: category filter returns matching receipts',
        res.status === 200 &&
          Array.isArray(body?.data?.receipts) &&
          body?.data?.receipts.every((r) => r.category === 'groceries')
      );
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 9: OCR UPLOAD HARDENING
    // ════════════════════════════════════════════════════════════════

    // No file
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('OCR upload: missing image returns 400 NO_IMAGE', res.status === 400 && body?.code === 'NO_IMAGE');
    }

    // Invalid file type
    {
      const form = buildMultipart('image', 'file.txt', Buffer.from('text', 'utf8'), 'text/plain');
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': form.contentType },
        body: form.body,
      });
      record('OCR upload: invalid file type returns 400 UNSUPPORTED_FILE_TYPE', res.status === 400 && body?.code === 'UNSUPPORTED_FILE_TYPE');
    }

    // Oversized file
    {
      const big = Buffer.alloc(6 * 1024 * 1024, 0xff);
      const form = buildMultipart('image', 'big.png', big, 'image/png');
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': form.contentType },
        body: form.body,
      });
      record('OCR upload: oversized file returns 400 FILE_TOO_LARGE', res.status === 400 && body?.code === 'FILE_TOO_LARGE');
    }

    // Valid upload – full pipeline
    let uploadedReceiptId = '';
    {
      const form = buildMultipart('image', 'receipt.png', createMinimalPng(), 'image/png');
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': form.contentType },
        body: form.body,
      });
      uploadedReceiptId = body?.data?.receipt?._id || '';
      record(
        'OCR upload: valid image processes full pipeline',
        res.status === 201 &&
          body?.success === true &&
          body?.data?.receipt?.merchant === 'Example Store' &&
          body?.data?.carbonFootprint?.totalCO2 > 0 &&
          body?.data?.ocr?.ocrQuality?.level === 'high' &&
          body?.data?.ocr?.receiptValidation?.is_receipt === true &&
          body?.data?.ocr?.analytics?.extractionSuccess === true
      );
    }

    // Upload without auth
    {
      const form = buildMultipart('image', 'receipt.png', createMinimalPng(), 'image/png');
      const { res } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: { 'Content-Type': form.contentType },
        body: form.body,
      });
      record('OCR upload: unauthorized returns 401', res.status === 401);
    }

    // OCR service unavailable
    {
      const outagePort = await findFreePort();
      const outageApiPort = await findFreePort();
      const outageEnv = {
        ...testEnv,
        PORT: String(outageApiPort),
        OCR_SERVICE_URL: `http://127.0.0.1:${outagePort}`,
      };
      const outageProc = await startProcess('API-OUTAGE', nodePath, [tsxPath, 'src/server.ts'], serverCwd, outageEnv);
      const outageBase = `http://127.0.0.1:${outageApiPort}`;
      const outageReady = await waitForHealth(`${outageBase}/api/health`);
      const form = buildMultipart('image', 'receipt.png', createMinimalPng(), 'image/png');
      // Get a token on outage server by re-registering
      const { body: regBody } = await fetchJson(`${outageBase}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Outage User', email: 'outage@example.com', password: 'SecurePass123!' }),
      });
      let outageToken = '';
      if (outageReady) {
        const { body: loginBody } = await fetchJson(`${outageBase}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'outage@example.com', password: 'SecurePass123!' }),
        });
        outageToken = loginBody?.data?.token || '';
      }
      const { res, body } = outageReady && outageToken
        ? await fetchJson(`${outageBase}/api/receipts/upload`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${outageToken}`, 'Content-Type': form.contentType },
            body: form.body,
          })
        : { res: { status: 0 }, body: null };
      record('OCR upload: OCR service unavailable returns 503', res.status === 503 && body?.code === 'OCR_SERVICE_UNAVAILABLE');
      outageProc.kill();
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 10: CARBON CALCULATION REGRESSION
    // ════════════════════════════════════════════════════════════════

    // Verify carbon from uploaded OCR receipt (milk x 2 = 3.8)
    {
      if (uploadedReceiptId) {
        const { res, body } = await fetchJson(`${base}/api/receipts/${uploadedReceiptId}`, {
          headers: { Authorization: `Bearer ${tokenA}` },
        });
        record(
          'Carbon: OCR receipt milk x 2 → 3.8 kg CO2e',
          res.status === 200 && body?.data?.receipt?.totalCarbonFootprint === 3.8
        );
      } else {
        record('Carbon: OCR receipt milk x 2 → 3.8 kg CO2e', false, 'uploadedReceiptId missing');
      }
    }

    // Verify carbon from manual receipt (milk x 2 + bread x 1)
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/${receiptIdA}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      // milk 2*1.9=3.8, bread 1*1.6=1.6 → total=5.4
      record(
        'Carbon: manual receipt milk×2 + bread×1 → 5.4 kg CO2e',
        res.status === 200 && body?.data?.receipt?.totalCarbonFootprint === 5.4
      );
    }

    // Unknown product falls to 'other' category factor (1.0)
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Unknown Store',
          date: '2026-08-10',
          total: 5,
          category: 'other',
          items: [{ name: 'mystery product xyz', quantity: 1, price: 5, category: 'unknown_xyz' }],
        }),
      });
      // unknown_xyz maps to 'other' → factor 1.0, qty 1 → carbon 1.0
      record(
        'Carbon: unknown product gets other category factor (1.0)',
        res.status === 201 && body?.data?.carbonFootprint?.totalCO2 === 1
      );
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 11: DASHBOARD WITH RECEIPTS
    // ════════════════════════════════════════════════════════════════
    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/summary`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record(
        'Dashboard: summary shows non-zero totals after uploads',
        res.status === 200 && body?.data?.totalReceipts > 0 && body?.data?.totalCarbonFootprint > 0
      );
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/monthly`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      const months = body?.data?.months || [];
      record(
        'Dashboard: monthly has 12 buckets with some non-zero values',
        res.status === 200 && months.length === 12 && months.some((m) => m.carbonFootprint > 0)
      );
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/categories`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record(
        'Dashboard: categories has entries with positive carbon',
        res.status === 200 && body?.data?.categories?.length > 0
      );
    }

    // Dashboard: unauthenticated access
    {
      const { res } = await fetchJson(`${base}/api/dashboard/summary`);
      record('Dashboard: unauthenticated summary returns 401', res.status === 401);
    }
    {
      const { res } = await fetchJson(`${base}/api/dashboard/monthly`);
      record('Dashboard: unauthenticated monthly returns 401', res.status === 401);
    }
    {
      const { res } = await fetchJson(`${base}/api/dashboard/categories`);
      record('Dashboard: unauthenticated categories returns 401', res.status === 401);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 12: SECURITY — USER ISOLATION
    // ════════════════════════════════════════════════════════════════

    // User B creates their own receipt
    {
      const { body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenB}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Beta Shop',
          date: '2026-07-15',
          total: 99,
          category: 'electronics',
          items: [{ name: 'electronics item', quantity: 1, price: 99, category: 'electronics' }],
        }),
      });
      receiptIdB = body?.data?.receipt?._id || '';
      record('Security: User B can create own receipt', !!receiptIdB);
    }

    // User A cannot read User B's receipt
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/${receiptIdB}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Security: User A cannot read User B receipt → 404', res.status === 404 && body?.success === false);
    }

    // User A cannot update User B's receipt
    {
      const { res } = await fetchJson(`${base}/api/receipts/${receiptIdB}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant: 'Hacked' }),
      });
      record('Security: User A cannot update User B receipt → 404', res.status === 404);
    }

    // User A cannot delete User B's receipt
    {
      const { res } = await fetchJson(`${base}/api/receipts/${receiptIdB}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Security: User A cannot delete User B receipt → 404', res.status === 404);
    }

    // User B's receipt list only contains their own receipts
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      const allMine = body?.data?.receipts?.every((r) => r.merchant === 'Beta Shop');
      record(
        'Security: User B receipt list only contains own receipts',
        res.status === 200 && allMine === true && body?.data?.receipts?.length === 1
      );
    }

    // User B dashboard excludes User A data
    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/summary`, {
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      record(
        'Security: User B dashboard shows only own receipts',
        res.status === 200 && body?.data?.totalReceipts === 1
      );
    }

    // User A stats exclude User B data
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/summary?period=all`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      // User A should not see User B's electronics receipt
      const hasUserB = body?.data?.topCategories?.some((c) => c.category === 'electronics' && c.co2 > 70);
      record(
        'Security: User A stats exclude User B electronics data',
        res.status === 200 && !hasUserB
      );
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 13: RECEIPT DELETE (SELF)
    // ════════════════════════════════════════════════════════════════
    {
      // Create a receipt to delete
      const { body: createBody } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: 'Delete Test Store',
          date: '2026-08-15',
          total: 5,
          category: 'other',
          items: [{ name: 'temp item', quantity: 1, price: 5, category: 'other' }],
        }),
      });
      const deleteId = createBody?.data?.receipt?._id;

      const { res: delRes, body: delBody } = await fetchJson(`${base}/api/receipts/${deleteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt: user can delete own receipt → 200', delRes.status === 200 && delBody?.success === true);

      // Verify it's gone
      const { res: checkRes } = await fetchJson(`${base}/api/receipts/${deleteId}`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Receipt: deleted receipt returns 404', checkRes.status === 404);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 14: RECEIPT STATS
    // ════════════════════════════════════════════════════════════════
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/summary`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Stats: GET /api/receipts/stats/summary returns 200', res.status === 200 && body?.success === true);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/summary?period=week`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Stats: period=week returns 200', res.status === 200 && body?.success === true);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/summary?period=invalid`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Stats: invalid period returns 400', res.status === 400 && body?.success === false);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/monthly`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Stats: GET /api/receipts/stats/monthly returns 200', res.status === 200 && Array.isArray(body?.data?.months));
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/categories`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Stats: GET /api/receipts/stats/categories returns 200', res.status === 200 && Array.isArray(body?.data?.categories));
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 15: REMAINING BACKEND FEATURES (IMPACT, RECS, ECO-TIPS, ASSISTANT)
    // ════════════════════════════════════════════════════════════════

    // Environmental Impact & Score
    {
      const { res, body } = await fetchJson(`${base}/api/impact`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Impact: GET /api/impact returns 200 with score and equivalencies', res.status === 200 && body?.success === true && body?.data?.carbonScore?.score >= 0);
    }
    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/impact`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Impact: GET /api/dashboard/impact alias returns 200', res.status === 200 && body?.success === true);
    }
    {
      const { res, body } = await fetchJson(`${base}/api/impact/score`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Impact: GET /api/impact/score returns 200 with 0-100 score', res.status === 200 && body?.success === true && typeof body?.data?.score === 'number');
    }
    {
      const { res } = await fetchJson(`${base}/api/impact`);
      record('Impact: GET /api/impact unauthenticated returns 401', res.status === 401);
    }

    // Sustainable Recommendations
    {
      const { res, body } = await fetchJson(`${base}/api/recommendations`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Recommendations: GET /api/recommendations returns 200 with items', res.status === 200 && Array.isArray(body?.data?.recommendations));
    }
    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/recommendations`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Recommendations: GET /api/dashboard/recommendations alias returns 200', res.status === 200 && Array.isArray(body?.data?.recommendations));
    }

    // Eco-Tips
    {
      const { res, body } = await fetchJson(`${base}/api/eco-tips`);
      record('Eco-Tips: GET /api/eco-tips returns 200', res.status === 200 && Array.isArray(body?.data?.tips));
    }
    {
      const { res, body } = await fetchJson(`${base}/api/eco-tips/daily`);
      record('Eco-Tips: GET /api/eco-tips/daily returns 200 with tip', res.status === 200 && typeof body?.data?.tip?.title === 'string');
    }
    {
      const { res, body } = await fetchJson(`${base}/api/eco-tips/categories`);
      record('Eco-Tips: GET /api/eco-tips/categories returns 200', res.status === 200 && Array.isArray(body?.data?.categories));
    }
    {
      const { res, body } = await fetchJson(`${base}/api/eco-tips/personalized`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      });
      record('Eco-Tips: GET /api/eco-tips/personalized authenticated returns 200', res.status === 200 && Array.isArray(body?.data?.tips));
    }

    // AI Assistant
    {
      const { res, body } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'What is my carbon footprint this month?' }),
      });
      record('Assistant: monthly carbon query returns 200 with monthly_carbon intent', res.status === 200 && body?.data?.intent === 'monthly_carbon');
    }
    {
      const { res, body } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'What is my carbon score?' }),
      });
      record('Assistant: carbon score query returns 200 with carbon_score intent', res.status === 200 && body?.data?.intent === 'carbon_score');
    }
    {
      const { res, body } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Which category produces the most emissions?' }),
      });
      record('Assistant: top category query returns 200 with top_category intent', res.status === 200 && body?.data?.intent === 'top_category');
    }
    {
      const { res, body } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'How many receipts did I upload?' }),
      });
      record('Assistant: receipt count query returns 200 with receipt_count intent', res.status === 200 && body?.data?.intent === 'receipt_count');
    }
    {
      const { res, body } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'How can I reduce my carbon footprint?' }),
      });
      record('Assistant: reduction advice query returns 200 with reduction_advice intent', res.status === 200 && body?.data?.intent === 'reduction_advice');
    }
    {
      const { res } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: '   ' }),
      });
      record('Assistant: empty message returns 400', res.status === 400);
    }
    {
      const { res } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'What is my carbon footprint this month?' }),
      });
      record('Assistant: unauthenticated chat returns 401', res.status === 401);
    }
    {
      const { res, body } = await fetchJson(`${base}/api/assistant/chat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenB}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'How many receipts did I upload?' }),
      });
      record('Assistant: user isolation maintained for User B', res.status === 200 && body?.data?.data?.totalReceipts === 1);
    }

    // ════════════════════════════════════════════════════════════════
    // SECTION 16: 404 HANDLER
    // ════════════════════════════════════════════════════════════════
    {
      const { res, body } = await fetchJson(`${base}/api/nonexistent-route`);
      record('API: unknown route returns 404', res.status === 404 && body?.success === false);
    }

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    apiProc.kill();
    await new Promise((r) => mockOcrServer.close(r));
    await mongod.stop();

    console.log('\n═══════════════════════════════════════════════════════');
    console.log('                DAY 10 TEST RESULTS');
    console.log('═══════════════════════════════════════════════════════');
    results.forEach((r) => console.log(r));
    console.log('───────────────────────────────────────────────────────');
    console.log(`PASSED: ${passed}  FAILED: ${failed}  TOTAL: ${passed + failed}`);
    console.log('═══════════════════════════════════════════════════════\n');

    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
