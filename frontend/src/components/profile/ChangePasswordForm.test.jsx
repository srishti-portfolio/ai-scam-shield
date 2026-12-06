import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client.js';
import { profileApi } from '../../api/services.js';
import { TEST_USER, rejectWith, renderWithProviders } from '../../test/helpers.jsx';
import { MESSAGES } from '../../utils/validators.js';
import { ChangePasswordForm } from './ChangePasswordForm.jsx';

vi.mock('../../api/services.js', () => ({ profileApi: { changePassword: vi.fn() } }));

const NEW_PASSWORD = 'N3w!Shield';

async function fillForm(user, { current = 'Old!pass1', next = NEW_PASSWORD, confirm = next } = {}) {
  if (current) await user.type(screen.getByLabelText('Current password'), current);
  if (next) await user.type(screen.getByLabelText('New password'), next);
  if (confirm) await user.type(screen.getByLabelText('Confirm new password'), confirm);
  await user.click(screen.getByRole('button', { name: 'Change password' }));
}

beforeEach(() => {
  vi.mocked(profileApi.changePassword).mockReset();
});

describe('ChangePasswordForm', () => {
  it('shows the live password checklist for the new password', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ChangePasswordForm />);
    await user.type(screen.getByLabelText('New password'), 'abc');
    expect(screen.getByLabelText('New password')).toHaveAccessibleDescription(
      /One lowercase letter\(met\)/,
    );
  });

  it('validates before calling the server', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ChangePasswordForm />);
    await fillForm(user, { current: '', next: 'weak', confirm: 'other' });

    expect(screen.getByText(MESSAGES.passwordRequired)).toBeInTheDocument();
    expect(screen.getByText(MESSAGES.passwordWeak)).toBeInTheDocument();
    expect(screen.getByText(MESSAGES.passwordMismatch)).toBeInTheDocument();
    expect(screen.getByLabelText('Current password')).toHaveFocus();
    expect(profileApi.changePassword).not.toHaveBeenCalled();
  });

  it('changes the password, keeps this device signed in and clears the form', async () => {
    const user = userEvent.setup();
    const session = { token: 'fresh', user: TEST_USER };
    profileApi.changePassword.mockResolvedValue(session);
    const { auth } = renderWithProviders(<ChangePasswordForm />);

    await fillForm(user);

    expect(await screen.findByRole('status')).toHaveTextContent('Password changed.');
    expect(profileApi.changePassword).toHaveBeenCalledWith({
      currentPassword: 'Old!pass1',
      newPassword: NEW_PASSWORD,
    });
    expect(auth.startSession).toHaveBeenCalledWith(session);
    expect(screen.getByLabelText('Current password')).toHaveValue('');
  });

  it('shows a wrong current password next to the field', async () => {
    const user = userEvent.setup();
    profileApi.changePassword.mockImplementation(
      rejectWith(
        new ApiError(400, 'Check the form.', [
          { field: 'currentPassword', message: 'Your current password is incorrect.' },
        ]),
      ),
    );
    renderWithProviders(<ChangePasswordForm />);

    await fillForm(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Check the form.');
    expect(screen.getByLabelText('Current password')).toHaveAccessibleDescription(
      'Your current password is incorrect.',
    );
  });
});
