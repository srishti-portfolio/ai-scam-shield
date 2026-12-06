import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/helpers.jsx';
import { AuthLayout } from './AuthLayout.jsx';

describe('AuthLayout', () => {
  it('shows the title, form, footer, illustration and privacy link', () => {
    renderWithProviders(
      <AuthLayout title="Welcome back" subtitle="Sign in to continue" footer="Need an account?">
        <form aria-label="Demo form" />
      </AuthLayout>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Sign in to continue')).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'Demo form' })).toBeInTheDocument();
    expect(screen.getByText('Need an account?')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /person working safely on a laptop/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy',
    );
  });
});
