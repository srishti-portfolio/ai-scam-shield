import { useId } from 'react';
import { LIMITS } from '../constants.js';
import { readTextFile } from '../utils/files.js';
import { UploadIcon } from './icons.jsx';
import { FieldError } from './TextField.jsx';

/**
 * The input for the selected check type: a text area for emails and
 * messages (with optional .txt/.eml upload) or a single line for web
 * addresses, plus a "Try a sample" helper.
 *
 * @param {{
 *   checkType: (typeof import('../constants.js').CHECK_TYPES)[number],
 *   value: string,
 *   onChange: (value: string) => void,
 *   error?: string | null,
 *   onError: (message: string) => void,
 *   inputRef?: import('react').Ref<HTMLInputElement | HTMLTextAreaElement>
 * }} props
 */
export function ContentInput({ checkType, value, onChange, error, onError, inputRef }) {
  const inputId = useId();
  const fileId = useId();
  const counterId = useId();
  const errorId = error ? `${inputId}-error` : undefined;

  const shared = {
    id: inputId,
    ref: inputRef,
    value,
    placeholder: checkType.placeholder,
    onChange: (event) => onChange(event.target.value),
    maxLength: LIMITS.contentMaxLength,
    'aria-invalid': error ? true : undefined,
    'aria-describedby':
      [checkType.multiline ? counterId : null, errorId].filter(Boolean).join(' ') || undefined,
    className: 'field__input',
  };

  async function handleFile(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      onChange(await readTextFile(file));
    } catch (caught) {
      onError(caught.message);
    }
  }

  return (
    <div className="field content-input">
      <div className="content-input__head">
        <label className="field__label" htmlFor={inputId}>
          {checkType.inputLabel}
        </label>
        <button type="button" className="link-button" onClick={() => onChange(checkType.sample)}>
          Try a sample
        </button>
      </div>

      {checkType.multiline ? (
        <textarea rows={8} spellCheck={false} {...shared} />
      ) : (
        <input
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          {...shared}
        />
      )}

      <div className="content-input__foot">
        {checkType.allowsFile && (
          <>
            <input
              id={fileId}
              type="file"
              accept=".txt,.eml,text/plain,message/rfc822"
              className="visually-hidden"
              onChange={handleFile}
            />
            <label htmlFor={fileId} className="button button--ghost button--small">
              <UploadIcon size={16} />
              Upload a file (.txt or .eml)
            </label>
          </>
        )}
        {checkType.multiline && (
          <span id={counterId} className="content-input__counter">
            {value.length.toLocaleString('en-IN')} /{' '}
            {LIMITS.contentMaxLength.toLocaleString('en-IN')} characters
          </span>
        )}
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
