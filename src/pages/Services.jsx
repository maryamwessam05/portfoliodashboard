import { useEffect, useState } from 'react'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import ConfirmDelete from '../components/ConfirmDelete'
import { CloseButton, Drawer, Field, useToast } from '../components/ui'
import { Reorder, UploadBox } from '../components/editor/fields'
import { useLive } from '../lib/live'
import { deleteService, getProjects, getServicesFull, reorderRows, saveService } from '../lib/api'
import { isVideo, slugify } from '../lib/util'
import '../styles/manage.css'

const SERVICE_CATEGORY = {
  'ux-ui': 'ux-ui-design',
  'brand-identity': 'branding',
  branding: 'graphic-design',
  'motion-graphics': 'motion-graphics',
  'coding-development': 'coding-development',
  'immersive-games': 'game-ux-ui',
  'contextual-research': 'contextual-research',
}

function fallbackImages(service, projects) {
  const cat = SERVICE_CATEGORY[service.slug]
  return projects
    .filter((p) => p.status === 'published' && p.categories.some((c) => c.slug === cat))
    .map((p) => p.thumbnail_url || p.basics?.cover_url)
    .filter(Boolean)
    .slice(0, 3)
}

const TONES = ['var(--blue)', 'var(--pink)', 'var(--yellow)', 'var(--olive-soft)', 'var(--rose)']

