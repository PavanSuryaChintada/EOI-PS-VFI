import { useState } from 'react'
import { useStrings } from '../../shared/i18n'
import { supabase } from '../../shared/supabase'
import { Button, LinkButton } from '../../shared/ui'
import { useSession } from '../../state/session'
import type { Group } from './api'
import { strings } from './strings'

/** Join or leave a group (FR-11). Guests get a sign-in link that comes back to the group. */
export function JoinButton({ group, member, onChange, onError }: { group: Group; member: boolean; onChange: () => void; onError: (message: string) => void }) {
  const t = useStrings(strings)
  const userId = useSession((s) => s.user?.id)
  const [busy, setBusy] = useState(false)
  if (!userId)
    return (
      <LinkButton to={`/sign-in?next=${encodeURIComponent(`/groups/${group.slug}`)}`} aria-label={`${t.signInToJoin}: ${group.name}`}>
        {t.signInToJoin}
      </LinkButton>
    )

  const toggle = async () => {
    setBusy(true)
    const res = member
      ? await supabase.from('community_memberships').delete().eq('community_id', group.id).eq('user_id', userId)
      : await supabase.from('community_memberships').insert({ community_id: group.id, user_id: userId })
    setBusy(false)
    // A duplicate join means the person is already a member: just refresh.
    if (res.error && res.error.code !== '23505') onError(t.failed)
    onChange()
  }
  return (
    <Button variant={member ? 'text' : 'secondary'} disabled={busy} onClick={() => void toggle()} aria-label={`${member ? t.leave : t.join}: ${group.name}`}>
      {member ? t.leave : t.join}
    </Button>
  )
}
