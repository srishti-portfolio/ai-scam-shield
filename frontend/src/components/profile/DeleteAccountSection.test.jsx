import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/client.js';
import { profileApi } from '../../api/services.js';
import { rejectWith, renderWithProviders } from '../../test/helpers.jsx';
import { MESSAGES } from '../../utils/validators.js';
import { DeleteAccountSection } from './DeleteAccountSection.jsx';

vi.mock('../../api/services.js', () => ({ profileApi: { deleteAccount: vi.fn() } }));

const PASSWORD_LABEL = 'Enter your password to confirm';

async function open(user) {
  await user.click(screen.getByRole('button', { name: 'Delete my account' }));
}

beforeEach(() => {
  vi.mocked(profileApi.deleteAccount).mockReset();
});

describe('DeleteAccountSection', () => {
  it('asks for the password before deleting', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);
    await open(user);

    expect(screen.getByText(/cannot be undone/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Permanently delete account' }));
    expect(screen.getByText(MESSAGES.passwordRequired)).toBeInTheDocument();
    expect(profileApi.deleteAccount).not.toHaveBeenCalled();
  });

  it('deletes the account and signs out', async () => {
    const user = userEvent.setup();
    profileApi.deleteAccount.mockResolvedValue(null);
    const { auth } = renderWithProviders(<DeleteAccountSection />);
    await open(user);

    await user.type(screen.getByLabelText(PASSWORD_LABEL), 'Sh1eld!pass');
    await user.click(screen.getByRole('button', { name: 'Permanently delete account' }));

    expect(profileApi.deleteAccount).toHaveBeenCalledWith('Sh1eld!pass');
    expect(auth.signOut).toHaveBeenCalled();
  });

  it('shows the error when the password is wrong', async () => {
    const user = userEvent.setup();
    profileApi.deleteAccount.mockImplementation(
      rejectWith(new ApiError(400, 'Incorrect password.')),
    );
    const { auth } = renderWithProviders(<DeleteAccountSection />);
    await open(user);

    await user.type(screen.getByLabelText(PASSWORD_LABEL), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Permanently delete account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect password.');
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('can be cancelled, which clears the password', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);
    await open(user);
    await user.type(screen.getByLabelText(PASSWORD_LABEL), 'secret');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'Delete my account' })).toBeInTheDocument();
    await open(user);
    expect(screen.getByLabelText(PASSWORD_LABEL)).toHaveValue('');
  });
});
