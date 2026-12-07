const files = import.meta.glob('../assets/icons/*.svg', { eager: true, query: '?url', import: 'default' })
const ICONS = Object.fromEntries(Object.entries(files).map(([p, url]) => [p.split('/').pop().replace('.svg', ''), url]))

export default function Icon({ name, size = 18, w, h, className = '', style, title }) {
  const src = ICONS[name]
  if (!src) return null
  return (
    <span
      className={`icon ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ width: w ?? size, height: h ?? size, '--src': `url("${src}")`, ...style }}
    />
  )
}
