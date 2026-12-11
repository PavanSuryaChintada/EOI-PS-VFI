import { topic, topicStyle } from '../topics'

/** The topic's icon in a coloured square chip. Decorative: pair it with the topic name. */
export function TopicIcon({ areaId, size = 24 }: { areaId: string; size?: number }) {
  const { Icon } = topic(areaId)
  return (
    <span className="topic-chip" style={topicStyle(areaId)} aria-hidden>
      <Icon size={size} />
    </span>
  )
}
