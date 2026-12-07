import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import { Dropdown, Modal, useToast } from '../components/ui'
import { useLive } from '../lib/live'
import { deleteMessage, getMessages, getServices, setMessageStatus } from '../lib/api'
import { LIVE_SITE_URL } from '../lib/supabase'
import { avatarColors, cls, fmtDateTime, initials, timeAgo } from '../lib/util'
import '../styles/messages.css'

const TABS = [
  ['all', 'All'],
  ['unread', 'Unread'],
  ['read', 'Read'],
  ['archived', 'Archived'],
]

const subjectOf = (m) => (m.services?.name ? `${m.services.name} inquiry` : 'General inquiry')

export default function Messages() {
  const toast = useToast()
  const messages = useLive(getMessages, ['contact_messages', 'services'])
  const services = useLive(getServices, ['services'])
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [service, setService] = useState('')
  const [sort, setSort] = useState('newest')
  const [confirmDel, setConfirmDel] = useState(null)
  const autoRead = useRef(new Set())

  const all = messages.data ?? []
  const counts = { all: all.length, unread: 0, read: 0, archived: 0 }
  all.forEach((m) => (counts[m.status] += 1))

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return all
      .filter(
        (m) =>
          (tab === 'all' || m.status === tab) &&
          (!service || m.service_id === service) &&
          (!term || `${m.name} ${m.email} ${m.message} ${m.services?.name ?? ''}`.toLowerCase().includes(term)),
      )
      .sort((a, b) => (sort === 'newest' ? 1 : -1) * (new Date(b.created_at) - new Date(a.created_at)))
  }, [all, tab, q, service, sort])

  const selectedId = params.get('id')
  const selected = all.find((m) => m.id === selectedId) ?? null
  const colorOf = (m) => avatarColors[Math.max(0, all.indexOf(m)) % avatarColors.length]

  useEffect(() => {
    if (!selectedId && list[0] && window.matchMedia('(min-width: 900px)').matches) setParams({ id: list[0].id }, { replace: true })
  }, [selectedId, list, setParams])

  useEffect(() => {
    if (selected?.status === 'unread' && !autoRead.current.has(selected.id)) {
      autoRead.current.add(selected.id)
      setMessageStatus(selected, 'read').then(messages.reload).catch(() => {})
    }
  }, [selected, messages.reload])

  const setStatus = async (m, status) => {
    autoRead.current.add(m.id)
    try {
      await setMessageStatus(m, status)
      messages.reload()
      if (status === 'archived') toast('Message archived')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const unread = counts.unread

  return (
    <Page title="Messages" crumb="Messages / List + detail">
      <div className="page-head">
        <div>
          <p className="page-head__count">{unread} unread</p>
          <p className="page-head__sub">Read, assign, and respond to portfolio enquiries.</p>
        </div>
        <a className="btn btn--olive btn--inter" href={`${LIVE_SITE_URL}/contact`} target="_blank" rel="noreferrer">
          <Icon name="external" size={15} style={{ color: '#fff' }} />
          Contact form
        </a>
      </div>

      <div className="msg-tabs" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>
            {l} <span>{counts[k]}</span>
          </button>
        ))}
      </div>

      {messages.error && <p className="err-line">{messages.error.message}</p>}

      <div className={cls('msg-panel', selected && 'has-selection')}>
        <div className="msg-list">
          <div className="msg-list__filters">
            <label className="msg-search">
              <Icon name="search" size={16} />
              <input type="search" placeholder="Search messages…" aria-label="Search messages" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <div className="msg-list__row">
              <Dropdown label="Service" value={service} onChange={setService} style={{ flex: 1 }}>
                <option value="">All services</option>
                {(services.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Dropdown>
              <Dropdown label="Sort" value={sort} onChange={setSort} style={{ width: 90 }}>
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </Dropdown>
            </div>
          </div>
          <div className="msg-items">
            {messages.loading && !messages.data && <p className="loading-line">Loading…</p>}
            {messages.data && list.length === 0 && <p className="empty">No messages here.</p>}
            {list.map((m) => (
              <button
                type="button"
                key={m.id}
                className={cls('msg-item', m.status === 'unread' && 'is-unread', m.id === selectedId && 'is-current')}
                onClick={() => setParams({ id: m.id })}
              >
                <span className="msg-av" style={{ background: colorOf(m) }}>{initials(m.name)}</span>
                <span className="msg-item__body">
                  <span className="msg-item__top">
                    <b>{m.name}</b>
                    <time>{timeAgo(m.created_at, { short: true })}</time>
                  </span>
                  <span className="msg-item__subj">{subjectOf(m)}</span>
                  <span className="msg-item__snip">{m.message}</span>
                  <span className="msg-item__foot">
                    {m.services?.name && <span className="msg-tag">{m.services.name}</span>}
                    {m.status === 'unread' && <i className="msg-dot" aria-label="Unread" />}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="msg-detail">
          {selected ? (
            <>
              <button type="button" className="ed-back msg-back" onClick={() => setParams({})}>
                <Icon name="back" size={14} /> All messages
              </button>
              <div className="msg-from">
                <span className="msg-av msg-av--lg" style={{ background: colorOf(selected) }}>{initials(selected.name)}</span>
                <div className="msg-from__who">
                  <p className="eyebrow">From</p>
                  <h2>{selected.name}</h2>
                  <a href={`mailto:${selected.email}`}>{selected.email}</a>
                </div>
                <span className={`pill pill--${selected.status} msg-status-pill`}>{selected.status[0].toUpperCase() + selected.status.slice(1)}</span>
              </div>
              <div className="msg-info">
                <div>
                  <small>Service of interest</small>
                  <b>{selected.services?.name ?? 'Not specified'}</b>
                </div>
                <div>
                  <small>Received</small>
                  <b>{fmtDateTime(selected.created_at)}</b>
                </div>
              </div>
              <blockquote className="msg-body">
                <p>{selected.message}</p>
                <footer>— {selected.name.split(' ')[0]}</footer>
              </blockquote>
              <div className="msg-statusbar">
                <p className="eyebrow">Message status</p>
                <div className="seg" role="radiogroup" aria-label="Message status">
                  {['unread', 'read', 'archived'].map((s) => (
                    <button key={s} type="button" role="radio" aria-checked={selected.status === s} className={selected.status === s ? 'is-on' : ''} onClick={() => setStatus(selected, s)}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="msg-actions">
                <a className="btn btn--olive msg-btn" href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${subjectOf(selected)}`)}`}>
                  <Icon name="external" size={16} style={{ color: '#fff' }} />
                  Reply via email
                </a>
                <button type="button" className="btn btn--outline msg-btn" disabled={selected.status === 'archived'} onClick={() => setStatus(selected, 'archived')}>
                  Archive
                </button>
                <button type="button" className="msg-delete" onClick={() => setConfirmDel(selected)}>
                  <Icon name="trash-red" size={16} />
                  Delete
                </button>
              </div>
            </>
          ) : (
            <p className="empty">Select a message to read it.</p>
          )}
        </div>
      </div>

      {confirmDel && (
        <Modal small onClose={() => setConfirmDel(null)} labelledBy="del-msg-title">
          <div className="modal__icon">
            <Icon name="trash-red" size={22} />
          </div>
          <h2 className="modal__title" id="del-msg-title" style={{ marginTop: 18 }}>
            Delete this message permanently?
          </h2>
          <p className="modal__text" style={{ marginTop: 8 }}>
            This action cannot be undone.
          </p>
          <div className="modal__actions">
            <button type="button" className="btn btn--outline" onClick={() => setConfirmDel(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--danger-outline"
              onClick={async () => {
                try {
                  await deleteMessage(confirmDel)
                  setConfirmDel(null)
                  setParams({})
                  messages.reload()
                  toast('Message deleted')
                } catch (e) {
                  toast(e.message, 'error')
                }
              }}
            >
              Delete message
            </button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
