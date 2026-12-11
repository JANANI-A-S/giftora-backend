import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.ACCESS_TOKEN_SECRET = 'test_access_secret_giftora_1234567890';
process.env.REFRESH_TOKEN_SECRET = 'test_refresh_secret_giftora_0987654321';

import app from '../app.js';
import User from '../Models/User.js';
import Company from '../Models/Company.js';
import Dealer from '../Models/Dealer.js';
import RefreshSession from '../Models/RefreshSession.js';
import EmailVerification from '../Models/EmailVerification.js';
import PasswordReset from '../Models/PasswordReset.js';
import { verifyAccessToken } from '../utils/generateToken.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/giftora_ai_3role_test';

let adminAgent;
let corpAgent;
let dealerAgent;
let createdDealerId;

const getCookieValue = (cookies, prefix) => {
  for (const c of cookies || []) {
    if (c.startsWith(prefix)) {
      return c.split(';')[0].split('=')[1];
    }
  }
  return '';
};

test.before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Dealer.deleteMany({}),
    RefreshSession.deleteMany({}),
    EmailVerification.deleteMany({}),
    PasswordReset.deleteMany({}),
  ]);

  await User.create({
    name: 'Platform Admin',
    email: 'admin@giftora.test',
    password: 'Password@123',
    role: 'ADMIN',
    accountType: null,
    isEmailVerified: true,
    accountStatus: 'ACTIVE',
  });
});

