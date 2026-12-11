import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { fmt, useStrings } from '../shared/i18n'
import { common } from '../shared/strings'
import { Loading, PageHeader } from '../shared/ui'
import { useSession, type Role } from '../state/session'

// Route guards are UX only. The database enforces every permission (RLS + SQL functions).

function useSignInRedirect() {
  const { pathname, search } = useLocation()
  return `/sign-in?next=${encodeURIComponent(pathname + search)}`
}

/** Signed-in users only; guests go to /sign-in?next=<this page>. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { role, loading } = useSession()
  const signIn = useSignInRedirect()
  if (loading) return <Loading />
  if (role === 'guest') return <Navigate to={signIn} replace />
  return children
}

/** Only the listed roles; other signed-in users see a friendly no-access page. */
export function RequireRole({ roles, children }: { roles: Exclude<Role, 'guest'>[]; children: ReactNode }) {
  const t = useStrings(common)
  const { role, loading } = useSession()
  const signIn = useSignInRedirect()
  if (loading) return <Loading />
  if (role === 'guest') return <Navigate to={signIn} replace />
  if (roles.includes(role)) return children
  return (
    <>
      <PageHeader
        title={t.errors.noAccessTitle}
        lede={fmt(t.errors.noAccessBody, { roles: roles.map((r) => t.roles[r]).join(', ') })}
      />
      <p>
        <Link to="/">{t.errors.goHome}</Link>
      </p>
    </>
  )
}
