import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormAlert } from './FormAlert.jsx';

describe('FormAlert', () => {
  it('renders nothing without a message', () => {
    const { container } = render(<FormAlert message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('announces errors straight away', () => {
    render(<FormAlert message="Wrong email or password." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Wrong email or password.');
  });

  it('announces success politely', () => {
    render(<FormAlert message="Saved." tone="success" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved.');
  });
});
