import { useMemo, useState } from 'react'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import ConfirmDelete from '../components/ConfirmDelete'
import { CloseButton, Drawer, Dropdown, Field, useToast } from '../components/ui'
import { UploadBox } from '../components/editor/fields'
import { useLive } from '../lib/live'
import { deleteTool, getToolsWithUsage, saveTool } from '../lib/api'
import '../styles/categories.css'
import '../styles/manage.css'

export const TOOL_TYPES = [
  ['design', 'Design', 'var(--pink)'],
  ['research', 'Research', 'var(--olive-soft)'],
  ['frontend', 'Front-end', 'var(--blue)'],
  ['backend', 'Back-end', '#cfe0f5'],
  ['motion', 'Motion', 'var(--yellow)'],
  ['3d', '3D', '#f6d9b8'],
  ['other', 'Other', 'var(--cream)'],
]
const typeOf = (k) => TOOL_TYPES.find((t) => t[0] === k) ?? TOOL_TYPES[6]

export default function Tools() {
  const tools = useLive(getToolsWithUsage, ['tools', 'project_tools'])
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const all = tools.data ?? []
  const list = useMemo(
    () => all.filter((t) => (!type || t.type === type) && (!q.trim() || t.name.toLowerCase().includes(q.trim().toLowerCase()))),
    [all, q, type],
  )
  const max = Math.max(1, ...all.map((t) => t.count))
  const dupes = new Set(all.filter((t, i) => all.findIndex((x) => x.name.toLowerCase() === t.name.toLowerCase()) !== i).map((t) => t.name.toLowerCase()))

  return (
    <Page title="Tools" crumb="Tools / List">
      <div className="page-head">
        <div>
          <p className="page-head__count">{all.length} tools</p>
          <p className="page-head__sub">The software you pick from when you tag a project.</p>
        </div>
        <button type="button" className="btn btn--red btn--inter" onClick={() => setEditing({})}>
          <Icon name="plus-cream" size={18} />
          Add tool
        </button>
      </div>

      <div className="mg-toolbar">
        <label className="pj-search">
          <Icon name="search-sm" w={16} h={17} />
          <input type="search" placeholder="Search tools…" aria-label="Search tools" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Dropdown label="Type" value={type} onChange={setType} style={{ width: 150 }}>
          <option value="">All types</option>
          {TOOL_TYPES.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </Dropdown>
      </div>

      {tools.error && <p className="err-line">{tools.error.message}</p>}
      {tools.loading && !tools.data && <p className="loading-line">Loading tools…</p>}
      {tools.data && list.length === 0 && <div className="card empty" style={{ marginTop: 15 }}>No tools match.</div>}

      {list.length > 0 && (
        <div className="ct-wrap">
          <table className="ct-table">
            <thead>
              <tr>
                <th>Tool</th>
                <th>Type</th>
                <th>Used in</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => {
                const [, label, bg] = typeOf(t.type)
                return (
                  <tr key={t.id}>
                    <td>
                      <div className="mg-tool">
                        <span className="mg-tool__ic" style={{ background: bg }}>
                          {t.icon_url ? <img src={t.icon_url} alt="" /> : t.name[0]}
                        </span>
                        <b>{t.name}</b>
                        {dupes.has(t.name.toLowerCase()) && <span className="mg-warn">Possible duplicate</span>}
                      </div>
                    </td>
                    <td>
                      <span className="mg-type" style={{ background: bg }}>
                        {label}
                      </span>
                    </td>
                    <td>
                      <div className="ct-count">
                        <span>{t.count}</span>
                        <i>
                          <b style={{ width: `${(t.count / max) * 100}%` }} />
                        </i>
                        <small className="mg-muted">project{t.count === 1 ? '' : 's'}</small>
                      </div>
                    </td>
                    <td>
                      <div className="pj-actions" style={{ paddingRight: 14 }}>
                        <button type="button" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)}>
                          <Icon name="act-edit" w={14} h={18} />
                        </button>
                        <button type="button" aria-label={`Delete ${t.name}`} onClick={() => setDeleting(t)}>
                          <Icon name="act-trash" w={14} h={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && <ToolDrawer tool={editing} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), tools.reload())} />}
      {deleting && (
        <ConfirmDelete
          title={`Delete ${deleting.name}?`}
          text={
            deleting.count
              ? `It’s tagged on ${deleting.count} project${deleting.count === 1 ? '' : 's'}. Those tags will be removed; the projects stay.`
              : 'It isn’t used on any project.'
          }
          confirmLabel="Delete tool"
          doneMessage={`${deleting.name} deleted`}
          onConfirm={async () => {
            await deleteTool(deleting)
            tools.reload()
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </Page>
  )
}

function ToolDrawer({ tool, onClose, onSaved }) {
  const isNew = !tool.id
  const toast = useToast()
  const [f, setF] = useState({ name: tool.name ?? '', type: tool.type ?? 'design', icon_url: tool.icon_url ?? '' })
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e?.preventDefault()
    if (!f.name.trim()) return toast('Give the tool a name', 'error')
    setBusy(true)
    try {
      await saveTool({ ...f, id: tool.id })
      toast(isNew ? 'Tool added' : 'Changes saved')
      onSaved()
    } catch (err) {
      toast(err.message, 'error')
      setBusy(false)
    }
  }
  return (
    <Drawer
      onClose={onClose}
      labelledBy="tool-title"
      footer={
        <>
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--red" disabled={busy} onClick={submit}>
            {busy ? 'Saving…' : isNew ? 'Add tool' : 'Save changes'}
          </button>
        </>
      }
    >
      <div className="drawer__head">
        <div>
          <p className="eyebrow">{isNew ? 'Tools / Add' : 'Tools / Edit'}</p>
          <h2 className="drawer__title" id="tool-title">
            {isNew ? 'New tool' : `Edit ${tool.name}`}
          </h2>
        </div>
        <CloseButton onClick={onClose} className="drawer__close" />
      </div>
      <form className="drawer__fields" onSubmit={submit}>
        <Field label="Name" required>
          <input className="input" placeholder="e.g. Procreate" value={f.name} autoFocus onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <div className="field">
          <span className="field__label">Type</span>
          <div className="mg-chips">
            {TOOL_TYPES.map(([k, l, bg]) => (
              <button type="button" key={k} className={`mg-chip${f.type === k ? ' is-on' : ''}`} style={{ '--bg': bg }} aria-pressed={f.type === k} onClick={() => setF({ ...f, type: k })}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field__label">Icon (optional)</span>
          <UploadBox url={f.icon_url} folder="tools" onChange={(url) => setF({ ...f, icon_url: url })} />
        </div>
        <button type="submit" hidden />
      </form>
    </Drawer>
  )
}
