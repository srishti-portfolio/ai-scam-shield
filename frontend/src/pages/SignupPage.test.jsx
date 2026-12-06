import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { createAuthValue, rejectWith, renderWithProviders } from '../test/helpers.jsx';
import { MESSAGES } from '../utils/validators.js';
import SignupPage from './SignupPage.jsx';

const STRONG = 'Sh1eld!pass';

function renderSignup(signup = vi.fn().mockResolvedValue(undefined)) {
  return renderWithProviders(<SignupPage />, {
    auth: createAuthValue({ status: 'signedOut', user: null, signup }),
    route: '/signup',
  });
}

async function fillDetails(user, password = STRONG) {
  await user.type(screen.getByLabelText('Full name'), 'Asha Rao');
  await user.type(screen.getByLabelText('Email'), 'asha@example.com');
  await user.type(screen.getByLabelText('Password'), password);
}

const create = (user) => user.click(screen.getByRole('button', { name: 'Create account' }));

describe('SignupPage', () => {
  it('asks for name, email, password and privacy consent', () => {
    renderSignup();
    expect(document.title).toBe('Create account · AI Scam Shield');
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('checkbox', { name: /accept the Privacy Policy/ })).not.toBeChecked();
    expect(screen.getByRole('link', { name: /opens in a new tab/ })).toHaveAttribute(
      'target',
      '_blank',
    );
  });

  it('shows the password rules as the user types', async () => {
    const user = userEvent.setup();
    renderSignup();
    await user.type(screen.getByLabelText('Password'), 'Ab1!');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      /One special character\(met\).*/,
    );
    expect(screen.getByText('At least 8 characters').closest('li')).not.toHaveClass('is-met');
  });

  it('refuses to sign up without accepting the privacy policy', async () => {
    const user = userEvent.setup();
    const { auth } = renderSignup();
    await fillDetails(user);
    await create(user);

    const checkbox = screen.getByRole('checkbox', { name: /accept the Privacy Policy/ });
    expect(screen.getByText(MESSAGES.privacyRequired)).toBeInTheDocument();
    expect(checkbox).toBeInvalid();
    expect(checkbox).toHaveFocus();
    expect(auth.signup).not.toHaveBeenCalled();
  });

  it('refuses a weak password', async () => {
    const user = userEvent.setup();
    const { auth } = renderSignup();
    await fillDetails(user, 'password');
    await user.click(screen.getByRole('checkbox'));
    await create(user);

    expect(screen.getByText(MESSAGES.passwordWeak)).toBeInTheDocument();
    expect(auth.signup).not.toHaveBeenCalled();
  });

  it('creates the account once everything is valid', async () => {
    const user = userEvent.setup();
    const { auth } = renderSignup();
    await fillDetails(user);
    await user.click(screen.getByRole('checkbox'));
    await create(user);

    expect(auth.signup).toHaveBeenCalledWith({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: STRONG,
      acceptPrivacy: true,
    });
  });

  it('shows a taken email next to the field', async () => {
    const user = userEvent.setup();
    const error = new ApiError(409, 'An account with this email already exists.', [
      { field: 'email', message: 'This email is already registered.' },
    ]);
    renderSignup(vi.fn(rejectWith(error)));
    await fillDetails(user);
    await user.click(screen.getByRole('checkbox'));
    await create(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'This email is already registered.',
    );
  });
});
