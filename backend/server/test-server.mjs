/**
 * Day 1 Integration Test Script
 * Tests: MongoDB connection + Express health endpoint
 * Run with: node test-server.mjs
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import { spawn } from 'child_process';
import { setTimeout as sleep } from 'timers/promises';

const nodePath = process.execPath;

async function runTest() {
  console.log('\n🔧 Starting MongoDB Memory Server...');
  const mongod = await MongoMemoryServer.create({ instance: { port: 27017 } });
  const uri = mongod.getUri();
  console.log(`✅ MongoDB in-memory running at: ${uri}`);

  console.log('\n🚀 Starting CarbonTrack API server...');
  const server = spawn(
    nodePath,
    ['./node_modules/.bin/tsx', 'src/server.ts'],
    {
      cwd: process.cwd(),
      env: { ...process.env, MONGO_URI: uri, PORT: '5000' },
      stdio: 'pipe',
    }
  );

  let serverLogs = '';
  server.stdout.on('data', (d) => { serverLogs += d.toString(); process.stdout.write(d); });
  server.stderr.on('data', (d) => { serverLogs += d.toString(); process.stderr.write(d); });

  // Wait for server to start
  await sleep(5000);

  // Test the health endpoint
  console.log('\n🧪 Testing GET /api/health ...');
  try {
    const res = await fetch('http://localhost:5000/api/health');
    const body = await res.json();
    console.log(`\n   Status: ${res.status}`);
    console.log(`   Response: ${JSON.stringify(body, null, 2)}`);

    if (res.status === 200 && body.success === true) {
      console.log('\n✅ HEALTH CHECK PASSED ✅');
    } else {
      console.log('\n❌ HEALTH CHECK FAILED');
    }

    // Test 404 handler
    console.log('\n🧪 Testing 404 handler (GET /api/unknown) ...');
    const res404 = await fetch('http://localhost:5000/api/unknown');
    const body404 = await res404.json();
    console.log(`   Status: ${res404.status}`);
    console.log(`   Response: ${JSON.stringify(body404, null, 2)}`);
    if (res404.status === 404 && body404.success === false) {
      console.log('✅ 404 HANDLER PASSED ✅');
    }

  } catch (err) {
    console.error('❌ Request failed:', err.message);
  } finally {
    server.kill();
    await mongod.stop();
    console.log('\n🛑 Test complete. Server and MongoDB stopped.\n');
  }
}

runTest().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
