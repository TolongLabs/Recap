import type { ComponentProps } from 'react'
import { Icon, type IconName } from './Icon'
import { Ramp } from './Ramp'

type Props = ComponentProps<'button'> & { variant?: 'primary' | 'secondary' | 'quiet'; icon?: IconName; busy?: boolean }
export function Button({
  variant = 'primary',
  icon,
  busy = false,
  disabled,
  children,
  className = '',
  ...attrs
}: Props) {
  return (
    <button
      type="button"
      {...attrs}
      className={`ui-control ui-button ui-label inline-flex items-center justify-center gap-2 rounded-control px-5 ${className}`}
      data-variant={variant}
      aria-busy={busy || attrs['aria-busy']}
      disabled={busy || disabled}
    >
      {busy ? <Ramp /> : icon && <Icon name={icon} />}
      {children}
    </button>
  )
}
