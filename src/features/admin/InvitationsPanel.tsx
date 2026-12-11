import { useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { EMAIL_PATTERN, invitationStatus, mailtoLink } from '../../domain/admin'
import type { Enums, Tables } from '../../shared/db.types'
import { formatDate } from '../../shared/format'
import { fmt, useStrings } from '../../shared/i18n'
import { common } from '../../shared/strings'
import { supabase, unwrap } from '../../shared/supabase'
import { useQuery } from '../../shared/useQuery'
import { Badge, Button, Card, DataTable, EmptyState, ErrorState, Loading, Section, SelectField, TextArea, TextField, type BadgeKind } from '../../shared/ui'
import { useUi } from '../../state/ui'
import { invite } from './inviteStrings'
import { useAction } from './useAction'

type Invitation = Tables<'role_invitations'>
type Role = Enums<'app_role'>

const STATUS_BADGE: Record<ReturnType<typeof invitationStatus>, Exclude<BadgeKind, 'official' | 'community'>> = {
  open: 'pending',
  accepted: 'verified',
  expired: 'stale',
  revoked: 'neutral',
}

const inviteUrl = (token: string) => `${window.location.origin}/invite/${token}`

/**
 * D-33 invitations: create (invite_role) → link with Copy and an email draft in the inviter's language;
 * list with status and Revoke. The database decides who may invite which role.
 */
export function InvitationsPanel({ roles, lede }: { roles: Role[]; lede?: string }) {
  const t = useStrings(invite)
  const c = useStrings(common)
  const lang = useUi((s) => s.lang)
  const { hash } = useLocation()
  const { data, error, loading, reload } = useQuery(
    async () => unwrap(await supabase.from('role_invitations').select('*').order('created_at', { ascending: false }).limit(50)),
    [],
  )
  const { run, show, busy, banner } = useAction()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>(roles[0] ?? 'organiser')
  const [note, setNote] = useState('')
  const [emailError, setEmailError] = useState<string>()
  const [created, setCreated] = useState<Invitation | null>(null)

  const copy = (inv: Invitation) =>
    navigator.clipboard.writeText(inviteUrl(inv.token)).then(
      () => show('success', t.copied),
      () => show('error', t.copyFailed),
    )
  const draft = (inv: Invitation) => {
    const vars = { role: c.roles[inv.role], link: inviteUrl(inv.token), date: formatDate(inv.expires_at, lang) }
    return mailtoLink(inv.email, fmt(t.mailSubject, vars), fmt(t.mailBody, vars))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const address = email.trim()
    setEmailError(EMAIL_PATTERN.test(address) ? undefined : t.emailInvalid)
    if (!EMAIL_PATTERN.test(address)) return
    let row: Invitation | null = null
    const code = await run(async () => {
      const res = await supabase.rpc('invite_role', { p_email: address, p_role: role, p_note: note.trim() || undefined })
      row = res.data
      return res
    }, fmt(t.created, { email: address.toLowerCase() }))
    setCreated(code ? null : row)
    if (!code) {
      setEmail('')
      setNote('')
    }
    reload()
  }

  const revoke = async (inv: Invitation) => {
    await run(() => supabase.rpc('revoke_invitation', { p_invitation: inv.id }), t.revoked)
    if (created?.id === inv.id) setCreated(null)
    reload()
  }

  return (
    // Scrolled into view when opened from the "Invitations" sub-navigation link.
    <div id="invitations" ref={(el) => (hash === '#invitations' ? el?.scrollIntoView?.() : undefined)}>
      <Section title={t.title}>
        <p>{t.lede}</p>
        {lede && <p className="meta-line">{lede}</p>}
        <Card>
          <form className="form-grid" onSubmit={(e) => void submit(e)} noValidate>
            <div className="form-grid form-grid--two">
              <TextField label={t.email} type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} required />
              <SelectField label={t.role} value={role} onChange={(e) => setRole(e.target.value as Role)} options={roles.map((r) => ({ value: r, label: c.roles[r] }))} />
            </div>
            <TextArea label={t.note} help={t.noteHelp} value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} />
            <div className="btn-row">
              <Button type="submit" disabled={busy}>
                {t.create}
              </Button>
            </div>
          </form>
        </Card>
        {banner}
        {created && (
          <Card className="card--accent invite-result">
            <p className="stat__label">{fmt(t.linkLabel, { email: created.email })}</p>
            <p className="invite-link">{inviteUrl(created.token)}</p>
            <p className="meta-line">{fmt(t.expires, { date: formatDate(created.expires_at, lang) })}</p>
            <div className="btn-row">
              <Button onClick={() => void copy(created)}>{t.copy}</Button>
              <a className="btn btn--secondary" href={draft(created)}>
                {t.emailDraft}
              </a>
            </div>
          </Card>
        )}
        {loading && !data && <Loading />}
        {error && <ErrorState onRetry={reload} />}
        {data &&
          (data.length === 0 ? (
            <EmptyState title={t.empty} />
          ) : (
            <DataTable
              caption={fmt(t.listCaption, { count: data.length })}
              rows={data}
              rowKey={(i) => i.id}
              columns={[
                { header: t.col.email, rowHeader: true, cell: (i) => i.email },
                { header: t.col.role, cell: (i) => c.roles[i.role] },
                {
                  header: t.col.status,
                  cell: (i) => {
                    const st = invitationStatus(i)
                    return <Badge kind={STATUS_BADGE[st]}>{t.status[st]}</Badge>
                  },
                },
                { header: t.col.created, cell: (i) => <span className="cell-nowrap">{formatDate(i.created_at, lang)}</span> },
                { header: t.col.expires, cell: (i) => <span className="cell-nowrap">{formatDate(i.expires_at, lang)}</span> },
                {
                  header: t.col.actions,
                  cell: (i) =>
                    invitationStatus(i) === 'open' ? (
                      <div className="cell-actions">
                        <Button onClick={() => void copy(i)} aria-label={`${t.copy}: ${i.email}`}>
                          {t.copy}
                        </Button>
                        <Button variant="danger" disabled={busy} onClick={() => void revoke(i)} aria-label={`${t.revoke}: ${i.email}`}>
                          {t.revoke}
                        </Button>
                      </div>
                    ) : null,
                },
              ]}
            />
          ))}
      </Section>
    </div>
  )
}
