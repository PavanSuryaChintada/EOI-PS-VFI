import { describe, expect, it } from 'vitest'
import { activeChoices, choicesLabel, firstUnfinishedAreaId, groupTasksByArea, progress } from './checklist'

const tasks = [
  { id: 'a1', area_id: 'housing' },
  { id: 'b1', area_id: 'population_registration' },
  { id: 'a2', area_id: 'housing' },
  { id: 'c1', area_id: 'unknown_area' },
]
const order = ['before_arrival', 'population_registration', 'housing']

describe('groupTasksByArea', () => {
  it('follows the area order, keeps task order and puts unknown areas last', () => {
    const groups = groupTasksByArea(tasks, order)
    expect(groups.map((g) => g.areaId)).toEqual(['population_registration', 'housing', 'unknown_area'])
    expect(groups[1]?.tasks.map((t) => t.id)).toEqual(['a1', 'a2'])
  })
})

describe('progress and firstUnfinishedAreaId', () => {
  const groups = groupTasksByArea(tasks, order)

  it('counts done tasks', () => {
    expect(progress(tasks, new Set(['a1', 'zz']))).toEqual({ done: 1, total: 4 })
  })

  it('finds the first group with work left', () => {
    expect(firstUnfinishedAreaId(groups, new Set())).toBe('population_registration')
    expect(firstUnfinishedAreaId(groups, new Set(['b1']))).toBe('housing')
    expect(firstUnfinishedAreaId(groups, new Set(['a1', 'a2', 'b1', 'c1']))).toBeNull()
  })
})

describe('activeChoices', () => {
  const guest = { situation: 'student', stage: 'pre_arrival', municipalityId: 'vasteras' } as const
  const empty = { situation: null, stage: null, municipalityId: null }

  it('prefers a complete profile', () => {
    const profile = { situation: 'family', stage: 'recently_arrived', municipality_id: 'vasteras' } as const
    expect(activeChoices(profile, guest)).toEqual({ situation: 'family', stage: 'recently_arrived', municipalityId: 'vasteras' })
  })

  it('falls back to complete guest answers, else null', () => {
    const partial = { situation: 'family', stage: null, municipality_id: null } as const
    expect(activeChoices(partial, guest)).toEqual(guest)
    expect(activeChoices(null, { ...guest, stage: null })).toBeNull()
    expect(activeChoices(null, empty)).toBeNull()
  })
})

describe('choicesLabel', () => {
  it('joins the known parts', () => {
    expect(choicesLabel(['Family with children', 'Västerås', 'Recently arrived'])).toBe('Family with children · Västerås · Recently arrived')
    expect(choicesLabel(['Student', null, undefined])).toBe('Student')
  })
})
