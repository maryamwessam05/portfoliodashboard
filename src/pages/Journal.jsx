import { useEffect, useMemo, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import ConfirmDelete from '../components/ConfirmDelete'
import { Dropdown, Field, Pager, StatusChip, usePaged, useToast } from '../components/ui'
import { useUpload } from '../components/editor/fields'
import { useLive } from '../lib/live'
import { deletePost, getPosts, savePost } from '../lib/api'
import { LIVE_SITE_URL, supabase } from '../lib/supabase'
import { cls, fmtDate, fmtDateTime, slugify } from '../lib/util'
import '../styles/categories.css'
import '../styles/editor.css'
import '../styles/manage.css'

const words = (t = '') => t.trim().split(/\s+/).filter(Boolean).length
const readMin = (t) => Math.max(1, Math.round(words(t) / 200))

export default function Journal() {
  const posts = useLive(getPosts, ['posts'])
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [deleting, setDeleting] = useState(null)
  const all = posts.data ?? []
  const list = useMemo(
    () => all.filter((p) => (!status || p.status === status) && (!q.trim() || `${p.title} ${p.excerpt ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))),
    [all, q, status],
  )
  const { slice, pager } = usePaged(list, 10)
  const published = all.filter((p) => p.status === 'published').length

  return (
    <Page title="Journal posts" crumb="Journal / List">
      <div className="page-head">
        <div>
          <p className="page-head__count">
            {all.length} posts · {published} published
          </p>
          <p className="page-head__sub">Notes and stories for the Journal page of your site.</p>
        </div>
        <Link to="/journal/new" className="btn btn--red btn--inter">
          <Icon name="plus-cream" size={18} />
          New post
        </Link>
      </div>

      <div className="mg-toolbar">
        <label className="pj-search">
          <Icon name="search-sm" w={16} h={17} />
          <input type="search" placeholder="Search posts…" aria-label="Search posts" value={q} onChange={(e) => (setQ(e.target.value), pager.onPage(1))} />
        </label>
        <Dropdown label="Status" value={status} onChange={(v) => (setStatus(v), pager.onPage(1))} style={{ width: 130 }}>
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </Dropdown>
      </div>

      {posts.error && <p className="err-line">{posts.error.message}</p>}
      {posts.loading && !posts.data && <p className="loading-line">Loading posts…</p>}
      {posts.data && list.length === 0 && <div className="card empty" style={{ marginTop: 15 }}>No posts yet.</div>}

      {list.length > 0 && (
        <div className="ct-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Post</th>
                <th>Status</th>
                <th>Published</th>
                <th>Read time</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {slice.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/journal/${p.id}`} className="pj-row-proj">
                      <span className="pj-row-art">{p.cover_url && <img src={p.cover_url} alt="" loading="lazy" />}</span>
                      <span>
                        <b>{p.title}</b>
                        <small>{p.excerpt || `/${p.slug}`}</small>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <StatusChip status={p.status} />
                  </td>
                  <td className="pj-plain">{p.status === 'published' ? fmtDate(p.published_at) : '—'}</td>
                  <td className="pj-plain">{readMin(p.body)} min</td>
                  <td>
                    <div className="pj-actions" style={{ paddingRight: 14 }}>
                      {p.status === 'published' && (
                        <a href={`${LIVE_SITE_URL}/journal/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`Open ${p.title} on the site`}>
                          <Icon name="act-open" w={14} h={18} />
                        </a>
                      )}
                      <Link to={`/journal/${p.id}`} aria-label={`Edit ${p.title}`}>
                        <Icon name="act-edit" w={14} h={18} />
                      </Link>
                      <button type="button" aria-label={`Delete ${p.title}`} onClick={() => setDeleting(p)}>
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

      {deleting && (
        <ConfirmDelete
          title="Delete this post?"
          text={`“${deleting.title}” will be removed from your journal. This can’t be undone.`}
          confirmLabel="Delete post"
          doneMessage="Post deleted"
          onConfirm={async () => {
            await deletePost(deleting)
            posts.reload()
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </Page>
  )
}

const EMPTY = { title: '', slug: '', excerpt: '', body: '', cover_url: '', status: 'draft', published_at: null }

export function PostEditor() {
  const { id } = useParams()
  const isNew = !id
  const nav = useNavigate()
  const toast = useToast()
  const [f, setF] = useState(EMPTY)
  const [orig, setOrig] = useState(null)
  const [loaded, setLoaded] = useState(isNew)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [bad, setBad] = useState({})
  const up = useUpload(`journal/${f.slug || 'drafts'}`)

  useEffect(() => {
    if (!id) return
    supabase
      .from('posts')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) return toast(error?.message ?? 'Post not found', 'error')
        const p = { ...EMPTY, ...data, excerpt: data.excerpt ?? '', body: data.body ?? '', cover_url: data.cover_url ?? '' }
        setF(p)
        setOrig(p)
        setLoaded(true)
      })
  }, [id, toast])

  const set = (p) => (setDirty(true), setF((x) => ({ ...x, ...p })))

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saving && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state === 'blocked') (window.confirm('You have unsaved changes. Leave without saving?') ? blocker.proceed() : blocker.reset())
  }, [blocker])

  const save = async (status) => {
    const b = {}
    if (!f.title.trim()) b.title = true
    if (status === 'published' && !f.body.trim()) b.body = true
    setBad(b)
    if (Object.keys(b).length) return toast(b.body ? 'Write the post before publishing' : 'Add a title first', 'error')
    setSaving(true)
    try {
      const pid = await savePost({ ...f, id, status, published_at: status === 'published' ? f.published_at : null }, orig?.status === 'published')
      setDirty(false)
      toast(status === 'published' ? 'Published to your journal' : 'Draft saved')
      if (isNew) nav(`/journal/${pid}`, { replace: true })
      else {
        const { data } = await supabase.from('posts').select('*').eq('id', pid).single()
        const p = { ...EMPTY, ...data, excerpt: data.excerpt ?? '', body: data.body ?? '', cover_url: data.cover_url ?? '' }
        setF(p)
        setOrig(p)
      }
    } catch (e) {
      toast(e.message.includes('duplicate') ? 'Another post already uses that slug' : e.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!loaded) {
    return (
      <Page title="Post editor" crumb="Journal / Edit">
        <p className="loading-line">Loading post…</p>
      </Page>
    )
  }

  return (
    <Page title="Post editor" crumb={isNew ? 'Journal / New' : 'Journal / Edit'}>
      <div className="ed">
        <div className="ed__main">
          <Link to="/journal" className="ed-back">
            <Icon name="back" size={14} />
            Back to journal
          </Link>
          <div className="ed-head">
            <div>
              <p className="eyebrow">{isNew ? 'Journal / New' : `Journal / Edit / ${f.title || 'Untitled'}`}</p>
              <h2 className="ed-head__title">{isNew ? 'Write a new post' : 'Edit post'}</h2>
            </div>
            <span className={cls('ed-saved', dirty && 'is-dirty')}>{saving ? 'Saving…' : dirty ? '● Unsaved changes' : isNew ? '' : '✓ Saved'}</span>
          </div>

          <section className="card ed-sec">
            <div className="ed-basics" style={{ paddingTop: 0 }}>
              <Field label="Title" required className={cls('ed-span', bad.title && 'is-invalid')}>
                <input className="input" value={f.title} placeholder="Post title" onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} />
              </Field>
              <Field label="Slug" className="ed-span">
                <span className="prefix-input">
                  <span>/journal/</span>
                  <input value={f.slug} aria-label="Slug" onChange={(e) => (setSlugTouched(true), set({ slug: e.target.value }))} onBlur={() => set({ slug: slugify(f.slug) })} />
                </span>
              </Field>
              <Field label="Excerpt" className="ed-span">
                <textarea className="textarea" rows={2} placeholder="One or two lines shown on the journal list" value={f.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
              </Field>
            </div>
            <div className="field" style={{ marginTop: 18 }}>
              <span className="field__label">Cover image</span>
              <div className={cls('drop', f.cover_url && 'has-media')} style={{ height: 240 }}>
                {up.el}
                {f.cover_url ? (
                  <>
                    <img src={f.cover_url} alt="" />
                    <button type="button" className="drop__replace" onClick={() => up.pick((url) => set({ cover_url: url }))}>
                      {up.busy ? 'Uploading…' : 'Replace image'}
                    </button>
                  </>
                ) : (
                  <button type="button" className="drop__empty" onClick={() => up.pick((url) => set({ cover_url: url }))}>
                    <span className="drop__ic drop__ic--pink">
                      <Icon name="upload" size={18} />
                    </span>
                    <b>{up.busy ? 'Uploading…' : 'Upload cover image'}</b>
                    <small>2400 × 1400 recommended</small>
                  </button>
                )}
              </div>
            </div>
            <Field label="Body" className={cls(bad.body && 'is-invalid')} style={{ marginTop: 18 }}>
              <textarea className="textarea mg-body" placeholder="Write your post… Leave an empty line between paragraphs." value={f.body} onChange={(e) => set({ body: e.target.value })} />
            </Field>
            <p className="mg-muted" style={{ marginTop: 8 }}>
              {words(f.body)} words · {readMin(f.body)} min read
            </p>
          </section>
        </div>

        <aside className="ed__side">
          <div className="card pub">
            <p className="eyebrow">Publishing</p>
            <h3 className="pub__title">{f.status === 'published' ? 'Live on your site' : 'Ready when you are'}</h3>
            <div className="pub__feat">
              <div>
                <b>Status</b>
                <small>{f.status === 'published' ? `Published ${fmtDate(f.published_at)}` : 'Not visible on the site yet.'}</small>
              </div>
              <StatusChip status={f.status} />
            </div>
            <div className="pub__btns">
              <button type="button" className="btn btn--red btn--block" disabled={saving} onClick={() => save('published')}>
                {f.status === 'published' ? 'Save & publish' : 'Publish post'}
              </button>
              <button type="button" className="btn btn--outline btn--block" disabled={saving} onClick={() => save('draft')}>
                {f.status === 'published' ? 'Unpublish to draft' : 'Save draft'}
              </button>
              <button type="button" className="btn btn--ghost btn--block" onClick={() => nav('/journal')}>
                Cancel
              </button>
            </div>
            {!isNew && orig?.published_at && <p className="mg-muted" style={{ marginTop: 12 }}>First published {fmtDateTime(orig.published_at)}</p>}
            {!isNew && (
              <button type="button" className="pub__delete" onClick={() => setDeleting(true)}>
                <Icon name="trash-red" size={16} />
                Delete post
              </button>
            )}
          </div>
        </aside>
      </div>
      {deleting && (
        <ConfirmDelete
          title="Delete this post?"
          text={`“${f.title}” will be removed from your journal. This can’t be undone.`}
          confirmLabel="Delete post"
          doneMessage="Post deleted"
          onConfirm={async () => {
            await deletePost({ id, title: f.title })
            setDirty(false)
            setTimeout(() => nav('/journal'), 0)
          }}
          onClose={() => setDeleting(false)}
        />
      )}
    </Page>
  )
}
