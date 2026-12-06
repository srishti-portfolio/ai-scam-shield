import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LaptopIllustration } from './LaptopIllustration.jsx';

describe('LaptopIllustration', () => {
  it('describes the picture of a person on a laptop', () => {
    render(<LaptopIllustration className="art" />);
    const image = screen.getByRole('img', {
      name: 'A person working safely on a laptop protected by a shield',
    });
    expect(image).toHaveClass('art');
  });

  it('uses the burgundy palette', () => {
    const { container } = render(<LaptopIllustration />);
    expect(container.innerHTML).toContain('#722F37');
  });
});
