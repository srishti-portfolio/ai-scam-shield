import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CopyButton } from './CopyButton.jsx';

afterEach(() => vi.useRealTimers());

describe('CopyButton', () => {
  it('copies the text and announces it, then resets', async () => {
    const writeText = vi.fn().mockResolvedValue();
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    vi.useFakeTimers();
    render(<CopyButton text="Never share your OTP." label="Copy tip" />);

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy tip' })));
    expect(writeText).toHaveBeenCalledWith('Never share your OTP.');
    expect(screen.getByRole('status')).toHaveTextContent('Copied to clipboard');

    act(() => vi.advanceTimersByTime(2500));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('explains what to do when copying fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    render(<CopyButton text="x" />);

    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(screen.getByRole('status')).toHaveTextContent('Copy failed');
  });
});
