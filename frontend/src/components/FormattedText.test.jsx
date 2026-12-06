import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormattedText } from './FormattedText.jsx';

describe('FormattedText', () => {
  it('renders paragraphs, line breaks and bullet lists', () => {
    const { container } = render(
      <FormattedText text={'Stay calm.\nThink first.\n\n- Hang up\n- Call your bank'} />,
    );
    expect(container.querySelector('p')).toHaveTextContent('Stay calm.Think first.');
    expect(container.querySelectorAll('br')).toHaveLength(1);
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Hang up',
      'Call your bank',
    ]);
  });

  it('shows markup as text instead of rendering it', () => {
    const { container } = render(<FormattedText text={'<img src=x onerror=alert(1)>'} />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
  });
});
