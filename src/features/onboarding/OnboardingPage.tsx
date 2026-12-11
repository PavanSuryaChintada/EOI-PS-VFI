import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import type { Enums } from '../../shared/db.types'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { Banner, Breadcrumbs, Button, PageHeader, ProgressBar, RadioCards, SelectField } from '../../shared/ui'
import { useQuery } from '../../shared/useQuery'
import { useOnboarding, type OnboardingChoices } from '../../state/onboarding'
import { useSession } from '../../state/session'
import { strings } from './strings'
import './onboarding.css'

const SITUATIONS: Enums<'situation_kind'>[] = ['student', 'researcher', 'professional', 'job_seeker', 'partner', 'family', 'other']
const STAGES: Enums<'arrival_stage'>[] = ['pre_arrival', 'recently_arrived', 'settled']
const TOTAL = 3

const loadMunicipalities = async () => supabase.from('municipalities').select('id, name').order('name').then(unwrap)

export default function OnboardingPage() {
  const t = useStrings(strings)
  const c = useStrings(common)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const step = Math.min(TOTAL, Math.max(1, Math.trunc(Number(params.get('step'))) || 1))
  const stored = useOnboarding()
  const { user, profile, refreshProfile } = useSession()
  const { data: municipalities } = useQuery(loadMunicipalities, [])
  // Answers given on this visit win; then a signed-in profile; then answers saved earlier in this browser.
  const [draft, setDraft] = useState<Partial<OnboardingChoices>>({})
  const [errorStep, setErrorStep] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shownStep = useRef(step)

  const choices: OnboardingChoices = {
    situation: draft.situation ?? (user ? profile?.situation : null) ?? stored.situation,
    municipalityId: draft.municipalityId ?? (user ? profile?.municipality_id : null) ?? stored.municipalityId,
    stage: draft.stage ?? (user ? profile?.stage : null) ?? stored.stage,
  }
  const answers = [choices.situation, choices.municipalityId, choices.stage]

  // Each step is a new question: move focus to it so screen readers announce it.
  useEffect(() => {
    if (shownStep.current === step) return
    shownStep.current = step
    headingRef.current?.focus()
  }, [step])

  function choose(patch: Partial<OnboardingChoices>) {
    setDraft((d) => ({ ...d, ...patch }))
    stored.update(patch) // saves progress if the person leaves
    setErrorStep(null)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const missing = answers.slice(0, step).findIndex((v) => !v) + 1
    if (missing > 0) {
      setErrorStep(missing)
      if (missing !== step) navigate(`/start?step=${missing}`)
      else requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('input, select')?.focus())
      return
    }
    if (step < TOTAL) return navigate(`/start?step=${step + 1}`)
    if (user) {
      setSaving(true)
      setSaveError(false)
      const { error } = await supabase
        .from('profiles')
        .update({ situation: choices.situation, stage: choices.stage, municipality_id: choices.municipalityId })
        .eq('id', user.id)
      if (error) {
        setSaving(false)
        return setSaveError(true)
      }
      await refreshProfile()
    }
    navigate('/checklist')
  }

  const heading = (text: string) => (
    <h2 ref={headingRef} tabIndex={-1}>
      {text}
    </h2>
  )

  return (
    <>
      <Breadcrumbs items={[{ label: t.title }]} />
      <PageHeader title={t.title} lede={t.lede} />
      <form ref={formRef} className="card card--accent onboarding" onSubmit={(e) => void submit(e)} noValidate>
        <ProgressBar value={step} max={TOTAL} label={fmt(t.stepOf, { step, total: TOTAL })} />
        {step === 1 && (
          <RadioCards
            legend={heading(t.situationQuestion)}
            help={t.situationHelp}
            name="situation"
            options={SITUATIONS.map((v) => ({ value: v, title: c.situation[v], description: t.situationDesc[v] }))}
            value={choices.situation}
            onChange={(v) => choose({ situation: v })}
            error={errorStep === 1 ? t.situationRequired : undefined}
          />
        )}
        {step === 2 && (
          <div className="stack">
            {heading(t.placeQuestion)}
            <SelectField
              label={t.placeLabel}
              help={t.placeHelp}
              value={choices.municipalityId ?? ''}
              onChange={(e) => choose({ municipalityId: e.target.value || null })}
              options={[{ value: '', label: t.placeChoose }, ...(municipalities ?? []).map((m) => ({ value: m.id, label: m.name }))]}
              error={errorStep === 2 ? t.placeRequired : undefined}
            />
          </div>
        )}
        {step === 3 && (
          <RadioCards
            legend={heading(t.stageQuestion)}
            name="stage"
            options={STAGES.map((v) => ({ value: v, title: c.stage[v], description: t.stageDesc[v] }))}
            value={choices.stage}
            onChange={(v) => choose({ stage: v })}
            error={errorStep === 3 ? t.stageRequired : undefined}
          />
        )}
        {saveError && <Banner tone="error">{t.saveError}</Banner>}
        <div className="onboarding__nav">
          <Link to={step === 1 ? '/' : `/start?step=${step - 1}`} className="onboarding__back">
            <ChevronLeft aria-hidden size={18} />
            {c.actions.back}
          </Link>
          <Button type="submit" variant="primary" disabled={saving}>
            {step < TOTAL ? c.actions.continue : t.finish}
          </Button>
        </div>
        {!user && <p className="text-small text-muted">{t.guestNote}</p>}
      </form>
    </>
  )
}
