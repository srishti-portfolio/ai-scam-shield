import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { createAuthValue, rejectWith, renderWithProviders } from '../test/helpers.jsx';
import { MESSAGES } from '../utils/validators.js';
import LoginPage from './LoginPage.jsx';

function renderLogin(login = vi.fn().mockResolvedValue(undefined)) {
  return renderWithProviders(<LoginPage />, {
    auth: createAuthValue({ status: 'signedOut', user: null, login }),
    route: '/login',
  });
}

const signIn = (user) => user.click(screen.getByRole('button', { name: 'Sign in' }));

describe('LoginPage', () => {
  it('asks for email and password, with the password hidden', () => {
    renderLogin();
    expect(document.title).toBe('Sign in · AI Scam Shield');
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/signup',
    );
  });

  it('validates the fields before signing in', async () => {
    const user = userEvent.setup();
    const { auth } = renderLogin();
    await signIn(user);

    expect(screen.getByText(MESSAGES.emailInvalid)).toBeInTheDocument();
    expect(screen.getByText(MESSAGES.passwordRequired)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('signs in with the entered details', async () => {
    const user = userEvent.setup();
    const { auth } = renderLogin();
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Sh1eld!pass');
    await signIn(user);

    expect(auth.login).toHaveBeenCalledWith({
      email: 'asha@example.com',
      password: 'Sh1eld!pass',
    });
  });

  it('shows the server error when sign-in fails', async () => {
    const user = userEvent.setup();
    renderLogin(vi.fn(rejectWith(new ApiError(401, 'Incorrect email or password.'))));
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await signIn(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
  });
});
