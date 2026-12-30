const paths = {
  copy: 'M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3 M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2Z',
  check: 'M5 12l4 4L19 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 14v5q0 1 2 1h12q2 0 2-1v-5',
  down: 'M12 4v15m-7-7 7 7 7-7',
  file: 'M5 4q0-2 2-2h8l5 5v13q0 2-2 2H7q-2 0-2-2ZM14 2v6h6',
  close: 'M6 6l12 12M6 18 18 6',
  warning: 'M10 4q2-3 4 0l8 14q1 3-2 3H4q-3 0-2-3ZM12 9v4m0 4v.1',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14q2 0 2 2v7q0 1-2 1H5q-2 0-2-1v-7q0-2 2-2Z',
  terminal: 'm4 6 6 6-6 6m9 0h7',
  keyboard:
    'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M7 15h10',
  eye: 'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  upload: 'M12 15V3m-6 6 6-6 6 6M3 15v4q0 2 2 2h14q2 0 2-2v-4',
  prompt: 'M4 6h15M4 12h10M4 18h6m7-4 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z'
}
export type IconName = keyof typeof paths
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      data-icon={name}
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path pathLength="1" d={paths[name]} />
    </svg>
  )
}
