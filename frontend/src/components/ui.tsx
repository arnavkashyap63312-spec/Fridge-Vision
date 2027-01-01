import type { ButtonHTMLAttributes, ReactNode } from 'react'

export const inputClassName =
  'w-full max-md:min-h-11 rounded-[12px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted transition-[border-color,box-shadow,background-color] duration-150 hover:border-line-strong focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15 disabled:bg-surface-subtle disabled:text-muted disabled:opacity-60'

export const selectClassName =
  'w-full max-md:min-h-11 rounded-[12px] border border-line bg-surface px-3 py-2.5 text-sm text-ink transition-[border-color,box-shadow,background-color] duration-150 hover:border-line-strong focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15 disabled:bg-surface-subtle disabled:text-muted disabled:opacity-60'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'forest'
export type ButtonSize = 'sm' | 'md'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-ink border border-transparent hover:bg-primary-hover active:brightness-95 shadow-[var(--shadow-card)] disabled:bg-surface-subtle disabled:text-muted disabled:border-line disabled:shadow-none disabled:hover:bg-surface-subtle',
  secondary:
    'bg-surface text-ink border border-line hover:bg-surface-hover hover:border-line-strong active:bg-surface-subtle disabled:bg-surface-subtle disabled:text-muted disabled:opacity-60',
  ghost:
    'bg-transparent text-muted border border-transparent hover:bg-surface-subtle hover:text-ink active:bg-surface-hover disabled:opacity-45',
  danger:
    'bg-urgent-soft text-urgent-soft-ink border border-urgent-border hover:brightness-95 active:brightness-90 disabled:opacity-50',
  forest:
    'bg-forest-soft text-forest-soft-ink border border-forest-border hover:brightness-95 active:brightness-90 disabled:opacity-50',
}

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-1.5 max-md:px-4 text-xs gap-1.5 rounded-[10px]',
  md: 'px-4 py-2.5 max-md:px-4.5 text-sm gap-2 rounded-[12px]',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex max-md:min-h-11 touch-manipulation items-center justify-center font-medium transition-[background-color,border-color,color,box-shadow,transform,filter] duration-150 ease-out active:scale-[0.985] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:active:scale-100 disabled:cursor-not-allowed',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      ].join(' ')}
      {...rest}
    />
  )
}

interface CardProps {
  children: ReactNode
  className?: string
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={[
        'rounded-[16px] border border-line bg-surface shadow-[var(--shadow-card)]',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}

interface BadgeProps {
  children: ReactNode
  className?: string
}

export function Badge({ children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-tight whitespace-nowrap tabular-nums',
        className,
      ].join(' ')}
    >
      {children}
    </span>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: () => void
  label?: string
  soundToggle?: boolean
}

export function Switch({ checked, onChange, label, soundToggle = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-sound={soundToggle ? 'soundToggle' : undefined}
      onClick={onChange}
      className={[
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer touch-manipulation items-center rounded-full border transition-[background-color,border-color,transform] duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy after:absolute after:-inset-2.5 after:content-['']",
        checked
          ? 'bg-primary border-primary'
          : 'bg-surface-subtle border-line-strong',
      ].join(' ')}
    >
      <span
        className={[
          'inline-block h-4.5 w-4.5 transform rounded-full bg-surface shadow-[var(--shadow-card)] transition-transform duration-200',
          checked ? 'translate-x-[21px]' : 'translate-x-[2px]',
        ].join(' ')}
      />
    </button>
  )
}
