import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import { catColors, cls } from '../lib/util'

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      className="toggle"
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
    />
  )
}

export function CatChip({ category, style }) {
  if (!category) return null
  const c = catColors(category.slug, category.display_order)
  return (
    <span className="cat-chip" style={{ '--chip-bg': c.bg, '--chip-dot': c.dot, ...style }}>
      {category.name}
    </span>
  )
}

const STATUS_LABEL = { published: 'Published', draft: 'Draft', archived: 'Archived' }

export function StatusChip({ status, light }) {
  return (
    <span className={`status-chip status-chip--${status}`} style={light && status === 'published' ? { color: 'var(--cream)' } : undefined}>
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}

export function Dropdown({ value, onChange, children, label, className = '', style, lg }) {
  return (
    <label className={cls('dropdown', lg && 'dropdown--lg', className)} style={style}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </label>
  )
}

export function Field({ label, required, children, className = '', style }) {
  return (
    <label className={cls('field', className)} style={style}>
      <span className="field__label">
        {label}
        {required && <span className="req">*</span>}
      </span>
      {children}
    </label>
  )
}

export function Pager({ page, pages, total, from, to, onPage }) {
  if (!total) return null
  const start = Math.max(1, Math.min(page - 3, pages - 6))
  const nums = Array.from({ length: Math.min(7, pages) }, (_, i) => start + i)
  return (
    <div className="pager">
      <span className="pager__info">
        Showing {from}–{to} of {total}
      </span>
      <div className="pager__btns">
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ←
        </button>
        {nums.map((n) => (
          <button key={n} type="button" className={n === page ? 'is-on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>
            {n}
          </button>
        ))}
        <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          →
        </button>
      </div>
    </div>
  )
}

export function usePaged(items, size) {
  const [page, setPage] = useState(1)
  const total = items.length
  const pages = Math.max(1, Math.ceil(total / size))
  const p = Math.min(page, pages)
  const slice = items.slice((p - 1) * size, p * size)
  return {
    slice,
    pager: { page: p, pages, total, from: total ? (p - 1) * size + 1 : 0, to: Math.min(p * size, total), onPage: setPage },
    reset: () => setPage(1),
  }
}

function useEscape(onClose) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = prev
    }
  }, [onClose])
}

export function Modal({ onClose, children, small, labelledBy }) {
  useEscape(onClose)
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={cls('modal', small && 'modal--sm')} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ onClose, children, footer, labelledBy }) {
  useEscape(onClose)
  return createPortal(
    <>
      <div className="drawer-overlay" onMouseDown={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <div className="drawer__body">{children}</div>
        {footer && <div className="drawer__foot">{footer}</div>}
      </aside>
    </>,
    document.body,
  )
}

export function CloseButton({ onClick, className = 'modal__close' }) {
  return (
    <button type="button" className={className} onClick={onClick} aria-label="Close">
      <Icon name="close" size={16} />
    </button>
  )
}

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const show = useCallback((text, type = 'ok') => {
    clearTimeout(timer.current)
    setToast({ text, type })
    timer.current = setTimeout(() => setToast(null), 2800)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <div className={cls('toast', toast.type === 'error' && 'toast--error')} role="status">
          {toast.text}
        </div>
      )}
    </ToastCtx.Provider>
  )
}
