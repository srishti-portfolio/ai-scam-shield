import { useState } from 'react';
import { profileApi } from '../../api/services.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useForm } from '../../hooks/useForm.js';
import { MESSAGES } from '../../utils/validators.js';
import { FormAlert } from '../FormAlert.jsx';
import { PasswordInput } from '../PasswordInput.jsx';

const validate = ({ currentPassword }) =>
  currentPassword ? {} : { currentPassword: MESSAGES.passwordRequired };

/**
 * Permanently deletes the account and all history, after the user confirms
 * with their password.
 */
export function DeleteAccountSection() {
  const { signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const { values, errors, status, handleChange, submit, reset } = useForm({ currentPassword: '' });

  async function remove({ currentPassword }) {
    await profileApi.deleteAccount(currentPassword);
    signOut();
  }

  function cancel() {
    reset({ currentPassword: '' });
    setIsOpen(false);
  }

  if (!isOpen) {
    return (
      <button type="button" className="button button--danger" onClick={() => setIsOpen(true)}>
        Delete my account
      </button>
    );
  }

  return (
    <form
      className="stack danger-zone"
      onSubmit={(event) => submit(event, validate, remove)}
      noValidate
    >
      <p>This permanently deletes your account and your entire history. It cannot be undone.</p>
      <PasswordInput
        label="Enter your password to confirm"
        name="currentPassword"
        autoComplete="current-password"
        value={values.currentPassword}
        onChange={handleChange}
        error={errors.currentPassword}
      />
      <FormAlert message={status.tone === 'error' ? status.message : null} />
      <div className="button-row">
        <button type="submit" className="button button--danger" disabled={status.submitting}>
          {status.submitting ? 'Deleting…' : 'Permanently delete account'}
        </button>
        <button type="button" className="button button--ghost" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
