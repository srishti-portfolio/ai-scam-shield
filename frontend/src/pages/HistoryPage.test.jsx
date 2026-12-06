import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { historyApi } from '../api/services.js';
import { buildReport, rejectWith, renderWithProviders } from '../test/helpers.jsx';
import HistoryPage from './HistoryPage.jsx';

vi.mock('../api/services.js', () => ({
  historyApi: { list: vi.fn(), remove: vi.fn(), clear: vi.fn() },
}));

const entries = [
  {
    id: 'e1',
    kind: 'email',
    input: 'Your KYC expires today',
    result: buildReport(),
    createdAt: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'e2',
    kind: 'assistant',
    input: 'Is a job fee normal?',
    result: { answer: 'No. Real employers never charge.' },
    createdAt: '2026-12-04T10:00:00.000Z',
  },
];

beforeEach(() => {
  vi.mocked(historyApi.list).mockReset().mockResolvedValue({ items: entries, hasMore: false });
  vi.mocked(historyApi.remove).mockReset().mockResolvedValue(null);
  vi.mocked(historyApi.clear).mockReset().mockResolvedValue(null);
});

describe('HistoryPage', () => {
  it('shows a skeleton, then entries with their type and date', async () => {
    renderWithProviders(<HistoryPage />);
    expect(document.title).toBe('History · AI Scam Shield');
    expect(screen.getByRole('status')).toHaveTextContent('Loading your history…');
    expect(screen.getByTestId('cyber-strip')).toHaveClass('cyber-strip--top');

    const list = await screen.findByRole('list', { name: 'History entries' });
    expect(within(list).getByRole('heading', { name: 'Email check' })).toBeInTheDocument();
    expect(
      within(list).getByRole('heading', { name: 'You asked the assistant' }),
    ).toBeInTheDocument();
  });

  it('filters by type', async () => {
    const user = userEvent.setup();
    renderWithProviders(<HistoryPage />);
    await screen.findByRole('list', { name: 'History entries' });

    const filters = screen.getByRole('group', { name: 'Filter history by type' });
    expect(within(filters).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    historyApi.list.mockResolvedValue({ items: [], hasMore: false });
    await user.click(within(filters).getByRole('button', { name: 'Website' }));

    expect(historyApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'website' }));
    expect(await screen.findByRole('heading', { name: 'Nothing here yet' })).toBeInTheDocument();
  });

  it('explains where history comes from when it is empty', async () => {
    historyApi.list.mockResolvedValue({ items: [], hasMore: false });
    renderWithProviders(<HistoryPage />);
    expect(await screen.findByRole('heading', { name: 'Your history is empty' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Clear history' })).not.toBeInTheDocument();
  });

  it('deletes one entry', async () => {
    const user = userEvent.setup();
    renderWithProviders(<HistoryPage />);
    await screen.findByRole('list', { name: 'History entries' });

    await user.click(screen.getByRole('button', { name: /Delete email entry/ }));
    expect(historyApi.remove).toHaveBeenCalledWith('e1');
    expect(screen.queryByRole('heading', { name: 'Email check' })).not.toBeInTheDocument();
  });

  it('reports a failed delete', async () => {
    const user = userEvent.setup();
    historyApi.remove.mockImplementation(rejectWith(new Error('Could not delete.')));
    renderWithProviders(<HistoryPage />);
    await screen.findByRole('list', { name: 'History entries' });

    await user.click(screen.getByRole('button', { name: /Delete email entry/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not delete.');
  });

  it('clears everything after confirmation', async () => {
    const user = userEvent.setup();
    renderWithProviders(<HistoryPage />);
    await screen.findByRole('list', { name: 'History entries' });

    await user.click(screen.getByRole('button', { name: 'Clear history' }));
    await user.click(screen.getByRole('button', { name: 'Yes, clear everything' }));
    expect(historyApi.clear).toHaveBeenCalled();
    expect(await screen.findByRole('heading', { name: 'Your history is empty' })).toBeVisible();
  });

  it('loads more entries', async () => {
    const user = userEvent.setup();
    historyApi.list
      .mockResolvedValueOnce({ items: [entries[0]], hasMore: true })
      .mockResolvedValueOnce({ items: [entries[1]], hasMore: false });
    renderWithProviders(<HistoryPage />);

    await user.click(await screen.findByRole('button', { name: 'Load more' }));
    expect(
      await screen.findByRole('heading', { name: 'You asked the assistant' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('shows load errors', async () => {
    historyApi.list.mockImplementation(rejectWith(new Error('History is unavailable.')));
    renderWithProviders(<HistoryPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('History is unavailable.');
  });
});
