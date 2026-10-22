/**
 * Day 4 Comprehensive Integration Test Script
 * Tests OCR upload pipeline + Day 1-3 regression
 * Run with: node test-day4.mjs
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { spawn } from 'child_process';
import { setTimeout as sleep } from 'timers/promises';
import { createServer } from 'net';
import { createServer as createHttpServer } from 'http';
import { join } from 'path';

const nodePath = process.execPath;
const serverCwd = process.cwd();
const aiServiceCwd = join(serverCwd, '..', 'ai-service');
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
  // 1x1 red PNG
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
}

function createOversizedBuffer(size) {
  return Buffer.alloc(size, 0xff);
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

async function canExtractFromOcr(url) {
  try {
    const form = new FormData();
    form.append('image', new Blob([createMinimalPng()], { type: 'image/png' }), 'receipt.png');
    const response = await fetch(`${url}/ocr/extract`, { method: 'POST', body: form });
    const body = await response.json();
    return response.ok && body.success === true && body.data?.items?.length > 0;
  } catch {
    return false;
  }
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

function buildMultipart(fieldName, filename, buffer, mimeType, extraFields = {}) {
  const boundary = '----CarbonTrackTestBoundary';
  const parts = [];

  for (const [key, value] of Object.entries(extraFields)) {
    parts.push(
      `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`
    );
  }

  parts.push(
    `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`
  );

  const header = Buffer.from(parts.join(''), 'utf8');
  const footer = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const body = Buffer.concat([header, buffer, footer]);

  return {
    body,
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

async function runTests() {
  console.log('\n🔧 Starting MongoDB Memory Server...');
  const mongod = await MongoMemoryServer.create();
  const mongoUri = mongod.getUri();
  console.log(`✅ MongoDB in-memory running`);

  let apiProc;
  let ocrProc;
  let mockOcrServer;
  let ownsApi = false;
  let ownsOcr = false;

  const existingOcrPort = 8000;
  const ocrAlreadyReady = await waitForHealth(`http://127.0.0.1:${existingOcrPort}/health`, 2, 100);
  const existingOcrWorks = ocrAlreadyReady && await canExtractFromOcr(`http://127.0.0.1:${existingOcrPort}`);
  const ocrPort = existingOcrWorks ? existingOcrPort : await findFreePort();
  const ocrUrl = `http://127.0.0.1:${ocrPort}`;

  const testEnv = {
    MONGO_URI: mongoUri,
    PORT: '0',
    JWT_SECRET: 'test_jwt_secret_day4',
    OCR_SERVICE_URL: ocrUrl,
    OCR_TIMEOUT_MS: '10000',
    UPLOAD_MAX_FILE_SIZE: '5242880',
  };

  if (existingOcrWorks) {
    console.log('\n🤖 Reusing healthy OCR service on port 8000...');
  } else {
    console.log(`\n🤖 Starting test OCR service on port ${ocrPort}...`);
  }

  if (!existingOcrWorks) {
    ocrProc = await startProcess(
      'OCR',
      'python',
      ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', String(ocrPort)],
      aiServiceCwd,
      { OCR_MOCK_MODE: 'true', OCR_PORT: String(ocrPort) }
    );
    ownsOcr = true;
    if (!(await waitForHealth(`${ocrUrl}/health`, 4, 250))) {
      ocrProc.kill();
      ocrProc = undefined;
      ownsOcr = false;
      mockOcrServer = await startMockOcrServer(ocrPort);
      console.log('ℹ️ Python OCR service unavailable; using a test-owned mock OCR service.');
    }
  }
  console.log(`✅ OCR service ready at ${ocrUrl}`);

  const apiPort = await findFreePort();
  testEnv.PORT = String(apiPort);
  const base = `http://127.0.0.1:${apiPort}`;

  console.log(`\n🚀 Starting isolated API server on port ${apiPort}...`);
  apiProc = await startProcess('API', nodePath, [tsxPath, 'src/server.ts'], serverCwd, testEnv);
  ownsApi = true;

  const apiReady = await waitForHealth(`${base}/api/health`);
  if (!apiReady) {
    console.error('❌ API server is not reachable at', base);
    if (ownsApi) apiProc.kill();
    if (ownsOcr) ocrProc.kill();
    await mongod.stop();
    process.exit(1);
  }
  console.log('✅ API server running\n');

  let token = '';
  let receiptId = '';

  try {
    // ─── Day 1 ───
    {
      const { res, body } = await fetchJson(`${base}/api/health`);
      record('Day 1: GET /api/health', res.status === 200 && body.success === true);
    }

    // ─── Day 2 ───
    {
      const { res, body } = await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Day4 Tester',
          email: 'day4test@example.com',
          password: 'TestPass123!',
        }),
      });
      record('Day 2: POST /api/auth/register', res.status === 201 && body.success === true);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'day4test@example.com',
          password: 'TestPass123!',
        }),
      });
      token = body?.data?.token || '';
      record('Day 2: POST /api/auth/login', res.status === 200 && !!token);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 2: GET /api/users/me', res.status === 200 && body.user?.email === 'day4test@example.com');
    }

    // ─── Day 3: Manual receipt CRUD ───
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          merchant: 'Manual Store',
          date: '2026-08-14',
          total: 10.0,
          category: 'groceries',
          items: [{ name: 'Milk', quantity: 2, price: 5.0, category: 'milk' }],
        }),
      });
      receiptId = body?.data?.receipt?._id || '';
      record('Day 3: POST /api/receipts', res.status === 201 && !!receiptId);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 3: GET /api/receipts', res.status === 200 && body.data?.receipts?.length >= 1);
    }

    {
      const { res } = await fetchJson(`${base}/api/receipts/${receiptId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 3: GET /api/receipts/:id', res.status === 200);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 3: GET /api/receipts/stats/summary', res.status === 200 && body.data?.receiptCount >= 1);
    }

    // ─── Day 6: Dashboard and isolation tests ───
    {
      const { res } = await fetchJson(`${base}/api/receipts/stats/monthly`);
      record('Day 6: unauthenticated monthly stats returns 401', res.status === 401);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/monthly`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record(
        'Day 6: monthly stats returns chronological dashboard data',
        res.status === 200 && body.success === true && Array.isArray(body.data?.months) &&
          body.data.months.every((entry) => typeof entry.month === 'string' && entry.receipts >= 1)
      );
    }

    {
      const { res } = await fetchJson(`${base}/api/dashboard/summary`);
      record('Day 9: unauthenticated dashboard summary returns 401', res.status === 401);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record(
        'Day 9: dashboard summary returns user metrics',
        res.status === 200 && body.data?.totalReceipts === 1 &&
          body.data?.totalCarbonFootprint === 3.8 && body.data?.totalItems === 1 &&
          body.data?.currentMonthCarbon === 3.8
      );
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/monthly`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const months = body.data?.months || [];
      const august = months.find((entry) => entry.month === '2026-08');
      record(
        'Day 9: dashboard monthly data includes calendar buckets',
        res.status === 200 && months.length === 12 && august?.carbonFootprint === 3.8 && august?.receiptCount === 1
      );
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/categories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record(
        'Day 9: dashboard categories aggregate item carbon',
        res.status === 200 && body.data?.categories?.some((entry) => entry.category === 'dairy' && entry.carbonFootprint === 3.8)
      );
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/categories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record(
        'Day 6: category stats returns carbon totals',
        res.status === 200 && body.success === true && body.data?.categories?.some((entry) => entry.category === 'groceries')
      );
    }

    {
      const { res } = await fetchJson(`${base}/api/receipts/not-a-valid-id`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 6: invalid receipt ID returns 404', res.status === 404);
    }

    {
      const { res } = await fetchJson(`${base}/api/receipts?startDate=not-a-date`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 9: invalid history date filter returns 400', res.status === 400);
    }

    // ─── Day 4/5: OCR upload and carbon matching tests ───
    {
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 4: missing image returns 400', res.status === 400 && body.code === 'NO_IMAGE');
    }

    {
      const png = createMinimalPng();
      const form = buildMultipart('image', 'receipt.png', png, 'image/png');
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': form.contentType,
        },
        body: form.body,
      });
      record(
        'Day 4/5: valid image upload + OCR + carbon matching',
        res.status === 201 &&
          body.success === true &&
          body.data?.receipt?.merchant === 'Example Store' &&
          body.data?.carbonFootprint?.totalCO2 > 0 &&
          body.data?.ocr?.items?.length >= 1 &&
          body.data?.receipt?.items?.[0]?.normalizedName === 'milk' &&
          body.data?.receipt?.items?.[0]?.matchedProduct === 'milk' &&
          body.data?.receipt?.items?.[0]?.category === 'dairy' &&
          body.data?.receipt?.items?.[0]?.carbonFactor === 1.9 &&
          body.data?.receipt?.items?.[0]?.matchingConfidence > 0 &&
            body.data?.receipt?.items?.[0]?.quantityEstimated === false &&
            body.data?.ocr?.analytics?.itemCount === 1 &&
            body.data?.ocr?.analytics?.extractionSuccess === true &&
            body.data?.ocr?.ocrQuality?.level === 'high' &&
            body.data?.ocr?.receiptValidation?.is_receipt === true
      );
    }

    {
      const png = createMinimalPng();
      const form = buildMultipart('image', 'receipt.png', png, 'image/png');
      const { res } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: { 'Content-Type': form.contentType },
        body: form.body,
      });
      record('Day 4: invalid auth returns 401', res.status === 401);
    }

    {
      const txt = Buffer.from('not an image', 'utf8');
      const form = buildMultipart('image', 'file.txt', txt, 'text/plain');
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': form.contentType,
        },
        body: form.body,
      });
      record(
        'Day 4: unsupported file type returns 400',
        res.status === 400 && body.code === 'UNSUPPORTED_FILE_TYPE'
      );
    }

    {
      const big = createOversizedBuffer(6 * 1024 * 1024);
      const form = buildMultipart('image', 'big.png', big, 'image/png');
      const { res, body } = await fetchJson(`${base}/api/receipts/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': form.contentType,
        },
        body: form.body,
      });
      record(
        'Day 4: oversized file returns 400',
        res.status === 400 && body.code === 'FILE_TOO_LARGE'
      );
    }

    // OCR failure test: use a temporary API configured with an unavailable OCR endpoint.
    {
      const outagePort = await findFreePort();
      const outageEnv = {
        ...testEnv,
        PORT: String(outagePort),
        OCR_SERVICE_URL: `http://127.0.0.1:${await findFreePort()}`,
      };
      const outageApiProc = await startProcess(
        'API-OUTAGE',
        nodePath,
        [tsxPath, 'src/server.ts'],
        serverCwd,
        outageEnv
      );
      const outageBase = `http://127.0.0.1:${outagePort}`;
      const outageReady = await waitForHealth(`${outageBase}/api/health`);

      const png = createMinimalPng();
      const form = buildMultipart('image', 'receipt.png', png, 'image/png');
      const { res, body } = outageReady
        ? await fetchJson(`${outageBase}/api/receipts/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': form.contentType,
        },
        body: form.body,
      })
        : { res: { status: 0 }, body: null };
      record(
        'Day 4: OCR service unavailable returns 503',
        res.status === 503 && body.code === 'OCR_SERVICE_UNAVAILABLE'
      );
      outageApiProc.kill();
    }

    // Verify receipt count increased after OCR upload
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record(
        'Day 4: MongoDB receipt created from OCR upload',
        res.status === 200 && body.data?.receipts?.length >= 2
      );
    }

    // Carbon calculation sanity check from OCR items (milk x 2 = 3.8 kg CO2e)
    {
      const { res, body } = await fetchJson(`${base}/api/receipts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ocrReceipt = body.data?.receipts?.find((r) => r.merchant === 'Example Store');
      record(
        'Day 4: carbon calculated from OCR items',
        res.status === 200 && ocrReceipt?.totalCarbonFootprint === 3.8
      );
    }

    // Create a second user and verify receipt and dashboard isolation.
    let secondToken = '';
    {
      await fetchJson(`${base}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Day6 Other User', email: 'day6other@example.com', password: 'TestPass123!' }),
      });
      const { body } = await fetchJson(`${base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'day6other@example.com', password: 'TestPass123!' }),
      });
      secondToken = body?.data?.token || '';
    }

    let secondReceiptId = '';
    {
      const { body } = await fetchJson(`${base}/api/receipts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${secondToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchant: 'Other Store', date: '2026-01-05', total: 99, category: 'electronics', items: [{ name: 'Phone', quantity: 1, price: 99, category: 'phone' }] }),
      });
      secondReceiptId = body?.data?.receipt?._id || '';
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/${secondReceiptId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 6: user cannot access another user receipt', res.status === 404 && body.success === false);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/receipts/stats/summary?period=all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 6: user statistics exclude another user', res.status === 200 && body.data?.receiptCount === 2 && body.data?.totalSpent === 19);
    }

    {
      const { res, body } = await fetchJson(`${base}/api/dashboard/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      record('Day 9: dashboard statistics exclude another user', res.status === 200 && body.data?.totalReceipts === 2 && body.data?.totalCarbonFootprint === 7.6);
    }

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    if (ownsApi) apiProc.kill();
    if (ownsOcr) ocrProc.kill();
    if (mockOcrServer) await new Promise((resolve) => mockOcrServer.close(resolve));
    await mongod.stop();

    console.log('\n═══════════════════════════════════════');
    console.log('         DAY 4 TEST RESULTS');
    console.log('═══════════════════════════════════════');
    results.forEach((r) => console.log(r));
    console.log('───────────────────────────────────────');
    console.log(`PASSED: ${passed}  FAILED: ${failed}  TOTAL: ${passed + failed}`);
    console.log('═══════════════════════════════════════\n');

    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
