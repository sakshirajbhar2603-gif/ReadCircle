import { DEMO_USER_ID, LIMITS } from '../constants/index.ts';
import type { UserDoc } from '../models/index.ts';
import { userRepository } from '../repositories/userRepository.ts';
import {
  generateId,
  generateNumericCode,
  hashCode,
  hashSecret,
  signSessionToken,
  verifyCodeHash,
  verifySecret,
  type SessionTokenPayload,
} from '../utils/crypto.ts';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../utils/errors.ts';
import { emailService } from './emailService.ts';
import type { SessionUser } from '../../src/types/readcircle.ts';

export function toSessionUser(user: UserDoc, modUnlocked?: boolean): SessionUser {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    bio: user.bio,
    city: user.city,
    avatarUrl: user.avatarUrl,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    preferences: {
      publicShelves: Boolean(user.preferences?.publicShelves),
      hideSpoilersByDefault: Boolean(user.preferences?.hideSpoilersByDefault),
    },
    isDemo: user.isDemo,
    moderatorUnlocked: Boolean(modUnlocked || user.role === 'moderator' || user.role === 'admin'),
  };
}

export const authService = {
  async loginDemo() {
    const demoUser = await userRepository.findById(DEMO_USER_ID);
    if (!demoUser || demoUser.status === 'deleted' || demoUser.status === 'suspended') {
      throw new NotFoundError('Demo reader profile is currently unavailable.');
    }
    const token = signSessionToken({ uid: demoUser.id, role: demoUser.role });
    return { token, user: toSessionUser(demoUser) };
  },

  async register(input: { email: string; password: string; displayName: string }) {
    const existing = await userRepository.findByEmailNonDeleted(input.email);
    if (existing) {
      throw new ConflictError(
        'An account with this email already exists. Please sign in or reset your password.'
      );
    }

    const derivedName =
      input.displayName ||
      input.email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const verificationCode = generateNumericCode();
    const newUser = await userRepository.create({
      id: generateId('user'),
      displayName: derivedName.slice(0, LIMITS.DISPLAY_NAME_MAX),
      email: input.email,
      passwordHash: hashSecret(input.password),
      bio: 'Reader on ReadCircle exploring Indian fiction and non-fiction.',
      city: 'India',
      interestsLabel: 'Literary Fiction',
      avatarUrl: '',
      role: 'reader',
      status: 'pending',
      emailVerified: false,
      verificationCodeHash: hashCode(verificationCode),
      verificationExpiresAt: new Date(Date.now() + LIMITS.VERIFICATION_TTL_MS),
      preferences: {
        publicShelves: true,
        hideSpoilersByDefault: true,
      },
      isDemo: false,
    });

    const verificationCodeHint = await emailService.sendVerificationCode(
      newUser.email,
      verificationCode
    );
    const token = signSessionToken({ uid: newUser.id, role: newUser.role });

    return {
      token,
      user: toSessionUser(newUser),
      ...(verificationCodeHint ? { verificationCodeHint } : {}),
      message: 'Account created. Verify your email code to publish reviews and reports.',
    };
  },

  async verifyEmail(userId: string, code: string, modUnlocked?: boolean) {
    const user = await userRepository.findActiveOrPendingById(userId);
    if (!user) {
      throw new UnauthorizedError('Authentication required. Please sign in.');
    }

    if (user.emailVerified) {
      return {
        user: toSessionUser(user, modUnlocked),
        message: 'Email already verified.',
      };
    }

    if (
      !user.verificationCodeHash ||
      !user.verificationExpiresAt ||
      user.verificationExpiresAt.getTime() < Date.now()
    ) {
      throw new ValidationError('Verification code has expired. Request a new code.');
    }

    if (!verifyCodeHash(code, user.verificationCodeHash)) {
      throw new ValidationError('Invalid verification code.');
    }

    user.emailVerified = true;
    user.status = 'active';
    user.verificationCodeHash = null;
    user.verificationExpiresAt = null;
    await userRepository.save(user);

    return {
      user: toSessionUser(user, modUnlocked),
      message: 'Email verified successfully.',
    };
  },

  async resendVerification(userId: string) {
    const user = await userRepository.findActiveOrPendingById(userId);
    if (!user) {
      throw new UnauthorizedError('Authentication required. Please sign in.');
    }
    if (user.emailVerified) {
      return { message: 'Your email is already verified.' };
    }

    const verificationCode = generateNumericCode();
    user.verificationCodeHash = hashCode(verificationCode);
    user.verificationExpiresAt = new Date(Date.now() + LIMITS.VERIFICATION_TTL_MS);
    await userRepository.save(user);

    const verificationCodeHint = await emailService.sendVerificationCode(
      user.email,
      verificationCode
    );

    return {
      ...(verificationCodeHint ? { verificationCodeHint } : {}),
      message: 'A fresh verification code has been generated.',
    };
  },

  async login(input: { email: string; password: string }) {
    const user = await userRepository.findByEmailNonDeleted(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }
    if (user.status === 'suspended') {
      throw new ForbiddenError('This account is currently suspended by moderation.');
    }
    if (!user.passwordHash) {
      throw new ValidationError(
        'This is a demo profile. Use "Continue as Demo Reader" or register a personal account.'
      );
    }
    if (!verifySecret(input.password, user.passwordHash)) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const token = signSessionToken({ uid: user.id, role: user.role });
    return { token, user: toSessionUser(user) };
  },

  async forgotPassword(email: string) {
    const user = await userRepository.findByEmailNonDeleted(email);
    let resetCodeHint: string | undefined;
    if (user && user.passwordHash) {
      const code = generateNumericCode();
      user.resetCodeHash = hashCode(code);
      user.resetExpiresAt = new Date(Date.now() + LIMITS.RESET_TTL_MS);
      await userRepository.save(user);
      resetCodeHint = await emailService.sendPasswordResetCode(user.email, code);
    }

    return {
      message: 'If an account matches this email, a time-limited reset code has been issued.',
      ...(resetCodeHint ? { resetCodeHint } : {}),
    };
  },

  async resetPassword(input: { email: string; code: string; newPassword: string }) {
    const user = await userRepository.findByEmailNonDeleted(input.email);
    if (
      !user ||
      !user.resetCodeHash ||
      !user.resetExpiresAt ||
      user.resetExpiresAt.getTime() < Date.now() ||
      !verifyCodeHash(input.code, user.resetCodeHash)
    ) {
      throw new ValidationError('Reset code is invalid or has expired.');
    }

    user.passwordHash = hashSecret(input.newPassword);
    user.resetCodeHash = null;
    user.resetExpiresAt = null;
    await userRepository.save(user);

    return { message: 'Password updated. You can now sign in with your new password.' };
  },

  async logout(session?: SessionTokenPayload) {
    if (session) {
      await userRepository.revokeToken(session.jti, new Date(session.exp));
    }
    return { ok: true };
  },
};
