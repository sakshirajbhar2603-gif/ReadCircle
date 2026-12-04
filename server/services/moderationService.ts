import crypto from 'node:crypto';
import { getEnv } from '../config/env.ts';
import { MODERATOR_USER_ID, REPORT_REASON_LABELS } from '../constants/index.ts';
import type { UserDoc } from '../models/index.ts';
import { moderationRepository } from '../repositories/moderationRepository.ts';
import { reviewRepository } from '../repositories/reviewRepository.ts';
import { userRepository } from '../repositories/userRepository.ts';
import {
  generateId,
  hashSecret,
  signSessionToken,
  verifySecret,
} from '../utils/crypto.ts';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
} from '../utils/errors.ts';
import { formatAuditTimestamp } from '../utils/sanitize.ts';
import { toSessionUser } from './authService.ts';

export const moderationService = {
  async submitReport(
    user: UserDoc,
    input: {
      targetType: 'review' | 'comment' | 'user';
      targetId: string;
      targetSummary: string;
      excerpt: string;
      reason: string;
    }
  ) {
    let targetAuthorId: string | undefined;
    let targetAuthorName: string | undefined;
    let fallbackExcerpt = 'Reported content';

    if (input.targetType === 'review') {
      const review = await reviewRepository.findPublishedById(input.targetId);
      if (!review) {
        throw new NotFoundError('Reported item no longer exists.');
      }
      targetAuthorId = review.userId;
      targetAuthorName = review.authorName;
      fallbackExcerpt = review.body.slice(0, 180);
    } else if (input.targetType === 'user') {
      const targetUser = await userRepository.findActiveOrPendingById(input.targetId);
      if (!targetUser) {
        throw new NotFoundError('Reported user no longer exists.');
      }
      targetAuthorId = targetUser.id;
      targetAuthorName = targetUser.displayName;
      fallbackExcerpt = targetUser.bio || targetUser.displayName;
    }

    const existing = await moderationRepository.findPendingReportByTarget(input.targetId);
    if (existing) {
      if (existing.reporterIds.includes(user.id)) {
        throw new TooManyRequestsError('You have already reported this item.');
      }
      existing.reporterIds.push(user.id);
      existing.reporterCount += 1;
      await moderationRepository.saveReport(existing);
      return {
        reportCode: existing.code,
        message: 'Report recorded for moderator review.',
      };
    }

    const code = await moderationRepository.allocateNextReportCode();
    const category = REPORT_REASON_LABELS[input.reason] || 'Policy Review';

    await moderationRepository.createReport({
      id: generateId('rep', 5),
      code,
      targetType: input.targetType,
      targetId: input.targetId,
      targetSummary: input.targetSummary || 'Reported community review',
      targetAuthorId,
      targetAuthorName,
      excerpt: input.excerpt || fallbackExcerpt,
      category,
      reporterIds: [user.id],
      suggestedReason: `${category} flagged by reader`,
    });

    return {
      reportCode: code,
      message: 'Report submitted to the moderation queue.',
    };
  },

  async getAccessStatus(currentUser?: UserDoc, modUnlocked?: boolean) {
    const config = await moderationRepository.getSystemConfig();
    const envPasscode = getEnv().moderatorPasscode;
    const requiresSetup = !envPasscode && !config.moderatorPasscodeHash;
    const hasAccess = Boolean(
      currentUser &&
        (currentUser.role === 'moderator' ||
          currentUser.role === 'admin' ||
          Boolean(modUnlocked))
    );
    return { requiresSetup, hasAccess };
  },

  async claimAccess(passcode: string, currentUser?: UserDoc, requestId?: string) {
    const config = await moderationRepository.getSystemConfig();
    const envPasscode = getEnv().moderatorPasscode;
    if (envPasscode || config.moderatorPasscodeHash) {
      throw new ConflictError('Moderator passcode is already configured. Use unlock instead.');
    }

    config.moderatorPasscodeHash = hashSecret(passcode);
    await config.save();

    const modUser = await userRepository.findById(MODERATOR_USER_ID);
    const actorUser = currentUser || modUser;
    if (!actorUser) {
      throw new NotFoundError('Moderator account not found.');
    }

    await moderationRepository.createAuditEvent({
      id: generateId('aud', 4),
      timestamp: formatAuditTimestamp(),
      action: 'Moderator passcode claimed',
      reason: 'Initial moderator workspace security setup',
      actor: actorUser.displayName,
      actorId: actorUser.id,
      actorRole: actorUser.role,
      requestId,
    });

    const token = signSessionToken({
      uid: actorUser.id,
      role: actorUser.role,
      modUnlocked: true,
    });
    return { token, user: toSessionUser(actorUser, true) };
  },

  async unlockAccess(passcode: string, currentUser?: UserDoc) {
    const config = await moderationRepository.getSystemConfig();
    const envPasscode = getEnv().moderatorPasscode;

    let valid = false;
    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (config.moderatorPasscodeHash) {
      valid = verifySecret(passcode, config.moderatorPasscodeHash);
    }

    if (!valid) {
      throw new ForbiddenError('Invalid moderator passcode.');
    }

    const modUser = await userRepository.findById(MODERATOR_USER_ID);
    const actorUser = currentUser || modUser;
    if (!actorUser) {
      throw new NotFoundError('Moderator account not found.');
    }

    const token = signSessionToken({
      uid: actorUser.id,
      role: actorUser.role,
      modUnlocked: true,
    });
    return { token, user: toSessionUser(actorUser, true) };
  },

  async getQueue() {
    const [pendingReports, auditEvents, suspendedUsers] = await Promise.all([
      moderationRepository.listPendingReports(),
      moderationRepository.listAuditEvents(),
      userRepository.listSuspendedUsers(),
    ]);

    return {
      reports: pendingReports.map((r) => ({
        id: r.id,
        code: r.code,
        targetType: r.targetType,
        targetId: r.targetId,
        targetSummary: r.targetSummary,
        targetAuthorId: r.targetAuthorId,
        targetAuthorName: r.targetAuthorName,
        excerpt: r.excerpt,
        category: r.category,
        reporterCount: r.reporterCount,
        suggestedReason: r.suggestedReason,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
      auditEvents: auditEvents.map((a) => ({
        id: a.id,
        timestamp: a.timestamp,
        action: a.action,
        reason: a.reason,
        actor: a.actor,
        targetSummary: a.targetSummary,
      })),
      suspendedUsers: suspendedUsers.map((u) => ({
        id: u.id,
        displayName: u.displayName,
        email: u.email,
        city: u.city,
      })),
    };
  },

  async resolveReport(
    reportId: string,
    input: { decision: 'dismiss' | 'remove' | 'suspend'; reason: string },
    actor: UserDoc,
    requestId?: string
  ) {
    const report = await moderationRepository.findReportById(reportId);
    if (!report) {
      throw new NotFoundError('Report not found.');
    }

    const actorLabel =
      actor.id === MODERATOR_USER_ID ? 'mod_kavita' : actor.displayName || 'mod_current';

    let actionText = '';
    if (input.decision === 'dismiss') {
      report.status = 'dismissed';
      actionText = `Dismissed report (${report.code})`;
    } else if (input.decision === 'remove') {
      report.status = 'removed';
      actionText = `Removed content (${report.code})`;
      if (report.targetType === 'review') {
        await reviewRepository.markRemovedById(report.targetId);
      }
    } else if (input.decision === 'suspend') {
      report.status = 'suspended';
      actionText = `Suspended account 7d (${report.code})`;
      if (report.targetType === 'review') {
        await reviewRepository.markRemovedById(report.targetId);
      }
      if (report.targetAuthorId) {
        const targetUser = await userRepository.findById(report.targetAuthorId);
        if (targetUser && !targetUser.isDemo) {
          targetUser.status = 'suspended';
          await userRepository.save(targetUser);
        }
      }
    }

    await moderationRepository.saveReport(report);

    const auditDoc = await moderationRepository.createAuditEvent({
      id: generateId('aud', 4),
      timestamp: formatAuditTimestamp(),
      action: actionText,
      reason: input.reason,
      actor: actorLabel,
      actorId: actor.id,
      actorRole: actor.role,
      targetSummary: report.targetSummary,
      requestId,
    });

    return {
      ok: true,
      auditEntry: {
        id: auditDoc.id,
        timestamp: auditDoc.timestamp,
        action: auditDoc.action,
        reason: auditDoc.reason,
        actor: auditDoc.actor,
        targetSummary: auditDoc.targetSummary,
      },
    };
  },

  async restoreUser(userId: string, reason: string, actor: UserDoc, requestId?: string) {
    const target = await userRepository.findById(userId);
    if (!target) {
      throw new NotFoundError('User not found.');
    }
    target.status = 'active';
    await userRepository.save(target);

    await moderationRepository.createAuditEvent({
      id: generateId('aud', 4),
      timestamp: formatAuditTimestamp(),
      action: `Restored account (${target.displayName})`,
      reason: reason || 'Account restored by moderator',
      actor: actor.displayName || 'mod_current',
      actorId: actor.id,
      actorRole: actor.role,
      requestId,
    });

    return { ok: true };
  },
};
