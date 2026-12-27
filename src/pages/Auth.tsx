import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { Button, Page, Segmented, Select, TextField } from '../components/ui'
import { useToast } from '../components/Toast'
import { db } from '../lib/api'
import { keptQuote } from '../lib/quote'
import { useAuth } from '../lib/session'
import { friendly } from '../lib/errors'
import { focusFirstError } from '../lib/forms'
import { AREAS, VEHICLES } from '../lib/config'
import { normalizePhone, normalizeReg, validEmail, validPassword, validPhone, validVehicleReg } from '../lib/domain'

export type AuthMode = 'login' | 'signup' | 'forgot' | 'reset'
const TITLE = { login: 'Log in', signup: 'Sign up', forgot: 'Reset password', reset: 'New password' }
const ABOUT = {
  login: 'Log in to Kadaisi Parcel to book a parcel, follow your deliveries or take rider requests.',
  signup: 'Create a Kadaisi Parcel account to send parcels across Chennai or to deliver them as a rider.',
  forgot: 'Get an email link to set a new Kadaisi Parcel password.',
  reset: 'Set a new password for your Kadaisi Parcel account.',
}

export type SignupValues = { name: string; email: string; phone: string; password: string; role: 'customer' | 'rider'; reg: string }
export function validate(mode: AuthMode, v: SignupValues) {
  const e: Record<string, string> = {}
  const email = v.email.trim() // phone keyboards add a space after an autofilled address
  if (mode !== 'reset' && !validEmail(email)) e.email = 'Enter a valid email address.'
  if (mode === 'login' && !v.password) e.password = 'Enter your password.'
  if ((mode === 'signup' || mode === 'reset') && !validPassword(v.password)) e.password = 'Use at least 8 characters.'
  if (mode === 'signup') {
    if (v.name.trim().length < 2) e.name = 'Enter your full name.'
    if (!validPhone(normalizePhone(v.phone))) e.phone = 'Enter a 10-digit mobile number.'
    if (v.role === 'rider' && !validVehicleReg(v.reg)) e.reg = 'Use the format TN07AB1234.'
  }
  return e
}

export default function Auth({ mode }: { mode: AuthMode }) {
  // account forms are not search results; each still says what it is when shared
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const was = meta?.content ?? ''
    if (meta) meta.content = ABOUT[mode]
    const robots = document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }))
    return () => { if (meta) meta.content = was; robots.remove() }
  }, [mode])
  const nav = useNavigate()
  const toast = useToast()
  const session = useAuth()
  // where to go once signed in: the page that asked for the sign-in, or the booking a visitor had priced
  const from = (useLocation().state as { from?: string } | null)?.from
  const onward = () => (from?.startsWith('/app/') ? from : keptQuote() ? '/app/book' : '/app')
  const [shown, setShown] = useState(false) // the password, on request
  const [params] = useSearchParams()
  const [v, setV] = useState<SignupValues>({ name: '', email: '', phone: '', password: '', role: params.get('role') === 'rider' ? 'rider' : 'customer', reg: '' })
  const [area, setArea] = useState('Adyar')
  const [vehicle, setVehicle] = useState<string>('bike')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { setErrors({}); setForm('') }, [mode])

  if (session && (mode === 'login' || mode === 'signup')) return <Navigate to={onward()} replace />
  const field = (k: keyof SignupValues) => ({ value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }) } })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validate(mode, v)
    setErrors(found); setForm('')
    if (Object.keys(found).length) { focusFirstError(e.target as HTMLElement); return }
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error } = await db.auth.signInWithPassword({ email: v.email.trim(), password: v.password })
        if (error) throw error
        nav(onward())
      } else if (mode === 'signup') {
        const { data, error } = await db.auth.signUp({
          email: v.email.trim(), password: v.password,
          options: { data: { role: v.role, full_name: v.name.trim(), phone: normalizePhone(v.phone), area, ...(v.role === 'rider' && { vehicle_type: vehicle, vehicle_reg: normalizeReg(v.reg) }) } },
        })
        if (error) throw new Error(/database error/i.test(error.message) ? 'That vehicle number is already registered.' : error.message)
        if (data.session) nav(onward()); else { toast('Check your email to confirm your account'); nav('/login') }
      } else if (mode === 'forgot') {
        const { error } = await db.auth.resetPasswordForEmail(v.email.trim(), { redirectTo: `${location.origin}/reset` })
        if (error) throw error
        toast('If that account exists, a reset link is on its way')
      } else {
        const { error } = await db.auth.updateUser({ password: v.password })
        if (error) throw error
        toast('Password updated'); nav('/app')
      }
    } catch (err) { setForm(friendly(err)) } finally { setBusy(false) }
  }

  const link = 'inline-flex min-h-11 items-center text-[var(--blue-text)]'
  return (
    <Page title={TITLE[mode]} gate>
      <form onSubmit={submit} noValidate className="space-y-4">
        {mode === 'signup' && (
          <>
            <Segmented label="Account type" value={v.role} onChange={(role) => setV({ ...v, role })} options={[{ value: 'customer', label: 'I send parcels' }, { value: 'rider', label: 'I deliver' }]} />
            <TextField label="Full name" maxLength={60} autoComplete="name" {...field('name')} />
            <TextField label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" {...field('phone')} />
            <Select label="Area" value={area} onChange={(e) => setArea(e.target.value)}>{Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}</Select>
            {v.role === 'rider' && (
              <>
                <Select label="Vehicle type" value={vehicle} onChange={(e) => setVehicle(e.target.value)}>{VEHICLES.map((x) => <option key={x} value={x}>{x}</option>)}</Select>
                <TextField label="Vehicle registration" placeholder="TN07AB1234" autoCapitalize="characters" {...field('reg')} />
              </>
            )}
          </>
        )}
        {mode !== 'reset' && <TextField label="Email" type="email" autoComplete={mode === 'login' ? 'username' : 'email'} {...field('email')} />}
        {mode !== 'forgot' && <TextField label={mode === 'reset' ? 'New password' : 'Password'} type={shown ? 'text' : 'password'} autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} {...field('password')} />}
        {mode !== 'forgot' && <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)} className="press inline-flex min-h-11 items-center text-subhead text-[var(--blue-text)]">{shown ? 'Hide password' : 'Show password'}</button>}
        {mode === 'reset' && session === null && <p role="status" className="text-footnote text-[var(--orange-text)]">This reset link is not active. <Link className="underline" to="/forgot">Ask for a new one</Link>.</p>}
        {form && <p role="alert" className="text-footnote text-[var(--red-text)]">{form}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Save password' : 'Log in'}</Button>
      </form>
      <p className="flex flex-wrap justify-center gap-4 text-subhead">
        {mode === 'login' && <><Link className={link} to="/forgot">Forgot password?</Link><Link className={link} to="/signup">Create an account</Link></>}
        {mode !== 'login' && <Link className={link} to="/login">Back to log in</Link>}
      </p>
    </Page>
  )
}
