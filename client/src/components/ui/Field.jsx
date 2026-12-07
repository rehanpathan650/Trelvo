import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff, ChevronDown, Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export function FieldShell({ id, label, hint, error, children, className, aside, required }) {
  return (
    <div className={className}>
      {label && (
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={id} className="field-label">
            {label}
            {required && (
              <span className="ml-0.5 text-bad" aria-hidden>
                *
              </span>
            )}
          </label>
          {aside}
        </div>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-bad">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export const Input = forwardRef(function Input(
  { label, hint, error, className, inputClassName, prefix, aside, required, ...props },
  ref,
) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className} aside={aside} required={required}>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-muted">
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          id={id}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy(id, error, hint)}
          className={cn('field', prefix && 'pl-12', inputClassName)}
          {...props}
        />
      </div>
    </FieldShell>
  );
});

export const PasswordInput = forwardRef(function PasswordInput(
  { label, hint, error, className, aside, ...props },
  ref,
) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className} aside={aside}>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type={show ? 'text' : 'password'}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy(id, error, hint)}
          className="field pr-12"
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-subtle hover:text-ink"
          aria-label={show ? 'Hide password' : 'Show password'}
          aria-pressed={show}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </FieldShell>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, hint, error, className, maxLength, value, required, ...props },
  ref,
) {
  const id = useId();
  const count = typeof value === 'string' ? value.length : undefined;
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      className={className}
      required={required}
      aside={
        maxLength && count !== undefined ? (
          <span
            className={cn('font-mono text-xs text-muted', count > maxLength * 0.9 && 'text-warn')}
            aria-live="polite"
          >
            {count}/{maxLength}
          </span>
        ) : null
      }
    >
      <textarea
        ref={ref}
        id={id}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy(id, error, hint)}
        className="field min-h-[128px] resize-y"
        {...props}
      />
    </FieldShell>
  );
});

export const Select = forwardRef(function Select({ label, hint, error, className, children, required, ...props }, ref) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} className={className} required={required}>
      <div className="relative">
        <select
          ref={ref}
          id={id}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy(id, error, hint)}
          className="field appearance-none pr-10"
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
          aria-hidden
        />
      </div>
    </FieldShell>
  );
});

export const Checkbox = forwardRef(function Checkbox({ label, description, className, error, ...props }, ref) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
        <span className="relative mt-0.5 flex h-5 w-5 shrink-0">
          <input
            ref={ref}
            id={id}
            type="checkbox"
            className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-line bg-surface transition checked:border-accent checked:bg-accent focus-visible:shadow-ring focus-visible:outline-none"
            aria-invalid={error ? 'true' : 'false'}
            {...props}
          />
          <Check
            className="pointer-events-none absolute inset-0.5 h-4 w-4 text-accent-ink opacity-0 peer-checked:opacity-100"
            strokeWidth={3}
            aria-hidden
          />
        </span>
        <span>
          <span className="block text-sm font-medium text-ink">{label}</span>
          {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
        </span>
      </label>
      {error && <p className="ml-8 mt-1 text-sm text-bad">{error}</p>}
    </div>
  );
});

export function RadioGroup({ label, name, options, value, onChange, className }) {
  return (
    <fieldset className={className}>
      {label && <legend className="field-label">{label}</legend>}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <label
              key={opt.value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition',
                active ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:bg-sunken',
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={active}
                onChange={() => onChange(opt.value)}
                className="mt-1 h-4 w-4 accent-[rgb(var(--accent))]"
              />
              <span>
                <span className="block text-sm font-medium">{opt.label}</span>
                {opt.description && <span className="mt-0.5 block text-sm text-muted">{opt.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Switch({ checked, onChange, label, description, disabled, id: idProp }) {
  const auto = useId();
  const id = idProp || auto;
  return (
    <div className="flex items-start justify-between gap-6">
      <div>
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50',
          checked ? 'bg-accent' : 'bg-line',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  );
}
