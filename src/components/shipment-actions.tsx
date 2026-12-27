import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { MessageSquare, Printer, RotateCcw, Share2 } from 'lucide-react'
import { Button, CopyButton, buttonClass } from './ui'
import { useToast } from './Toast'
import { APP_NAME } from '../lib/config'
import { SERVICES, codeMessage, rupees, tookText, type Service } from '../lib/domain'

/** Sends the public tracking link: the phone's share sheet where there is one, the clipboard elsewhere. */
export function ShareTracking({ awb }: { awb: string }) {
  const toast = useToast()
  const share = async () => {
    const url = `${window.location.origin}/track/${awb}`
    try {
      if (navigator.share) await navigator.share({ title: `${APP_NAME} parcel ${awb}`, url })
      else { await navigator.clipboard.writeText(url); toast('Tracking link copied') }
    } catch (e) { if ((e as Error).name !== 'AbortError') toast(`Could not share. Link: ${url}`) } // closing the share sheet is not an error
  }
  return <Button variant="secondary" className="w-full" onClick={share}><Share2 size={17} aria-hidden /> Share tracking link</Button>
}

export type Again = { from: string; to: string; weight: string; service: Service; pickup?: string; drop?: string; name?: string; phone?: string }

/** Opens the booking form filled in with what this parcel had. Nothing is booked until the sender confirms. */
export function BookAgain({ again }: { again: Again }) {
  return <Link to="/app/book" state={again} className={`${buttonClass('secondary')} w-full`}><RotateCcw size={17} aria-hidden /> Book again</Link>
}

export type Label = { awb: string; service: Service; weight: number; from: string; to: string; address: string; receiver: string }

/** A label to stick on the box. It sits outside the app and is the only thing the printer gets. */
export function DeliveryRecord({ record }: { record: { awb: string; service: Service; weight: number; from: string; to: string; fare: number; rider?: string; events: { status: string; at: string }[] } }) {
  const done = [...record.events].reverse().find((e) => e.status === 'delivered')?.at
  return (
    <>
      <Button variant="secondary" className="w-full" onClick={() => window.print()}><Printer size={17} aria-hidden /> Print delivery record</Button>
      {createPortal(
        <div className="parcel-label" data-testid="delivery-record">
          <p><b>{APP_NAME}</b> · Delivery record</p>
          <p className="parcel-awb">{record.awb}</p>
          <p>{record.from} to {record.to}, Chennai</p>
          <p>{SERVICES[record.service].label} · {record.weight} kg · {rupees(record.fare)} incl. GST</p>
          {record.rider && <p>Rider: {record.rider}</p>}
          {done && <p>Delivered {new Date(done).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}{tookText(record.events) && ` · took ${tookText(record.events)}`}</p>}
        </div>, document.body)}
    </>
  )
}

export function ParcelLabel({ label }: { label: Label }) {
  return (
    <>
      <Button variant="secondary" className="w-full" onClick={() => window.print()}><Printer size={17} aria-hidden /> Print parcel label</Button>
      {createPortal(
        <div className="parcel-label" data-testid="parcel-label">
          <p><b>{APP_NAME}</b> · {SERVICES[label.service].label} · {label.weight} kg</p>
          <p className="parcel-awb">{label.awb}</p>
          <p>To: <b>{label.receiver}</b></p>
          <p>{label.address}, {label.to}, Chennai</p>
          <p>From: {label.from}</p>
        </div>, document.body)}
    </>
  )
}

/** The receiver has no account: the sender texts them the code and the tracking link from their own phone. */
export function SendCode({ awb, otp, phone, receiver }: { awb: string; otp: string; phone: string; receiver: string }) {
  const text = codeMessage(awb, otp, window.location.origin)
  return (
    <div className="flex items-center gap-2 pt-1">
      {/* the name is in the line above: in the button a long one would be cut off */}
      <a href={`sms:+91${phone}?&body=${encodeURIComponent(text)}`} aria-label={`Text the code to ${receiver}`} className={`${buttonClass('secondary')} min-w-0 flex-1`}><MessageSquare size={17} className="shrink-0" aria-hidden /> Text the code</a>
      <CopyButton value={text} what="Message" />
    </div>
  )
}
