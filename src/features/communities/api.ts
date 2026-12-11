import type { Enums, Tables } from '../../shared/db.types'
import { supabase, unwrap } from '../../shared/supabase'

export type Group = Tables<'communities'>
export type GroupData = { groups: Group[]; joined: Set<string>; members: Map<string, number> }

/** Visible groups, which of them the caller joined, and member counts (counts never reveal who). */
export async function fetchGroups(userId: string | undefined): Promise<GroupData> {
  const [groups, counts, mine] = await Promise.all([
    supabase.from('communities').select('*').order('name'),
    supabase.rpc('community_member_counts'),
    userId ? supabase.from('community_memberships').select('community_id').eq('user_id', userId) : Promise.resolve({ data: [], error: null }),
  ])
  return {
    groups: unwrap(groups),
    members: new Map(unwrap(counts).map((c) => [c.community_id, c.members])),
    joined: new Set(unwrap(mine).map((m) => m.community_id)),
  }
}

/**
 * Groups to suggest: not joined, in the person's municipality (or anywhere), for their situation or for everyone.
 * Groups made for the person's situation come first.
 */
export function suggestGroups(
  data: Pick<GroupData, 'groups' | 'joined'>,
  situation: Enums<'situation_kind'> | null,
  municipality: string | null,
  limit = 3,
): Group[] {
  const specific = (g: Group) => (situation && g.situations.includes(situation) ? 1 : 0)
  return data.groups
    .filter((g) => !data.joined.has(g.id))
    .filter((g) => !municipality || !g.municipality_id || g.municipality_id === municipality)
    .filter((g) => g.situations.length === 0 || specific(g) === 1)
    .sort((a, b) => specific(b) - specific(a))
    .slice(0, limit)
}
