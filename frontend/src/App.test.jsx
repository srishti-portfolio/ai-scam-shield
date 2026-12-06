import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App.jsx';
import { createAuthValue, renderWithProviders } from './test/helpers.jsx';

vi.mock('./api/services.js', () => ({
  historyApi: { list: vi.fn(() => new Promise(() => {})) },
  analysisApi: { analyze: vi.fn() },
  assistantApi: { chat: vi.fn() },
  conversationsApi: {
    list: vi.fn(() => new Promise(() => {})),
    get: vi.fn(() => new Promise(() => {})),
  },
  profileApi: { update: vi.fn() },
}));

const signedOut = () => createAuthValue({ status: 'signedOut', user: null });

describe('App routes', () => {
  it('sends signed-out visitors to the sign-in page', async () => {
    renderWithProviders(<App />, { route: '/history', auth: signedOut() });
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('shows the sign-up page', async () => {
    renderWithProviders(<App />, { route: '/signup', auth: signedOut() });
    expect(await screen.findByRole('heading', { name: 'Create your account' })).toBeVisible();
  });

  it('shows the privacy policy to everyone', async () => {
    renderWithProviders(<App />, { route: '/privacy', auth: signedOut() });
    expect(await screen.findByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
  });

  it.each([
    ['/', 'Welcome, Asha!'],
    ['/assistant', 'AI Assistant'],
    ['/assistant/8a6e0804-2bd0-4672-b79d-d97027f9071a', 'AI Assistant'],
    ['/history', 'History'],
    ['/you', 'Asha Rao'],
  ])('shows %s inside the tab layout for signed-in users', async (route, heading) => {
    renderWithProviders(<App />, { route });
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('shows a not-found page for unknown addresses', async () => {
    renderWithProviders(<App />, { route: '/nope', auth: signedOut() });
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
