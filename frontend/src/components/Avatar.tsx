const COLORS = ['#b8f53d', '#8f7bff', '#3dd6f5', '#ff7ac6', '#ffc53d', '#ff6b57']

function colorFor(id: string): string {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return COLORS[h % COLORS.length]!
}

interface Props {
  id: string
  name: string
  avatar: string | null
  size?: number
  className?: string
}

export default function Avatar({ id, name, avatar, size = 36, className = '' }: Props) {
  const style = { width: size, height: size }
  if (avatar) {
    return (
      <img
        src={avatar}
        alt=""
        referrerPolicy="no-referrer"
        style={style}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    )
  }
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return (
    <span
      aria-hidden
      style={{ ...style, background: colorFor(id), fontSize: size * 0.38 }}
      className={`font-display text-ink inline-flex shrink-0 items-center justify-center rounded-full font-bold ${className}`}
    >
      {initials}
    </span>
  )
}
