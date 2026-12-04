import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApiApp } from '../../server/app.ts';
import { connectDatabase, disconnectDatabase } from '../../server/config/database.ts';
import {
  AuditEventModel,
  BlockModel,
  BookModel,
  FollowModel,
  LibraryEntryModel,
  ReportModel,
  ReviewModel,
  RevokedTokenModel,
  SystemConfigModel,
  UserModel,
} from '../../server/models/index.ts';
import { ensureSeedDatabase } from '../../server/seed/seedDatabase.ts';

process.env.NODE_ENV = 'test';
process.env.EXPOSE_DEV_EMAIL_HINTS = 'true';
process.env.MODERATOR_PASSCODE = '';

const TEST_MONGODB_URI =
  process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/readcircle_test';

const app = createApiApp();

async function resetTestDatabase() {
  await Promise.all([
    UserModel.deleteMany({}),
    BookModel.deleteMany({}),
    LibraryEntryModel.deleteMany({}),
    ReviewModel.deleteMany({}),
    FollowModel.deleteMany({}),
    BlockModel.deleteMany({}),
    ReportModel.deleteMany({}),
    AuditEventModel.deleteMany({}),
    RevokedTokenModel.deleteMany({}),
    SystemConfigModel.deleteMany({}),
  ]);
  await ensureSeedDatabase();
}

