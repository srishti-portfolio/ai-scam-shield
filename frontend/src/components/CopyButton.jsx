import { useEffect, useState } from 'react';
import { CheckIcon, CopyIcon } from './icons.jsx';

const RESET_AFTER_MS = 2500;

/**
 * Copies text to the clipboard and confirms it in a live region.
 */
export function CopyButton({ text, label = 'Copy' }) {
  const [state, setState] = useState('idle');

  useEffect(() => {
    if (state === 'idle') return undefined;
    const timer = setTimeout(() => setState('idle'), RESET_AFTER_MS);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  return (
    <span className="copy-button">
      <button type="button" className="button button--ghost button--small" onClick={copy}>
        {state === 'copied' ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
        {label}
      </button>
      <span role="status" className="copy-button__status">
        {state === 'copied' && 'Copied to clipboard'}
        {state === 'failed' && 'Copy failed. Select the text to copy it.'}
      </span>
    </span>
  );
}
