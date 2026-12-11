import type { Enums } from '../shared/db.types'

export type Choices = {
  situation: Enums<'situation_kind'>
  stage: Enums<'arrival_stage'>
  municipalityId: string
}

type MaybeChoices = {
  situation: Enums<'situation_kind'> | null
  stage: Enums<'arrival_stage'> | null
  municipalityId: string | null
}

const complete = (c: MaybeChoices | null): c is Choices => Boolean(c?.situation && c.stage && c.municipalityId)

/** The choices the checklist is built from: a complete profile wins, then complete guest answers, else null. */
export function activeChoices(
  profile: { situation: Enums<'situation_kind'> | null; stage: Enums<'arrival_stage'> | null; municipality_id: string | null } | null,
  guest: MaybeChoices,
): Choices | null {
  const fromProfile = profile && { situation: profile.situation, stage: profile.stage, municipalityId: profile.municipality_id }
  if (complete(fromProfile)) return fromProfile
  return complete(guest) ? { situation: guest.situation, stage: guest.stage, municipalityId: guest.municipalityId } : null
}

export type AreaGroup<T> = { areaId: string; tasks: T[] }

/** Groups tasks by area in the given area order (unknown areas last), keeping task order inside each group. */
export function groupTasksByArea<T extends { area_id: string }>(tasks: readonly T[], areaOrder: readonly string[]): AreaGroup<T>[] {
  const rank = (id: string) => {
    const i = areaOrder.indexOf(id)
    return i < 0 ? areaOrder.length : i
  }
  const groups = new Map<string, T[]>()
  for (const t of tasks) groups.set(t.area_id, [...(groups.get(t.area_id) ?? []), t])
  return [...groups].map(([areaId, list]) => ({ areaId, tasks: list })).sort((a, b) => rank(a.areaId) - rank(b.areaId))
}

/** How many of the tasks are done. */
export function progress(tasks: readonly { id: string }[], done: ReadonlySet<string>): { done: number; total: number } {
  return { done: tasks.filter((t) => done.has(t.id)).length, total: tasks.length }
}

/** The first group with a task left to do, or null when everything is done. */
export function firstUnfinishedAreaId(groups: readonly AreaGroup<{ id: string }>[], done: ReadonlySet<string>): string | null {
  return groups.find((g) => g.tasks.some((t) => !done.has(t.id)))?.areaId ?? null
}

/** "Family with children · Västerås · Recently arrived": the known parts, in that order. */
export function choicesLabel(parts: readonly (string | null | undefined)[]): string {
  return parts.filter(Boolean).join(' · ')
}
