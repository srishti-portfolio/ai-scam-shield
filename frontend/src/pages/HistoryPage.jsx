import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmButton } from '../components/ConfirmButton.jsx';
import { CyberStrip } from '../components/Decorations.jsx';
import { FormAlert } from '../components/FormAlert.jsx';
import { HistoryItem } from '../components/HistoryItem.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { KIND_LABELS } from '../constants.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useHistoryFeed } from '../hooks/useHistoryFeed.js';

const FILTERS = [
  { kind: null, label: 'All' },
  ...Object.entries(KIND_LABELS).map(([kind, label]) => ({ kind, label })),
];

function EmptyState({ isFiltered }) {
  return (
    <div className="card empty-state">
      <h2>{isFiltered ? 'Nothing here yet' : 'Your history is empty'}</h2>
      <p>
        Checks you run on <Link to="/">Home</Link> and questions you ask the{' '}
        <Link to="/assistant">AI Assistant</Link> will appear here with the date and the result.
      </p>
    </div>
  );
}

export default function HistoryPage() {
  useDocumentTitle('History');
  const [kind, setKind] = useState(null);
  const [actionError, setActionError] = useState(null);
  const feed = useHistoryFeed(kind);

  async function handleDelete(id) {
    setActionError(null);
    try {
      await feed.removeItem(id);
    } catch (error) {
      setActionError(error.message);
    }
  }

  return (
    <div className="page page--history">
      <CyberStrip placement="top" />
      <header className="page-header page-header--split">
        <div>
          <p className="eyebrow">Everything you checked and asked</p>
          <h1>History</h1>
        </div>
        {feed.items.length > 0 && (
          <ConfirmButton
            label="Clear history"
            prompt="Delete your entire history? This cannot be undone."
            confirmLabel="Yes, clear everything"
            onConfirm={feed.clearAll}
            className="button button--ghost"
          />
        )}
      </header>

      <div className="filter-bar" role="group" aria-label="Filter history by type">
        {FILTERS.map(({ kind: filterKind, label }) => (
          <button
            key={label}
            type="button"
            className="chip"
            aria-pressed={kind === filterKind}
            onClick={() => setKind(filterKind)}
          >
            {label}
          </button>
        ))}
      </div>

      <FormAlert message={feed.error ?? actionError} />

      {feed.status === 'loading' && <ListSkeleton label="Loading your history…" />}
      {feed.status !== 'loading' && feed.status !== 'error' && feed.items.length === 0 && (
        <EmptyState isFiltered={kind !== null} />
      )}

      {feed.items.length > 0 && (
        <ul className="history-list" aria-label="History entries">
          {feed.items.map((entry) => (
            <li key={entry.id}>
              <HistoryItem entry={entry} onDelete={handleDelete} />
            </li>
          ))}
        </ul>
      )}

      {feed.hasMore && (
        <button
          type="button"
          className="button button--secondary load-more"
          onClick={feed.loadMore}
          disabled={feed.status === 'loadingMore'}
        >
          {feed.status === 'loadingMore' ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  );
}
