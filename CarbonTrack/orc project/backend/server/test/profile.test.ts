import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User';
import { DEMO_EMAIL } from '../src/services/demo-data';
import {
  getCurrentUser,
  updateCurrentUser,
  changePassword,
} from '../src/controllers/user.controller';

let mongoServer: MongoMemoryServer;

function makeRes() {
  const res: any = {
    statusCode: 0,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

async function getDemoUser() {
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      name: 'Demo User',
      email: DEMO_EMAIL,
      password: 'demo1234',
    });
  } else {
    user.password = 'demo1234';
    await user.save();
  }
  return user;
}

describe('Profile endpoints', () => {
  test('getCurrentUser returns the authenticated user without password', async () => {
    const user = await User.create({
      name: 'Profile Tester',
      email: 'profile@example.com',
      password: 'Password123!',
    });

    const req: any = { user: { id: user._id.toString(), name: user.name, email: user.email } };
    const res = makeRes();

    await getCurrentUser(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.user.name, 'Profile Tester');
    assert.strictEqual(res.body.user.email, 'profile@example.com');
    assert.ok(!('password' in res.body.user), 'password must never be returned');
  });

  test('updateCurrentUser persists a valid new name', async () => {
    const user = await User.create({
      name: 'Old Name',
      email: 'rename@example.com',
      password: 'Password123!',
    });

    const req: any = {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      body: { name: '  New Name  ' },
    };
    const res = makeRes();

    await updateCurrentUser(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.user.name, 'New Name');

    const reloaded = await User.findById(user._id);
    assert.strictEqual(reloaded?.name, 'New Name');
  });

  test('updateCurrentUser rejects empty and out-of-range names', async () => {
    const user = await User.create({
      name: 'Valid Name',
      email: 'rename2@example.com',
      password: 'Password123!',
    });

    const emptyReq: any = { user: { id: user._id.toString(), name: user.name, email: user.email }, body: { name: '   ' } };
    const emptyRes = makeRes();
    await updateCurrentUser(emptyReq, emptyRes);
    assert.strictEqual(emptyRes.statusCode, 400);

    const shortReq: any = { user: { id: user._id.toString(), name: user.name, email: user.email }, body: { name: 'A' } };
    const shortRes = makeRes();
    await updateCurrentUser(shortReq, shortRes);
    assert.strictEqual(shortRes.statusCode, 400);
  });

  test('updateCurrentUser rejects the shared demo account', async () => {
    const demo = await getDemoUser();

    const req: any = { user: { id: demo._id.toString(), name: demo.name, email: demo.email }, body: { name: 'Hacker' } };
    const res = makeRes();
    await updateCurrentUser(req, res);
    assert.strictEqual(res.statusCode, 403);

    const reloaded = await User.findById(demo._id);
    assert.strictEqual(reloaded?.name, 'Demo User');
  });

  test('changePassword persists a valid new password', async () => {
    const user = await User.create({
      name: 'Pwd Tester',
      email: 'pwd@example.com',
      password: 'Password123!',
    });

    const req: any = {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      body: { currentPassword: 'Password123!', newPassword: 'NewPassword456!', confirmNewPassword: 'NewPassword456!' },
    };
    const res = makeRes();

    await changePassword(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);

    const reloaded = await User.findById(user._id).select('+password');
    assert.strictEqual(await reloaded!.comparePassword('NewPassword456!'), true);
    assert.strictEqual(await reloaded!.comparePassword('Password123!'), false);
  });

  test('changePassword rejects an incorrect current password', async () => {
    const user = await User.create({
      name: 'Pwd Tester 2',
      email: 'pwd2@example.com',
      password: 'Password123!',
    });

    const req: any = {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      body: { currentPassword: 'WrongPassword!', newPassword: 'NewPassword456!', confirmNewPassword: 'NewPassword456!' },
    };
    const res = makeRes();

    await changePassword(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert.match(res.body.message, /incorrect/i);

    const reloaded = await User.findById(user._id).select('+password');
    assert.strictEqual(await reloaded!.comparePassword('Password123!'), true);
  });

  test('changePassword rejects mismatched confirmation', async () => {
    const user = await User.create({
      name: 'Pwd Tester 3',
      email: 'pwd3@example.com',
      password: 'Password123!',
    });

    const req: any = {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      body: { currentPassword: 'Password123!', newPassword: 'NewPassword456!', confirmNewPassword: 'Different456!' },
    };
    const res = makeRes();

    await changePassword(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert.match(res.body.message, /do not match/i);
  });

  test('changePassword rejects weak new passwords', async () => {
    const user = await User.create({
      name: 'Pwd Tester 4',
      email: 'pwd4@example.com',
      password: 'Password123!',
    });

    const req: any = {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      body: { currentPassword: 'Password123!', newPassword: '123', confirmNewPassword: '123' },
    };
    const res = makeRes();

    await changePassword(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert.match(res.body.message, /at least 6 characters/i);
  });

  test('changePassword rejects the shared demo account', async () => {
    const demo = await getDemoUser();

    const req: any = {
      user: { id: demo._id.toString(), name: demo.name, email: demo.email },
      body: { currentPassword: 'demo1234', newPassword: 'NewDemo456!', confirmNewPassword: 'NewDemo456!' },
    };
    const res = makeRes();

    await changePassword(req, res);
    assert.strictEqual(res.statusCode, 403);

    const reloaded = await User.findById(demo._id).select('+password');
    assert.strictEqual(await reloaded!.comparePassword('demo1234'), true);
  });

  test('changePassword never returns password or hash in the response', async () => {
    const user = await User.create({
      name: 'Pwd Tester 5',
      email: 'pwd5@example.com',
      password: 'Password123!',
    });

    const req: any = {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      body: { currentPassword: 'Password123!', newPassword: 'NewPassword456!', confirmNewPassword: 'NewPassword456!' },
    };
    const res = makeRes();

    await changePassword(req, res);
    assert.strictEqual(res.statusCode, 200);
    const raw = JSON.stringify(res.body);
    assert.ok(!raw.includes('Password123!'), 'must not echo the old password');
    assert.ok(!raw.includes('NewPassword456!'), 'must not echo the new password');
  });
});
