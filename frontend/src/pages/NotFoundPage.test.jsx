import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/helpers.jsx';
import NotFoundPage from './NotFoundPage.jsx';

describe('NotFoundPage', () => {
  it('says the page was not found and links Home', () => {
    renderWithProviders(<NotFoundPage />, { route: '/missing' });
    expect(document.title).toBe('Page not found · AI Scam Shield');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/');
  });
});
