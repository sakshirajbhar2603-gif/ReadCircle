import { z } from 'zod';
import { LIMITS } from '../constants/index.ts';

export const createReportSchema = z.object({
  targetType: z.enum(['review', 'comment', 'user']).default('review'),
  targetId: z
    .string('Target and reason are required to submit a report.')
    .trim()
    .min(1, 'Target and reason are required to submit a report.')
    .max(64),
  targetSummary: z.string().trim().max(140).optional().default(''),
  excerpt: z.string().trim().max(300).optional().default(''),
  reason: z
    .string('Target and reason are required to submit a report.')
    .trim()
    .min(1, 'Target and reason are required to submit a report.')
    .max(LIMITS.REPORT_REASON_MAX),
});

export const claimAccessSchema = z.object({
  passcode: z
    .string(`Choose a moderator passcode between ${LIMITS.PASSCODE_MIN} and ${LIMITS.PASSCODE_MAX} characters.`)
    .trim()
    .min(
      LIMITS.PASSCODE_MIN,
      `Choose a moderator passcode between ${LIMITS.PASSCODE_MIN} and ${LIMITS.PASSCODE_MAX} characters.`
    )
    .max(
      LIMITS.PASSCODE_MAX,
      `Choose a moderator passcode between ${LIMITS.PASSCODE_MIN} and ${LIMITS.PASSCODE_MAX} characters.`
    ),
});

export const unlockAccessSchema = z.object({
  passcode: z
    .string('Invalid moderator passcode.')
    .trim()
    .min(1, 'Invalid moderator passcode.')
    .max(LIMITS.PASSCODE_MAX),
});

export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.').max(64),
});

export const resolveReportSchema = z.object({
  decision: z.enum(['dismiss', 'remove', 'suspend'], 'Invalid moderation decision.'),
  reason: z
    .string('A moderation reason is required for the audit log.')
    .trim()
    .min(LIMITS.MOD_REASON_MIN, 'A moderation reason is required for the audit log.')
    .max(LIMITS.MOD_REASON_MAX),
});

export const restoreUserParamSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required.').max(64),
});

export const restoreUserBodySchema = z.object({
  reason: z.string().trim().max(200).optional().default('Account restored by moderator'),
});
