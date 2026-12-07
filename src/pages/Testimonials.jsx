import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import ConfirmDelete from '../components/ConfirmDelete'
import { CloseButton, Drawer, Dropdown, Field, Toggle, useToast } from '../components/ui'
import { useLive } from '../lib/live'
import { deleteTestimonial, getProjects, getTestimonials, saveTestimonial } from '../lib/api'
import { avatarColors, cls, initials } from '../lib/util'
import '../styles/manage.css'

export default function Testimonials() {
  const toast = useToast()
  const testis = useLive(getTestimonials, ['testimonials', 'projects'])
  const projects = useLive(getProjects, ['projects'])
  const [filter, setFilter] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const all = testis.data ?? []
  const list = useMemo(
    () => all.filter((t) => (filter === 'featured' ? t.is_featured : filter === 'unlinked' ? !t.project_id : true)),
    [all, filter],
  )

  const toggleFeatured = async (t) => {
    try {
      await saveTestimonial({ ...t, is_featured: !t.is_featured })
      testis.reload()
    } catch (e) {
      toast(e.message, 'error')
    }
  }

  return (
    <Page title="Testimonials" crumb="Testimonials / List">
      <div className="page-head">
        <div>
          <p className="page-head__count">
            {all.length} testimonials · {all.filter((t) => t.is_featured).length} featured
          </p>
          <p className="page-head__sub">Kind words from clients. Featured ones show first on your site.</p>
        </div>
        <button type="button" className="btn btn--red btn--inter" onClick={() => setEditing({})}>
          <Icon name="plus-cream" size={18} />
          Add testimonial
        </button>
      </div>

      <div className="msg-tabs" role="tablist">
        {[
          ['', 'All', all.length],
          ['featured', 'Featured', all.filter((t) => t.is_featured).length],
          ['unlinked', 'Not linked to a project', all.filter((t) => !t.project_id).length],
        ].map(([k, l, n]) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? 'is-on' : ''} onClick={() => setFilter(k)}>
            {l} <span>{n}</span>
          </button>
        ))}
      </div>

      {testis.error && <p className="err-line">{testis.error.message}</p>}
      {testis.loading && !testis.data && <p className="loading-line">Loading testimonials…</p>}
      {testis.data && list.length === 0 && <div className="card empty" style={{ marginTop: 15 }}>Nothing here yet.</div>}

      <div className="ts-grid">
        {list.map((t, i) => (
          <article key={t.id} className={cls('card ts-card', t.is_featured && 'is-featured')}>
            <div className="ts-card__top">
              <span className="ts-card__mark" aria-hidden="true">“</span>
              <button
                type="button"
                className={cls('pj-star', t.is_featured && 'is-on')}
                aria-pressed={t.is_featured}
                aria-label={t.is_featured ? 'Unfeature' : 'Feature'}
                onClick={() => toggleFeatured(t)}
              >
                ★
              </button>
            </div>
            <p className="ts-card__quote">{t.quote || <em className="mg-muted">No quote yet</em>}</p>
            <div className="ts-card__who">
              <span className="msg-av" style={{ background: avatarColors[i % avatarColors.length] }}>{initials(t.author_name ?? '')}</span>
              <div>
                <b>{t.author_name || 'Unnamed'}</b>
                <small>{t.author_role}</small>
              </div>
            </div>
            <div className="ts-card__foot">
              {t.projects ? (
                <Link to={`/projects/${t.projects.id}`} className="ts-proj">
                  <span>{t.projects.thumbnail_url && <img src={t.projects.thumbnail_url} alt="" loading="lazy" />}</span>
                  {t.projects.title}
                </Link>
              ) : (
                <span className="mg-muted">Not linked to a project</span>
              )}
              <div className="pj-actions" style={{ padding: 0 }}>
                <button type="button" aria-label="Edit testimonial" onClick={() => setEditing(t)}>
                  <Icon name="act-edit" w={14} h={18} />
                </button>
                <button type="button" aria-label="Delete testimonial" onClick={() => setDeleting(t)}>
                  <Icon name="act-trash" w={14} h={18} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <TestimonialDrawer
          t={editing}
          projects={projects.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => (setEditing(null), testis.reload())}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title="Delete this testimonial?"
          text={`${deleting.author_name ?? 'This'}’s quote will be removed from your site.`}
          confirmLabel="Delete testimonial"
          doneMessage="Testimonial deleted"
          onConfirm={async () => {
            await deleteTestimonial(deleting)
            testis.reload()
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </Page>
  )
}

function TestimonialDrawer({ t, projects, onClose, onSaved }) {
  const isNew = !t.id
  const toast = useToast()
  const [f, setF] = useState({
    quote: t.quote ?? '',
    author_name: t.author_name ?? '',
    author_role: t.author_role ?? '',
    project_id: t.project_id ?? '',
    is_featured: t.is_featured ?? false,
  })
  const [busy, setBusy] = useState(false)
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const submit = async (e) => {
    e?.preventDefault()
    if (!f.quote.trim()) return toast('Add the quote', 'error')
    setBusy(true)
    try {
      await saveTestimonial({ ...f, id: t.id })
      toast(isNew ? 'Testimonial added' : 'Changes saved')
      onSaved()
    } catch (err) {
      toast(err.message, 'error')
      setBusy(false)
    }
  }
  return (
    <Drawer
      onClose={onClose}
      labelledBy="ts-title"
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--red" disabled={busy} onClick={submit}>
            {busy ? 'Saving…' : isNew ? 'Add testimonial' : 'Save changes'}
          </button>
        </>
      }
    >
      <div className="drawer__head">
        <div>
          <p className="eyebrow">{isNew ? 'Testimonials / Add' : 'Testimonials / Edit'}</p>
          <h2 className="drawer__title" id="ts-title">
            {isNew ? 'New testimonial' : 'Edit testimonial'}
          </h2>
        </div>
        <CloseButton onClick={onClose} className="drawer__close" />
      </div>
      <form className="drawer__fields" onSubmit={submit}>
        <Field label="Quote" required>
          <textarea className="textarea" style={{ minHeight: 140 }} value={f.quote} autoFocus onChange={(e) => set({ quote: e.target.value })} />
        </Field>
        <Field label="Name">
          <input className="input" value={f.author_name} onChange={(e) => set({ author_name: e.target.value })} />
        </Field>
        <Field label="Role, company">
          <input className="input" placeholder="Founder, Klayzy" value={f.author_role} onChange={(e) => set({ author_role: e.target.value })} />
        </Field>
        <div className="field">
          <span className="field__label">Project</span>
          <Dropdown label="Project" value={f.project_id} onChange={(v) => set({ project_id: v })} lg style={{ width: '100%' }}>
            <option value="">Not linked</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </Dropdown>
        </div>
        <div className="pub__feat" style={{ marginTop: 0 }}>
          <div>
            <b>Featured</b>
            <small>Shown first on the home page.</small>
          </div>
          <Toggle checked={f.is_featured} onChange={(v) => set({ is_featured: v })} label="Featured" />
        </div>
        <button type="submit" hidden />
      </form>
    </Drawer>
  )
}
