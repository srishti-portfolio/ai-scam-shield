import { useCallback, useState } from 'react';

const idle = { submitting: false, message: null, tone: 'error' };

/** Turns the API's field details into `{ field: message }`, first message per field. */
export function toFieldErrors(details = []) {
  return details.reduce((errors, { field, message }) => {
    errors[field] ??= message;
    return errors;
  }, {});
}

/**
 * Shared form state: values, field errors, and a submit helper that
 * validates, focuses the first invalid field and reports API errors.
 *
 * @template {Record<string, string | boolean>} T
 * @param {T} initialValues
 */
export function useForm(initialValues) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(idle);

  const handleChange = useCallback((event) => {
    const { name, type, checked, value } = event.target;
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }, []);

  const reset = useCallback(
    (nextValues = initialValues) => {
      setValues(nextValues);
      setErrors({});
    },
    [initialValues],
  );

  /**
   * @param {SubmitEvent & { currentTarget: HTMLFormElement }} event
   * @param {(values: T) => Record<string, string>} validate
   * @param {(values: T) => Promise<string | void>} action - may return a success message
   */
  const submit = useCallback(
    async (event, validate, action) => {
      event.preventDefault();
      const form = event.currentTarget;
      const found = validate(values);
      setErrors(found);

      const firstInvalid = Object.keys(found)[0];
      if (firstInvalid) {
        form.elements.namedItem(firstInvalid)?.focus();
        setStatus(idle);
        return;
      }

      setStatus({ ...idle, submitting: true });
      try {
        const message = await action(values);
        setStatus({ submitting: false, message: message ?? null, tone: 'success' });
      } catch (error) {
        setErrors(toFieldErrors(error.details));
        setStatus({ submitting: false, message: error.message, tone: 'error' });
      }
    },
    [values],
  );

  return { values, setValues, errors, status, handleChange, submit, reset };
}
