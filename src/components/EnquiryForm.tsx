import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Select, TextField } from './ui'
import { panel } from './site-blocks'
import { OFFERINGS } from '../content/services'
import { normalizePhone, validEmail, validPhone } from '../lib/domain'
import { friendly } from '../lib/errors'
import { focusFirstError } from '../lib/forms'

export const TOPICS = ['General question', 'Business delivery', ...OFFERINGS.filter((s) => s.status === 'planned').map((s) => s.name), 'Fleet owner', 'Pickup point', 'Franchise', 'Careers']

export default function EnquiryForm({ topic, title = 'Send us a message' }: { topic?: string; title?: string }) {
  const [v, setV] = useState({ topic: topic && TOPICS.includes(topic) ? topic : TOPICS[0], name: '', phone: '', email: '', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<{ busy?: boolean; sent?: boolean; error?: string }>({})
  // a topic chosen elsewhere on the page changes only the topic
  const sent = useRef(false)
  sent.current = !!state.sent
  useEffect(() => {
    if (!topic || !TOPICS.includes(topic)) return
    // after a message was sent, choosing a topic starts a new, empty one
    if (sent.current) { setState({}); setV((now) => ({ ...now, topic, message: '' })) }
    else setV((now) => (now.topic === topic ? now : { ...now, topic }))
  }, [topic])
  const field = (k: keyof typeof v) => ({ value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }) } })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (v.name.trim().length < 2) x.name = 'Enter your name.'
    if (!validPhone(normalizePhone(v.phone))) x.phone = 'Enter a 10-digit mobile number.'
    if (v.email.trim() && !validEmail(v.email.trim())) x.email = 'Enter a valid email address, or leave it empty.'
    setErrors(x)
    if (Object.keys(x).length) return void focusFirstError(e.target as HTMLElement)
    setState({ busy: true })
    try {
      const { configured, rpc } = await import('../lib/api') // loaded only when someone sends
      if (!configured) throw new Error('The server is not configured.')
      await rpc('submit_enquiry', { ...v, email: v.email.trim(), phone: normalizePhone(v.phone) })
      setState({ sent: true })
    } catch (err) { setState({ error: friendly(err) }) }
  }

  if (state.sent) return <div className={`${panel} narrow`} role="status"><h2 className="text-title3">Message received</h2><p className="text-subhead text-label-2">We have saved your details under “{v.topic}”.</p><Button variant="secondary" className="mt-4" onClick={() => { setV({ ...v, message: '' }); setState({}) }}>Send another message</Button></div>
  return (
    <form onSubmit={submit} noValidate className={`${panel} narrow space-y-3`} aria-label={title}>
      <h2 className="text-title3">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Topic" {...field('topic')}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</Select>
        <TextField label="Your name" autoComplete="name" maxLength={60} {...field('name')} />
        <TextField label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" {...field('phone')} />
        <TextField label="Email (optional)" type="email" autoComplete="email" maxLength={120} {...field('email')} />
      </div>
      <label className="block">
        <span className="mb-1 block text-footnote text-label-2">Message (optional)</span>
        <textarea className="field !h-32 resize-y !py-3" maxLength={1000} aria-describedby={v.message.length > 800 ? 'message-left' : undefined} value={v.message} onChange={field('message').onChange} />
      </label>
      {v.message.length > 800 && <p id="message-left" className="text-caption text-label-2">{1000 - v.message.length} characters left</p>}
      {state.error && <p role="alert" className="text-footnote text-[var(--red-text)]">{state.error}</p>}
      <Button type="submit" className="w-full sm:w-auto sm:min-w-40" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send'}</Button>
      <p className="text-caption text-label-2">Used only to reply to you. See Privacy.</p>
    </form>
  )
}
