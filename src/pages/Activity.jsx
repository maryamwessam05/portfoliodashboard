import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'
import { Dropdown, Pager } from '../components/ui'
import { useLive } from '../lib/live'
import { getActivityPage } from '../lib/api'
import { fmtDateTime, timeAgo } from '../lib/util'
import '../styles/overview.css'
import '../styles/manage.css'

const ACTION_BG = { updated: '#b8d8ff', created: '#d4d08f', deleted: '#eabcd7', published: '#b9b35a' }
const ENTITIES = ['project', 'category', 'message', 'tool', 'service', 'post', 'testimonial', 'settings', 'content']
const LINK = { project: (id) => `/projects/${id}`, post: (id) => `/journal/${id}` }
const SIZE = 20

export default function Activity() {
  const [page, setPage] = useState(1)
  const [entity, setEntity] = useState('')
  const [action, setAction] = useState('')
  const log = useLive(() => getActivityPage({ from: (page - 1) * SIZE, size: SIZE, entity, action }), ['activity_log'], [page, entity, action])
  const rows = log.data?.rows ?? []
  const total = log.data?.count ?? 0
  const pages = Math.max(1, Math.ceil(total / SIZE))

  const groups = []
  rows.forEach((r) => {
    const day = new Date(r.created_at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    if (groups.at(-1)?.day !== day) groups.push({ day, rows: [] })
    groups.at(-1).rows.push(r)
  })

  return (
    <Page title="Activity log" crumb="Activity / List">
      <div className="page-head">
        <div>
          <p className="page-head__count">{total} changes</p>
          <p className="page-head__sub">Everything created, updated, published or deleted from this dashboard.</p>
        </div>
        <div className="mg-filters">
          <Dropdown label="Type" value={entity} onChange={(v) => (setEntity(v), setPage(1))} style={{ width: 150 }}>
            <option value="">Everything</option>
            {ENTITIES.map((e) => (
              <option key={e} value={e}>
                {e[0].toUpperCase() + e.slice(1)}s
              </option>
            ))}
          </Dropdown>
          <Dropdown label="Action" value={action} onChange={(v) => (setAction(v), setPage(1))} style={{ width: 130 }}>
            <option value="">All actions</option>
            {Object.keys(ACTION_BG).map((a) => (
              <option key={a} value={a}>
                {a[0].toUpperCase() + a.slice(1)}
              </option>
            ))}
          </Dropdown>
        </div>
      </div>

      {log.error && <p className="err-line">{log.error.message}</p>}
      {log.loading && !log.data && <p className="loading-line">Loading activity…</p>}

      <div className="card al-card">
        {log.data && rows.length === 0 && <p className="empty">No activity yet. Changes you make in the dashboard will show up here.</p>}
        {groups.map((g) => (
          <div key={g.day}>
            <p className="eyebrow al-day">{g.day}</p>
            {g.rows.map((a) => {
              const to = a.action !== 'deleted' && a.entity_id && LINK[a.entity_type]?.(a.entity_id)
              return (
                <div className="ov-act al-row" key={a.id}>
                  <span className="avatar ov-act__av">M</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="ov-act__line" style={{ maxWidth: 'none' }}>
                      <b>Maryam</b> {a.action} {to ? <Link to={to}><b>{a.summary}</b></Link> : <b>{a.summary}</b>}
                    </p>
                    <div className="ov-act__meta">
                      <span className="ov-tag">{a.entity_type}</span>
                      <span className="ov-tag" style={{ background: ACTION_BG[a.action] }}>
                        {a.action}
                      </span>
                      <time title={fmtDateTime(a.created_at)}>{timeAgo(a.created_at)}</time>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <Pager page={page} pages={pages} total={total} from={total ? (page - 1) * SIZE + 1 : 0} to={Math.min(page * SIZE, total)} onPage={setPage} />
    </Page>
  )
}
