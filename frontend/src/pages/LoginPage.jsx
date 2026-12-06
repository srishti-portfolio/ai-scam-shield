import { Link } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormAlert } from '../components/FormAlert.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { TextField } from '../components/TextField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useForm } from '../hooks/useForm.js';
import { validateLogin } from '../utils/validators.js';

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const { login } = useAuth();
  const { values, errors, status, handleChange, submit } = useForm({ email: '', password: '' });

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to check messages, links and websites for scams."
      footer={
        <>
          New here? <Link to="/signup">Create an account</Link>
        </>
      }
    >
      <form className="stack" onSubmit={(event) => submit(event, validateLogin, login)} noValidate>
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
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <FormAlert message={status.tone === 'error' ? status.message : null} />
        <button
          type="submit"
          className="button button--primary button--block"
          disabled={status.submitting}
        >
          {status.submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
