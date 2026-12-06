import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CheckTypePicker } from './CheckTypePicker.jsx';

describe('CheckTypePicker', () => {
  it('offers the four checks as a radio group with the current one selected', () => {
    render(<CheckTypePicker value="link" onChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: 'What would you like to check?' })).toBeVisible();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByRole('radio', { name: /Link scanning/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Email analysis/ })).not.toBeChecked();
  });

  it('reports the chosen check', async () => {
    const onChange = vi.fn();
    render(<CheckTypePicker value="email" onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: /Message review/ }));
    expect(onChange).toHaveBeenCalledWith('message');
  });
});