export default function Services() {
  const toast = useToast()
  const services = useLive(getServicesFull, ['services'])
  const projects = useLive(getProjects, ['projects', 'project_categories'])
  const [order, setOrder] = useState(null)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  useEffect(() => setOrder(null), [services.data])

  const rows = services.data ?? []
  const list = order ? order.map((id) => rows.find((s) => s.id === id)).filter(Boolean) : rows

  const move = (i, d) => {
    const ids = list.map((s) => s.id)
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    setOrder(ids)
    reorderRows('services', ids)
      .then(() => toast('Order saved'))
      .catch((e) => toast(e.message, 'error'))
  }

  return (
    <Page title="Services" crumb="Services / List">
      <div className="page-head">
        <div>
          <p className="page-head__count">{rows.length} services</p>
          <p className="page-head__sub">What you offer on the Services page, in the order it appears.</p>
        </div>
        <button type="button" className="btn btn--red btn--inter" onClick={() => setEditing({})}>
          <Icon name="plus-cream" size={18} />
          Add service
        </button>
      </div>

      {services.error && <p className="err-line">{services.error.message}</p>}
      {services.loading && !services.data && <p className="loading-line">Loading services…</p>}

      <div className="sv-list">
        {list.map((s, i) => (
          <article className="card sv-card" key={s.id}>
            <span className="sv-card__num" style={{ background: TONES[i % TONES.length] }}>
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="sv-card__main">
              <div className="sv-card__top">
                <h2 className="h2" style={{ marginTop: 0 }}>{s.name}</h2>
                <span className="ct-slug">/{s.slug}</span>
              </div>
              {s.description && <p className="sv-card__desc">{s.description}</p>}
              {(s.what_you_get ?? []).length > 0 && (
                <ul className="sv-card__gets">
                  {s.what_you_get.map((g, k) => (
                    <li key={k}>{g}</li>
                  ))}
                </ul>
              )}
            </div>
            <SvImages service={s} projects={projects.data ?? []} />
            <div className="sv-card__side">
              <Reorder onUp={i > 0 ? () => move(i, -1) : null} onDown={i < list.length - 1 ? () => move(i, 1) : null} />
              <div className="pj-actions" style={{ padding: 0 }}>
                <button type="button" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}>
                  <Icon name="act-edit" w={14} h={18} />
                </button>
                <button type="button" aria-label={`Delete ${s.name}`} onClick={() => setDeleting(s)}>
                  <Icon name="act-trash" w={14} h={18} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <ServiceDrawer
          service={editing}
          nextOrder={Math.max(0, ...rows.map((s) => s.sort_order ?? 0)) + 1}
          onClose={() => setEditing(null)}
          onSaved={() => (setEditing(null), services.reload())}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title={`Delete ${deleting.name}?`}
          text="It will disappear from your Services page. Messages that picked this service keep their text but lose the link to it."
          typeToConfirm={deleting.name}
          confirmLabel="Delete service"
          doneMessage={`${deleting.name} deleted`}
          onConfirm={async () => {
            await deleteService(deleting)
            services.reload()
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </Page>
  )
}

function SvImages({ service, projects }) {
  const own = (service.preview_images ?? []).filter(Boolean)
  const auto = own.length ? [] : fallbackImages(service, projects)
  const imgs = own.length ? own : auto
  return (
    <div className="sv-card__imgs-wrap">
      <div className={`sv-card__imgs${auto.length ? ' is-auto' : ''}`}>
        {[0, 1, 2].map((k) => (
          <span key={k}>{imgs[k] && (isVideo(imgs[k]) ? <video src={`${imgs[k]}#t=0.5`} muted playsInline preload="metadata" /> : <img src={imgs[k]} alt="" loading="lazy" />)}</span>
        ))}
      </div>
      <p className="sv-card__imgs-note">
        {own.length ? 'Your preview images' : auto.length ? 'Auto: covers from matching projects' : 'No images yet'}
      </p>
    </div>
  )
}

function ServiceDrawer({ service, nextOrder, onClose, onSaved }) {
  const isNew = !service.id
  const toast = useToast()
  const [f, setF] = useState({
    name: service.name ?? '',
    slug: service.slug ?? '',
    description: service.description ?? '',
    what_you_get: service.what_you_get?.length ? service.what_you_get : [''],
    preview_images: service.preview_images ?? [null, null, null],
    see_all_link: service.see_all_link ?? '',
    sort_order: service.sort_order ?? nextOrder,
  })
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [busy, setBusy] = useState(false)
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const setGet = (i, v) => set({ what_you_get: f.what_you_get.map((g, j) => (j === i ? v : g)) })
  const setImg = (i, v) => set({ preview_images: [0, 1, 2].map((k) => (k === i ? v || null : f.preview_images[k] ?? null)) })

  const submit = async (e) => {
    e?.preventDefault()
    if (!f.name.trim()) return toast('Give the service a name', 'error')
    setBusy(true)
    try {
      await saveService({ ...f, id: service.id })
      toast(isNew ? 'Service added' : 'Changes saved')
      onSaved()
    } catch (err) {
      toast(err.message.includes('duplicate') ? 'That slug is already used' : err.message, 'error')
      setBusy(false)
    }
  }

  return (
    <Drawer
      onClose={onClose}
      labelledBy="svc-title"
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--red" disabled={busy} onClick={submit}>
            {busy ? 'Saving…' : isNew ? 'Add service' : 'Save changes'}
          </button>
        </>
      }
    >
      <div className="drawer__head">
        <div>
          <p className="eyebrow">{isNew ? 'Services / Add' : 'Services / Edit'}</p>
          <h2 className="drawer__title" id="svc-title">
            {isNew ? 'New service' : `Edit ${service.name}`}
          </h2>
        </div>
        <CloseButton onClick={onClose} className="drawer__close" />
      </div>
      <form className="drawer__fields" onSubmit={submit}>
        <Field label="Name" required>
          <input className="input" value={f.name} autoFocus onChange={(e) => set({ name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} />
        </Field>
        <Field label="Slug">
          <input className="input" value={f.slug} onChange={(e) => (setSlugTouched(true), set({ slug: e.target.value }))} onBlur={() => set({ slug: slugify(f.slug) })} />
        </Field>
        <Field label="Description">
          <textarea className="textarea" value={f.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <div className="field">
          <span className="field__label">What you get</span>
          <div className="mg-list-edit">
            {f.what_you_get.map((g, i) => (
              <div className="mg-list-edit__row" key={i}>
                <input className="input" value={g} placeholder={`Item ${i + 1}`} onChange={(e) => setGet(i, e.target.value)} />
                <button type="button" className="pal__x" aria-label={`Remove item ${i + 1}`} onClick={() => set({ what_you_get: f.what_you_get.filter((_, j) => j !== i) })}>
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="pal__add" onClick={() => set({ what_you_get: [...f.what_you_get, ''] })}>
              <Icon name="plus-red" size={14} />
              Add item
            </button>
          </div>
        </div>
        <div className="field">
          <span className="field__label">Preview images</span>
          <span className="mg-muted">Leave empty to show covers from your matching projects automatically.</span>
          <div className="mg-three">
            {[0, 1, 2].map((i) => (
              <UploadBox key={i} url={f.preview_images[i]} folder={`services/${f.slug || 'new'}`} onChange={(url) => setImg(i, url)} />
            ))}
          </div>
        </div>
        <Field label="“See all” link">
          <input className="input" placeholder="/works?category=branding" value={f.see_all_link} onChange={(e) => set({ see_all_link: e.target.value })} />
        </Field>
        <Field label="Display order">
          <input className="input" type="number" min="1" value={f.sort_order} onChange={(e) => set({ sort_order: e.target.value })} />
        </Field>
        <button type="submit" hidden />
      </form>
    </Drawer>
  )
}
