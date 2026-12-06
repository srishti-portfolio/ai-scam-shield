import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { AuthContext } from '../context/authContext.js';

/** A signed-in user used across component tests. */
export const TEST_USER = Object.freeze({
  id: '7c1f6a52-3d1e-4c43-9a8e-2b6f0f2b9a11',
  name: 'Asha Rao',
  email: 'asha@example.com',
  avatar: null,
  createdAt: '2026-01-15T10:00:00.000Z',
});

/** A full auth context value with spies for every action. */
export function createAuthValue(overrides = {}) {
  return {
    status: 'signedIn',
    user: TEST_USER,
    login: vi.fn(),
    signup: vi.fn(),
    startSession: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
    ...overrides,
  };
}

/** Renders inside a router and a fake auth context. */
export function renderWithProviders(ui, { auth = createAuthValue(), route = '/' } = {}) {
  const result = render(
    <AuthContext value={auth}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AuthContext>,
  );
  return { ...result, auth };
}

/**
 * A mock implementation that rejects only when called. Unlike
 * mockRejectedValue, no rejected promise exists before the code under test runs.
 */
export function rejectWith(error) {
  return () => Promise.reject(error);
}

/** A fetch Response carrying JSON. */
export function jsonResponse(status, body) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** A report shaped like the one the backend returns. */
export function buildReport(overrides = {}) {
  return {
    detect: {
      level: 'dangerous',
      score: 88,
      threatType: 'phishing',
      summary: 'This message pretends to be your bank to steal your login.',
    },
    explain: {
      redFlags: [
        {
          title: 'Urgent deadline',
          evidence: 'within 24 hours',
          explanation: 'Scammers rush you so you do not stop to check.',
        },
      ],
    },
    prevent: { steps: ['Do not click the link.', 'Call your bank on the number on your card.'] },
    empower: { tip: 'Banks never ask for your OTP.' },
    sources: { ai: true, safeBrowsing: 'clean' },
    ...overrides,
  };
}
