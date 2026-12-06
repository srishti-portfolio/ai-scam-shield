import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeUsers, STRONG_PASSWORD, testConfig } from '../../test/fakes.js';
import { createPasswordHasher } from '../utils/passwords.js';
import { createTokenService } from '../utils/tokens.js';
import { createProfileService } from './profileService.js';

describe('createProfileService', () => {
  let users;
  let tokens;
  let profile;
  let user;

  beforeEach(async () => {
    users = createFakeUsers();
    const passwords = createPasswordHasher({ cost: 4 });
    tokens = createTokenService({ secret: testConfig.jwtSecret, expiresIn: '1h' });
    profile = createProfileService({ users, passwords, tokens });
    user = await users.create({
      name: 'Asha',
      email: 'asha@example.com',
      passwordHash: await passwords.hash(STRONG_PASSWORD),
    });
  });

  describe('updateProfile', () => {
    it('changes the name and photo without a password', async () => {
      const updated = await profile.updateProfile(user, {
        name: 'Asha R',
        avatar: 'data:image/png;base64,AAAA',
      });
      expect(updated).toMatchObject({ name: 'Asha R', avatar: 'data:image/png;base64,AAAA' });
      expect(updated).not.toHaveProperty('passwordHash');
    });

    it('changes the email when the password is correct', async () => {
      const updated = await profile.updateProfile(user, {
        email: 'new@example.com',
        currentPassword: STRONG_PASSWORD,
      });
      expect(updated.email).toBe('new@example.com');
    });

    it('does not ask for a password when the email is unchanged', async () => {
      const updated = await profile.updateProfile(user, { email: 'asha@example.com', name: 'A' });
      expect(updated.name).toBe('A');
    });

    it('refuses an email change with a wrong password', async () => {
      await expect(
        profile.updateProfile(user, { email: 'new@example.com', currentPassword: 'Wrong#123' }),
      ).rejects.toMatchObject({ status: 400, message: 'Your current password is incorrect.' });
    });

    it('refuses an email that belongs to someone else', async () => {
      await users.create({ name: 'Other', email: 'taken@example.com', passwordHash: 'x' });
      await expect(
        profile.updateProfile(user, {
          email: 'taken@example.com',
          currentPassword: STRONG_PASSWORD,
        }),
      ).rejects.toMatchObject({ status: 409 });
    });

    it('maps a unique violation during the update to a 409', async () => {
      vi.spyOn(users, 'updateProfile').mockRejectedValue(
        Object.assign(new Error('dup'), { code: '23505' }),
      );
      await expect(profile.updateProfile(user, { name: 'X' })).rejects.toMatchObject({
        status: 409,
      });
    });

    it('rethrows other database errors', async () => {
      vi.spyOn(users, 'updateProfile').mockRejectedValue(new Error('db down'));
      await expect(profile.updateProfile(user, { name: 'X' })).rejects.toThrow('db down');
    });
  });

  describe('changePassword', () => {
    it('updates the password, revokes old sessions and returns a new token', async () => {
      const oldVersion = user.tokenVersion;
      const session = await profile.changePassword(user, {
        currentPassword: STRONG_PASSWORD,
        newPassword: 'N3w!Passw0rd',
      });

      expect(tokens.verify(session.token).tokenVersion).toBe(oldVersion + 1);
      expect(session.user).not.toHaveProperty('passwordHash');
    });

    it('refuses a wrong current password', async () => {
      await expect(
        profile.changePassword(user, { currentPassword: 'Wrong#123', newPassword: 'N3w!Passw0rd' }),
      ).rejects.toMatchObject({ status: 400 });
    });
  });

  describe('deleteAccount', () => {
    it('deletes the account when the password is correct', async () => {
      await profile.deleteAccount(user, { currentPassword: STRONG_PASSWORD });
      expect(users.rows.has(user.id)).toBe(false);
    });

    it('keeps the account when the password is wrong', async () => {
      await expect(
        profile.deleteAccount(user, { currentPassword: 'Wrong#123' }),
      ).rejects.toMatchObject({ status: 400 });
      expect(users.rows.has(user.id)).toBe(true);
    });
  });
});
