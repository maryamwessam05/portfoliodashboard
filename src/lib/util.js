const PALETTE = {
  pink: { bg: '#f6dfe7', dot: '#eabcd7', bar: '#eabcd7', card: '#eec9db' },
  blue: { bg: '#e1ebf7', dot: '#b8d8ff', bar: '#b8d8ff', card: '#d6e6fa' },
  yellow: { bg: '#fff2d2', dot: '#ffe9a6', bar: '#ffe9a6', card: '#fff0c4' },
  olive: { bg: '#ede8c8', dot: '#d4d08f', bar: '#a09637', card: '#e4dfb4' },
  cocoa: { bg: '#f2e5d9', dot: '#2e180c', bar: '#2e180c', card: '#eadbce' },
  red: { bg: '#fde0dc', dot: '#f81500', bar: '#f81500', card: '#fbd2cc' },
  rose: { bg: '#fbe3e6', dot: '#f4a9b2', bar: '#f4a9b2', card: '#f8d3d8' },
}

const BY_SLUG = {
  branding: 'pink',
  'graphic-design': 'pink',
  'game-ux-ui': 'pink',
  'game-ui-ux-design': 'pink',
  'ux-ui-design': 'blue',
  'coding-development': 'blue',
  'motion-graphics': 'yellow',
  'interactive-3d-design': 'yellow',
  'contextual-research': 'olive',
  'xr-interaction-design': 'olive',
}

const BAR_ORDER = ['pink', 'blue', 'yellow', 'olive', 'red', 'cocoa', 'rose']

export function catColors(slug, index = 0) {
  return PALETTE[BY_SLUG[slug] ?? BAR_ORDER[index % BAR_ORDER.length]]
}

export const barColor = (i) => PALETTE[BAR_ORDER[i % BAR_ORDER.length]].bar

export const avatarColors = ['#eabcd7', '#b8d8ff', '#ffe9a6', '#d4d08f', '#f4a9b2']

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function slugify(s = '') {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function timeAgo(iso, { short = false } = {}) {
  if (!iso) return ''
  const d = new Date(iso)
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return short ? `${m} min` : `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return short ? `${h} hr` : `${h} hr ago`
  const days = Math.floor(h / 24)
  if (days === 1) return 'Yesterday'
  if (days < 7) return short ? `${days} days` : `${days} days ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : ''

export const fmtDateTime = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return `${date} · ${time}`
}

export const isVideo = (url = '') => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url)

export function greeting(date = new Date()) {
  const h = date.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export const cls = (...xs) => xs.filter(Boolean).join(' ')
