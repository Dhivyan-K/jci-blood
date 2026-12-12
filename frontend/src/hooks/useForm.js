import { useCallback, useMemo, useState } from 'react';

// Small form helper: values, touched/attempted-aware errors, server-side errors and submit state.
// `validate` must be a stable function (declared outside the component).
export default function useForm({ initialValues, validate }) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [remoteErrors, setRemoteErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const errors = useMemo(() => validate(values), [validate, values]);

  const onChange = useCallback((event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setRemoteErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  }, []);

  const onBlur = useCallback((event) => {
    const { name } = event.target;
    setTouched((current) => ({ ...current, [name]: true }));
  }, []);

  const setRemoteError = useCallback((name, message) => {
    setRemoteErrors((current) => ({ ...current, [name]: message }));
  }, []);

  const field = (name) => ({
    name,
    value: values[name],
    onChange,
    onBlur,
    error: touched[name] || attempted ? errors[name] || remoteErrors[name] : undefined,
  });

  const handleSubmit = (onValid) => async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setAttempted(true);

    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      form.elements[firstInvalid]?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onValid(values);
    } finally {
      setSubmitting(false);
    }
  };

  return { values, field, handleSubmit, setRemoteError, submitting };
}
