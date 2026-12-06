import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { TEST_USER, createAuthValue, renderWithProviders } from '../test/helpers.jsx';
import { AppLayout } from './AppLayout.jsx';

function renderLayout(route = '/history', user = TEST_USER) {
  return renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="*" element={<p>Page content</p>} />
      </Route>
    </Routes>,
    { route, auth: createAuthValue({ user }) },
  );
}

describe('AppLayout', () => {
  it('shows the four tabs and marks the current one', () => {
    renderLayout('/history');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toHaveTextContent('HomeAI AssistantHistoryYou');
    expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('renders the page in the main landmark with a skip link to it', () => {
    renderLayout();
    expect(screen.getByRole('main')).toHaveTextContent('Page content');
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
  });

  it("shows the user's photo in the header", () => {
    renderLayout('/', { ...TEST_USER, avatar: 'data:image/png;base64,AAAA' });
    expect(screen.getByRole('img', { name: 'Asha Rao' })).toHaveAttribute(
      'src',
      'data:image/png;base64,AAAA',
    );
    expect(screen.getByRole('link', { name: 'Your profile' })).toHaveAttribute('href', '/you');
  });
});
