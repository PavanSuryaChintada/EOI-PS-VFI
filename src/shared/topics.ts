import type { CSSProperties } from 'react'
import {
  Briefcase, GraduationCap, Handshake, HeartPulse, House, IdCard, Landmark, Languages, Plane, School, Users,
  type LucideIcon,
} from 'lucide-react'

/** One colour and icon per information area, used everywhere the topic appears (D-31). All ≥ 5:1 on white. */
export const TOPICS: Record<string, { color: string; Icon: LucideIcon }> = {
  before_arrival: { color: '#0369a1', Icon: Plane },
  population_registration: { color: '#1d4ed8', Icon: IdCard },
  housing: { color: '#15803d', Icon: House },
  banking: { color: '#0f766e', Icon: Landmark },
  healthcare: { color: '#b91c1c', Icon: HeartPulse },
  children_school: { color: '#c2410c', Icon: School },
  higher_education: { color: '#1e3a8a', Icon: GraduationCap },
  jobs: { color: '#92400e', Icon: Briefcase },
  language: { color: '#be185d', Icon: Languages },
  family_services: { color: '#047857', Icon: Users },
  community_embassy: { color: '#b45309', Icon: Handshake },
}

const FALLBACK = { color: 'var(--color-primary)', Icon: Landmark }

export function topic(areaId: string) {
  return TOPICS[areaId] ?? FALLBACK
}

/** Inline style that sets --topic for .tile, .topic-chip and any element styled with var(--topic). */
export function topicStyle(areaId: string): CSSProperties {
  return { ['--topic' as string]: topic(areaId).color }
}
