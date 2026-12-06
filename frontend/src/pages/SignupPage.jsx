import { useId } from 'react';
import { Link } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormAlert } from '../components/FormAlert.jsx';
import { PasswordChecklist } from '../components/PasswordChecklist.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { FieldError, TextField } from '../components/TextField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useForm } from '../hooks/useForm.js';
import { validateSignup } from '../utils/validators.js';

export default function SignupPage() {
  useDocumentTitle('Create account');
  const { signup } = useAuth();
  const checklistId = useId();
  const privacyErrorId = useId();
  const { values, errors, status, handleChange, submit } = useForm({
    name: '',
    email: '',
    password: '',
    acceptPrivacy: false,
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join AI Scam Shield and learn to spot scams in seconds."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form
        className="stack"
        onSubmit={(event) => submit(event, validateSignup, signup)}
        noValidate
      >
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
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          describedBy={checklistId}
        />
        <PasswordChecklist id={checklistId} password={values.password} />

        <div className="checkbox-field">
          <input
            id="acceptPrivacy"
            name="acceptPrivacy"
            type="checkbox"
            checked={values.acceptPrivacy}
            onChange={handleChange}
            aria-invalid={errors.acceptPrivacy ? true : undefined}
            aria-describedby={errors.acceptPrivacy ? privacyErrorId : undefined}
          />
          <label htmlFor="acceptPrivacy">
            I have read and accept the{' '}
            <Link to="/privacy" target="_blank" rel="noopener noreferrer">
              Privacy Policy
              <span className="visually-hidden"> (opens in a new tab)</span>
            </Link>
          </label>
          <FieldError id={privacyErrorId} message={errors.acceptPrivacy} />
        </div>

        <FormAlert message={status.tone === 'error' ? status.message : null} />
        <button
          type="submit"
          className="button button--primary button--block"
          disabled={status.submitting}
        >
          {status.submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
