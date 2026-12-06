import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mount } from './main.jsx';

let root;
afterEach(() => {
  act(() => root?.unmount());
  document.body.innerHTML = '';
});

describe('mount', () => {
  it('renders the app with routing and auth, starting at sign-in when signed out', async () => {
    const container = document.createElement('div');
    document.body.append(container);

    act(() => {
      root = mount(container);
    });

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });
});
