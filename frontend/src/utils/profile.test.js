import { describe, expect, it } from 'vitest';
import { collectProfileChanges } from './profile.js';

const user = { name: 'Asha Rao', email: 'asha@example.com' };

describe('collectProfileChanges', () => {
  it('returns nothing when no field changed', () => {
    expect(
      collectProfileChanges(user, {
        name: ' Asha Rao ',
        email: 'ASHA@example.com',
        currentPassword: '',
      }),
    ).toEqual({});
  });

  it('includes a changed name, trimmed', () => {
    expect(
      collectProfileChanges(user, { name: ' Asha R ', email: user.email, currentPassword: '' }),
    ).toEqual({ name: 'Asha R' });
  });

  it('sends the current password with an email change', () => {
    expect(
      collectProfileChanges(user, {
        name: user.name,
        email: ' new@example.com ',
        currentPassword: 'Sh1eld!pass',
      }),
    ).toEqual({ email: 'new@example.com', currentPassword: 'Sh1eld!pass' });
  });
});
