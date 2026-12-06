import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FieldError, TextField } from './TextField.jsx';

describe('TextField', () => {
  it('labels the input and passes props through', () => {
    render(<TextField label="Email" name="email" type="email" value="" onChange={vi.fn()} />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(input).toHaveAttribute('name', 'email');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).toBeValid();
  });

  it('describes the input with its hint and error', () => {
    render(
      <TextField
        id="name"
        label="Name"
        hint="As you want it shown"
        error="Enter your name."
        value=""
        onChange={vi.fn()}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Name' });
    expect(input).toBeInvalid();
    expect(input).toHaveAttribute('aria-describedby', 'name-hint name-error');
    expect(input).toHaveAccessibleDescription('As you want it shown Enter your name.');
  });
});

describe('FieldError', () => {
  it('renders nothing without a message', () => {
    const { container } = render(<FieldError id="e" message={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the message with its id', () => {
    render(<FieldError id="e" message="Required." />);
    expect(screen.getByText('Required.')).toHaveAttribute('id', 'e');
  });
});
