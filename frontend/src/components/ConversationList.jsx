import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { formatShortDate } from '../utils/format.js';
import { FormAlert } from './FormAlert.jsx';
import { ChatIcon, TrashIcon } from './icons.jsx';
import { Skeleton, SkeletonGroup } from './Skeleton.jsx';

/**
 * @param {{ conversation: { id: string, title: string, updatedAt: string }, onDelete: (id: string) => Promise<void> }} props
 */
function ConversationRow({ conversation, onDelete }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState(null);
  const { id, title, updatedAt } = conversation;

  async function handleDelete() {
    setIsDeleting(true);
    setError(null);
    try {
      await onDelete(id);
    } catch (caught) {
      setError(caught.message);
      setIsDeleting(false);
    }
  }

  return (
    <li className="conversation-row">
      <NavLink to={`/assistant/${id}`} className="conversation-row__link">
        <span className="conversation-row__title">{title}</span>
        <time className="conversation-row__time" dateTime={updatedAt}>
          {formatShortDate(updatedAt)}
        </time>
      </NavLink>
      <button
        type="button"
        className="icon-button conversation-row__delete"
        onClick={handleDelete}
        disabled={isDeleting}
        aria-label={`Delete chat “${title}”`}
      >
        <TrashIcon size={16} />
      </button>
      <FormAlert message={error} />
    </li>
  );
}

/**
 * The assistant's sidebar: start a new chat, or reopen a saved one.
 *
 * @param {{
 *   items: Array<{ id: string, title: string, updatedAt: string }>,
 *   status: 'loading' | 'ready' | 'error',
 *   error: string | null,
 *   onDelete: (id: string) => Promise<void>
 * }} props
 */
export function ConversationList({ items, status, error, onDelete }) {
  return (
    <nav className="card conversation-list" aria-label="Your conversations">
      <Link to="/assistant" className="button button--primary button--block">
        <ChatIcon size={18} />
        New conversation
      </Link>

      <h2 className="conversation-list__heading">Recent chats</h2>
      {status === 'loading' && (
        <SkeletonGroup label="Loading your chats…" className="conversation-list__loading">
          <Skeleton width="90%" />
          <Skeleton width="75%" />
          <Skeleton width="82%" />
        </SkeletonGroup>
      )}
      <FormAlert message={error} />
      {status === 'ready' && items.length === 0 && (
        <p className="conversation-list__empty">
          No saved chats yet. Each conversation is saved here with a short name.
        </p>
      )}
      {items.length > 0 && (
        <ul className="conversation-list__items">
          {items.map((conversation) => (
            <ConversationRow
              key={conversation.id}
              conversation={conversation}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </nav>
  );
}
