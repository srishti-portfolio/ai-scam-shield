import { getInitials } from '../utils/format.js';

/**
 * The user's photo, or their initials on a burgundy disc when there is none.
 *
 * @param {{ name: string, src?: string | null, size?: 'sm' | 'lg' }} props
 */
export function Avatar({ name, src, size = 'sm' }) {
  return (
    <span className={`avatar avatar--${size}`}>
      {src ? (
        <img src={src} alt={name} />
      ) : (
        <span role="img" aria-label={`${name} (no profile photo)`}>
          {getInitials(name)}
        </span>
      )}
    </span>
  );
}
