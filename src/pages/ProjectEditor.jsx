import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import { CatChip, Field, Toggle, useToast } from '../components/ui'
import DeleteProjectModal from '../components/DeleteProjectModal'
import {
  CardsField,
  FontsField,
  GroupsField,
  ImagesField,
  PaletteField,
  SectionCard,
  SelectField,
  SingleField,
  SlotsField,
  TestimonialField,
  TextAreaField,
  TextField,
  newKey,
  useUpload,
} from '../components/editor/fields'
import { getCategories, getProject, getTools, saveProject, slugTaken } from '../lib/api'
import { TEMPLATES, TEMPLATE_FIELD, sectionDone, templateName } from '../lib/templates'
import { cls, fmtDateTime, isVideo, slugify, timeAgo } from '../lib/util'
import '../styles/editor.css'

const TOOL_TONES = {
  figma: ['var(--blue)', 'var(--cocoa)'],
  illustrator: ['var(--yellow)', 'var(--cocoa)'],
  photoshop: ['var(--pink)', 'var(--cocoa)'],
  'after effects': ['var(--red)', '#fff'],
  blender: ['var(--olive)', '#fff'],
}

const EMPTY = {
  title: '',
  slug: '',
  status: 'draft',
  is_featured: false,
  thumbnail_url: '',
  basics: { tagline: '', client: '', role: '', year: String(new Date().getFullYear()), duration: '', cover_url: '', cover_type: 'image' },
}

