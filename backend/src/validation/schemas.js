import { z } from 'zod';
import { CHECK_KINDS, HISTORY_KINDS, LIMITS, URL_KINDS } from '../constants.js';
import { normalizeUrl } from '../analysis/urlInspector.js';
import { isValidAvatarDataUrl } from '../utils/avatar.js';
import { isStrongPassword, PASSWORD_REQUIREMENTS_MESSAGE } from './passwordPolicy.js';

/** Trimmed and lower-cased first, then checked as an email address. */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(LIMITS.emailMaxLength)
  .pipe(z.email('Enter a valid email address.'));

const name = z
  .string()
  .trim()
  .min(LIMITS.nameMinLength, `Name must be at least ${LIMITS.nameMinLength} characters.`)
  .max(LIMITS.nameMaxLength, `Name must be at most ${LIMITS.nameMaxLength} characters.`)
  .regex(
    /^[\p{L}\p{M}' .-]+$/u,
    'Name can only contain letters, spaces, apostrophes, dots and hyphens.',
  );

/** bcrypt ignores bytes after 72, so longer passwords are rejected outright. */
const strongPassword = z
  .string()
  .refine(isStrongPassword, PASSWORD_REQUIREMENTS_MESSAGE)
  .refine(
    (value) => Buffer.byteLength(value, 'utf8') <= LIMITS.passwordMaxBytes,
    'Password is too long.',
  );

const currentPassword = z.string().min(1, 'Enter your current password.').max(128);

const avatar = z
  .string()
  .max(Math.ceil((LIMITS.avatarMaxBytes * 4) / 3) + 64)
  .refine(isValidAvatarDataUrl, 'Profile photo must be a JPEG, PNG or WebP image under 200 KB.')
  .nullable();

export const signupSchema = z.strictObject({
  name,
  email,
  password: strongPassword,
  acceptPrivacy: z.literal(true, {
    error: 'You must accept the privacy policy to create an account.',
  }),
});

export const loginSchema = z.strictObject({
  email,
  password: z.string().min(1, 'Enter your password.').max(128),
});

export const analyzeSchema = z
  .strictObject({
    kind: z.enum(CHECK_KINDS),
    content: z
      .string()
      .trim()
      .min(1, 'Add something to check.')
      .max(
        LIMITS.contentMaxLength,
        `Content must be at most ${LIMITS.contentMaxLength} characters.`,
      ),
  })
  .superRefine(({ kind, content }, ctx) => {
    if (URL_KINDS.includes(kind) && !normalizeUrl(content)) {
      ctx.addIssue({
        code: 'custom',
        path: ['content'],
        message: 'Enter a single web address, for example example.com/login.',
      });
    }
  });

export const chatSchema = z.strictObject({
  message: z.string().trim().min(1, 'Type a question first.').max(LIMITS.chatMessageMaxLength),
  /** Omit to start a new conversation. */
  conversationId: z.uuid('Invalid conversation.').optional(),
});

export const profileUpdateSchema = z
  .strictObject({
    name: name.optional(),
    email: email.optional(),
    avatar: avatar.optional(),
    currentPassword: currentPassword.optional(),
  })
  .refine(
    (body) => body.name !== undefined || body.email !== undefined || body.avatar !== undefined,
    'Nothing to update.',
  )
  .refine((body) => body.email === undefined || body.currentPassword !== undefined, {
    message: 'Enter your current password to change your email.',
    path: ['currentPassword'],
  });

export const passwordChangeSchema = z
  .strictObject({ currentPassword, newPassword: strongPassword })
  .refine((body) => body.currentPassword !== body.newPassword, {
    message: 'New password must be different from your current password.',
    path: ['newPassword'],
  });

export const accountDeletionSchema = z.strictObject({ currentPassword });

export const historyQuerySchema = z.strictObject({
  kind: z.enum(HISTORY_KINDS).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(LIMITS.historyMaxPageSize)
    .default(LIMITS.historyDefaultPageSize),
  offset: z.coerce.number().int().min(0).default(0),
});

export const idParamSchema = z.strictObject({ id: z.uuid('Invalid id.') });
