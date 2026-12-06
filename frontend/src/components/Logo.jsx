import { ShieldIcon } from './icons.jsx';

/** The app's wordmark. Decorative icon; the text carries the name. */
export function Logo({ compact = false }) {
  return (
    <span className="logo">
      <span className="logo__mark">
        <ShieldIcon size={22} />
      </span>
      {!compact && (
        <span className="logo__text">
          Scam <em>Shield</em>
        </span>
      )}
    </span>
  );
}
