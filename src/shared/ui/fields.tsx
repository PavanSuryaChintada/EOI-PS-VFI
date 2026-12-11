import { useId, type ComponentProps, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { cx } from './cx'

type FieldBase = {
  label: ReactNode
  /** Shown below the field. */
  help?: ReactNode
  /** Says what went wrong and what to do. Marks the field invalid. */
  error?: string
}

function useFieldIds(id: string | undefined, help: ReactNode, error: string | undefined) {
  const auto = useId()
  const fieldId = id ?? auto
  const helpId = help ? `${fieldId}-help` : undefined
  const errorId = error ? `${fieldId}-error` : undefined
  const describedBy = [helpId, errorId].filter(Boolean).join(' ') || undefined
  return { fieldId, helpId, errorId, describedBy }
}

function FieldShell({ fieldId, helpId, errorId, label, help, error, children }: FieldBase & {
  fieldId: string
  helpId?: string
  errorId?: string
  children: ReactNode
}) {
  return (
    <div className={cx('field', error && 'field--invalid')}>
      <label className="field__label" htmlFor={fieldId}>
        {label}
      </label>
      {children}
      {help && (
        <p className="field__help" id={helpId}>
          {help}
        </p>
      )}
      {error && (
        <p className="field__error" id={errorId}>
          <CircleAlert aria-hidden size={18} />
          {error}
        </p>
      )}
    </div>
  )
}

export function TextField({ label, help, error, id, className, ...rest }: FieldBase & ComponentProps<'input'>) {
  const ids = useFieldIds(id, help, error)
  return (
    <FieldShell {...ids} label={label} help={help} error={error}>
      <input
        id={ids.fieldId}
        className={cx('field__input', className)}
        aria-describedby={ids.describedBy}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
    </FieldShell>
  )
}

export function TextArea({ label, help, error, id, className, ...rest }: FieldBase & ComponentProps<'textarea'>) {
  const ids = useFieldIds(id, help, error)
  return (
    <FieldShell {...ids} label={label} help={help} error={error}>
      <textarea
        id={ids.fieldId}
        className={cx('field__input', className)}
        aria-describedby={ids.describedBy}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
    </FieldShell>
  )
}

export type SelectOption = { value: string; label: string }

export function SelectField({
  label,
  help,
  error,
  id,
  className,
  options,
  ...rest
}: FieldBase & ComponentProps<'select'> & { options: SelectOption[] }) {
  const ids = useFieldIds(id, help, error)
  return (
    <FieldShell {...ids} label={label} help={help} error={error}>
      <select
        id={ids.fieldId}
        className={cx('field__input', className)}
        aria-describedby={ids.describedBy}
        aria-invalid={error ? true : undefined}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

/** A checkbox with a visible label. Pass type="radio" for small option rows (e.g. reading options). */
export function Checkbox({
  label,
  help,
  id,
  type = 'checkbox',
  className,
  ...rest
}: { label: ReactNode; help?: ReactNode } & ComponentProps<'input'>) {
  const ids = useFieldIds(id, help, undefined)
  return (
    <div className={cx('checkbox', className)}>
      <input id={ids.fieldId} type={type} className="checkbox__input" aria-describedby={ids.describedBy} {...rest} />
      <div className="checkbox__text">
        <label className="checkbox__label" htmlFor={ids.fieldId}>
          {label}
        </label>
        {help && (
          <span className="checkbox__help" id={ids.helpId}>
            {help}
          </span>
        )}
      </div>
    </div>
  )
}

export type RadioCardOption<V extends string> = { value: V; title: string; description?: string }

/** Large tappable choices as a real radio group (fieldset + legend). Pass an <h1> as legend when it is the page question. */
export function RadioCards<V extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  help,
  error,
}: {
  legend: ReactNode
  name: string
  options: RadioCardOption<V>[]
  value: V | null
  onChange: (value: V) => void
  help?: ReactNode
  error?: string
}) {
  const base = useId()
  const ids = useFieldIds(`${base}-${name}`, help, error)
  return (
    <fieldset className={cx('radio-cards', error && 'field--invalid')} aria-describedby={ids.describedBy}>
      <legend className="radio-cards__legend">{legend}</legend>
      {help && (
        <p className="field__help" id={ids.helpId}>
          {help}
        </p>
      )}
      {error && (
        <p className="field__error" id={ids.errorId}>
          <CircleAlert aria-hidden size={18} />
          {error}
        </p>
      )}
      <div className="radio-cards__list">
        {options.map((o) => {
          const optionId = `${ids.fieldId}-${o.value}`
          return (
            <label key={o.value} className="radio-card" htmlFor={optionId}>
              <input
                id={optionId}
                type="radio"
                name={name}
                value={o.value}
                checked={value === o.value}
                onChange={() => onChange(o.value)}
                aria-labelledby={`${optionId}-title`}
                aria-describedby={o.description ? `${optionId}-desc` : undefined}
              />
              <span>
                <span className="radio-card__title" id={`${optionId}-title`}>
                  {o.title}
                </span>
                {o.description && (
                  <span className="radio-card__desc" id={`${optionId}-desc`}>
                    {o.description}
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
