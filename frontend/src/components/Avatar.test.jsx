import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar.jsx';

describe('Avatar', () => {
  it('shows the photo when there is one', () => {
    const { container } = render(
      <Avatar name="Asha Rao" src="data:image/png;base64,AA" size="lg" />,
    );
    expect(screen.getByRole('img', { name: 'Asha Rao' })).toHaveAttribute(
      'src',
      'data:image/png;base64,AA',
    );
    expect(container.firstChild).toHaveClass('avatar', 'avatar--lg');
  });

  it('shows initials when there is no photo', () => {
    const { container } = render(<Avatar name="Asha Rao" src={null} />);
    expect(screen.getByRole('img', { name: 'Asha Rao (no profile photo)' })).toHaveTextContent(
      'AR',
    );
    expect(container.firstChild).toHaveClass('avatar--sm');
  });
});
