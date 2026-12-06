import { render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client.js';
import { toFieldErrors, useForm } from './useForm.js';

describe('toFieldErrors', () => {
  it('keeps the first message for each field', () => {
    expect(
      toFieldErrors([
        { field: 'email', message: 'First' },
        { field: 'email', message: 'Second' },
        { field: 'name', message: 'Name problem' },
      ]),
    ).toEqual({ email: 'First', name: 'Name problem' });
    expect(toFieldErrors()).toEqual({});
  });
});

function DemoForm({ validate, action }) {
  const { values, errors, status, handleChange, submit, reset } = useForm({
    email: '',
    agree: false,
  });
  return (
    <form onSubmit={(event) => submit(event, validate, action)} noValidate>
      <label>
        Email
        <input name="email" value={values.email} onChange={handleChange} />
      </label>
      <label>
        <input type="checkbox" name="agree" checked={values.agree} onChange={handleChange} />
        Agree
      </label>
      {errors.email && <p>Field: {errors.email}</p>}
      {status.message && (
        <p>
          Status ({status.tone}): {status.message}
        </p>
      )}
      {status.submitting && <p>Submitting</p>}
      <button type="submit">Send</button>
      <button type="button" onClick={() => reset()}>
        Reset
      </button>
    </form>
  );
}

describe('useForm', () => {
  it('tracks text and checkbox values', async () => {
    const user = userEvent.setup();
    const { result } = renderHook(() => useForm({ a: '' }));
    expect(result.current.values).toEqual({ a: '' });

    render(<DemoForm validate={() => ({})} action={vi.fn()} />);
    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.click(screen.getByLabelText('Agree'));
    expect(screen.getByLabelText('Email')).toHaveValue('a@b.co');
    expect(screen.getByLabelText('Agree')).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByLabelText('Email')).toHaveValue('');
  });

  it('shows validation errors, focuses the first invalid field and skips the action', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(<DemoForm validate={() => ({ email: 'Enter an email.' })} action={action} />);

    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Field: Enter an email.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(action).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Email'), 'x');
    expect(screen.queryByText(/Field:/)).not.toBeInTheDocument();
  });

  it('runs the action with the values and shows its success message', async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue('Saved!');
    render(<DemoForm validate={() => ({})} action={action} />);

    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(action).toHaveBeenCalledWith({ email: 'a@b.co', agree: false });
    expect(await screen.findByText('Status (success): Saved!')).toBeInTheDocument();
  });

  it('maps API errors to the status and the fields', async () => {
    const user = userEvent.setup();
    const error = new ApiError(400, 'Check the form.', [{ field: 'email', message: 'Taken' }]);
    render(<DemoForm validate={() => ({})} action={vi.fn().mockRejectedValue(error)} />);

    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Status (error): Check the form.')).toBeInTheDocument();
    expect(screen.getByText('Field: Taken')).toBeInTheDocument();
  });
});
