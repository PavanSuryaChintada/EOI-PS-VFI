import { useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { authErrorKey, emailErrorKey, MIN_PASSWORD_LENGTH, safeNext, type AuthErrorKey } from '../../domain/auth'
import { useStrings } from '../../shared/i18n'
import { supabase } from '../../shared/supabase'
import { Banner, Button, PageHeader, TextField } from '../../shared/ui'
import { useSession } from '../../state/session'
import { AuthAside } from './AuthAside'
import { strings } from './strings'

type FieldErrors = { email?: 'emailRequired' | 'emailInvalid'; password?: 'passwordRequired' | 'passwordShort' }

export default function SignUpPage() {
  const t = useStrings(strings)
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const navigate = useNavigate()
  const role = useSession((s) => s.role)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<AuthErrorKey | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)
  const [busy, setBusy] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  if (role !== 'guest' && !busy) return <Navigate to={next} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const found: FieldErrors = {
      email: emailErrorKey(email) ?? undefined,
      password: !password ? 'passwordRequired' : password.length < MIN_PASSWORD_LENGTH ? 'passwordShort' : undefined,
    }
    setErrors(found)
    if (found.email) return emailRef.current?.focus()
    if (found.password) return passwordRef.current?.focus()

    setBusy(true)
    setFormError(null)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // The profile trigger reads display_name from the user metadata.
      options: { data: { display_name: displayName.trim() || null } },
    })
    setBusy(false)
    if (error) return setFormError(authErrorKey(error))
    if (data.session) return navigate(next, { replace: true })
    setCheckEmail(true)
  }

  if (checkEmail) {
    return (
      <div className="stack-lg">
        <PageHeader title={t.checkEmailTitle} />
        <Banner tone="success">{t.checkEmailBody}</Banner>
        <p>
          <Link to={`/sign-in?next=${encodeURIComponent(next)}`}>{t.signInLink}</Link>
        </p>
      </div>
    )
  }

  return (
    <>
      <PageHeader title={t.signUpTitle} lede={t.signUpLede} />
      <div className="auth-layout">
      <div className="auth-card">
      {formError && (
        <Banner tone="error">
          {t.errors[formError]}
          {formError === 'userExists' && (
            <>
              {' '}
              <Link to={`/sign-in?next=${encodeURIComponent(next)}`}>{t.signInLink}</Link>
            </>
          )}
        </Banner>
      )}
      <form className="stack" onSubmit={onSubmit} noValidate>
        <TextField
          label={t.displayName}
          help={t.displayNameHelp}
          autoComplete="nickname"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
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
          help={t.passwordHelp}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password && t.errors[errors.password]}
        />
        <div className="btn-row">
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? t.working : t.signUpButton}
          </Button>
        </div>
      </form>
      <div className="stack auth-card__alt">
        <p>
          {t.haveAccount} <Link to={`/sign-in?next=${encodeURIComponent(next)}`}>{t.signInLink}</Link>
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
