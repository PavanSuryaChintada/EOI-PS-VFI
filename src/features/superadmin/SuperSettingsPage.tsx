import { useState, type FormEvent } from 'react'
import { parseSetting, SETTING_LIMITS, type SettingKey } from '../../domain/admin'
import { useStrings } from '../../shared/i18n'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Button, Card, ErrorState, Loading, TextField } from '../../shared/ui'
import { useAction } from '../admin/useAction'
import { strings } from './strings'
import { SuperTop } from './SuperTop'

const KEYS = Object.keys(SETTING_LIMITS) as SettingKey[]

function SettingsForm({ initial }: { initial: Record<SettingKey, string> }) {
  const t = useStrings(strings)
  const { run, busy, banner } = useAction()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<SettingKey, string>>>({})
  const text = { stale_after_days: t.stale, reminder_lead_hours: t.reminder }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const parsed = KEYS.map((k) => [k, parseSetting(k, values[k])] as const)
    const valid = parsed.filter((p): p is readonly [SettingKey, number] => p[1] !== null)
    setErrors(Object.fromEntries(parsed.filter(([, v]) => v === null).map(([k]) => [k, text[k].error])))
    if (valid.length < parsed.length) return
    await run(async () => {
      for (const [key, value] of valid) {
        const res = await supabase.from('app_settings').update({ value }).eq('key', key)
        if (res.error) return res
      }
      return { error: null }
    }, t.settingsSaved)
  }

  return (
    <Card>
      <form className="form-grid" onSubmit={(e) => void submit(e)} noValidate>
        {banner}
        {KEYS.map((k) => (
          <TextField
            key={k}
            label={text[k].label}
            help={text[k].help}
            error={errors[k]}
            type="number"
            inputMode="numeric"
            min={SETTING_LIMITS[k].min}
            max={SETTING_LIMITS[k].max}
            step={1}
            value={values[k]}
            onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
            required
          />
        ))}
        <div className="btn-row">
          <Button type="submit" variant="primary" disabled={busy}>
            {t.saveSettings}
          </Button>
        </div>
      </form>
    </Card>
  )
}

/** Global settings (super admin only; RLS "settings super admin update"). */
export default function SuperSettingsPage() {
  const t = useStrings(strings)
  const { data, error, loading, reload } = useQuery(async () => unwrap(await supabase.from('app_settings').select('key, value').in('key', KEYS)), [])
  const initial = Object.fromEntries(KEYS.map((k) => [k, String(data?.find((r) => r.key === k)?.value ?? '')])) as Record<SettingKey, string>
  return (
    <>
      <SuperTop title={t.settingsTitle} lede={t.settingsLede} />
      {loading && !data && <Loading />}
      {error && <ErrorState onRetry={reload} />}
      {data && <SettingsForm initial={initial} />}
    </>
  )
}