test.after(async () => {
  app.set('googleVerifier', null);
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('1. Health, CORS exact-origin rejection, and unauthenticated protection', async () => {
  const health = await request(app).get('/api/v1/health');
  assert.equal(health.status, 200);

  const badCors = await request(app)
    .get('/api/v1/health')
    .set('Origin', 'https://evil-domain.example');
  assert.equal(badCors.status, 500);

  const unauthMe = await request(app).get('/api/v1/auth/me');
  assert.equal(unauthMe.status, 401);
});

test('2. Corporate Registration ignores forged ADMIN role, requires email verification, and issues exact JWT payload', async () => {
  const payload = {
    fullName: 'Ananya Rao',
    email: 'corp@acme.test',
    phone: '+91 98450 11111',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    role: 'ADMIN', // Forged attempt must be ignored!
    accountType: 'GIFTING_BUSINESS_DEALER', // Forged attempt must be ignored!
    companyName: 'Acme Sustainable Corp',
    website: 'https://acme.test',
    industry: 'Technology',
    companyEmail: 'hello@acme.test',
    companyPhone: '+91 80 4123 0000',
    GSTIN: '29AABCA1234F1Z5',
    address: '10 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560001',
    agreeTerms: true,
    agreePrivacy: true,
  };

  const reg = await request(app).post('/api/v1/auth/register/corporate').send(payload);
  assert.equal(reg.status, 201);
  assert.equal(reg.body.requiresEmailVerification, true);

  // Duplicate email rejected
  const dup = await request(app).post('/api/v1/auth/register/corporate').send(payload);
  assert.equal(dup.status, 409);

  // Verify email activates session
  corpAgent = request.agent(app);
  const verify = await corpAgent
    .post('/api/v1/auth/verify-email')
    .send({ token: reg.body.devVerificationToken });
  assert.equal(verify.status, 200);
  assert.equal(verify.body.user.role, 'USER');
  assert.equal(verify.body.user.accountType, 'CORPORATE_COMPANY');

  const cookies = verify.headers['set-cookie'] || [];
  const accessVal = getCookieValue(cookies, 'giftora_access=');
  const decoded = verifyAccessToken(accessVal);
  assert.equal(decoded.role, 'USER');
  assert.equal(decoded.accountType, 'CORPORATE_COMPANY');
  assert.ok(decoded.sub && decoded.sid);

  corpAgent.csrfToken = getCookieValue(cookies, 'giftora_csrf=');

  // Corporate user blocked from Admin & Dealer endpoints
  const corpToAdmin = await corpAgent.get('/api/v1/admin/dealers');
  assert.equal(corpToAdmin.status, 403);

  const corpToDealer = await corpAgent.get('/api/v1/dealers/dashboard');
  assert.equal(corpToDealer.status, 403);
});

test('3. Dealer Registration -> Pending Block -> Admin Approval -> Cross-Account Isolation', async () => {
  const reg = await request(app).post('/api/v1/auth/register/dealer').send({
    businessName: 'Bamboo Craft Studio',
    businessType: 'Manufacturer',
    businessEmail: 'sales@bamboocraft.test',
    businessPhone: '+91 80 5555 6666',
    address: '12 Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560038',
    GSTIN: '29AABCB9999G1Z1',
    ownerName: 'Raghavendra',
    email: 'dealer@bamboocraft.test',
    phone: '+91 98450 44444',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    description: 'Handcrafted sustainable corporate gifts and bamboo hampers.',
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.verificationStatus, 'PENDING');

  dealerAgent = request.agent(app);
  const verify = await dealerAgent
    .post('/api/v1/auth/verify-email')
    .send({ token: reg.body.devVerificationToken });
  assert.equal(verify.status, 200);
  assert.equal(verify.body.user.role, 'USER');
  assert.equal(verify.body.user.accountType, 'GIFTING_BUSINESS_DEALER');
  assert.equal(verify.body.user.dealerVerificationStatus, 'PENDING');
  dealerAgent.csrfToken = getCookieValue(verify.headers['set-cookie'], 'giftora_csrf=');

  const statusRes = await dealerAgent.get('/api/v1/dealers/verification-status');
  assert.equal(statusRes.status, 200);
  createdDealerId = statusRes.body.dealer._id;

  // Pending dealer blocked from restricted dealer dashboard & corporate routes
  const blockedDash = await dealerAgent.get('/api/v1/dealers/dashboard');
  assert.equal(blockedDash.status, 403);
  assert.equal(blockedDash.body.code, 'DEALER_NOT_APPROVED');

  const dealerToCorp = await dealerAgent.get('/api/v1/companies');
  assert.equal(dealerToCorp.status, 403);

  // Admin logs in and approves dealer
  adminAgent = request.agent(app);
  const adminLogin = await adminAgent
    .post('/api/v1/auth/login')
    .send({ email: 'admin@giftora.test', password: 'Password@123' });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'ADMIN');
  assert.equal(adminLogin.body.user.accountType, null);
  adminAgent.csrfToken = getCookieValue(adminLogin.headers['set-cookie'], 'giftora_csrf=');

  const approve = await adminAgent
    .patch(`/api/v1/admin/dealers/${createdDealerId}/approve`)
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({ reviewNotes: 'Approved for marketplace' });
  assert.equal(approve.status, 200);
  assert.equal(approve.body.dealer.verificationStatus, 'APPROVED');

  // Approved dealer accesses dealer dashboard
  const unlocked = await dealerAgent.get('/api/v1/dealers/dashboard');
  assert.equal(unlocked.status, 200);

  // Admin can also reject another or re-test rejection
  const reject = await adminAgent
    .patch(`/api/v1/admin/dealers/${createdDealerId}/reject`)
    .set('X-CSRF-Token', adminAgent.csrfToken)
    .send({ reviewNotes: 'Re-checking docs' });
  assert.equal(reject.status, 200);

  const reblocked = await dealerAgent.get('/api/v1/dealers/dashboard');
  assert.equal(reblocked.status, 403);
});

test('4. Google Sign-In: Invalid token, First-time onboarding, Returning user, and Secure Account Linking', async () => {
  // Invalid Google ID token rejected
  app.set('googleVerifier', async () => {
    throw new Error('Invalid token');
  });
  const badGoogle = await request(app)
    .post('/api/v1/auth/google')
    .send({ idToken: 'invalid_google_token_string_123' });
  assert.equal(badGoogle.status, 401);

  // First-time Google user
  app.set('googleVerifier', async () => ({
    sub: 'google-sub-new-user-101',
    email: 'newgoogle@veridian.test',
    name: 'Meera Google',
    picture: '',
    email_verified: true,
    iss: 'https://accounts.google.com',
  }));

  const firstSignIn = await request(app)
    .post('/api/v1/auth/google')
    .send({ idToken: 'valid_mock_google_id_token_new' });
  assert.equal(firstSignIn.status, 200);
  assert.equal(firstSignIn.body.needsProfileCompletion, true);
  assert.ok(firstSignIn.body.googleSetupToken);

  const googleAgent = request.agent(app);
  const complete = await googleAgent.post('/api/v1/auth/google/complete').send({
    googleSetupToken: firstSignIn.body.googleSetupToken,
    accountType: 'CORPORATE_COMPANY',
    phone: '+91 98450 99887',
    companyName: 'Veridian Google Ventures',
    industry: 'CleanTech',
    companyEmail: 'ops@veridiangoogle.test',
    companyPhone: '+91 80 9988 7766',
    address: '99 Lavelle Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560001',
  });
  assert.equal(complete.status, 201);
  assert.equal(complete.body.user.role, 'USER');
  assert.equal(complete.body.user.accountType, 'CORPORATE_COMPANY');
  assert.equal(complete.body.user.authProvider, 'GOOGLE');

  // Returning Google user logs directly into existing account
  const returning = await request(app)
    .post('/api/v1/auth/google')
    .send({ idToken: 'valid_mock_google_id_token_new' });
  assert.equal(returning.status, 200);
  assert.equal(returning.body.needsProfileCompletion, false);
  assert.equal(returning.body.user.email, 'newgoogle@veridian.test');

  // Existing email/password user signs in with Google -> links googleId without duplicate or role change
  app.set('googleVerifier', async () => ({
    sub: 'google-sub-linked-corp-202',
    email: 'corp@acme.test',
    name: 'Ananya Rao',
    email_verified: true,
    iss: 'accounts.google.com',
  }));

  const linkedLogin = await request(app)
    .post('/api/v1/auth/google')
    .send({ idToken: 'valid_mock_google_id_token_link' });
  assert.equal(linkedLogin.status, 200);
  assert.equal(linkedLogin.body.needsProfileCompletion, false);
  assert.equal(linkedLogin.body.user.role, 'USER');
  assert.equal(linkedLogin.body.user.accountType, 'CORPORATE_COMPANY');
  assert.equal(linkedLogin.body.user.authProvider, 'HYBRID');

  const countSameEmail = await User.countDocuments({ email: 'corp@acme.test' });
  assert.equal(countSameEmail, 1);
});

test('5. CSRF validation, Refresh Token Rotation, Logout, and Logout All Sessions', async () => {
  // CSRF blocks state-changing request without X-CSRF-Token
  const noCsrf = await corpAgent.post('/api/v1/auth/logout-all');
  assert.equal(noCsrf.status, 403);

  // Refresh rotates token
  const refresh = await corpAgent
    .post('/api/v1/auth/refresh')
    .set('X-CSRF-Token', corpAgent.csrfToken);
  assert.equal(refresh.status, 200);

  // Logout-all revokes all sessions
  const logoutAll = await corpAgent
    .post('/api/v1/auth/logout-all')
    .set('X-CSRF-Token', corpAgent.csrfToken);
  assert.equal(logoutAll.status, 200);

  // Reload /auth/me rejected after logout-all
  const meAfterLogout = await corpAgent.get('/api/v1/auth/me');
  assert.equal(meAfterLogout.status, 401);
});
