// Sign-in uses email + password. Magic-link email delivery is not reliable enough for a live demo (owner decision).

export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailNotConfirmed'
  | 'userExists'
  | 'weakPassword'
  | 'rateLimit'
  | 'network'
  | 'generic'

export const MIN_PASSWORD_LENGTH = 8

/** Maps a Supabase AuthError to a message key that says what happened and what to do next. */
export function authErrorKey(error: { code?: string; status?: number; name?: string }): AuthErrorKey {
  switch (error.code) {
    case 'invalid_credentials':
      return 'invalidCredentials'
    case 'email_not_confirmed':
      return 'emailNotConfirmed'
    case 'user_already_exists':
    case 'email_exists':
      return 'userExists'
    case 'weak_password':
      return 'weakPassword'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rateLimit'
  }
  if (error.status === 429) return 'rateLimit'
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) return 'network'
  return 'generic'
}

/** null when valid. */
export function emailErrorKey(email: string): 'emailRequired' | 'emailInvalid' | null {
  const v = email.trim()
  if (!v) return 'emailRequired'
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'emailInvalid'
}

/** Only same-site paths are allowed after sign-in (no open redirects). */
export function safeNext(next: string | null, fallback = '/checklist'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  return next
}
