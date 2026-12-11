import { describe, expect, it } from 'vitest'
import { suggestGroups, type Group } from './api'

const group = (id: string, situations: Group['situations'], municipality_id: string | null = 'vasteras') =>
  ({ id, slug: id, name: id, description: '', kind: 'community', municipality_id, situations, hidden: false, created_at: '', updated_at: '' }) as Group

const groups = [group('general', []), group('parents', ['family', 'partner']), group('students', ['student']), group('elsewhere', [], 'uppsala')]

describe('suggestGroups', () => {
  it('puts groups for the situation first, then groups for everyone, and skips joined groups', () => {
    const ids = suggestGroups({ groups, joined: new Set() }, 'family', 'vasteras').map((g) => g.id)
    expect(ids).toEqual(['parents', 'general'])
    expect(suggestGroups({ groups, joined: new Set(['parents']) }, 'family', 'vasteras').map((g) => g.id)).toEqual(['general'])
  })

  it('without a profile suggests only groups for everyone, anywhere', () => {
    expect(suggestGroups({ groups, joined: new Set() }, null, null).map((g) => g.id)).toEqual(['general', 'elsewhere'])
  })
})
