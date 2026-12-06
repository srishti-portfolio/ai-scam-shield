import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { profileApi } from '../../api/services.js';
import { TEST_USER, renderWithProviders } from '../../test/helpers.jsx';
import { MESSAGES } from '../../utils/validators.js';
import { ProfileDetailsForm } from './ProfileDetailsForm.jsx';

vi.mock('../../api/services.js', () => ({ profileApi: { update: vi.fn() } }));

const PASSWORD_LABEL = 'Current password (needed to change your email)';
const save = (user) => user.click(screen.getByRole('button', { name: 'Save details' }));

beforeEach(() => {
  vi.mocked(profileApi.update).mockReset();
});

describe('ProfileDetailsForm', () => {
  it('starts with the current name and email', () => {
    renderWithProviders(<ProfileDetailsForm />);
    expect(screen.getByLabelText('Full name')).toHaveValue(TEST_USER.name);
    expect(screen.getByLabelText('Email')).toHaveValue(TEST_USER.email);
    expect(screen.queryByLabelText(PASSWORD_LABEL)).not.toBeInTheDocument();
  });

  it('says when there is nothing to update', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileDetailsForm />);
    await save(user);
    expect(await screen.findByRole('status')).toHaveTextContent('Nothing to update.');
    expect(profileApi.update).not.toHaveBeenCalled();
  });

  it('saves a new name', async () => {
    const user = userEvent.setup();
    const updated = { ...TEST_USER, name: 'Asha Devi' };
    profileApi.update.mockResolvedValue({ user: updated });
    const { auth } = renderWithProviders(<ProfileDetailsForm />);

    await user.clear(screen.getByLabelText('Full name'));
    await user.type(screen.getByLabelText('Full name'), 'Asha Devi');
    await save(user);

    expect(await screen.findByRole('status')).toHaveTextContent('Your details were saved.');
    expect(profileApi.update).toHaveBeenCalledWith({ name: 'Asha Devi' });
    expect(auth.updateUser).toHaveBeenCalledWith(updated);
  });

  it('asks for the current password to change the email', async () => {
    const user = userEvent.setup();
    profileApi.update.mockResolvedValue({ user: { ...TEST_USER, email: 'new@example.com' } });
    renderWithProviders(<ProfileDetailsForm />);

    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'new@example.com');
    await save(user);
    expect(screen.getByLabelText(PASSWORD_LABEL)).toHaveFocus();
    expect(screen.getByText(MESSAGES.passwordRequired)).toBeInTheDocument();

    await user.type(screen.getByLabelText(PASSWORD_LABEL), 'Sh1eld!pass');
    await save(user);
    expect(profileApi.update).toHaveBeenCalledWith({
      email: 'new@example.com',
      currentPassword: 'Sh1eld!pass',
    });
  });

  it('validates the name and email', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProfileDetailsForm />);
    await user.clear(screen.getByLabelText('Full name'));
    await user.clear(screen.getByLabelText('Email'));
    await user.type(screen.getByLabelText('Email'), 'nope');
    await save(user);

    expect(screen.getByText(MESSAGES.nameRequired)).toBeInTheDocument();
    expect(screen.getByText(MESSAGES.emailInvalid)).toBeInTheDocument();
    expect(profileApi.update).not.toHaveBeenCalled();
  });
});
