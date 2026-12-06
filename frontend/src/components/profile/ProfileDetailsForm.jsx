import { profileApi } from '../../api/services.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useForm } from '../../hooks/useForm.js';
import { collectProfileChanges } from '../../utils/profile.js';
import { MESSAGES, validateEmail, validateName } from '../../utils/validators.js';
import { FormAlert } from '../FormAlert.jsx';
import { PasswordInput } from '../PasswordInput.jsx';
import { TextField } from '../TextField.jsx';

/** Edit name and email. Changing the email asks for the current password. */
export function ProfileDetailsForm() {
  const { user, updateUser } = useAuth();
  const { values, errors, status, handleChange, submit, setValues } = useForm({
    name: user.name,
    email: user.email,
    currentPassword: '',
  });
  const isEmailChange = values.email.trim().toLowerCase() !== user.email;

  const validate = (current) =>
    Object.fromEntries(
      Object.entries({
        name: validateName(current.name),
        email: validateEmail(current.email),
        currentPassword:
          isEmailChange && !current.currentPassword ? MESSAGES.passwordRequired : null,
      }).filter(([, message]) => message),
    );

  async function save(current) {
    const changes = collectProfileChanges(user, current);
    if (Object.keys(changes).length === 0) return 'Nothing to update.';
    const { user: updated } = await profileApi.update(changes);
    updateUser(updated);
    setValues({ name: updated.name, email: updated.email, currentPassword: '' });
    return 'Your details were saved.';
  }

  return (
    <form className="stack" onSubmit={(event) => submit(event, validate, save)} noValidate>
      <TextField
        label="Full name"
        name="name"
        autoComplete="name"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={handleChange}
        error={errors.email}
      />
      {isEmailChange && (
        <PasswordInput
          label="Current password (needed to change your email)"
          name="currentPassword"
          autoComplete="current-password"
          value={values.currentPassword}
          onChange={handleChange}
          error={errors.currentPassword}
        />
      )}
      <FormAlert message={status.message} tone={status.tone} />
      <button type="submit" className="button button--primary" disabled={status.submitting}>
        {status.submitting ? 'Saving…' : 'Save details'}
      </button>
    </form>
  );
}
