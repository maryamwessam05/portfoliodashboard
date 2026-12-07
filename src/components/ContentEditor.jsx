import { useEffect, useMemo, useState } from 'react'
import Icon from './Icon'
import { Toggle, useToast } from './ui'
import { Reorder, UploadBox, useUpload } from './editor/fields'
import { useLive } from '../lib/live'
import { getContentRows, getServicesFull, saveContentRow } from '../lib/api'
import { cls, timeAgo } from '../lib/util'

const SCHEMAS = {
  about_intro: { kind: 'text', label: 'Intro statement', textarea: true },
  about_journey: {
    kind: 'list',
    item: 'Slide',
    titleKey: 'title',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'spine_label', label: 'Spine label', type: 'text', hint: 'Printed on the book spine, e.g. 2020–NOW' },
      { key: 'years_label', label: 'Years', type: 'text' },
      { key: 'script_line', label: 'Script line', type: 'text', hint: 'The handwritten line' },
      { key: 'body', label: 'Body', type: 'textarea' },
      { key: 'tools', label: 'Tools', type: 'tags', add: 'Add tool' },
    ],
  },
  about_workplaces: {
    kind: 'list',
    item: 'Workplace',
    titleKey: 'company_name',
    fields: [
      { key: 'company_name', label: 'Company', type: 'text' },
      { key: 'date', label: 'Date', type: 'text', placeholder: 'Aug 2026' },
      { key: 'logo_url', label: 'Logo', type: 'image' },
    ],
  },
  about_on_repeat: {
    kind: 'object',
    fields: [{ key: 'audio_url', label: 'Song on repeat', type: 'audio', hint: 'An audio file (mp3) that plays on the About page' }],
  },
  home_intro: {
    kind: 'object',
    fields: [
      { key: 'body', label: 'Intro', type: 'textarea' },
      { key: 'highlights', label: 'Highlighted words', type: 'tags', add: 'Add phrase', hint: 'Phrases from the intro that get highlighted. Write them exactly as they appear above.' },
      { key: 'photo_url', label: 'Photo', type: 'image' },
    ],
  },
  home_test_note: { kind: 'text', label: 'Note' },
  services_packages: {
    kind: 'list',
    item: 'Package',
    titleKey: 'title',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'script_label', label: 'Script label', type: 'text', hint: 'The handwritten line, e.g. one good thing' },
      { key: 'scope', label: 'Scope', type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'service', label: 'Service', type: 'service' },
      { key: 'badge', label: 'Badge', type: 'text', placeholder: 'e.g. Most popular (optional)' },
      { key: 'includes', label: 'What’s included', type: 'tags', add: 'Add item' },
      { key: 'is_featured', label: 'Highlight this package', type: 'toggle' },
    ],
  },
  services_faq: {
    kind: 'list',
    item: 'Question',
    titleKey: 'question',
    fields: [
      { key: 'question', label: 'Question', type: 'text' },
      { key: 'answer', label: 'Answer', type: 'textarea' },
    ],
  },
}

const PAGE_NAMES = { home: 'Home', about: 'About', services: 'Services', contact: 'Contact', works: 'Work', journal: 'Journal' }
const titleCase = (s) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

function guessField(key, sample) {
  const label = titleCase(key.replace(/_url$/, ''))
  if (typeof sample === 'boolean') return { key, label, type: 'toggle' }
  if (Array.isArray(sample)) return { key, label, type: 'tags', add: 'Add' }
  if (/(image|photo|logo|cover|thumbnail|icon)_?url$|_image$/.test(key)) return { key, label, type: 'image' }
  if (/(audio|song|music)_?url$/.test(key)) return { key, label, type: 'audio' }
  if (typeof sample === 'string' && sample.length > 80) return { key, label, type: 'textarea' }
  return { key, label, type: 'text' }
}

function schemaFor(row) {
  if (SCHEMAS[row.id]) return SCHEMAS[row.id]
  const v = row.json_value
  if (v === null || v === undefined) return { kind: 'text', label: 'Text', textarea: (row.text_value ?? '').length > 80 }
  if (Array.isArray(v)) {
    const sample = Object.assign({}, ...v.filter((x) => x && typeof x === 'object'))
    return { kind: 'list', item: 'Item', fields: Object.keys(sample).map((k) => guessField(k, sample[k])) }
  }
  return { kind: 'object', fields: Object.keys(v).map((k) => guessField(k, v[k])) }
}

