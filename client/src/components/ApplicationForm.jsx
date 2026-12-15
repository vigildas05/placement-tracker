import { useState } from 'react';
import FormField from './FormField';
import ErrorMessage from './ErrorMessage';
import { DEFAULT_STATUS, STATUSES } from '../constants/statuses';
import { MAX_NOTES, validateApplication } from '../utils/validators';
import { getErrorMessage, getFieldErrors, toDateInputValue } from '../utils/format';

export const EMPTY_APPLICATION = {
  company: '',
  role: '',
  jobLink: '',
  location: '',
  stipend: '',
  status: DEFAULT_STATUS,
  deadline: '',
  notes: '',
};

// API document -> controlled form values (every field a string).
export const toFormValues = (application) => ({
  company: application.company || '',
  role: application.role || '',
  jobLink: application.jobLink || '',
  location: application.location || '',
  stipend: application.stipend == null ? '' : String(application.stipend),
  status: application.status || DEFAULT_STATUS,
  deadline: toDateInputValue(application.deadline),
  notes: application.notes || '',
});

// Form values -> request body. Empty strings are sent so the API can clear optional fields.
const toPayload = (values) => ({
  ...values,
  company: values.company.trim(),
  role: values.role.trim(),
  jobLink: values.jobLink.trim(),
  location: values.location.trim(),
  stipend: values.stipend === '' ? '' : Number(values.stipend),
  notes: values.notes.trim(),
});

export default function ApplicationForm({ initialValues = EMPTY_APPLICATION, onSubmit, onCancel, submitLabel }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateApplication(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setSubmitting(true);
    setServerError('');
    try {
      await onSubmit(toPayload(values));
    } catch (error) {
      setErrors(getFieldErrors(error));
      setServerError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={serverError} />

      <div className="form__row">
        <FormField
          label="Company"
          name="company"
          value={values.company}
          onChange={handleChange}
          error={errors.company}
          maxLength={100}
          required
        />
        <FormField
          label="Role"
          name="role"
          value={values.role}
          onChange={handleChange}
          error={errors.role}
          maxLength={100}
          required
        />
      </div>

      <div className="form__row">
        <FormField
          label="Status"
          name="status"
          as="select"
          value={values.status}
          onChange={handleChange}
          error={errors.status}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </FormField>
        <FormField
          label="Deadline"
          name="deadline"
          type="date"
          value={values.deadline}
          onChange={handleChange}
          error={errors.deadline}
        />
      </div>

      <div className="form__row">
        <FormField
          label="Location"
          name="location"
          placeholder="e.g. Bengaluru / Remote"
          value={values.location}
          onChange={handleChange}
          error={errors.location}
          maxLength={100}
        />
        <FormField
          label="Stipend (per month)"
          name="stipend"
          type="number"
          min="0"
          step="any"
          inputMode="numeric"
          value={values.stipend}
          onChange={handleChange}
          error={errors.stipend}
        />
      </div>

      <FormField
        label="Job link"
        name="jobLink"
        type="url"
        placeholder="https://"
        value={values.jobLink}
        onChange={handleChange}
        error={errors.jobLink}
      />

      <FormField
        label={`Notes (${values.notes.length}/${MAX_NOTES})`}
        name="notes"
        as="textarea"
        rows={4}
        value={values.notes}
        onChange={handleChange}
        error={errors.notes}
      />

      <div className="form__actions">
        <button type="button" className="btn btn--secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
