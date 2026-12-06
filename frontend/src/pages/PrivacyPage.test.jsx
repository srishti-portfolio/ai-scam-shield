import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/helpers.jsx';
import PrivacyPage, { POLICY_UPDATED } from './PrivacyPage.jsx';

describe('PrivacyPage', () => {
  it('explains the policy in titled sections with the update date', () => {
    renderWithProviders(<PrivacyPage />, { route: '/privacy' });
    expect(document.title).toBe('Privacy Policy · AI Scam Shield');
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText(`Last updated ${POLICY_UPDATED}`)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'What we collect' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(1);
  });

  it('tells users how to delete their data', () => {
    renderWithProviders(<PrivacyPage />);
    expect(screen.getByText(/permanently removes your profile and all History/)).toBeVisible();
  });

  it('links back to the app', () => {
    renderWithProviders(<PrivacyPage />);
    expect(screen.getByRole('link', { name: 'Back to AI Scam Shield' })).toHaveAttribute(
      'href',
      '/',
    );
  });
});
