// Pure client-side validators. Each returns { field: message } for invalid fields only.
// They mirror the server rules; the server remains the source of truth.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export const MIN_PASSWORD = 6;
export const MAX_NOTES = 1000;

const validateEmail = (email) => {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_RE.test(email.trim())) return 'Email is invalid';
  return null;
};

const compact = (errors) => Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg));

export const validateLogin = ({ email, password }) =>
  compact({
    email: validateEmail(email),
    password: password ? null : 'Password is required',
  });

const validateName = (name) => {
  if (!name.trim()) return 'Name is required';
  if (name.trim().length > 50) return 'Name must be at most 50 characters';
  return null;
};

const validatePassword = (password) => {
  if (!password) return 'Password is required';
  if (password.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters`;
  return null;
};

export const validateRegister = ({ name, email, password, confirmPassword }) =>
  compact({
    name: validateName(name),
    email: validateEmail(email),
    password: validatePassword(password),
    confirmPassword: confirmPassword === password ? null : 'Passwords do not match',
  });

export const validateApplication = ({ company, role, jobLink, stipend, notes, deadline }) =>
  compact({
    company: company.trim() ? null : 'Company is required',
    role: role.trim() ? null : 'Role is required',
    jobLink: jobLink.trim() && !URL_RE.test(jobLink.trim()) ? 'Job link must be a valid http(s) URL' : null,
    stipend:
      stipend !== '' && (!Number.isFinite(Number(stipend)) || Number(stipend) < 0)
        ? 'Stipend must be a non-negative number'
        : null,
    deadline: deadline && Number.isNaN(Date.parse(deadline)) ? 'Deadline must be a valid date' : null,
    notes: notes.length > MAX_NOTES ? `Notes must be at most ${MAX_NOTES} characters` : null,
  });
