import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createAuthValue, renderWithProviders } from '../test/helpers.jsx';
import { RedirectIfSignedIn, RequireAuth } from './RouteGuards.jsx';

function renderRoutes(status, route, state) {
  return renderWithProviders(
    <Routes>
      <Route element={<RequireAuth />}>
        <Route path="/" element={<p>Home page</p>} />
        <Route path="/history" element={<p>History page</p>} />
      </Route>
      <Route element={<RedirectIfSignedIn />}>
        <Route path="/login" element={<p>Login page</p>} />
      </Route>
    </Routes>,
    {
      route: state ? { pathname: route, state } : route,
      auth: createAuthValue({ status }),
    },
  );
}

describe('RequireAuth', () => {
  it('shows a skeleton while the session is restored', () => {
    renderRoutes('loading', '/');
    expect(screen.getByRole('status')).toHaveTextContent('Loading page…');
  });

  it('sends signed-out users to sign in', () => {
    renderRoutes('signedOut', '/history');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows the page to signed-in users', () => {
    renderRoutes('signedIn', '/history');
    expect(screen.getByText('History page')).toBeInTheDocument();
  });
});

describe('RedirectIfSignedIn', () => {
  it('shows the login page to signed-out users', () => {
    renderRoutes('signedOut', '/login');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows a skeleton while the session is restored', () => {
    renderRoutes('loading', '/login');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('sends signed-in users back where they came from', () => {
    renderRoutes('signedIn', '/login', { from: '/history' });
    expect(screen.getByText('History page')).toBeInTheDocument();
  });

  it('sends signed-in users Home by default', () => {
    renderRoutes('signedIn', '/login');
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });
});