const sectionTitle = (row) => {
  const t = (row.label || row.id).replace(/^[^–-]+[–-]\s*/, '')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export default function ContentEditor() {
  const content = useLive(getContentRows, ['content'])
  const services = useLive(getServicesFull, ['services'])
  const rows = content.data ?? []
  const pages = useMemo(() => [...new Set(rows.map((r) => r.page))], [rows])
  const [page, setPage] = useState(null)
  const current = page && pages.includes(page) ? page : pages[0]

  return (
    <>
      {content.loading && !content.data && <p className="loading-line">Loading site copy…</p>}
      {content.error && <p className="err-line">{content.error.message}</p>}
      {pages.length > 0 && (
        <div className="page-chips" role="tablist" aria-label="Website page">
          {pages.map((p) => (
            <button key={p} type="button" role="tab" aria-selected={p === current} className={p === current ? 'is-on' : ''} onClick={() => setPage(p)}>
              {PAGE_NAMES[p] ?? titleCase(p)}
              <span>{rows.filter((r) => r.page === p).length}</span>
            </button>
          ))}
        </div>
      )}
      <div className="cm-sections">
        {rows
          .filter((r) => r.page === current)
          .map((r, i) => (
            <ContentSection key={r.id} index={i + 1} row={r} services={services.data ?? []} onSaved={content.reload} />
          ))}
      </div>
    </>
  )
}

function ContentSection({ index, row, services, onSaved }) {
  const toast = useToast()
  const schema = schemaFor(row)
  const initial = useMemo(
    () => (schema.kind === 'text' ? row.text_value ?? '' : structuredClone(row.json_value ?? (schema.kind === 'list' ? [] : {}))),
    [row, schema.kind],
  )
  const [value, setValue] = useState(initial)
  const [busy, setBusy] = useState(false)
  useEffect(() => setValue(initial), [initial])
  const dirty = JSON.stringify(value) !== JSON.stringify(initial)
  const folder = `content/${row.id}`

  const save = async () => {
    setBusy(true)
    try {
      await saveContentRow({ ...row, text_value: schema.kind === 'text' ? value : null, json_value: schema.kind === 'text' ? null : value })
      toast(`${sectionTitle(row)} saved`)
      onSaved()
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="cs-card cm-card">
      <header className="cs-card__head">
        <span className="cs-card__num">{String(index).padStart(2, '0')}</span>
        <div className="cs-card__titles">
          <h4>{sectionTitle(row)}</h4>
          <p>
            {schema.kind === 'list' ? `${value.length} ${schema.item.toLowerCase()}${value.length === 1 ? '' : 's'} · ` : ''}updated {timeAgo(row.updated_at)}
          </p>
        </div>
        {dirty && <span className="ed-saved is-dirty">● Unsaved</span>}
      </header>
      <div className="cs-card__body">
        {schema.kind === 'text' && (
          <label className="field">
            <span className="field__label">{schema.label}</span>
            {schema.textarea ? (
              <textarea className="textarea textarea--paper" rows={5} value={value} onChange={(e) => setValue(e.target.value)} />
            ) : (
              <input className="input input--paper" value={value} onChange={(e) => setValue(e.target.value)} />
            )}
          </label>
        )}

        {schema.kind === 'object' && (
          <div className="cm-fields">
            {schema.fields.map((f) => (
              <FieldInput key={f.key} f={f} value={value[f.key]} services={services} folder={folder} onChange={(v) => setValue({ ...value, [f.key]: v })} />
            ))}
          </div>
        )}

        {schema.kind === 'list' && (
          <ListEditor schema={schema} items={value} services={services} folder={folder} onChange={setValue} />
        )}

        <div className="st-copy__actions">
          <button type="button" className="btn btn--ghost" disabled={!dirty || busy} onClick={() => setValue(initial)}>
            Discard
          </button>
          <button type="button" className="btn btn--red" disabled={!dirty || busy} onClick={save}>
            {busy ? 'Saving…' : 'Save section'}
          </button>
        </div>
      </div>
    </article>
  )
}

function ListEditor({ schema, items, services, folder, onChange }) {
  const patch = (i, p) => onChange(items.map((it, j) => (j === i ? { ...it, ...p } : it)))
  const move = (i, d) => {
    const next = [...items]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  const blank = () => Object.fromEntries(schema.fields.map((f) => [f.key, f.type === 'tags' ? [] : f.type === 'toggle' ? false : f.type === 'text' || f.type === 'textarea' ? '' : null]))

  return (
    <div className="cm-list">
      {items.map((it, i) => (
        <div className="cm-item" key={i}>
          <div className="cm-item__head">
            <span className="mini-card__n" style={{ position: 'static' }}>
              {schema.item} {i + 1}
            </span>
            <b>{schema.titleKey ? it[schema.titleKey] : ''}</b>
            <Reorder onUp={i > 0 ? () => move(i, -1) : null} onDown={i < items.length - 1 ? () => move(i, 1) : null} />
            <button type="button" className="cm-remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
          <div className="cm-fields">
            {schema.fields.map((f) => (
              <FieldInput key={f.key} f={f} value={it[f.key]} services={services} folder={folder} onChange={(v) => patch(i, { [f.key]: v })} />
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="add-tile cm-add" onClick={() => onChange([...items, blank()])}>
        <Icon name="plus-red" size={18} />
        <b>Add {schema.item.toLowerCase()}</b>
      </button>
    </div>
  )
}

function FieldInput({ f, value, services, folder, onChange }) {
  const wide = ['textarea', 'tags', 'image', 'audio'].includes(f.type)
  const label = (
    <span className="field__label">
      {f.label}
      {f.hint && <small className="cm-hint">{f.hint}</small>}
    </span>
  )

  let input
  switch (f.type) {
    case 'textarea':
      input = <textarea className="textarea textarea--paper" rows={4} value={value ?? ''} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
      break
    case 'toggle':
      return (
        <div className="cm-toggle">
          {label}
          <Toggle checked={Boolean(value)} onChange={onChange} label={f.label} />
        </div>
      )
    case 'service':
      input = (
        <span className="dropdown dropdown--lg" style={{ width: '100%' }}>
          <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
            <option value="">No service</option>
            {services.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </span>
      )
      break
    case 'tags':
      input = <TagsInput value={value ?? []} add={f.add} onChange={onChange} />
      break
    case 'image':
      input = (
        <div className="cm-image">
          <UploadBox url={value} folder={folder} onChange={(url) => onChange(url || null)} />
        </div>
      )
      break
    case 'audio':
      input = <AudioInput value={value} folder={folder} onChange={onChange} />
      break
    default:
      input = <input className="input input--paper" value={value ?? ''} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
  }

  return (
    <div className={cls('field', wide && 'cm-wide')}>
      {label}
      {input}
    </div>
  )
}

function TagsInput({ value, add = 'Add', onChange }) {
  const [draft, setDraft] = useState('')
  const push = () => {
    const v = draft.trim()
    if (!v) return
    onChange([...value, v])
    setDraft('')
  }
  return (
    <div className="cm-tags">
      {value.map((t, i) => (
        <span className="cm-tag" key={i}>
          <input value={t} aria-label={`Item ${i + 1}`} size={Math.max(4, t.length)} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
            ×
          </button>
        </span>
      ))}
      <span className="cm-tag cm-tag--new">
        <input
          value={draft}
          placeholder={`${add}…`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), push())}
          onBlur={push}
        />
      </span>
    </div>
  )
}

function AudioInput({ value, folder, onChange }) {
  const up = useUpload(folder)
  return (
    <div className="st-cv">
      {up.el}
      <span className="st-cv__ic">♪</span>
      {value ? <audio src={value} controls preload="none" className="cm-audio" /> : <span className="st-cv__name">No audio yet</span>}
      {value && (
        <button type="button" className="cm-remove" onClick={() => onChange(null)}>
          Remove
        </button>
      )}
      <button type="button" className="btn btn--outline" style={{ minHeight: 32, padding: '0 14px', fontSize: 14 }} onClick={() => up.pick((url) => onChange(url), 'audio/*')}>
        {up.busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
      </button>
    </div>
  )
}
