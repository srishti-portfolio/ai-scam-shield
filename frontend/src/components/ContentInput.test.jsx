import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CHECK_TYPES, LIMITS } from '../constants.js';
import { ContentInput } from './ContentInput.jsx';

const [EMAIL, LINK] = CHECK_TYPES;

function renderInput(props = {}) {
  const handlers = { onChange: vi.fn(), onError: vi.fn() };
  render(<ContentInput checkType={EMAIL} value="" {...handlers} {...props} />);
  return handlers;
}

describe('ContentInput', () => {
  it('uses a labelled text area with a character counter for emails', () => {
    renderInput({ value: 'Hello' });
    const input = screen.getByRole('textbox', { name: 'Email content' });
    expect(input.tagName).toBe('TEXTAREA');
    expect(input).toHaveAttribute('maxLength', String(LIMITS.contentMaxLength));
    expect(input).toHaveAccessibleDescription('5 / 10,000 characters');
  });

  it('uses a single-line input without upload for links', () => {
    renderInput({ checkType: LINK });
    const input = screen.getByRole('textbox', { name: 'Link' });
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAttribute('inputMode', 'url');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByText(/Upload a file/)).not.toBeInTheDocument();
  });

  it('reports typing and fills in a sample', async () => {
    const { onChange } = renderInput();
    await userEvent.type(screen.getByRole('textbox'), 'a');
    expect(onChange).toHaveBeenCalledWith('a');

    await userEvent.click(screen.getByRole('button', { name: 'Try a sample' }));
    expect(onChange).toHaveBeenLastCalledWith(EMAIL.sample);
  });

  it('marks the field invalid and describes the error', () => {
    renderInput({ error: 'Paste something to check.' });
    const input = screen.getByRole('textbox');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(/Paste something to check\./);
  });

  it('loads the text of an uploaded file', async () => {
    const { onChange } = renderInput();
    const file = new File(['From: scam@bad.top'], 'mail.eml', { type: 'message/rfc822' });
    await userEvent.upload(screen.getByLabelText(/Upload a file/), file);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('From: scam@bad.top'));
  });

  it('reports files that are too large', async () => {
    const { onChange, onError } = renderInput();
    const file = new File(['x'], 'big.txt', { type: 'text/plain' });
    Object.defineProperty(file, 'size', { value: LIMITS.textFileMaxBytes + 1 });
    await userEvent.upload(screen.getByLabelText(/Upload a file/), file);
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.stringMatching(/too large/)));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does nothing when the file picker is cancelled', () => {
    const { onChange, onError } = renderInput();
    fireEvent.change(screen.getByLabelText(/Upload a file/), { target: { files: [] } });
    expect(onChange).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});
