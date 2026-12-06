import { useId } from 'react';
import { profileApi } from '../../api/services.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useForm } from '../../hooks/useForm.js';
import { validatePasswordChange } from '../../utils/validators.js';
import { FormAlert } from '../FormAlert.jsx';
import { PasswordChecklist } from '../PasswordChecklist.jsx';
import { PasswordInput } from '../PasswordInput.jsx';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

/**
 * Changes the password. The server signs out every other device and returns
 * a fresh token for this one.
 */
export function ChangePasswordForm() {
  const { startSession } = useAuth();
  const checklistId = useId();
  const { values, errors, status, handleChange, submit, reset } = useForm(EMPTY);

  async function save({ currentPassword, newPassword }) {
    startSession(await profileApi.changePassword({ currentPassword, newPassword }));
    reset(EMPTY);
    return 'Password changed. Other devices have been signed out.';
  }

  return (
    <form
      className="stack"
      onSubmit={(event) => submit(event, validatePasswordChange, save)}
      noValidate
    >
      <PasswordInput
        label="Current password"
        name="currentPassword"
        autoComplete="current-password"
        value={values.currentPassword}
        onChange={handleChange}
        error={errors.currentPassword}
      />
      <PasswordInput
        label="New password"
        name="newPassword"
        autoComplete="new-password"
        value={values.newPassword}
        onChange={handleChange}
        error={errors.newPassword}
        describedBy={checklistId}
      />
      <PasswordChecklist id={checklistId} password={values.newPassword} />
      <PasswordInput
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        value={values.confirmPassword}
        onChange={handleChange}
        error={errors.confirmPassword}
      />
      <FormAlert message={status.message} tone={status.tone} />
      <button type="submit" className="button button--primary" disabled={status.submitting}>
        {status.submitting ? 'Updating…' : 'Change password'}
      </button>
    </form>
  );
}
