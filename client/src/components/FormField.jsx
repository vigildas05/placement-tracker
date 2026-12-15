// Label + control + error message. Pass `as="select"` / `as="textarea"` for other controls.
export default function FormField({ label, name, error, required, as: Control = 'input', children, ...props }) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;

  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required && <span className="field__required"> *</span>}
      </label>
      <Control
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...props}
      >
        {children}
      </Control>
      {error && (
        <span id={errorId} className="field__error">
          {error}
        </span>
      )}
    </div>
  );
}
