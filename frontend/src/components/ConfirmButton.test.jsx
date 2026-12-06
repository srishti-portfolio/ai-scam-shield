import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmButton } from './ConfirmButton.jsx';

function renderButton(onConfirm) {
  render(
    <ConfirmButton
      label="Clear history"
      prompt="Delete everything?"
      confirmLabel="Yes, delete"
      onConfirm={onConfirm}
    />,
  );
}

async function openConfirmation() {
  await userEvent.click(screen.getByRole('button', { name: 'Clear history' }));
}

describe('ConfirmButton', () => {
  it('asks for confirmation and moves focus to Cancel', async () => {
    const onConfirm = vi.fn();
    renderButton(onConfirm);

    await openConfirmation();
    expect(screen.getByRole('group', { name: 'Clear history' })).toHaveTextContent(
      'Delete everything?',
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('goes back without acting when cancelled', async () => {
    const onConfirm = vi.fn();
    renderButton(onConfirm);
    await openConfirmation();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'Clear history' })).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('runs the action once confirmed', async () => {
    let finish;
    const onConfirm = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    renderButton(onConfirm);
    await openConfirmation();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

    expect(screen.getByRole('button', { name: 'Working…' })).toBeDisabled();
    finish();
    expect(await screen.findByRole('button', { name: 'Clear history' })).toBeInTheDocument();
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('shows the error and stays open when the action fails', async () => {
    renderButton(vi.fn().mockRejectedValue(new Error('Server unavailable')));
    await openConfirmation();
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable');
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeEnabled();
  });
});
