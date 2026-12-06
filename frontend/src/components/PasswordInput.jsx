import { useId, useState } from 'react';
import { FieldError } from './TextField.jsx';
import { EyeIcon, EyeOffIcon } from './icons.jsx';

/**
 * Password field with a show/hide button on the right. The crossed-out eye
 * means the password is hidden as dots; the open eye means it is visible.
 */
export function PasswordInput({ label, error, describedBy, id, ...inputProps }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = error ? `${inputId}-error` : undefined;
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="field">
      <label className="field__label" htmlFor={inputId}>
        {label}
      </label>
      <div className="password-input">
        <input
          id={inputId}
          className="field__input password-input__control"
          type={isVisible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={[describedBy, errorId].filter(Boolean).join(' ') || undefined}
          autoCapitalize="none"
          spellCheck={false}
          {...inputProps}
        />
        <button
          type="button"
          className="password-input__toggle"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          aria-controls={inputId}
          aria-pressed={isVisible}
        >
          {isVisible ? <EyeIcon size={20} /> : <EyeOffIcon size={20} />}
        </button>
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
