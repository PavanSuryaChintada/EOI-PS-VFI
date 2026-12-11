/** The Welcome Newbie logomark (owner brand kit, public/images/brand): a doorway with a rising sun. Decorative next to the name. */
export function BrandMark({ size = 52 }: { size?: number }) {
  return (
    <svg className="brand__mark" viewBox="64 80 384 384" width={size} height={size} aria-hidden focusable="false">
      <path className="brand__arch" d="M112 432 V240 A144 144 0 0 1 400 240 V432 Z" />
      <path className="brand__door" d="M176 432 V264 A80 80 0 0 1 336 264 V432 Z" />
      <circle className="brand__sun" cx="256" cy="140" r="22" />
      <rect className="brand__arch" x="80" y="432" width="352" height="14" rx="7" />
    </svg>
  )
}
