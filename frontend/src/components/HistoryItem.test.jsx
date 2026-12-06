import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { buildReport, renderWithProviders } from '../test/helpers.jsx';
import { formatDateTime } from '../utils/format.js';
import { HistoryItem } from './HistoryItem.jsx';

const createdAt = '2026-12-01T08:30:00.000Z';
const checkEntry = {
  id: 'h1',
  kind: 'email',
  input: 'Your account is locked. Verify now.',
  result: buildReport(),
  createdAt,
};
const assistantEntry = {
  id: 'h2',
  kind: 'assistant',
  input: 'Is this a scam?',
  result: { answer: 'Probably.\n\n- Do not pay' },
  createdAt,
};

describe('HistoryItem', () => {
  it('shows the type, risk level, date and a preview of a check', () => {
    render(<HistoryItem entry={checkEntry} onDelete={vi.fn()} />);
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getAllByText('Dangerous').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Email check' })).toBeInTheDocument();
    expect(screen.getByText(formatDateTime(createdAt))).toHaveAttribute('dateTime', createdAt);
  });

  it('keeps the full analysis behind a disclosure', async () => {
    const { container } = render(<HistoryItem entry={checkEntry} onDelete={vi.fn()} />);
    const details = container.querySelector('details');
    expect(details).not.toHaveAttribute('open');
    await userEvent.click(screen.getByText('Show full analysis'));
    expect(details).toHaveAttribute('open');
    expect(screen.getByRole('heading', { level: 4, name: 'Detect threat' })).toBeInTheDocument();
  });

  it('shows assistant questions with their answer', () => {
    render(<HistoryItem entry={assistantEntry} onDelete={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'You asked the assistant' })).toBeInTheDocument();
    expect(screen.getByText('AI Assistant')).toBeInTheDocument();
    expect(screen.getByText('Show answer')).toBeInTheDocument();
    expect(screen.getByText('Do not pay')).toBeInTheDocument();
  });

  it('links an assistant answer back to its saved conversation', () => {
    const entry = { ...assistantEntry, result: { ...assistantEntry.result, conversationId: 'c1' } };
    renderWithProviders(<HistoryItem entry={entry} onDelete={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Open the conversation' })).toHaveAttribute(
      'href',
      '/assistant/c1',
    );
  });

  it('deletes the entry and disables the button while it works', async () => {
    let finish;
    const onDelete = vi.fn(() => new Promise((resolve) => (finish = resolve)));
    render(<HistoryItem entry={checkEntry} onDelete={onDelete} />);

    const button = screen.getByRole('button', { name: /Delete email entry from/ });
    await userEvent.click(button);
    expect(onDelete).toHaveBeenCalledWith('h1');
    expect(button).toBeDisabled();
    finish();
    await waitFor(() => expect(button).toBeEnabled());
  });
});
