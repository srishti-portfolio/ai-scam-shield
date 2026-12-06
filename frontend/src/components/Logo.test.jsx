import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo.jsx';

describe('Logo', () => {
  it('shows the wordmark', () => {
    render(<Logo />);
    expect(screen.getByText(/Scam/)).toHaveTextContent('Scam Shield');
  });

  it('shows only the mark when compact', () => {
    const { container } = render(<Logo compact />);
    expect(container).not.toHaveTextContent('Scam');
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
