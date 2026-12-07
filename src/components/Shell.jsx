import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import logo from '../assets/logo.svg'
import { supabase, LIVE_SITE_URL } from '../lib/supabase'
import { useLive } from '../lib/live'
import { getCategories, getMessages, getProjects } from '../lib/api'

const MAIN = [
  { to: '/', label: 'Overview', icon: 'nav-overview', badge: 'blue', end: true },
  { to: '/projects', label: 'Projects', icon: 'nav-projects', badge: 'pink' },
  { to: '/categories', label: 'Categories', icon: 'nav-categories', badge: 'yellow' },
  { to: '/messages', label: 'Messages', icon: 'nav-messages', badge: 'red', count: true },
]

const MANAGE = [
  { to: '/tools', label: 'Tools', icon: 'nav-tools' },
  { to: '/services', label: 'Services', icon: 'nav-services' },
  { to: '/journal', label: 'Journal posts', icon: 'nav-journal' },
  { to: '/testimonials', label: 'Testimonials', icon: 'nav-testimonials' },
  { to: '/settings', label: 'Site settings', icon: 'nav-settings' },
  { to: '/activity', label: 'Activity log', icon: 'nav-activity' },
]

const ShellCtx = createContext({ unread: 0, user: null, openNav: () => {} })
export const useShell = () => useContext(ShellCtx)

export default function Shell({ user }) {
  const [navOpen, setNavOpen] = useState(false)
  const location = useLocation()
  const { data: messages } = useLive(getMessages, ['contact_messages'])
  const unread = (messages ?? []).filter((m) => m.status === 'unread').length

  useEffect(() => setNavOpen(false), [location.pathname])

  const ctx = useMemo(() => ({ unread, user, openNav: () => setNavOpen(true) }), [unread, user])

  return (
    <ShellCtx.Provider value={ctx}>
      <div className={`shell${navOpen ? ' nav-open' : ''}`}>
        <aside className="sidebar" aria-label="Dashboard navigation">
          <Link to="/" className="sidebar__logo" aria-label="Maryam dashboard home">
            <img src={logo} alt="" width="260" height="102" />
          </Link>
          <nav className="sidebar__nav">
            <div className="sidebar__label">Workspace</div>
            {MAIN.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`}>
                <span className={`nav-item__badge nav-item__badge--${item.badge}`}>
                  <Icon name={item.icon} w={16} h={18} />
                </span>
                {item.label}
                {item.count && unread > 0 && <span className="nav-item__count">{unread}</span>}
              </NavLink>
            ))}
            <div className="sidebar__rule" />
            <div className="sidebar__label sidebar__label--manage">Manage</div>
            {MANAGE.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item nav-item--sub${isActive ? ' is-active' : ''}`}>
                <span className="nav-item__badge">
                  <Icon name={item.icon} w={16} h={18} />
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar__user">
            <div className="sidebar__user-row">
              <span className="avatar avatar--38">M</span>
              <div className="sidebar__who">
                <div className="sidebar__name">Maryam</div>
                <div className="sidebar__email">{user?.email}</div>
              </div>
              <button type="button" className="sidebar__logout" aria-label="Log out" onClick={() => supabase.auth.signOut()}>
                <Icon name="logout" size={18} />
              </button>
            </div>
          </div>
        </aside>
        <div className="sidebar-scrim" onClick={() => setNavOpen(false)} />
        <div className="main">
          <Outlet />
        </div>
      </div>
    </ShellCtx.Provider>
  )
}

export function Page({ title, crumb, children }) {
  useEffect(() => {
    document.title = `${title} · Maryam dashboard`
  }, [title])
  return (
    <>
      <Topbar title={title} crumb={crumb} />
      <main className="content">{children}</main>
    </>
  )
}

function Topbar({ title, crumb }) {
  const { unread, openNav } = useShell()
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={openNav}>
          <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>☰</span>
        </button>
        <div>
          {crumb && <p className="crumb">{crumb}</p>}
          <h1 className="topbar__title">{title}</h1>
        </div>
      </div>
      <div className="topbar__right">
        <GlobalSearch />
        <a className="btn btn--outline topbar__live" href={LIVE_SITE_URL} target="_blank" rel="noreferrer" style={{ minHeight: 40, padding: '0 15px' }}>
          <span className="topbar__live-label">View live site</span>
          <Icon name="external" size={15} />
        </a>
        <Link to="/messages" className="icon-btn" aria-label={unread ? `${unread} unread messages` : 'Messages'}>
          <Icon name="bell" size={18} />
          {unread > 0 && <span className="icon-btn__dot" />}
        </Link>
      </div>
    </header>
  )
}

function GlobalSearch() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(null)
  const nav = useNavigate()
  const box = useRef()

  useEffect(() => {
    if (!open || index) return
    Promise.all([getProjects(), getCategories(), getMessages()])
      .then(([p, c, m]) => setIndex({ p, c, m }))
      .catch(() => {})
  }, [open, index])

  useEffect(() => {
    const off = (e) => !box.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', off)
    return () => document.removeEventListener('mousedown', off)
  }, [])

  const term = q.trim().toLowerCase()
  const results = !term || !index
    ? []
    : [
        ...index.p.filter((p) => p.title.toLowerCase().includes(term)).slice(0, 5).map((p) => ({ k: `p${p.id}`, to: `/projects/${p.id}`, t: p.title, s: 'Project' })),
        ...index.c.filter((c) => c.name.toLowerCase().includes(term)).slice(0, 3).map((c) => ({ k: `c${c.id}`, to: `/categories?edit=${c.id}`, t: c.name, s: 'Category' })),
        ...index.m
          .filter((m) => `${m.name} ${m.email} ${m.message}`.toLowerCase().includes(term))
          .slice(0, 4)
          .map((m) => ({ k: `m${m.id}`, to: `/messages?id=${m.id}`, t: m.name, s: 'Message' })),
      ]

  const go = (to) => {
    setOpen(false)
    setQ('')
    nav(to)
  }

  return (
    <div className="topbar__search" ref={box}>
      <Icon name="search" w={12.6} h={17} />
      <input
        type="search"
        placeholder="Search anything…"
        aria-label="Search anything"
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onKeyDown={(e) => e.key === 'Enter' && results[0] && go(results[0].to)}
      />
      {open && term && (
        <div className="search-results" role="listbox">
          {!index && <p>Searching…</p>}
          {index && !results.length && <p>No matches for “{q}”.</p>}
          {results.map((r) => (
            <a key={r.k} href={r.to} onClick={(e) => (e.preventDefault(), go(r.to))}>
              <small>{r.s}</small>
              {r.t}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
