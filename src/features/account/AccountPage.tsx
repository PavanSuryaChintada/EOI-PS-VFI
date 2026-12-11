import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { isLang, profilePatch, validateProfile, type ProfileErrors, type ProfileForm } from '../../domain/account'
import { Constants } from '../../shared/db.types'
import { fmt, LANGS, useStrings } from '../../shared/i18n'
import { common, LANG_NAMES } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { Banner, Breadcrumbs, Button, Card, Checkbox, ErrorState, PageHeader, SelectField, TextField } from '../../shared/ui'
import { useQuery } from '../../shared/useQuery'
import { useSession, type Profile } from '../../state/session'
import { useUi } from '../../state/ui'
import { OnThisPage } from '../static/OnThisPage'
import { DataSection } from './DataSection'
import { SavedSection } from './SavedSection'
import { strings } from './strings'
import './account.css'

const SECTIONS = ['details', 'networking', 'saved', 'data'] as const

export default function AccountPage() {
  const t = useStrings(strings)
  const { user, profile, refreshProfile, signOut } = useSession()
  const navigate = useNavigate()

  async function onSignOut() {
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <>
      <Breadcrumbs items={[{ label: t.title }]} />
      <PageHeader
        title={t.title}
        lede={t.lede}
        meta={user?.email ? fmt(t.signedInAs, { email: user.email }) : undefined}
        actions={<Button onClick={() => void onSignOut()}>{t.signOut}</Button>}
      />
      {!profile ? (
        <ErrorState message={t.loadFailed} onRetry={() => void refreshProfile()} />
      ) : (
        <AccountSections profile={profile} />
      )}
    </>
  )
}

function AccountSections({ profile }: { profile: Profile }) {
  const t = useStrings(strings)
  const body: Record<(typeof SECTIONS)[number], ReactNode> = {
    details: <DetailsForm profile={profile} />,
    networking: <NetworkingChoice profile={profile} />,
    saved: <SavedSection userId={profile.id} />,
    data: <DataSection />,
  }
  return (
    <div className="split split--aside-left">
      <OnThisPage items={SECTIONS.map((id) => ({ id, label: t.nav[id] }))} />
      <div className="account-sections">
        {SECTIONS.map((id) => (
          <Card as="section" key={id} id={id} className="account-card" aria-labelledby={`${id}-title`}>
            <h2 id={`${id}-title`}>{t.nav[id]}</h2>
            {body[id]}
          </Card>
        ))}
      </div>
    </div>
  )
}

function DetailsForm({ profile }: { profile: Profile }) {
  const t = useStrings(strings)
  const c = useStrings(common)
  const refreshProfile = useSession((s) => s.refreshProfile)
  const setLang = useUi((s) => s.setLang)
  const nameRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState<ProfileForm>(() => ({
    displayName: profile.display_name ?? '',
    situation: profile.situation ?? '',
    stage: profile.stage ?? '',
    municipalityId: profile.municipality_id ?? '',
    language: isLang(profile.language) ? profile.language : 'en',
  }))
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [status, setStatus] = useState<'busy' | 'saved' | 'saveFailed' | null>(null)
  const municipalities = useQuery(async () => unwrap(await supabase.from('municipalities').select('id, name').order('name')), [])

  const set = (patch: Partial<ProfileForm>) => setForm((f) => ({ ...f, ...patch }))
  const none = { value: '', label: t.details.notChosen }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const found = validateProfile(form)
    setErrors(found)
    if (found.displayName) return nameRef.current?.focus()
    setStatus('busy')
    const { error } = await supabase.from('profiles').update(profilePatch(form)).eq('id', profile.id)
    if (error) return setStatus('saveFailed')
    setLang(form.language)
    await refreshProfile()
    setStatus('saved')
  }

  return (
    <form className="stack" onSubmit={onSubmit} noValidate>
      <p className="privacy-note">
        <ShieldCheck aria-hidden size={22} />
        <span>{t.details.privacy}</span>
      </p>
      <TextField
        ref={nameRef}
        label={t.details.displayName}
        help={t.details.displayNameHelp}
        autoComplete="nickname"
        value={form.displayName}
        onChange={(e) => set({ displayName: e.target.value })}
        error={errors.displayName && t.details.displayNameLong}
      />
      <SelectField
        label={t.details.situation}
        value={form.situation}
        onChange={(e) => set({ situation: e.target.value as ProfileForm['situation'] })}
        options={[none, ...Constants.public.Enums.situation_kind.map((v) => ({ value: v, label: c.situation[v] }))]}
      />
      <SelectField
        label={t.details.stage}
        value={form.stage}
        onChange={(e) => set({ stage: e.target.value as ProfileForm['stage'] })}
        options={[none, ...Constants.public.Enums.arrival_stage.map((v) => ({ value: v, label: c.stage[v] }))]}
      />
      <SelectField
        label={t.details.municipality}
        value={form.municipalityId}
        onChange={(e) => set({ municipalityId: e.target.value })}
        options={[none, ...(municipalities.data ?? []).map((m) => ({ value: m.id, label: m.name }))]}
      />
      <SelectField
        label={t.details.language}
        help={t.details.languageHelp}
        value={form.language}
        onChange={(e) => isLang(e.target.value) && set({ language: e.target.value })}
        options={LANGS.map((l) => ({ value: l, label: LANG_NAMES[l] }))}
      />
      {status === 'saved' && <Banner tone="success">{t.details.saved}</Banner>}
      {status === 'saveFailed' && <Banner tone="error">{t.details.saveFailed}</Banner>}
      <div className="btn-row">
        <Button type="submit" variant="primary" disabled={status === 'busy'}>
          {status === 'busy' ? t.details.saving : t.details.save}
        </Button>
      </div>
    </form>
  )
}

function NetworkingChoice({ profile }: { profile: Profile }) {
  const t = useStrings(strings)
  const refreshProfile = useSession((s) => s.refreshProfile)
  const [on, setOn] = useState(profile.networking_opt_in)
  const [status, setStatus] = useState<'busy' | 'on' | 'off' | 'failed' | null>(null)

  async function toggle(next: boolean) {
    if (status === 'busy') return
    setOn(next)
    setStatus('busy')
    const { error } = await supabase.from('profiles').update({ networking_opt_in: next }).eq('id', profile.id)
    if (error) {
      setOn(!next)
      return setStatus('failed')
    }
    setStatus(next ? 'on' : 'off')
    void refreshProfile()
  }

  return (
    <>
      <Checkbox label={t.networking.label} help={t.networking.help} checked={on} onChange={(e) => void toggle(e.target.checked)} />
      {(status === 'on' || status === 'off') && <Banner tone="success">{t.networking[status]}</Banner>}
      {status === 'failed' && <Banner tone="error">{t.networking.failed}</Banner>}
    </>
  )
}
