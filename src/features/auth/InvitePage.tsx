import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { fmt, useStrings } from '../../shared/i18n'
import { formatDate } from '../../shared/format'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Banner, Button, ErrorState, LinkButton, Loading, PageHeader } from '../../shared/ui'
import { useSession } from '../../state/session'
import { useUi } from '../../state/ui'
import { strings } from './strings'

const ERRORS = ['invitation_wrong_email', 'invitation_expired', 'invitation_used', 'invitation_invalid'] as const
type InviteError = (typeof ERRORS)[number] | 'generic'

/** Landing page of an emailed role invitation: preview, then accept while signed in with the invited address. */
export default function InvitePage() {
  const { token = '' } = useParams()
  const t = useStrings(strings)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const { role, refreshProfile } = useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<InviteError | null>(null)
  const [accepted, setAccepted] = useState<string | null>(null)
  const preview = useQuery(async () => (await supabase.rpc('invitation_preview', { p_token: token }).then(unwrap))[0] ?? null, [token])

  if (preview.loading) return <Loading />
  if (preview.error) return <ErrorState onRetry={preview.reload} />
  const inv = preview.data
  const next = encodeURIComponent(`/invite/${token}`)

  const accept = async () => {
    setBusy(true)
    setError(null)
    const { data, error: e } = await supabase.rpc('accept_invitation', { p_token: token })
    setBusy(false)
    if (e) return setError((ERRORS as readonly string[]).includes(e.message) ? (e.message as InviteError) : 'generic')
    await refreshProfile()
    setAccepted(data)
  }

  const console = accepted === 'super_admin' ? '/super' : accepted === 'organiser' ? '/organiser' : '/admin'

  return (
    <>
      <PageHeader title={t.inviteTitle} lede={inv ? fmt(t.inviteLede, { role: c.roles[inv.role] }) : undefined} />
      <div className="auth-layout">
        <div className="auth-card">
          {!inv || !inv.open ? (
            <Banner tone="warning">{t.inviteClosed}</Banner>
          ) : accepted ? (
            <>
              <Banner tone="success">{fmt(t.inviteAccepted, { role: c.roles[accepted as keyof typeof c.roles] })}</Banner>
              <div className="btn-row">
                <LinkButton variant="primary" to={console}>
                  {t.inviteOpenConsole}
                </LinkButton>
              </div>
            </>
          ) : (
            <>
              <p>{fmt(t.inviteFor, { email: inv.email_hint, date: formatDate(inv.expires_at, lang) })}</p>
              {error && <Banner tone="error">{t[`inviteErrors_${error}`]}</Banner>}
              {role === 'guest' ? (
                <>
                  <p>{t.inviteGuest}</p>
                  <div className="btn-row">
                    <LinkButton variant="primary" to={`/sign-in?next=${next}`}>
                      {t.signInButton}
                    </LinkButton>
                    <LinkButton to={`/sign-up?next=${next}`}>{t.createAccount}</LinkButton>
                  </div>
                </>
              ) : (
                <div className="btn-row">
                  <Button variant="primary" onClick={accept} disabled={busy}>
                    {busy ? t.working : t.inviteAccept}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}
