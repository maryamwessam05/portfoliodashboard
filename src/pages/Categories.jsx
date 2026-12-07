import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import { CatChip, CloseButton, Drawer, Field, Modal, useToast } from '../components/ui'
import { useLive } from '../lib/live'
import { deleteCategory, getCategories, getProjects, reorderCategories, saveCategory, setProjectFields } from '../lib/api'
import { TEMPLATES, TEMPLATE_NAMES, templateName } from '../lib/templates'
import { slugify } from '../lib/util'
import '../styles/categories.css'

export default function Categories() {
  const categories = useLive(getCategories, ['categories', 'project_categories'])
  const projects = useLive(getProjects, ['projects', 'project_categories'])
  const [params, setParams] = useSearchParams()
  const [order, setOrder] = useState(null)
  const [dragId, setDragId] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const toast = useToast()

  const list = useMemo(() => {
    const rows = categories.data ?? []
    if (!order) return rows
    return order.map((id) => rows.find((c) => c.id === id)).filter(Boolean)
  }, [categories.data, order])
  useEffect(() => setOrder(null), [categories.data])

  const max = Math.max(1, ...list.map((c) => c.count))
  const editId = params.get('edit')
  const editing = params.get('new') ? {} : editId ? list.find((c) => c.id === editId) : null
  const closeDrawer = () => setParams({}, { replace: true })

  const drop = async (targetId) => {
    if (!dragId || dragId === targetId) return
    const ids = list.map((c) => c.id)
    const from = ids.indexOf(dragId)
    ids.splice(from, 1)
    ids.splice(ids.indexOf(targetId) + (from <= ids.indexOf(targetId) ? 1 : 0), 0, dragId)
    setOrder(ids)
    setDragId(null)
    try {
      await reorderCategories(ids)
      toast('Order saved')
    } catch (e) {
      toast(e.message, 'error')
      setOrder(null)
    }
  }

  const move = (id, d) => {
    const ids = list.map((c) => c.id)
    const i = ids.indexOf(id)
    if (i + d < 0 || i + d >= ids.length) return
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    setOrder(ids)
    reorderCategories(ids).catch((e) => toast(e.message, 'error'))
  }

  return (
    <Page title="Categories" crumb="Categories / List">
      <div className="page-head">
        <p className="page-head__count" style={{ marginBottom: 4 }}>
          {list.length} categories
        </p>
        <button type="button" className="btn btn--red btn--inter" onClick={() => setParams({ new: '1' })}>
          <Icon name="plus-cream" size={18} />
          Add category
        </button>
      </div>

      {categories.error && <p className="err-line">{categories.error.message}</p>}
      {categories.loading && !categories.data && <p className="loading-line">Loading categories…</p>}

      {list.length > 0 && (
        <div className="ct-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th className="ct-handle-col" />
                <th>Order &amp; name</th>
                <th>Slug</th>
                <th>Description</th>
                <th>Case-study template</th>
                <th>Projects</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((c, i) => (
                <tr
                  key={c.id}
                  draggable
                  className={dragId === c.id ? 'is-dragging' : ''}
                  onDragStart={(e) => {
                    setDragId(c.id)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => drop(c.id)}
                  onDragEnd={() => setDragId(null)}
                >
                  <td className="ct-handle-col">
                    <span
                      className="ct-handle"
                      role="button"
                      tabIndex={0}
                      aria-label={`Reorder ${c.name}. Use arrow keys to move.`}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowUp') (e.preventDefault(), move(c.id, -1))
                        if (e.key === 'ArrowDown') (e.preventDefault(), move(c.id, 1))
                      }}
                    >
                      ⠿
                    </span>
                  </td>
                  <td>
                    <div className="ct-name">
                      <span className="ct-order">{String(i + 1).padStart(2, '0')}</span>
                      <CatChip category={c} />
                    </div>
                  </td>
                  <td className="ct-slug">/{c.slug}</td>
                  <td className="ct-desc">
                    <span>{c.description}</span>
                  </td>
                  <td>
                    {c.template_key && <span className="tpl-pill">{templateName(c.template_key, c.slug)}</span>}
                  </td>
                  <td>
                    <div className="ct-count">
                      <span>{c.count}</span>
                      <i>
                        <b style={{ width: `${(c.count / max) * 100}%` }} />
                      </i>
                    </div>
                  </td>
                  <td>
                    <div className="pj-actions" style={{ paddingRight: 14 }}>
                      <button type="button" aria-label={`Edit ${c.name}`} onClick={() => setParams({ edit: c.id })}>
                        <Icon name="act-edit" w={14} h={18} />
                      </button>
                      <button type="button" aria-label={`Delete ${c.name}`} onClick={() => setDeleting(c)}>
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

      {editing && categories.data && (
        <CategoryDrawer
          key={editing.id ?? 'new'}
          category={editing}
          nextOrder={Math.max(0, ...list.map((c) => c.display_order ?? 0)) + 1}
          onClose={closeDrawer}
          onSaved={() => {
            closeDrawer()
            categories.reload()
          }}
        />
      )}

      {deleting && (
        <DeleteCategoryModal
          category={deleting}
          projects={(projects.data ?? []).filter((p) => p.categories.some((c) => c.id === deleting.id))}
          onClose={() => setDeleting(null)}
          onDone={() => {
            setDeleting(null)
            categories.reload()
          }}
        />
      )}
    </Page>
  )
}

function CategoryDrawer({ category, nextOrder, onClose, onSaved }) {
  const isNew = !category.id
  const toast = useToast()
  const [f, setF] = useState({
    name: category.name ?? '',
    slug: category.slug ?? '',
    description: category.description ?? '',
    template_key: category.template_key ?? '',
    display_order: category.display_order ?? nextOrder,
  })
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (p) => setF((x) => ({ ...x, ...p }))
  const sections = f.template_key ? TEMPLATES[f.template_key] ?? [] : []

  const submit = async (e) => {
    e?.preventDefault()
    if (!f.name.trim() || !slugify(f.slug || f.name)) return setErr('Add a name and a slug.')
    setBusy(true)
    setErr('')
    try {
      await saveCategory({ ...f, id: category.id })
      toast(isNew ? 'Category created' : 'Changes saved')
      onSaved()
    } catch (e2) {
      setErr(e2.message.includes('duplicate') ? 'That slug is already used by another category.' : e2.message)
      setBusy(false)
    }
  }

  return (
    <Drawer
      onClose={onClose}
      labelledBy="cat-drawer-title"
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--red" disabled={busy} onClick={submit}>
            {busy ? 'Saving…' : isNew ? 'Create category' : 'Save changes'}
          </button>
        </>
      }
    >
      <div className="drawer__head">
        <div>
          <p className="eyebrow">{isNew ? 'Categories / Add' : 'Categories / Edit'}</p>
          <h2 className="drawer__title" id="cat-drawer-title">
            {isNew ? 'New category' : `Edit ${category.name}`}
          </h2>
        </div>
        <CloseButton onClick={onClose} className="drawer__close" />
      </div>
      {err && <p className="err-line">{err}</p>}
      <form className="drawer__fields" onSubmit={submit}>
        <Field label="Name" required>
          <input
            className="input"
            placeholder="e.g. Illustration"
            value={f.name}
            autoFocus
            onChange={(e) => set({ name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
          />
        </Field>
        <Field label="Slug" required>
          <span className="prefix-input">
            <span>/work/</span>
            <input value={f.slug} aria-label="Slug" onChange={(e) => (setSlugTouched(true), set({ slug: e.target.value }))} onBlur={() => set({ slug: slugify(f.slug) })} />
          </span>
        </Field>
        <Field label="Description">
          <textarea className="textarea" placeholder="What kind of work lives here?" value={f.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <div className="field">
          <span className="field__label">Case-study template</span>
          <span className="dropdown dropdown--lg" style={{ width: '100%' }}>
            <select value={f.template_key} aria-label="Case-study template" onChange={(e) => set({ template_key: e.target.value })}>
              <option value="">Choose a template…</option>
              {Object.entries(TEMPLATE_NAMES).map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </span>
          {sections.length > 0 && (
            <div className="section-dots">
              <p>{sections.length} sections</p>
              <div className="dot-row">
                {sections.map((s, i) => (
                  <span className="num-dot" key={s.id} title={s.title}>
                    {i + 1}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        <Field label="Display order">
          <input className="input" type="number" min="1" value={f.display_order} onChange={(e) => set({ display_order: e.target.value })} />
        </Field>
        <button type="submit" hidden />
      </form>
    </Drawer>
  )
}

function DeleteCategoryModal({ category, projects, onClose, onDone }) {
  const toast = useToast()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const ok = typed.trim().toUpperCase() === category.name.trim().toUpperCase()
  const n = projects.length
  const shown = projects.slice(0, 2)

  const run = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      toast(msg)
      onDone()
    } catch (e) {
      toast(e.message, 'error')
      setBusy(false)
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="del-cat-title">
      <CloseButton onClick={onClose} />
      <div className="modal__icon">
        <Icon name="trash-red" size={22} />
      </div>
      <p className="modal__eyebrow">Permanent action</p>
      <h2 className="modal__title" id="del-cat-title">
        {n ? `${category.name} has ${n} project${n === 1 ? '' : 's'}` : `Delete ${category.name}?`}
      </h2>
      <p className="modal__text">
        {n
          ? 'This can’t be undone. These projects will lose this category and need a new one before they show up under a filter:'
          : 'This can’t be undone.'}
      </p>
      {n > 0 && (
        <div className="del-cat-thumbs">
          {shown.map((p, i) => (
            <figure key={p.id}>
              <span style={{ background: i ? 'var(--yellow)' : 'var(--blue)' }}>{p.thumbnail_url && <img src={p.thumbnail_url} alt="" />}</span>
              <figcaption>{p.title}</figcaption>
            </figure>
          ))}
          {n > 2 && (
            <figure>
              <span className="del-cat-more">
                <b>+{n - 2}</b>
                <small>more</small>
              </span>
            </figure>
          )}
        </div>
      )}
      {n > 0 && (
        <button
          type="button"
          className="archive-link"
          disabled={busy}
          onClick={() =>
            run(async () => {
              for (const p of projects) if (p.status !== 'archived') await setProjectFields(p, { status: 'archived' })
            }, `Archived ${n} project${n === 1 ? '' : 's'} — ${category.name} kept`)
          }
        >
          Archive instead →
        </button>
      )}
      <label className="field confirm-field">
        <span className="field__label">Type “{category.name.toUpperCase()}” to confirm</span>
        <input className="input" placeholder={category.name.toUpperCase()} value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
      </label>
      <div className="modal__actions">
        <button type="button" className="btn btn--outline" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger-outline" disabled={!ok || busy} onClick={() => run(() => deleteCategory(category), `${category.name} deleted`)}>
          {busy ? 'Deleting…' : 'Delete Category'}
        </button>
      </div>
    </Modal>
  )
}
