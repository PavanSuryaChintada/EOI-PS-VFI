import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cx } from './cx'

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'accent' | 'inverse' | 'danger'

/** Use variant="primary" for the one main action on a screen ("accent" on a navy band). Defaults to secondary. */
export function Button({
  variant = 'secondary',
  type = 'button',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={cx('btn', `btn--${variant}`, className)} {...rest} />
}

/** A router link that looks like a button. */
export function LinkButton({ variant = 'secondary', className, ...rest }: LinkProps & { variant?: ButtonVariant }) {
  return <Link className={cx('btn', `btn--${variant}`, className)} {...rest} />
}
