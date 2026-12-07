import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import { Toggle, useToast } from '../components/ui'
import { useLive } from '../lib/live'
import { getActivity, getCategories, getCounts, getMessages, getProjects, getSettings, updateSettings } from '../lib/api'
import { avatarColors, barColor, greeting, initials, timeAgo } from '../lib/util'
import '../styles/overview.css'

const ACTION_BG = { updated: '#b8d8ff', created: '#d4d08f', deleted: '#eabcd7', published: '#b9b35a' }

export default function Overview() {
  const toast = useToast()
  const projects = useLive(getProjects, ['projects', 'project_categories', 'project_tools'])
  const categories = useLive(getCategories, ['categories', 'project_categories'])
  const messages = useLive(getMessages, ['contact_messages'])
  const activity = useLive(() => getActivity(12), ['activity_log'])
  const settings = useLive(getSettings, ['site_settings'])
  const counts = useLive(getCounts, ['testimonials', 'posts'])

  const ps = projects.data ?? []
  const now = new Date()
  const thisMonth = ps.filter((p) => {
    const d = new Date(p.created_at)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
  const published = ps.filter((p) => p.status === 'published').length
  const drafts = ps.filter((p) => p.status === 'draft').length
  const archived = ps.filter((p) => p.status === 'archived').length
  const cats = categories.data ?? []
  const templates = new Set(cats.map((c) => c.template_key).filter(Boolean)).size
  const unread = (messages.data ?? []).filter((m) => m.status === 'unread').length
  const maxCount = Math.max(1, ...cats.map((c) => c.count))

  const lastTouched = new Map()
  for (const a of activity.data ?? []) if (a.entity_type === 'project' && !lastTouched.has(a.summary)) lastTouched.set(a.summary, a.created_at)
  const recent = [...ps]
    .sort((a, b) => new Date(lastTouched.get(b.title) ?? b.created_at) - new Date(lastTouched.get(a.title) ?? a.created_at))
    .slice(0, 4)

  const s = settings.data
  const toggleAvailability = async (v) => {
    try {
      await updateSettings(s.id, { available_for_freelance: v })
      settings.reload()
      toast(v ? 'You’re shown as available' : 'You’re shown as unavailable')
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const dateLine = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <Page title="Overview">
      <div className="ov-head">
        <div>
          <p className="ov-hello">{greeting(now)}, Maryam</p>
          <p className="ov-date">{dateLine} · Here’s what’s happening in your studio.</p>
        </div>
        <div className="ov-head__actions">
          <Link to="/categories?new=1" className="btn btn--olive btn--inter">
            <Icon name="plus-white" size={18} />
            New category
          </Link>
          <Link to="/projects/new" className="btn btn--red btn--inter">
            <Icon name="plus-cream" size={18} />
            New project
          </Link>
        </div>
      </div>

      <section className="ov-stats" aria-label="Summary">
        <Stat icon="stat-projects" tone="pink" label="Total projects" value={ps.length}>
          <span className="ov-stat__up">↑ {thisMonth} this month</span>
        </Stat>
        <Stat
          icon="stat-published"
          tone="red"
          label="Published vs draft"
          value={
            <>
              {published} <span className="ov-stat__slash">/ {drafts}</span>
            </>
          }
        >
          <span className="ov-stat__note">{archived} archived</span>
        </Stat>
        <Stat icon="stat-categories" tone="olive" label="Categories" value={cats.length}>
          <span className="ov-stat__note">Across {templates} templates</span>
        </Stat>
        <Stat icon="stat-messages" tone="yellow" label="Unread messages" value={unread} highlight>
          <Link to="/messages" className="ov-stat__link">Open inbox →</Link>
        </Stat>
      </section>

      <div className="ov-grid">
        <div className="ov-left">
          <article className="card">
            <div className="card__head">
              <h2 className="h2" style={{ marginTop: 4 }}>Projects per category</h2>
              <Link to="/categories" className="link-red link-red--mono">Manage categories →</Link>
            </div>
            <div className="ov-bars">
              {cats.map((c, i) => (
                <div className="ov-bar" key={c.id}>
                  <span className="ov-bar__name">{c.name}</span>
                  <span className="ov-bar__track">
                    <span className="ov-bar__fill" style={{ width: `${(c.count / (maxCount * 1.24)) * 100}%`, background: barColor(i) }} />
                  </span>
                  <span className="ov-bar__n">{c.count}</span>
                </div>
              ))}
            </div>
          </article>

          <div className="ov-pair">
            <article className="card">
              <div className="card__head">
                <div>
                  <p className="eyebrow">Inbox</p>
                  <h2 className="h2">Latest messages</h2>
                </div>
                <Link to="/messages" className="link-red">View all →</Link>
              </div>
              <div className="ov-list">
                {(messages.data ?? []).slice(0, 3).map((m, i) => (
                  <Link to={`/messages?id=${m.id}`} className="ov-msg" key={m.id}>
                    <span className="ov-msg__av" style={{ background: avatarColors[i % avatarColors.length] }}>{initials(m.name)}</span>
                    <span className="ov-msg__body">
                      <b>{m.name}</b>
                      <span>{m.services?.name ? `${m.services.name} inquiry` : m.message}</span>
                    </span>
                    <span className="ov-msg__meta">
                      <span className={`pill pill--${m.status}`}>{m.status[0].toUpperCase() + m.status.slice(1)}</span>
                      <time>{timeAgo(m.created_at, { short: true })}</time>
                    </span>
                  </Link>
                ))}
                {messages.data?.length === 0 && <p className="ov-none">No messages yet.</p>}
              </div>
            </article>

            <article className="card">
              <div className="card__head">
                <div>
                  <p className="eyebrow">Portfolio</p>
                  <h2 className="h2">Recently edited</h2>
                </div>
                <Link to="/projects" className="link-red">View all →</Link>
              </div>
              <div className="ov-list">
                {recent.map((p) => (
                  <Link to={`/projects/${p.id}`} className="ov-proj" key={p.id}>
                    <span className="ov-proj__art">{p.thumbnail_url && <img src={p.thumbnail_url} alt="" loading="lazy" />}</span>
                    <span className="ov-proj__body">
                      <b>{p.title}</b>
                      <span>
                        {[p.category?.name, p.basics.year].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <span className={`pill pill--${p.status === 'published' ? 'published' : p.status === 'draft' ? 'draft' : 'archived'}`}>
                      {p.status[0].toUpperCase() + p.status.slice(1)}
                    </span>
                  </Link>
                ))}
              </div>
            </article>
          </div>
        </div>

        <article className="card ov-activity">
          <div className="card__head">
            <div>
              <p className="eyebrow">Activity log</p>
              <h2 className="h2">Recent activity</h2>
            </div>
            <Link to="/activity" className="icon-btn" style={{ borderColor: 'rgba(46,24,12,0.2)' }} aria-label="Open activity log">
              <Icon name="dots" size={18} />
            </Link>
          </div>
          <div className="ov-acts">
            {(activity.data ?? []).slice(0, 6).map((a) => (
              <div className="ov-act" key={a.id}>
                <span className="avatar ov-act__av">M</span>
                <div>
                  <p className="ov-act__line">
                    <b>Maryam</b> {a.action} <b>{a.summary}</b>
                  </p>
                  <div className="ov-act__meta">
                    <span className="ov-tag">{a.entity_type}</span>
                    <span className="ov-tag" style={{ background: ACTION_BG[a.action] }}>{a.action}</span>
                    <time>{timeAgo(a.created_at)}</time>
                  </div>
                </div>
              </div>
            ))}
            {activity.data?.length === 0 && <p className="ov-none">Changes you make in the dashboard will show up here.</p>}
          </div>
        </article>
      </div>

      <div className="ov-bottom">
        <article className="card ov-avail">
          <div className="card__head">
            <div>
              <p className="eyebrow" style={{ fontSize: 14, letterSpacing: '1.1px' }}>Site settings</p>
              <h3 className="ov-avail__title">Availability</h3>
            </div>
            {s && <Toggle checked={s.available_for_freelance} onChange={toggleAvailability} label="Available for freelance" />}
          </div>
          <p className="ov-avail__status">
            <i style={{ background: s?.available_for_freelance ? 'var(--olive)' : 'var(--red)' }} />
            {s?.available_for_freelance ? 'Available for freelance' : 'Not taking new work'}
          </p>
          <div className="ov-avail__row">
            <span>Typical reply time</span>
            <b>{s?.reply_time || '—'}</b>
          </div>
        </article>
        <article className="card ov-counts">
          <Link to="/testimonials" className="ov-count">
            <span className="ov-count__ic" style={{ background: 'var(--blue)' }}>
              <Icon name="stat-testimonials" size={23.4} />
            </span>
            <span className="ov-count__n">{counts.data?.testimonials ?? '–'}</span>
            <span className="ov-count__l">Testimonials</span>
          </Link>
          <Link to="/journal" className="ov-count">
            <span className="ov-count__ic" style={{ background: 'var(--pink)' }}>
              <Icon name="stat-journal" size={23.4} />
            </span>
            <span className="ov-count__n">{counts.data?.posts ?? '–'}</span>
            <span className="ov-count__l">Journal posts</span>
          </Link>
        </article>
      </div>
    </Page>
  )
}

function Stat({ icon, tone, label, value, children, highlight }) {
  return (
    <article className={`card ov-stat${highlight ? ' ov-stat--hl' : ''}`}>
      <span className={`ov-stat__ic ov-stat__ic--${tone}`}>
        <Icon name={icon} size={24} />
      </span>
      <div>
        <p className="eyebrow">{label}</p>
        <p className="ov-stat__value">{value}</p>
        {children}
      </div>
    </article>
  )
}
