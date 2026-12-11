import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { authErrorKey, emailErrorKey, safeNext, type AuthErrorKey } from '../../domain/auth'
import { useStrings } from '../../shared/i18n'
import { supabase } from '../../shared/supabase'
import { Banner, Button, PageHeader, TextField } from '../../shared/ui'
import { useSession } from '../../state/session'
import { AuthAside } from './AuthAside'
import { strings } from './strings'

type FieldErrors = { email?: 'emailRequired' | 'emailInvalid'; password?: 'passwordRequired' }

export default function SignInPage() {
  const t = useStrings(strings)
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const navigate = useNavigate()
  const role = useSession((s) => s.role)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<AuthErrorKey | null>(null)
  const [busy, setBusy] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  if (role !== 'guest' && !busy) return <Navigate to={next} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const found: FieldErrors = { email: emailErrorKey(email) ?? undefined, password: password ? undefined : 'passwordRequired' }
    setErrors(found)
    if (found.email) return emailRef.current?.focus()
    if (found.password) return passwordRef.current?.focus()

    setBusy(true)
    setFormError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) return setFormError(authErrorKey(error))
    navigate(next, { replace: true })
  }

  return (
    <>
      <PageHeader title={t.signInTitle} lede={t.signInLede} />
      <div className="auth-layout">
      <div className="auth-card">
      {formError && <Banner tone="error">{t.errors[formError]}</Banner>}
      <form className="stack" onSubmit={onSubmit} noValidate>
        <TextField
          ref={emailRef}
          label={t.email}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email && t.errors[errors.email]}
        />
        <TextField
          ref={passwordRef}
          label={t.password}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password && t.errors[errors.password]}
        />
        <div className="btn-row">
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? t.working : t.signInButton}
          </Button>
        </div>
      </form>
      <div className="stack auth-card__alt">
        <p>
          {t.noAccount} <Link to={`/sign-up?next=${encodeURIComponent(next)}`}>{t.createAccount}</Link>
        </p>
        <p>
          <Link to="/start">{t.guestLink}</Link>
          <br />
          <span className="text-muted">{t.guestHelp}</span>
        </p>
      </div>
      </div>
      <AuthAside />
      </div>
    </>
  )
}
