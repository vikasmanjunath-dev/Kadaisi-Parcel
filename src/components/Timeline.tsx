import { FLOW, STATUS_LABEL, type ShipmentStatus } from '../lib/domain'

export default function Timeline({ events, status }: { events: { status: ShipmentStatus; at: string }[]; status: ShipmentStatus }) {
  const reached = status === 'cancelled' ? -1 : FLOW.indexOf(status)
  const steps: ShipmentStatus[] = status === 'cancelled' ? ['booked', 'cancelled'] : FLOW
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const at = [...events].reverse().find((e) => e.status === s)?.at
        const done = status === 'cancelled' || i <= reached
        return (
          <li key={s} className="flex items-center gap-3" aria-current={s === status ? 'step' : undefined}>
            <span aria-hidden className={`h-3 w-3 rounded-full ${done ? (s === 'cancelled' ? 'bg-red' : 'bg-green') : 'bg-fill'}`} />
            <span className={`flex-1 text-body ${done ? '' : 'text-label-2'}`}>{STATUS_LABEL[s]}<span className="sr-only">{done ? ', done' : ', not yet'}</span></span>
            {done && at && <time className="tnum text-footnote text-label-2" dateTime={at}>{new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</time>}
          </li>
        )
      })}
    </ol>
  )
}
