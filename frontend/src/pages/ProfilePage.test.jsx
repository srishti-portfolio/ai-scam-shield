import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EMPOWER_LINE } from '../constants.js';
import { TEST_USER, createAuthValue, renderWithProviders } from '../test/helpers.jsx';
import ProfilePage from './ProfilePage.jsx';

vi.mock('../api/services.js', () => ({
  profileApi: { update: vi.fn(), changePassword: vi.fn(), deleteAccount: vi.fn() },
}));

describe('ProfilePage', () => {
  it('shows the profile, the forms and the closing line with pictures at the bottom', () => {
    renderWithProviders(<ProfilePage />);
    expect(document.title).toBe('You · AI Scam Shield');
    expect(screen.getByRole('heading', { level: 1, name: TEST_USER.name })).toBeInTheDocument();
    expect(screen.getByText(TEST_USER.email)).toBeInTheDocument();
    expect(screen.getByText('Protected since January 2026')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Your details' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Password' })).toBeInTheDocument();
    expect(screen.getByLabelText('Add photo')).toBeInTheDocument();
    expect(screen.getByText(EMPOWER_LINE)).toBeInTheDocument();
    expect(screen.getByTestId('cyber-strip')).toHaveClass('cyber-strip--bottom');
  });

  it('hides the join date when it is unknown', () => {
    renderWithProviders(<ProfilePage />, {
      auth: createAuthValue({ user: { ...TEST_USER, createdAt: null } }),
    });
    expect(screen.queryByText(/Protected since/)).not.toBeInTheDocument();
  });

  it('signs out', async () => {
    const { auth } = renderWithProviders(<ProfilePage />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(auth.signOut).toHaveBeenCalled();
  });
});
