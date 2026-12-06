import { AlertIcon, CheckIcon } from './icons.jsx';

/**
 * Form-level feedback. Errors use role="alert" so they are announced
 * immediately; success messages use role="status" so they are polite.
 *
 * @param {{ message?: string | null, tone?: 'error' | 'success' }} props
 */
export function FormAlert({ message, tone = 'error' }) {
  if (!message) return null;
  const isError = tone === 'error';
  return (
    <div className={`form-alert form-alert--${tone}`} role={isError ? 'alert' : 'status'}>
      {isError ? <AlertIcon size={18} /> : <CheckIcon size={18} />}
      <span>{message}</span>
    </div>
  );
}
