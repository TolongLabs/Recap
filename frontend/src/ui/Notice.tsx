import type { ReactNode } from 'react'
import { Icon } from './Icon'
export function Notice({ kind, children }: { kind: 'info' | 'error'; children: ReactNode }) {
  return (
    <div
      role="status"
      data-kind={kind}
      className="ui-notice ui-label inline-flex min-h-12 items-center gap-2 rounded-control bg-surface px-4 py-2 text-primary"
    >
      <Icon name={kind === 'error' ? 'warning' : 'check'} />
      {children}
    </div>
  )
}
