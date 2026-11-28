export default function FormField({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  required = true,
  minLength,
  disabled = false,
  children,
}) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {children || (
        <input
          autoComplete={autoComplete}
          disabled={disabled}
          id={id}
          minLength={minLength}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          type={type}
          value={value}
        />
      )}
    </div>
  );
}
