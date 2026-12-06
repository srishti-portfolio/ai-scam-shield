import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput.jsx';

describe('PasswordInput', () => {
  it('hides the password behind dots with a crossed-out eye by default', () => {
    const { container } = render(<PasswordInput label="Password" value="" onChange={vi.fn()} />);
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelectorAll('button path')).toHaveLength(2);
  });

  it('shows the password when the eye is clicked and hides it again', async () => {
    const { container } = render(<PasswordInput label="Password" value="x" onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(container.querySelectorAll('button path')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  });

  it('links hints and errors to the input', () => {
    render(
      <>
        <p id="rules">Rules</p>
        <PasswordInput
          id="pw"
          label="New password"
          describedBy="rules"
          error="Too weak."
          value=""
          onChange={vi.fn()}
        />
      </>,
    );
    const input = screen.getByLabelText('New password');
    expect(input).toBeInvalid();
    expect(input).toHaveAttribute('aria-describedby', 'rules pw-error');
    expect(input).toHaveAccessibleDescription('Rules Too weak.');
  });
});