export default function ProjectEditor() {
  const { id } = useParams()
  const isNew = !id
  const nav = useNavigate()
  const toast = useToast()

  const [cats, setCats] = useState([])
  const [tools, setTools] = useState([])
  const [loaded, setLoaded] = useState(isNew)
  const [error, setError] = useState(null)

  const [form, setForm] = useState(EMPTY)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [categoryId, setCategoryId] = useState('')
  const [toolIds, setToolIds] = useState([])
  const [tplData, setTplData] = useState({})
  const [images, setImages] = useState([])
  const [testimonial, setTestimonial] = useState(null)
  const [meta, setMeta] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState(null)
  const [showDelete, setShowDelete] = useState(false)
  const [invalid, setInvalid] = useState({})
  const catSelect = useRef()

  useEffect(() => {
    let alive = true
    Promise.all([getCategories(), getTools(), id ? getProject(id) : null])
      .then(([c, t, p]) => {
        if (!alive) return
        setCats(c)
        setTools(t)
        if (id) {
          if (!p) return setError(new Error('This project doesn’t exist any more.'))
          setForm({
            title: p.title ?? '',
            slug: p.slug ?? '',
            status: p.status,
            is_featured: p.is_featured,
            thumbnail_url: p.thumbnail_url ?? '',
            basics: { ...EMPTY.basics, ...p.basics, year: p.basics.year ?? '' },
          })
          setCategoryId(p.category?.id ?? '')
          setToolIds(p.tools.map((x) => x.id))
          const data = {}
          Object.values(TEMPLATE_FIELD).forEach((f) => (data[f] = p[f] ?? {}))
          setTplData(data)
          setImages(p.images.map((im) => ({ ...im, _k: newKey() })))
          const t0 = p.testimonial
          if (t0) {
            const [role, ...rest] = (t0.author_role ?? '').split(', ')
            setTestimonial({ id: t0.id, quote: t0.quote ?? '', author_name: t0.author_name ?? '', role: role ?? '', company: rest.join(', ') })
          } else setTestimonial({ quote: '', author_name: '', role: '', company: '' })
          setMeta({ created_at: p.created_at, status: p.status })
          setLoaded(true)
        } else {
          setTestimonial({ quote: '', author_name: '', role: '', company: '' })
        }
      })
      .catch((e) => alive && setError(e))
    return () => {
      alive = false
    }
  }, [id])

  const category = cats.find((c) => c.id === categoryId) ?? null
  const tplKey = category?.template_key ?? null
  const tplField = tplKey ? TEMPLATE_FIELD[tplKey] : null
  const sections = tplKey ? TEMPLATES[tplKey] ?? [] : []
  const data = (tplField && tplData[tplField]) || {}
  const hidden = new Set(data.hidden_sections ?? [])
  const folder = form.slug || slugify(form.title) || 'drafts'

  const touch = () => {
    setDirty(true)
    setSavedAt(null)
  }
  const set = (p) => (touch(), setForm((f) => ({ ...f, ...p })))
  const setBasics = (p) => (touch(), setForm((f) => ({ ...f, basics: { ...f.basics, ...p } })))
  const setData = (p) => {
    if (!tplField) return
    touch()
    setTplData((all) => ({ ...all, [tplField]: { ...(all[tplField] ?? {}), ...p } }))
  }
  const setShown = (sid, on) => {
    const next = new Set(hidden)
    on ? next.delete(sid) : next.add(sid)
    setData({ hidden_sections: [...next] })
  }

  const imagesFor = (keys) => images.filter((im) => keys.includes(im.section_key))
  const replaceImages = (keys, next) => {
    touch()
    setImages((all) => {
      const first = all.findIndex((im) => keys.includes(im.section_key))
      const rest = all.filter((im) => !keys.includes(im.section_key))
      const at = first < 0 ? rest.length : Math.min(first, rest.length)
      return [...rest.slice(0, at), ...next, ...rest.slice(at)]
    })
  }
  const addImage = (section_key, url, extra = {}) => {
    touch()
    setImages((all) => [...all, { _k: newKey(), section_key, url, label: '', caption: '', media_type: isVideo(url) ? 'video' : 'image', ...extra }])
  }

  const ctx = { data, images, testimonial }
  const done = sections.filter((s) => sectionDone(s, ctx))

  const save = async (status) => {
    const bad = {}
    if (!form.title.trim()) bad.title = true
    if (!form.slug.trim()) bad.slug = true
    if (!categoryId) bad.category = true
    if (status === 'published') {
      if (!form.basics.tagline?.trim()) bad.tagline = true
      if (!form.basics.cover_url) bad.cover = true
      if (!form.thumbnail_url) bad.thumb = true
    }
    setInvalid(bad)
    if (Object.keys(bad).length) {
      toast(status === 'published' ? 'Fill in the fields marked * before publishing' : 'Add a title, slug and category first', 'error')
      return
    }
    const slug = slugify(form.slug)
    setSaving(true)
    try {
      if (await slugTaken(slug, id)) {
        setInvalid({ slug: true })
        throw new Error(`Another project already uses /work/${slug}`)
      }
      const row = {
        title: form.title.trim(),
        slug,
        status,
        is_featured: form.is_featured,
        thumbnail_url: form.thumbnail_url || null,
        basics: { ...form.basics, year: form.basics.year ? String(form.basics.year) : null },
      }
      if (tplField) row[tplField] = { hidden_sections: [], ...data }
      const pid = await saveProject({
        id,
        row,
        categoryId,
        toolIds,
        images: images.filter((im) => im.url),
        testimonial,
        wasPublished: meta?.status === 'published',
      })
      setDirty(false)
      setSavedAt(new Date())
      setForm((f) => ({ ...f, slug, status }))
      setMeta((m) => ({ created_at: m?.created_at ?? new Date().toISOString(), status }))
      toast(status === 'published' ? 'Published — it’s live on your site' : 'Draft saved')
      if (isNew) nav(`/projects/${pid}`, { replace: true })
      else {
        const fresh = await getProject(pid)
        if (fresh) setImages(fresh.images.map((im) => ({ ...im, _k: newKey() })))
        if (fresh?.testimonial) setTestimonial((t) => ({ ...t, id: fresh.testimonial.id }))
      }
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saving && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state === 'blocked') {
      if (window.confirm('You have unsaved changes. Leave without saving?')) blocker.proceed()
      else blocker.reset()
    }
  }, [blocker])
  useEffect(() => {
    const h = (e) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  if (error) {
    return (
      <Page title="Project editor" crumb="Projects / Edit">
        <p className="err-line">{error.message}</p>
        <Link to="/projects" className="btn btn--outline">Back to projects</Link>
      </Page>
    )
  }
  if (!loaded) {
    return (
      <Page title="Project editor" crumb={isNew ? 'Projects / Add' : 'Projects / Edit'}>
        <p className="loading-line">Loading project…</p>
      </Page>
    )
  }

  const coverIsVideo = form.basics.cover_type === 'video'
  const crumb = isNew ? `Projects / Add${category ? ` / ${category.name}` : ''}` : `Projects / Edit / ${form.title || 'Untitled'}`

  return (
    <Page title="Project editor" crumb="Projects / Edit">
      <div className="ed">
        <div className="ed__main">
          <Link to="/projects" className="ed-back">
            <Icon name="back" size={14} />
            Back to projects
          </Link>
          <div className="ed-head">
            <div>
              <p className="eyebrow">{crumb}</p>
              <h2 className="ed-head__title">{isNew ? 'Add a new project' : 'Edit project'}</h2>
              <p className="ed-head__sub">
                {isNew ? 'Choose a category to load its fixed project template.' : `Created ${timeAgo(meta?.created_at)}`}
              </p>
            </div>
            <span className={cls('ed-saved', dirty && 'is-dirty')} aria-live="polite">
              {saving ? 'Saving…' : dirty ? '● Unsaved changes' : savedAt || !isNew ? '✓ Draft saved' : ''}
            </span>
          </div>

          <section className="card ed-sec">
            <SecHead n="01" title="Project basics" sub="Always shown for every project and never hidden." />
            <div className="ed-basics">
              <Field label="Project title" required className={cls(invalid.title && 'is-invalid')}>
                <input
                  className="input"
                  placeholder="Project title"
                  value={form.title}
                  onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
                />
              </Field>
              <Field label="Slug" className={cls(invalid.slug && 'is-invalid')}>
                <span className="prefix-input">
                  <span>/work/</span>
                  <input
                    value={form.slug}
                    aria-label="Slug"
                    onChange={(e) => (setSlugTouched(true), set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
                    onBlur={() => set({ slug: slugify(form.slug) })}
                  />
                </span>
              </Field>
              <Field label="Tagline" required className={cls('ed-span', invalid.tagline && 'is-invalid')}>
                <textarea className="textarea" rows={3} placeholder="Short project description" value={form.basics.tagline ?? ''} onChange={(e) => setBasics({ tagline: e.target.value })} />
              </Field>
              <div className="ed-span ed-quad">
                <Field label="Client">
                  <input className="input" value={form.basics.client ?? ''} onChange={(e) => setBasics({ client: e.target.value })} />
                </Field>
                <Field label="Role">
                  <input className="input" value={form.basics.role ?? ''} onChange={(e) => setBasics({ role: e.target.value })} />
                </Field>
                <Field label="Year">
                  <input className="input" inputMode="numeric" value={form.basics.year ?? ''} onChange={(e) => setBasics({ year: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
                </Field>
                <Field label="Duration">
                  <input className="input" value={form.basics.duration ?? ''} onChange={(e) => setBasics({ duration: e.target.value })} />
                </Field>
              </div>
            </div>

            <div className="ed-media">
              <MediaDrop
                label={coverIsVideo ? 'Cover video' : 'Cover image'}
                tone="pink"
                title={coverIsVideo ? 'Upload cover video' : 'Upload cover image'}
                hint="2400 × 1400 recommended"
                url={form.basics.cover_url}
                video={coverIsVideo}
                folder={folder}
                invalid={invalid.cover}
                onChange={(url) => setBasics({ cover_url: url, cover_type: isVideo(url) ? 'video' : 'image' })}
              />
              <MediaDrop
                label="Thumbnail"
                tone="blue"
                title="Upload thumbnail"
                hint="1600 × 1200 recommended"
                url={form.thumbnail_url}
                folder={folder}
                invalid={invalid.thumb}
                onChange={(url) => set({ thumbnail_url: url })}
              />
            </div>

            <div className="field ed-tools">
              <span className="field__label">Tools</span>
              <div className="tool-chips">
                {tools.map((t) => {
                  const on = toolIds.includes(t.id)
                  const [bg, fg] = TOOL_TONES[t.name.toLowerCase()] ?? ['var(--blue)', 'var(--cocoa)']
                  return (
                    <button
                      type="button"
                      key={t.id}
                      className={cls('tool-chip', on && 'is-on')}
                      aria-pressed={on}
                      onClick={() => (touch(), setToolIds((ids) => (on ? ids.filter((x) => x !== t.id) : [...ids, t.id])))}
                    >
                      <span className="tool-chip__letter" style={{ background: bg, color: fg }}>
                        {t.name[0]}
                      </span>
                      {t.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          <section className="card ed-sec">
            <SecHead n="02" title="Category & template" sub="Choosing a category loads fixed, consistent section titles." />
            <Field label="Category" required className={cls('ed-cat', invalid.category && 'is-invalid')}>
              <span className="ed-cat__select">
                {category && <CatChip category={category} />}
                {!category && <span className="ed-cat__ph">Choose a category…</span>}
                <select ref={catSelect} value={categoryId} aria-label="Category" onChange={(e) => (touch(), setCategoryId(e.target.value))}>
                  <option value="">Choose a category…</option>
                  {cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <Icon name="chevron-lg" w={10} h={6} className="ed-cat__chev" />
              </span>
            </Field>
            {category && (
              <div className="tpl-card">
                <span className="tpl-card__ic">
                  <Icon name="doc" size={18} />
                </span>
                <div className="tpl-card__body">
                  <p className="eyebrow">Connected template</p>
                  <p className="tpl-card__name">{templateName(tplKey, category.slug)}</p>
                  <p className="tpl-card__count">{sections.length} fixed sections</p>
                  <div className="tpl-card__dots">
                    {sections.map((s, i) => (
                      <span key={s.id} title={s.title}>
                        {i + 1}
                      </span>
                    ))}
                  </div>
                </div>
                <button type="button" className="link-red" onClick={() => catSelect.current?.focus()}>
                  Change
                </button>
              </div>
            )}
          </section>

          {category && (
            <section className="card ed-sec">
              <div className="ed-sec__head">
                <span className="ed-num">03</span>
                <div>
                  <h3>Case study sections</h3>
                  <p>Titles and order are fixed. Hide a section with its Show on page switch.</p>
                </div>
                <span className="ed-badge">{sections.length} sections</span>
              </div>
              <div className="cs-list">
                {sections.map((s, i) => (
                  <SectionCard key={`${tplKey}-${s.id}`} index={i + 1} title={s.title} shown={!hidden.has(s.id)} onShow={(on) => setShown(s.id, on)}>
                    {s.fields.map((f, fi) => (
                      <FieldSwitch
                        key={fi}
                        f={f}
                        data={data}
                        folder={folder}
                        setData={setData}
                        imagesFor={imagesFor}
                        replaceImages={replaceImages}
                        addImage={addImage}
                        testimonial={testimonial}
                        setTestimonial={(t) => (touch(), setTestimonial(t))}
                        setImages={(fn) => (touch(), setImages(fn))}
                      />
                    ))}
                  </SectionCard>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="ed__side">
          <div className="card pub">
            <p className="eyebrow">Publishing</p>
            <h3 className="pub__title">Ready when you are</h3>
            <div className="pub__feat">
              <div>
                <b>Featured project</b>
                <small>Show on the home page.</small>
              </div>
              <Toggle checked={form.is_featured} onChange={(v) => set({ is_featured: v })} label="Featured project" />
            </div>
            <div className="pub__req">
              <div className="pub__req-head">
                <span className="eyebrow">Required sections</span>
                <b>
                  {done.length} of {sections.length} done
                </b>
              </div>
              <div className="pub__bar">
                <span style={{ width: sections.length ? `${(done.length / sections.length) * 100}%` : 0 }} />
              </div>
              {sections.length > 0 ? (
                <ul>
                  {sections.map((s) => {
                    const ok = done.includes(s)
                    return (
                      <li key={s.id} className={ok ? 'is-done' : ''}>
                        <span>{ok ? '✓' : '○'}</span>
                        {s.title}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="pub__hint">Pick a category to see its sections.</p>
              )}
            </div>
            <div className="pub__btns">
              <button type="button" className="btn btn--red btn--block" disabled={saving} onClick={() => save('published')}>
                {isNew ? 'Publish project' : 'Save & publish'}
              </button>
              <button type="button" className="btn btn--outline btn--block" disabled={saving} onClick={() => save('draft')}>
                Save draft
              </button>
              <button type="button" className="btn btn--ghost btn--block" onClick={() => nav('/projects')}>
                Cancel
              </button>
            </div>
            <div className="pub__by">
              <span className="avatar ov-act__av">M</span>
              <div>
                <small>Created by</small>
                <b>Maryam</b>
                <small>{fmtDateTime(meta?.created_at ?? new Date().toISOString())}</small>
              </div>
            </div>
            {!isNew && (
              <button type="button" className="pub__delete" onClick={() => setShowDelete(true)}>
                <Icon name="trash-red" size={16} />
                Delete project
              </button>
            )}
          </div>
        </aside>
      </div>

      {showDelete && (
        <DeleteProjectModal
          project={{ id, title: form.title, slug: form.slug, status: form.status, thumbnail_url: form.thumbnail_url, basics: form.basics, category }}
          onClose={() => setShowDelete(false)}
          onDone={() => {
            setDirty(false)
            setShowDelete(false)
            setTimeout(() => nav('/projects'), 0)
          }}
        />
      )}
    </Page>
  )
}

function SecHead({ n, title, sub }) {
  return (
    <div className="ed-sec__head">
      <span className="ed-num">{n}</span>
      <div>
        <h3>{title}</h3>
        <p>{sub}</p>
      </div>
    </div>
  )
}

function MediaDrop({ label, tone, title, hint, url, video, folder, invalid, onChange }) {
  const up = useUpload(folder)
  const accept = video ? 'video/*,image/*' : label === 'Thumbnail' ? 'image/*' : 'image/*,video/*'
  return (
    <div className={cls('field', invalid && 'is-invalid')}>
      <span className="field__label">
        {label}
        <span className="req">*</span>
      </span>
      <div className={cls('drop', url && 'has-media')}>
        {up.el}
        {url ? (
          <>
            {video || isVideo(url) ? <video src={url} muted playsInline loop autoPlay /> : <img src={url} alt="" />}
            <button type="button" className="drop__replace" onClick={() => up.pick(onChange, accept)}>
              {up.busy ? 'Uploading…' : video || isVideo(url) ? 'Replace video' : 'Replace image'}
            </button>
          </>
        ) : (
          <button type="button" className="drop__empty" onClick={() => up.pick(onChange, accept)}>
            <span className={`drop__ic drop__ic--${tone}`}>
              <Icon name="upload" size={18} />
            </span>
            <b>{up.busy ? 'Uploading…' : title}</b>
            <small>{hint}</small>
          </button>
        )}
      </div>
    </div>
  )
}

function FieldSwitch({ f, data, folder, setData, imagesFor, replaceImages, addImage, testimonial, setTestimonial, setImages }) {
  switch (f.type) {
    case 'textarea':
      return <TextAreaField label={f.label} rows={f.rows} placeholder={f.placeholder} value={data[f.key]} onChange={(v) => setData({ [f.key]: v })} />
    case 'text':
      return <TextField label={f.label} value={data[f.key]} onChange={(v) => setData({ [f.key]: v })} />
    case 'select':
      return <SelectField label={f.label} value={data[f.key]} options={f.options} onChange={(v) => setData({ [f.key]: v })} />
    case 'images': {
      const keys = [f.section, ...(f.also ?? [])]
      return (
        <div className={cls(f.divider && 'cs-divider')}>
          <ImagesField
            items={imagesFor(keys)}
            max={Math.max(f.max, imagesFor(keys).length)}
            caption={f.caption}
            video={f.video}
            label={f.label}
            folder={folder}
            onChange={(next) => replaceImages(keys, next)}
            onAdd={(url) => addImage(f.section, url)}
          />
        </div>
      )
    }
    case 'groups': {
      const all = imagesFor([f.section])
      return (
        <GroupsField
          groups={f.groups}
          items={all}
          max={f.max}
          folder={folder}
          onChange={(g, next) =>
            setImages((imgs) => {
              const inGroup = (im) => im.section_key === f.section && (g === null ? !f.groups.includes(im.caption) : im.caption === g)
              const firstIdx = imgs.findIndex(inGroup)
              const rest = imgs.filter((im) => !inGroup(im))
              const tagged = next.map((im) => ({ ...im, caption: g }))
              const at = firstIdx < 0 ? rest.length : Math.min(firstIdx, rest.length)
              return [...rest.slice(0, at), ...tagged, ...rest.slice(at)]
            })
          }
          onAdd={(g, url) => addImage(f.section, url, { caption: g })}
        />
      )
    }
    case 'slots':
      return <SlotsField items={f.items} data={data} folder={folder} onChange={setData} />
    case 'single':
      return (
        <div className={cls(f.divider && 'cs-divider')}>
          <SingleField
            url={data[f.key]}
            label={data[f.labelKey]}
            folder={folder}
            onChange={({ url, label }) => setData({ ...(url !== undefined ? { [f.key]: url } : {}), ...(label !== undefined ? { [f.labelKey]: label } : {}) })}
          />
        </div>
      )
    case 'palette':
      return <PaletteField value={data[f.key]} max={f.max} onChange={(v) => setData({ [f.key]: v })} />
    case 'fonts':
      return <FontsField value={data[f.key]} max={f.max} onChange={(v) => setData({ [f.key]: v })} />
    case 'cards':
      return <CardsField label={f.label} count={f.count} fields={f.fields} value={data[f.key]} folder={folder} onChange={(v) => setData({ [f.key]: v })} />
    case 'testimonial':
      return <TestimonialField value={testimonial} onChange={setTestimonial} />
    default:
      return null
  }
}
