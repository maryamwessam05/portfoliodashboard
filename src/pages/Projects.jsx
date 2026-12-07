import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import { CatChip, Dropdown, Pager, StatusChip, usePaged, useToast } from '../components/ui'
import DeleteProjectModal from '../components/DeleteProjectModal'
import { useLive } from '../lib/live'
import { getCategories, getProjects, setProjectFields } from '../lib/api'
import { LIVE_SITE_URL } from '../lib/supabase'
import { cls, fmtDate } from '../lib/util'
import '../styles/projects.css'

const VIEW_KEY = 'dash.projects.view'

export default function Projects() {
  const toast = useToast()
  const nav = useNavigate()
  const projects = useLive(getProjects, ['projects', 'project_categories', 'project_tools', 'categories', 'tools'])
  const categories = useLive(getCategories, ['categories'])
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) || 'grid'
    } catch {
      return 'grid'
    }
  })
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [status, setStatus] = useState('')
  const [featured, setFeatured] = useState(false)
  const [year, setYear] = useState('')
  const [sort, setSort] = useState('newest')
  const [selected, setSelected] = useState(new Set())
  const [toDelete, setToDelete] = useState(null)

  const switchView = (v) => {
    setView(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
    }
  }

  const all = projects.data ?? []
  const years = useMemo(() => [...new Set(all.map((p) => p.basics.year).filter(Boolean))].sort().reverse(), [all])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    const out = all.filter(
      (p) =>
        (!term || `${p.title} ${p.slug} ${p.basics.client ?? ''}`.toLowerCase().includes(term)) &&
        (!cat || p.categories.some((c) => c.id === cat)) &&
        (!status || p.status === status) &&
        (!featured || p.is_featured) &&
        (!year || String(p.basics.year) === year),
    )
    const by = {
      newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
      oldest: (a, b) => new Date(a.created_at) - new Date(b.created_at),
      az: (a, b) => a.title.localeCompare(b.title),
      year: (a, b) => String(b.basics.year ?? '').localeCompare(String(a.basics.year ?? '')),
    }[sort]
    return out.sort(by)
  }, [all, q, cat, status, featured, year, sort])

  const { slice, pager } = usePaged(list, view === 'grid' ? 9 : 10)

  const toggleFeatured = async (p) => {
    try {
      await setProjectFields(p, { is_featured: !p.is_featured })
      projects.reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  const toggleRow = (id) =>
    setSelected((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const allOnPage = slice.length > 0 && slice.every((p) => selected.has(p.id))

  return (
    <Page title="Projects" crumb="Projects / List">
      <div className="page-head">
        <div>
          <p className="page-head__count">{all.length} projects</p>
          <p className="page-head__sub">Manage the work that appears in your public portfolio.</p>
        </div>
        <Link to="/projects/new" className="btn btn--red">
          <Icon name="plus-cream" size={18} />
          Add project
        </Link>
      </div>

      <div className="pj-toolbar">
        <label className="pj-search">
          <Icon name="search-sm" w={16} h={17} />
          <input type="search" placeholder="Search projects…" aria-label="Search projects" value={q} onChange={(e) => (setQ(e.target.value), pager.onPage(1))} />
        </label>
        <Dropdown label="Category" value={cat} onChange={(v) => (setCat(v), pager.onPage(1))} className="pj-dd pj-dd--cat">
          <option value="">All categories</option>
          {(categories.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Dropdown>
        <Dropdown label="Status" value={status} onChange={(v) => (setStatus(v), pager.onPage(1))} className="pj-dd pj-dd--status">
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </Dropdown>
        <button type="button" className={cls('pj-feat', featured && 'is-on')} aria-pressed={featured} onClick={() => (setFeatured(!featured), pager.onPage(1))}>
          {featured ? '★' : '☆'} Featured
        </button>
        <Dropdown label="Year" value={year} onChange={(v) => (setYear(v), pager.onPage(1))} className="pj-dd pj-dd--year">
          <option value="">All years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Dropdown>
        <Dropdown label="Sort" value={sort} onChange={setSort} className="pj-dd pj-dd--sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="az">A → Z</option>
          <option value="year">By year</option>
        </Dropdown>
        <div className="pj-views" role="group" aria-label="View">
          <button type="button" className={view === 'table' ? 'is-on' : ''} aria-pressed={view === 'table'} aria-label="Table view" onClick={() => switchView('table')}>
            <Icon name="view-list-on" size={18} />
          </button>
          <button type="button" className={view === 'grid' ? 'is-on' : ''} aria-pressed={view === 'grid'} aria-label="Grid view" onClick={() => switchView('grid')}>
            <Icon name="view-grid-off" size={18} />
          </button>
        </div>
      </div>

      {projects.loading && !projects.data && <p className="loading-line">Loading projects…</p>}
      {projects.error && <p className="err-line">{projects.error.message}</p>}
      {projects.data && list.length === 0 && <div className="card empty" style={{ marginTop: 15 }}>No projects match these filters.</div>}

      {list.length > 0 && view === 'grid' && (
        <div className="pj-grid">
          {slice.map((p) => (
            <Link to={`/projects/${p.id}`} className="pj-card" key={p.id}>
              <div className="pj-card__art">{p.thumbnail_url && <img src={p.thumbnail_url} alt="" loading="lazy" />}</div>
              <div className="pj-card__body">
                <div className="pj-card__chips">
                  <CatChip category={p.category} />
                  <StatusChip status={p.status} light />
                  {p.is_featured && <span className="pj-card__star" title="Featured">★</span>}
                </div>
                <h2 className="pj-card__title">{p.title}</h2>
                <p className="pj-card__meta">{[p.basics.year, p.tools.slice(0, 2).map((t) => t.name).join(' + ')].filter(Boolean).join(' · ')}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {list.length > 0 && view === 'table' && (
        <div className="pj-table-wrap">
          <table className="pj-table">
            <thead>
              <tr>
                <th className="pj-col-check">
                  <input
                    type="checkbox"
                    aria-label="Select all on this page"
                    checked={allOnPage}
                    onChange={() =>
                      setSelected((s) => {
                        const n = new Set(s)
                        slice.forEach((p) => (allOnPage ? n.delete(p.id) : n.add(p.id)))
                        return n
                      })
                    }
                  />
                </th>
                <th>Project</th>
                <th>Category</th>
                <th>Tools</th>
                <th>Year</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Created</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {slice.map((p) => (
                <tr key={p.id} className={selected.has(p.id) ? 'is-selected' : ''} onDoubleClick={() => nav(`/projects/${p.id}`)}>
                  <td className="pj-col-check">
                    <input type="checkbox" aria-label={`Select ${p.title}`} checked={selected.has(p.id)} onChange={() => toggleRow(p.id)} />
                  </td>
                  <td>
                    <Link to={`/projects/${p.id}`} className="pj-row-proj">
                      <span className="pj-row-art">{p.thumbnail_url && <img src={p.thumbnail_url} alt="" loading="lazy" />}</span>
                      <span>
                        <b>{p.title}</b>
                        <small>/{p.slug}</small>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <CatChip category={p.category} />
                  </td>
                  <td>
                    <div className="pj-tools">
                      {p.tools.map((t) => (
                        <span className="tool-tag" key={t.id}>
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="pj-plain">{p.basics.year}</td>
                  <td>
                    <StatusChip status={p.status} />
                  </td>
                  <td>
                    <button
                      type="button"
                      className={cls('pj-star', p.is_featured && 'is-on')}
                      aria-pressed={p.is_featured}
                      aria-label={p.is_featured ? `Unfeature ${p.title}` : `Feature ${p.title}`}
                      onClick={() => toggleFeatured(p)}
                    >
                      ★
                    </button>
                  </td>
                  <td className="pj-plain">{fmtDate(p.created_at)}</td>
                  <td>
                    <div className="pj-actions">
                      <a href={`${LIVE_SITE_URL}/work/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`Open ${p.title} on the site`}>
                        <Icon name="act-open" w={14} h={18} />
                      </a>
                      <Link to={`/projects/${p.id}`} aria-label={`Edit ${p.title}`}>
                        <Icon name="act-edit" w={14} h={18} />
                      </Link>
                      <button type="button" aria-label={`Delete ${p.title}`} onClick={() => setToDelete(p)}>
                        <Icon name="act-trash" w={14} h={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pager {...pager} />

      {toDelete && (
        <DeleteProjectModal
          project={toDelete}
          onClose={() => setToDelete(null)}
          onDone={() => {
            setToDelete(null)
            projects.reload()
          }}
        />
      )}
    </Page>
  )
}
