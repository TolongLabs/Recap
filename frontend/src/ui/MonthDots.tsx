const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]
export function MonthDots({ missing }: { missing: number[] }) {
  return (
    <ol aria-label="Months Found in Your Logs" className="ui-small flex justify-between text-primary">
      {months.map((month, i) => {
        const absent = missing.includes(i + 1)
        const label = `${month}, ${absent ? 'no logs' : 'logs found'}`
        return (
          <li
            key={month}
            title={label}
            aria-label={label}
            data-missing={absent}
            className="ui-month before:rounded-full flex flex-col items-center gap-2 data-[missing=true]:text-accent"
            style={{ animationDelay: `calc(var(--stagger-item) * ${i})` }}
          >
            <span aria-hidden="true">{month[0]}</span>
          </li>
        )
      })}
    </ol>
  )
}
