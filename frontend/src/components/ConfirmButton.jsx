import { useEffect, useRef, useState } from 'react';
import { FormAlert } from './FormAlert.jsx';

/**
 * A destructive button that asks for confirmation inline before acting.
 * Focus moves to "Cancel" so an accidental Enter does not confirm.
 *
 * @param {{ label: string, prompt: string, confirmLabel: string, onConfirm: () => Promise<void>, className?: string }} props
 */
export function ConfirmButton({
  label,
  prompt,
  confirmLabel,
  onConfirm,
  className = 'button button--danger',
}) {
  const [step, setStep] = useState('idle');
  const [error, setError] = useState(null);
  const cancelRef = useRef(null);

  useEffect(() => {
    if (step === 'confirming') cancelRef.current?.focus();
  }, [step]);

  async function confirm() {
    setStep('working');
    setError(null);
    try {
      await onConfirm();
      setStep('idle');
    } catch (caught) {
      setError(caught.message);
      setStep('confirming');
    }
  }

  if (step === 'idle') {
    return (
      <button type="button" className={className} onClick={() => setStep('confirming')}>
        {label}
      </button>
    );
  }

  return (
    <div className="confirm" role="group" aria-label={label}>
      <p className="confirm__prompt">{prompt}</p>
      <FormAlert message={error} />
      <div className="confirm__actions">
        <button
          type="button"
          className="button button--danger"
          onClick={confirm}
          disabled={step === 'working'}
        >
          {step === 'working' ? 'Working…' : confirmLabel}
        </button>
        <button
          type="button"
          className="button button--ghost"
          ref={cancelRef}
          onClick={() => setStep('idle')}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
