import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Button, Chip, Group, Loading, Page, Row, Segmented, Select, Switch, TextField } from '../components/ui'
import { useAct } from '../components/domain-ui'
import { useToast } from '../components/Toast'
import { db, getContacts, rpc, updateContacts, updateProfile, type Contacts } from '../lib/api'
import { useApp } from '../lib/session'
import { signOut } from '../lib/signOut'
import { friendly } from '../lib/errors'
import { focusFirstError } from '../lib/forms'
import { AREAS, TAGS, VEHICLES } from '../lib/config'
import { normalizePhone, validPhone } from '../lib/domain'
import { getTheme, setTheme, type Theme } from '../lib/theme'

async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file)
  const c = document.createElement('canvas')
  c.width = c.height = 192
  const side = Math.min(img.width, img.height)
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'; g.fillRect(0, 0, 192, 192)
  g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 192, 192)
  img.close()
  return c.toDataURL('image/jpeg', 0.8)
}

export default function Profile() {
  const { me, userId, reloadMe, duty } = useApp()
  const nav = useNavigate()
  const toast = useToast()
  const { act, busy } = useAct()
  const [form, setForm] = useState({ full_name: me.full_name, area: me.area, vehicle_type: me.vehicle_type, bio: me.bio, tags: me.tags, photo: me.photo })
  const [contacts, setContacts] = useState<Contacts | null>(null)
  const [contactsError, setContactsError] = useState(false)
  const [blocks, setBlocks] = useState<{ id: string; full_name: string }[]>([])
  const [theme, set] = useState<Theme>(getTheme())
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})
  const savedContacts = useRef<string>('')
  const [deleting, setDeleting] = useState(false)
  const loadBlocks = useCallback(() => { rpc<{ id: string; full_name: string }[]>('my_blocks').then((b) => setBlocks(Array.isArray(b) ? b : [])).catch(() => {}) }, [])
  const loadContacts = useCallback(() => { setContactsError(false); getContacts(userId).then((c) => { savedContacts.current = JSON.stringify([c.phone, c.share_phone, c.share_email]); setContacts(c) }).catch((e) => { setContactsError(true); toast(e.message) }) }, [userId, toast])
  useEffect(() => { loadContacts(); loadBlocks() }, [loadContacts, loadBlocks])

  const dirty = JSON.stringify([form.full_name, form.area, form.vehicle_type, form.bio, form.tags, form.photo]) !== JSON.stringify([me.full_name, me.area, me.vehicle_type, me.bio, me.tags, me.photo])
    || (!!contacts && JSON.stringify([contacts.phone, contacts.share_phone, contacts.share_email]) !== savedContacts.current)
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  const photo = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = '' // so the same file can be chosen again
    if (!f) return
    try { const photo = await shrink(f); setForm((now) => ({ ...now, photo })) } catch { toast('That image could not be read') }
  }
  const save = async (e: FormEvent) => {
    e.preventDefault()
    const wrong = {
      name: form.full_name.trim().length < 2 ? 'Enter your name.' : undefined,
      phone: contacts && !validPhone(normalizePhone(contacts.phone)) ? 'Enter a 10-digit mobile number.' : undefined,
    }
    setErrors(wrong)
    if (wrong.name || wrong.phone) return void focusFirstError(e.target as HTMLElement)
    await act(async () => {
      await updateProfile(userId, { ...form, full_name: form.full_name.trim() })
      if (contacts) await updateContacts(userId, { phone: normalizePhone(contacts.phone), share_phone: contacts.share_phone, share_email: contacts.share_email })
      if (contacts) { const phone = normalizePhone(contacts.phone); savedContacts.current = JSON.stringify([phone, contacts.share_phone, contacts.share_email]); setContacts({ ...contacts, phone }) } // show what was saved, so the form is clean again
      await reloadMe()
    }, 'Profile saved')
  }
  const leave = async () => {
    // asked while still signed in, or the pin stays up for three minutes
    if (duty.on) await rpc('go_off_duty').catch(() => {})
    await signOut()
    nav('/')
  }
  const remove = async () => {
    setDeleting(true)
    try {
      await rpc('delete_account')
      await db.auth.signOut({ scope: 'local' })
      toast('Your account and data were deleted'); nav('/')
    } catch (e) { toast(friendly(e)); setDeleting(false) }
  }
  const toggleTag = (t: string) => !form.tags.includes(t) && form.tags.length >= 3 ? toast('Up to 3 specialities. Remove one first.') : setForm({ ...form, tags: form.tags.includes(t) ? form.tags.filter((x) => x !== t) : form.tags.length < 3 ? [...form.tags, t] : form.tags })

  return (
    <Page title="Profile">
      <form onSubmit={save} className="space-y-6">
        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-4">
            <Avatar name={form.full_name || '?'} src={form.photo} size={64} />
            <label className="press inline-flex min-h-11 cursor-pointer items-center text-body text-[var(--blue-text)] focus-within:outline focus-within:outline-blue">
              Change photo<input type="file" accept="image/*" className="sr-only" onChange={photo} />
            </label>
            {form.photo && <button type="button" className="press inline-flex min-h-11 items-center text-body text-[var(--red-text)]" onClick={() => setForm({ ...form, photo: null })}>Remove</button>}
          </div>
          <TextField label="Full name" value={form.full_name} maxLength={60} error={errors.name} onChange={(e) => { setForm({ ...form, full_name: e.target.value }); setErrors({ ...errors, name: undefined }) }} />
          <Select label="Area" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>{Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}</Select>
          {me.role === 'rider' && (
            <>
              <Select label="Vehicle type" value={form.vehicle_type ?? 'bike'} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}>{VEHICLES.map((v) => <option key={v} value={v}>{v}</option>)}</Select>
              <fieldset>
                <legend className="mb-2 text-footnote text-label-2">Specialities (up to 3)</legend>
                <div className="flex flex-wrap gap-2">{TAGS.map((t) => <Chip key={t} selected={form.tags.includes(t)} onClick={() => toggleTag(t)}>{t}</Chip>)}</div>
              </fieldset>
              <TextField label="Bio" value={form.bio} maxLength={240} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
              {form.bio.length >= 200 && <p className="text-caption text-label-2">{240 - form.bio.length} characters left</p>}
            </>
          )}
        </div>
        {!contacts ? (contactsError ? <div className="card flex items-center justify-between gap-3 p-4"><p className="text-subhead">Contact details could not be loaded.</p><Button small variant="secondary" onClick={loadContacts}>Try again</Button></div> : <Loading rows={2} />) : (
          <Group title="Contact details">
            <div className="p-4"><TextField label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" value={contacts.phone} error={errors.phone} onChange={(e) => { setContacts({ ...contacts, phone: e.target.value }); setErrors({ ...errors, phone: undefined }) }} /></div>
            <Row title="Share phone" subtitle="Only after a request is accepted" trailing={<Switch label="Share phone" checked={contacts.share_phone} onChange={(v) => setContacts({ ...contacts, share_phone: v })} />} />
            <Row title="Share email" subtitle={contacts.email} trailing={<Switch label="Share email" checked={contacts.share_email} onChange={(v) => setContacts({ ...contacts, share_email: v })} />} />
            {contacts.vehicle_reg && <Row title={contacts.vehicle_reg} subtitle="Vehicle number · never shown to others" />}
          </Group>
        )}
        <Button type="submit" className="w-full" disabled={busy}>Save changes</Button>
      </form>

      <Group title="Appearance">
        <div className="p-4"><Segmented label="Theme" value={theme} onChange={(t) => { set(t); setTheme(t) }} options={[{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} /></div>
      </Group>

      {blocks.length > 0 && (
        <Group title="Blocked">
          {blocks.map((b) => <Row key={b.id} title={b.full_name} trailing={<Button small variant="secondary" onClick={async () => { await act(() => rpc('unblock_user', { other: b.id }), 'Unblocked'); loadBlocks() }}>Unblock</Button>} />)}
        </Group>
      )}

      <Button variant="secondary" className="w-full" onClick={leave}>Sign out</Button>

      <Group title="Delete account">
        <div className="space-y-3 p-4">
          <p className="text-subhead">This permanently removes your profile, parcels, requests and location. It cannot be undone.</p>
          <TextField label="Type DELETE to confirm" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <Button variant="destructive" className="w-full" disabled={confirm !== 'DELETE' || deleting} onClick={remove}>{deleting ? 'Deleting…' : 'Delete my account'}</Button>
        </div>
      </Group>
    </Page>
  )
}
