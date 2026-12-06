/**
 * Skeleton loaders: grey placeholders in the shape of the content that is
 * loading. The wrapper is announced once as "Loading…" and the shapes are
 * hidden from screen readers.
 */

export function Skeleton({ width = '100%', height = '1rem', radius, className = '' }) {
  return (
    <span
      className={`skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

export function SkeletonGroup({ label = 'Loading…', className = '', children }) {
  return (
    <div className={`skeleton-group ${className}`.trim()} role="status" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      {children}
    </div>
  );
}

/** A few lines of text, the last one shorter, like a paragraph. */
export function SkeletonText({ lines = 3 }) {
  return (
    <span className="skeleton-text" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} width={index === lines - 1 ? '60%' : '100%'} />
      ))}
    </span>
  );
}

/** Placeholder for the analysis report while the AI works. */
export function ReportSkeleton() {
  return (
    <SkeletonGroup label="Analysing… this can take a few seconds." className="report-skeleton">
      {Array.from({ length: 4 }, (_, index) => (
        <div className="card" key={index} aria-hidden="true">
          <Skeleton width="40%" height="1.25rem" />
          <SkeletonText lines={index === 0 ? 2 : 3} />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Placeholder rows for lists such as History. */
export function ListSkeleton({ rows = 4, label = 'Loading…' }) {
  return (
    <SkeletonGroup label={label} className="list-skeleton">
      {Array.from({ length: rows }, (_, index) => (
        <div className="card list-skeleton__row" key={index} aria-hidden="true">
          <Skeleton width="5.5rem" height="1.5rem" radius="999px" />
          <SkeletonText lines={2} />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Full-page placeholder used while a page or the session loads. */
export function PageSkeleton() {
  return (
    <SkeletonGroup label="Loading page…" className="page-skeleton">
      <Skeleton width="45%" height="2.25rem" />
      <SkeletonText lines={2} />
      <div className="card" aria-hidden="true">
        <SkeletonText lines={4} />
      </div>
    </SkeletonGroup>
  );
}
