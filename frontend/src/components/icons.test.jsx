import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as icons from './icons.jsx';

describe('icons', () => {
  it.each(Object.entries(icons))('%s is decorative by default', (_, Icon) => {
    const { container } = render(<Icon size={18} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '18');
  });

  it('becomes an image with a name when given a title', () => {
    render(<icons.ShieldIcon title="Protected" />);
    expect(screen.getByRole('img', { name: 'Protected' })).toBeInTheDocument();
  });

  it('draws the crossed-out eye with an extra stroke', () => {
    const open = render(<icons.EyeIcon />).container.querySelectorAll('path');
    const crossed = render(<icons.EyeOffIcon />).container.querySelectorAll('path');
    expect(crossed.length).toBe(open.length + 1);
  });
});
