import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { rejectWith, renderWithProviders } from '../test/helpers.jsx';
import { formatShortDate } from '../utils/format.js';
import { ConversationList } from './ConversationList.jsx';

const updatedAt = '2026-12-01T08:30:00.000Z';
const items = [
  { id: 'c1', title: 'Fake courier SMS', updatedAt },
  { id: 'c2', title: 'Safe UPI payments', updatedAt },
];

function renderList(props = {}, route = '/assistant') {
  return renderWithProviders(
    <ConversationList items={items} status="ready" error={null} onDelete={vi.fn()} {...props} />,
    { route },
  );
}

describe('ConversationList', () => {
  it('puts “New conversation” above the recent chats', () => {
    renderList();
    const nav = screen.getByRole('navigation', { name: 'Your conversations' });
    const [newChat, ...chats] = within(nav).getAllByRole('link');

    expect(newChat).toHaveAccessibleName('New conversation');
    expect(newChat).toHaveAttribute('href', '/assistant');
    expect(chats.map((link) => link.getAttribute('href'))).toEqual([
      '/assistant/c1',
      '/assistant/c2',
    ]);
    expect(within(nav).getByRole('heading', { name: 'Recent chats' })).toBeInTheDocument();
  });

  it('shows each chat’s generated name and when it was last used', () => {
    renderList();
    const link = screen.getByRole('link', { name: /Fake courier SMS/ });
    expect(within(link).getByText(formatShortDate(updatedAt))).toHaveAttribute(
      'dateTime',
      updatedAt,
    );
  });

  it('marks the open chat as the current page', () => {
    renderList({}, '/assistant/c2');
    expect(screen.getByRole('link', { name: /Safe UPI payments/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: /Fake courier SMS/ })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('shows skeletons while loading', () => {
    renderList({ items: [], status: 'loading' });
    expect(screen.getByRole('status')).toHaveTextContent('Loading your chats…');
  });

  it('explains the empty list', () => {
    renderList({ items: [] });
    expect(screen.getByText(/No saved chats yet/)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows a loading error', () => {
    renderList({ items: [], status: 'error', error: 'Could not load your chats.' });
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load your chats.');
    expect(screen.queryByText(/No saved chats yet/)).not.toBeInTheDocument();
  });

  it('deletes a chat', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn().mockResolvedValue(undefined);
    renderList({ onDelete });

    await user.click(screen.getByRole('button', { name: 'Delete chat “Safe UPI payments”' }));
    expect(onDelete).toHaveBeenCalledWith('c2');
  });

  it('shows why a chat could not be deleted and lets the user try again', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn(rejectWith(new ApiError(500, 'Could not delete.')));
    renderList({ onDelete });

    const button = screen.getByRole('button', { name: 'Delete chat “Fake courier SMS”' });
    await user.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not delete.');
    expect(button).toBeEnabled();
  });
});