describe('ReadCircle API Integration Tests', () => {
  before(async () => {
    await connectDatabase(TEST_MONGODB_URI);
    await resetTestDatabase();
  });

  after(async () => {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      await mongoose.connection.db.dropDatabase();
    }
    await disconnectDatabase();
  });

  it('GET /api/health reports connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('supports registration, verification enforcement, login, password reset, and logout revocation', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      email: 'kiran@example.in',
      password: 'Password123!',
      displayName: 'Kiran Rao',
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.emailVerified, false);
    assert.ok(regRes.body.verificationCodeHint);

    // Duplicate email rejected with 409
    const dupRes = await request(app).post('/api/auth/register').send({
      email: 'kiran@example.in',
      password: 'Password123!',
    });
    assert.equal(dupRes.status, 409);

    // Unverified user cannot publish review
    const unverifiedRev = await request(app)
      .post('/api/books/shadow-lines/reviews')
      .set('Authorization', `Bearer ${regRes.body.token}`)
      .send({ rating: 5, body: 'Great novel!', hasSpoiler: false });
    assert.equal(unverifiedRev.status, 403);

    // Verify email with valid code
    const verifyRes = await request(app)
      .post('/api/auth/verify-email')
      .set('Authorization', `Bearer ${regRes.body.token}`)
      .send({ code: regRes.body.verificationCodeHint });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.user.emailVerified, true);
    assert.equal(verifyRes.body.user.status, 'active');

    // Forgot & reset password (single-use)
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'kiran@example.in' });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.body.resetCodeHint);

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      email: 'kiran@example.in',
      code: forgotRes.body.resetCodeHint,
      newPassword: 'NewPassword456!',
    });
    assert.equal(resetRes.status, 200);

    // Reuse of reset code fails
    const reuseRes = await request(app).post('/api/auth/reset-password').send({
      email: 'kiran@example.in',
      code: forgotRes.body.resetCodeHint,
      newPassword: 'AnotherPassword789!',
    });
    assert.equal(reuseRes.status, 400);

    // Login with new password
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.in',
      password: 'NewPassword456!',
    });
    assert.equal(loginRes.status, 200);
    const freshToken = loginRes.body.token;

    // Logout revokes token
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${freshToken}`);
    assert.equal(logoutRes.status, 200);

    const meAfterLogout = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${freshToken}`);
    assert.equal(meAfterLogout.status, 200);
    assert.equal(meAfterLogout.body.user, null);
  });

  it('supports catalogue search, special characters, pagination, and book detail', async () => {
    const page1 = await request(app).get('/api/books?page=1&limit=4&sort=title');
    assert.equal(page1.status, 200);
    assert.equal(page1.body.books.length, 4);
    assert.equal(page1.body.hasMore, true);

    const page2 = await request(app).get('/api/books?page=2&limit=4&sort=title');
    assert.equal(page2.status, 200);
    const ids1 = new Set(page1.body.books.map((b: { id: string }) => b.id));
    for (const b of page2.body.books) {
      assert.equal(ids1.has(b.id), false);
    }

    // Regex special chars do not break search
    const specialSearch = await request(app).get('/api/books?q=.*%2B%3F()');
    assert.equal(specialSearch.status, 200);
    assert.deepEqual(specialSearch.body.books, []);

    const detail = await request(app).get('/api/books/shadow-lines');
    assert.equal(detail.status, 200);
    assert.equal(detail.body.book.title, 'The Shadow Lines');
    assert.ok(Array.isArray(detail.body.reviews));

    const missing = await request(app).get('/api/books/non-existent-book');
    assert.equal(missing.status, 404);
  });

  it('enforces library uniqueness, page bounds, status normalization, and deletion', async () => {
    const demo = await request(app).post('/api/auth/demo');
    const token = demo.body.token as string;

    // Out-of-bounds page rejected
    const badPage = await request(app)
      .put('/api/library/ghachar-ghochar')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'reading', currentPage: 500 });
    assert.equal(badPage.status, 400);

    // Add book
    const addRes = await request(app)
      .put('/api/library/ghachar-ghochar')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'reading', currentPage: 45 });
    assert.equal(addRes.status, 200);
    assert.equal(addRes.body.entry.currentPage, 45);

    // Mark as read normalizes currentPage to totalPages (128)
    const readRes = await request(app)
      .put('/api/library/ghachar-ghochar')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'read', currentPage: 45 });
    assert.equal(readRes.status, 200);
    assert.equal(readRes.body.entry.status, 'read');
    assert.equal(readRes.body.entry.currentPage, 128);

    // Delete entry
    const delRes = await request(app)
      .delete('/api/library/ghachar-ghochar')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delRes.status, 200);
  });

  it('enforces single active review per book, helpful toggle, ownership, and spoiler flags', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.in',
      password: 'NewPassword456!',
    });
    const kiranToken = login.body.token as string;

    const createRev = await request(app)
      .post('/api/books/ghachar-ghochar/reviews')
      .set('Authorization', `Bearer ${kiranToken}`)
      .send({
        rating: 4,
        body: 'Sharp depiction of sudden wealth.',
        hasSpoiler: true,
        spoilerNote: 'ending twist',
      });
    assert.equal(createRev.status, 201);
    assert.equal(createRev.body.review.hasSpoiler, true);
    const reviewId = createRev.body.review.id as string;

    // Updating review reuses same record instead of duplicating
    const updateRev = await request(app)
      .post('/api/books/ghachar-ghochar/reviews')
      .set('Authorization', `Bearer ${kiranToken}`)
      .send({
        rating: 5,
        body: 'Updated: unforgettable novella.',
        hasSpoiler: false,
      });
    assert.equal(updateRev.status, 201);
    assert.equal(updateRev.body.review.id, reviewId);
    assert.equal(updateRev.body.review.rating, 5);

    // Helpful toggle idempotency
    const demo = await request(app).post('/api/auth/demo');
    const aanyaToken = demo.body.token as string;

    const like1 = await request(app)
      .post(`/api/reviews/${reviewId}/helpful`)
      .set('Authorization', `Bearer ${aanyaToken}`);
    assert.equal(like1.status, 200);
    assert.equal(like1.body.helpfulCount, 1);
    assert.equal(like1.body.likedByMe, true);

    const like2 = await request(app)
      .post(`/api/reviews/${reviewId}/helpful`)
      .set('Authorization', `Bearer ${aanyaToken}`);
    assert.equal(like2.status, 200);
    assert.equal(like2.body.helpfulCount, 0);
    assert.equal(like2.body.likedByMe, false);

    // Non-owner cannot delete review
    const forbiddenDel = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${aanyaToken}`);
    assert.equal(forbiddenDel.status, 403);
  });

  it('enforces privacy, follow/block visibility, moderation RBAC, suspension, and account deletion', async () => {
    const kiranLogin = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.in',
      password: 'NewPassword456!',
    });
    const kiranToken = kiranLogin.body.token as string;
    const kiranId = kiranLogin.body.user.id as string;

    const demo = await request(app).post('/api/auth/demo');
    const aanyaToken = demo.body.token as string;

    // Aanya follows Kiran then blocks Kiran
    const followRes = await request(app)
      .post(`/api/users/${kiranId}/follow`)
      .set('Authorization', `Bearer ${aanyaToken}`);
    assert.equal(followRes.status, 200);
    assert.equal(followRes.body.isFollowing, true);

    const blockRes = await request(app)
      .post(`/api/users/${kiranId}/block`)
      .set('Authorization', `Bearer ${aanyaToken}`);
    assert.equal(blockRes.status, 200);
    assert.equal(blockRes.body.isBlocked, true);

    // Blocked user cannot view blocker's profile or follow them
    const blockedProfile = await request(app)
      .get('/api/users/user_aanya')
      .set('Authorization', `Bearer ${kiranToken}`);
    assert.equal(blockedProfile.status, 403);

    const blockedFollow = await request(app)
      .post('/api/users/user_aanya/follow')
      .set('Authorization', `Bearer ${kiranToken}`);
    assert.equal(blockedFollow.status, 403);

    // Reader cannot access moderation queue
    const unauthQueue = await request(app)
      .get('/api/moderation/queue')
      .set('Authorization', `Bearer ${kiranToken}`);
    assert.equal(unauthQueue.status, 403);

    // Report Kiran's review and verify duplicate report blocked
    const bookDetail = await request(app).get('/api/books/ghachar-ghochar');
    const kiranReviewId = bookDetail.body.reviews[0].id as string;

    const report1 = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${aanyaToken}`)
      .send({
        targetType: 'review',
        targetId: kiranReviewId,
        targetSummary: 'Review on Ghachar Ghochar',
        reason: 'unmarked_spoiler',
      });
    assert.equal(report1.status, 201);

    const dupReport = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${aanyaToken}`)
      .send({
        targetType: 'review',
        targetId: kiranReviewId,
        reason: 'unmarked_spoiler',
      });
    assert.equal(dupReport.status, 429);

    // Claim moderator access, inspect queue, suspend Kiran, then restore Kiran
    const claimRes = await request(app)
      .post('/api/moderation/claim-access')
      .send({ passcode: 'modpass123' });
    assert.equal(claimRes.status, 200);
    const modToken = claimRes.body.token as string;

    const queueRes = await request(app)
      .get('/api/moderation/queue')
      .set('Authorization', `Bearer ${modToken}`);
    assert.equal(queueRes.status, 200);
    const targetReport = queueRes.body.reports.find(
      (r: { targetId: string }) => r.targetId === kiranReviewId
    );
    assert.ok(targetReport);

    const suspendRes = await request(app)
      .post(`/api/moderation/reports/${targetReport.id}/resolve`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ decision: 'suspend', reason: 'Repeated policy violation' });
    assert.equal(suspendRes.status, 200);

    // Suspended user cannot log in
    const suspendedLogin = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.in',
      password: 'NewPassword456!',
    });
    assert.equal(suspendedLogin.status, 403);

    // Restore Kiran
    const restoreRes = await request(app)
      .post(`/api/admin/users/${kiranId}/restore`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ reason: 'Appeal accepted' });
    assert.equal(restoreRes.status, 200);

    // Kiran logs back in and deletes account with password
    const restoredLogin = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.in',
      password: 'NewPassword456!',
    });
    assert.equal(restoredLogin.status, 200);

    const delAccRes = await request(app)
      .post('/api/account/delete')
      .set('Authorization', `Bearer ${restoredLogin.body.token}`)
      .send({ password: 'NewPassword456!' });
    assert.equal(delAccRes.status, 200);

    // Deleted user can no longer log in
    const deletedLogin = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.in',
      password: 'NewPassword456!',
    });
    assert.equal(deletedLogin.status, 401);
  });

  it('enforces validation error envelope, API 404 JSON, private shelves, profile sync, and demo deletion safety', async () => {
    // Standardized validation error envelope (both `error` and `code`/`errors`)
    const badReg = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: 'short',
    });
    assert.equal(badReg.status, 400);
    assert.equal(badReg.body.success, false);
    assert.equal(badReg.body.code, 'VALIDATION_ERROR');
    assert.ok(typeof badReg.body.error === 'string' && badReg.body.error.length > 0);
    assert.ok(Array.isArray(badReg.body.errors) && badReg.body.errors.length > 0);

    // Unknown /api/* route returns structured 404 JSON
    const unknownApi = await request(app).get('/api/does-not-exist');
    assert.equal(unknownApi.status, 404);
    assert.equal(unknownApi.body.success, false);
    assert.equal(unknownApi.body.code, 'NOT_FOUND');

    // Demo login, private shelves hide activity from non-owners, profile edit updates displayName
    const demo = await request(app).post('/api/auth/demo');
    assert.equal(demo.status, 200);
    const demoToken = demo.body.token as string;

    const privRes = await request(app)
      .patch('/api/profile/preferences')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ publicShelves: false });
    assert.equal(privRes.status, 200);
    assert.equal(privRes.body.user.preferences.publicShelves, false);

    // Non-owner cannot see private shelves activity
    const anonProfile = await request(app).get('/api/users/user_aanya');
    assert.equal(anonProfile.status, 200);
    assert.deepEqual(anonProfile.body.activity, []);

    // Owner still sees own shelves activity
    const ownerProfile = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${demoToken}`);
    assert.equal(ownerProfile.status, 200);
    assert.ok(ownerProfile.body.activity.length > 0);

    // Demo account deletion records audit and revokes token without deleting demo seed user
    const demoDelete = await request(app)
      .post('/api/account/delete')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ confirmText: 'DELETE' });
    assert.equal(demoDelete.status, 200);

    const demoStillWorks = await request(app).post('/api/auth/demo');
    assert.equal(demoStillWorks.status, 200);
  });
});
