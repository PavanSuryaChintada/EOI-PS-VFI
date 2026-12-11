import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { validateApplication, type ApplicationField, type ApplicationValues } from '../../domain/organiser'
import { useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase } from '../../shared/supabase'
import { Banner, Breadcrumbs, Button, ErrorState, Loading, PageHeader, SelectField, TextArea, TextField } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useAction, useMyOrganiser } from './hooks'
import { ActionError, ApplicationStatus } from './parts'
import { strings } from './strings'
import './organiser.css'

const FIELD_ID: Record<ApplicationField, string> = { name: 'org-name', kind: 'org-kind', website: 'org-website', description: 'org-description' }

export default function OrganiserApplyPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const userId = useSession((s) => s.user?.id)
  const org = useMyOrganiser()
  const save = useAction()
  const [values, setValues] = useState<ApplicationValues>({ name: '', kind: '', website: '', description: '' })
  const [errors, setErrors] = useState<ReturnType<typeof validateApplication>>({})
  const [sent, setSent] = useState(false)
  const set = (patch: Partial<ApplicationValues>) => setValues((v) => ({ ...v, ...patch }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const found = validateApplication(values)
    setErrors(found)
    const first = (Object.keys(FIELD_ID) as ApplicationField[]).find((f) => found[f])
    if (first) return document.getElementById(FIELD_ID[first])?.focus()
    if (!userId || !values.kind) return
    const failed = await save.run(() =>
      supabase.from('organisers').insert({
        owner_id: userId,
        name: values.name.trim(),
        kind: values.kind || 'other',
        website: values.website.trim() || null,
        description: values.description.trim(),
      }),
    )
    if (!failed) setSent(true)
    if (!failed || failed === 'duplicate') org.reload()
  }

  const header = (
    <>
      <Breadcrumbs items={[{ label: t.homeTitle, to: '/organiser' }, { label: t.applyTitle }]} />
      <PageHeader title={t.applyTitle} lede={org.data ? undefined : t.apply.lede} />
    </>
  )

  if (org.loading && !org.data) return <Loading />
  if (org.error) return <ErrorState onRetry={org.reload} />
  if (org.data) {
    return (
      <>
        {header}
        <div className="stack-lg">
          {sent && <Banner tone="success">{t.apply.sent}</Banner>}
          <ApplicationStatus organiser={org.data} />
          <p>
            <Link to="/organiser">{t.apply.goToOrganiser}</Link>
          </p>
        </div>
      </>
    )
  }

  const err = (f: ApplicationField) => (errors[f] ? t.apply.errors[errors[f]] : undefined)
  return (
    <>
      {header}
      <form className="card card--accent stack org-form-card" onSubmit={onSubmit} noValidate>
        <ActionError error={save.error} />
        <TextField
          id={FIELD_ID.name}
          label={t.apply.name}
          help={t.apply.nameHelp}
          maxLength={120}
          autoComplete="organization"
          value={values.name}
          onChange={(e) => set({ name: e.target.value })}
          error={err('name')}
        />
        <SelectField
          id={FIELD_ID.kind}
          label={t.apply.kind}
          value={values.kind}
          onChange={(e) => set({ kind: e.target.value as ApplicationValues['kind'] })}
          error={err('kind')}
          options={[
            { value: '', label: t.apply.chooseKind },
            ...Object.entries(c.organiserKind).map(([value, label]) => ({ value, label })),
          ]}
        />
        <TextField
          id={FIELD_ID.website}
          label={t.apply.website}
          help={t.apply.websiteHelp}
          type="url"
          inputMode="url"
          autoComplete="url"
          value={values.website}
          onChange={(e) => set({ website: e.target.value })}
          error={err('website')}
        />
        <TextArea
          id={FIELD_ID.description}
          label={t.apply.description}
          help={t.apply.descriptionHelp}
          maxLength={1000}
          value={values.description}
          onChange={(e) => set({ description: e.target.value })}
          error={err('description')}
        />
        <p className="privacy-note">{t.apply.brandNote}</p>
        <div className="btn-row">
          <Button type="submit" variant="primary" disabled={save.busy}>
            {t.apply.submit}
          </Button>
        </div>
      </form>
    </>
  )
}
