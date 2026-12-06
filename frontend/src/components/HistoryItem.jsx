import { useState } from 'react';
import { Link } from 'react-router';
import { KIND_LABELS, RISK_LEVELS } from '../constants.js';
import { formatDateTime, preview } from '../utils/format.js';
import { AnalysisReport } from './AnalysisReport.jsx';
import { FormattedText } from './FormattedText.jsx';
import { TrashIcon } from './icons.jsx';

/**
 * One entry in the History tab: what was checked or asked, when, and the
 * full result behind a disclosure.
 *
 * @param {{ entry: { id: string, kind: string, input: string, result: object, createdAt: string }, onDelete: (id: string) => Promise<void> }} props
 */
export function HistoryItem({ entry, onDelete }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const isAssistant = entry.kind === 'assistant';
  const kindLabel = KIND_LABELS[entry.kind];
  const date = formatDateTime(entry.createdAt);
  const level = entry.result.detect?.level;

  async function handleDelete() {
    setIsDeleting(true);
    try {
      await onDelete(entry.id);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <article className="history-item card">
      <div className="history-item__meta">
        <span className={`kind-badge kind-badge--${entry.kind}`}>{kindLabel}</span>
        {level && (
          <span className={`level-pill level-pill--${level}`}>{RISK_LEVELS[level].label}</span>
        )}
        <time dateTime={entry.createdAt}>{date}</time>
        <button
          type="button"
          className="icon-button history-item__delete"
          onClick={handleDelete}
          disabled={isDeleting}
          aria-label={`Delete ${kindLabel.toLowerCase()} entry from ${date}`}
        >
          <TrashIcon size={18} />
        </button>
      </div>

      <h3 className="history-item__title">
        {isAssistant ? 'You asked the assistant' : `${kindLabel} check`}
      </h3>
      <p className="history-item__input">{preview(entry.input)}</p>

      <details className="history-item__details">
        <summary>{isAssistant ? 'Show answer' : 'Show full analysis'}</summary>
        {isAssistant ? (
          <>
            <FormattedText text={entry.result.answer} />
            {entry.result.conversationId && (
              <Link to={`/assistant/${entry.result.conversationId}`} className="link-button">
                Open the conversation
              </Link>
            )}
          </>
        ) : (
          <>
            <p className="history-item__full-input">{entry.input}</p>
            <AnalysisReport report={entry.result} headingLevel={4} />
          </>
        )}
      </details>
    </article>
  );
}
