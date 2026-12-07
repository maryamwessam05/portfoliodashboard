import { useRef, useState } from 'react'
import Icon from '../Icon'
import { Field, Toggle, useToast } from '../ui'
import { uploadMedia } from '../../lib/api'
import { cls, isVideo } from '../../lib/util'

let keySeq = 0
export const newKey = () => `k${++keySeq}`

export function useUpload(folder) {
  const toast = useToast()
  const input = useRef()
  const [busy, setBusy] = useState(false)
  const cb = useRef()
  const pick = (onUrl, accept = 'image/*') => {
    cb.current = onUrl
    input.current.accept = accept
    input.current.click()
  }
  const el = (
    <input
      ref={input}
      type="file"
      hidden
      onChange={async (e) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        setBusy(true)
        try {
          const url = await uploadMedia(file, folder || 'uploads')
          cb.current?.(url, file)
        } catch (err) {
          toast(`Upload failed: ${err.message}`, 'error')
        } finally {
          setBusy(false)
        }
      }}
    />
  )
  return { pick, busy, el }
}

function Preview({ url, video }) {
  if (!url) return null
  return video || isVideo(url) ? <video src={url} muted playsInline loop autoPlay /> : <img src={url} alt="" loading="lazy" />
}

export function UploadBox({ url, folder, onChange, video, compact }) {
  const up = useUpload(folder)
  return (
    <div className={cls('up-box', url && 'has-media', compact && 'up-box--compact')}>
      {up.el}
      {url ? (
        <>
          <Preview url={url} video={video} />
          <div className="up-box__over">
            <button type="button" className="up-pill" onClick={() => up.pick(onChange, video ? 'video/*,image/*' : 'image/*,video/*')}>
              {up.busy ? 'Uploading…' : 'Replace'}
            </button>
            <button type="button" className="up-pill up-pill--ghost" onClick={() => onChange('')}>
              Remove
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="up-box__btn" onClick={() => up.pick(onChange, video ? 'video/*' : 'image/*,video/*')}>
          <Icon name="upload-sm" size={18} />
          <span>{up.busy ? 'Uploading…' : 'Upload'}</span>
        </button>
      )}
    </div>
  )
}

export function Reorder({ onUp, onDown }) {
  return (
    <div className="reorder">
      <button type="button" aria-label="Move up" disabled={!onUp} onClick={onUp}>
        ↑
      </button>
      <button type="button" aria-label="Move down" disabled={!onDown} onClick={onDown}>
        ↓
      </button>
    </div>
  )
}

export function SectionCard({ index, title, shown, onShow, children }) {
  return (
    <article className="cs-card">
      <header className="cs-card__head">
        <span className="cs-card__num">{String(index).padStart(2, '0')}</span>
        <div className="cs-card__titles">
          <h4>{title}</h4>
          <p>Fixed template section</p>
        </div>
        <label className="cs-card__show">
          <span>Show on page</span>
          <Toggle checked={shown} onChange={onShow} label={`Show ${title} on page`} />
        </label>
      </header>
      <div className={cls('cs-card__body', !shown && 'is-hidden')}>{children}</div>
    </article>
  )
}

export function TextAreaField({ label, value, onChange, placeholder, rows = 4 }) {
  return (
    <Field label={label}>
      <textarea className="textarea textarea--paper" rows={rows} value={value ?? ''} placeholder={placeholder ?? 'Write the section content…'} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

export function TextField({ label, value, onChange, placeholder }) {
  return (
    <Field label={label}>
      <input className="input input--paper" value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

export function SelectField({ label, value, options, onChange }) {
  return (
    <Field label={label}>
      <span className="dropdown dropdown--lg" style={{ width: '100%' }}>
        <select value={value ?? options[0][0]} onChange={(e) => onChange(e.target.value)}>
          {options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </span>
    </Field>
  )
}

export function ImagesField({ items, max, caption, folder, video, label, onChange, onAdd }) {
  const move = (i, d) => {
    const next = [...items]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  const patch = (i, p) => onChange(items.map((it, j) => (j === i ? { ...it, ...p } : it)))
  return (
    <div className="img-field">
      {label && <p className="sub-label">{label}</p>}
      <div className="img-grid">
        {items.map((im, i) => (
          <div className="img-card" key={im._k}>
            <UploadBox url={im.url} folder={folder} video={video || im.media_type === 'video'} onChange={(url) => (url ? patch(i, { url, media_type: isVideo(url) ? 'video' : 'image' }) : onChange(items.filter((_, j) => j !== i)))} />
            <input className="input input--sm" placeholder="Image label" value={im.label ?? ''} onChange={(e) => patch(i, { label: e.target.value })} />
            {caption && <textarea className="textarea textarea--sm" placeholder="Optional caption" value={im.caption ?? ''} onChange={(e) => patch(i, { caption: e.target.value })} />}
            <Reorder onUp={i > 0 ? () => move(i, -1) : null} onDown={i < items.length - 1 ? () => move(i, 1) : null} />
          </div>
        ))}
        {items.length < max && <AddTile count={items.length} max={max} folder={folder} video={video} onAdd={onAdd} />}
      </div>
    </div>
  )
}

function AddTile({ count, max, folder, video, onAdd }) {
  const up = useUpload(folder)
  return (
    <button type="button" className="add-tile" onClick={() => up.pick((url) => onAdd(url), video ? 'video/*' : 'image/*,video/*')}>
      {up.el}
      <Icon name="plus-red" size={18} />
      <b>{up.busy ? 'Uploading…' : 'Add image'}</b>
      <small>
        {count + 1}/{max}
      </small>
    </button>
  )
}

export function SlotsField({ items, data, folder, onChange }) {
  const swap = (i, d) => {
    const a = items[i].key
    const b = items[i + d].key
    onChange({ [a]: data[b] ?? null, [b]: data[a] ?? null })
  }
  return (
    <div className="img-grid">
      {items.map((it, i) => (
        <div className="img-card img-card--slot" key={it.key}>
          <UploadBox url={data[it.key]} folder={folder} video={it.video} onChange={(url) => onChange({ [it.key]: url || null })} />
          <p className="img-card__name">{it.label}</p>
          <Reorder onUp={i > 0 ? () => swap(i, -1) : null} onDown={i < items.length - 1 ? () => swap(i, 1) : null} />
        </div>
      ))}
    </div>
  )
}

export function SingleField({ url, label, folder, onChange }) {
  return (
    <div className="img-grid">
      <div className="img-card">
        <UploadBox url={url} folder={folder} onChange={(u) => onChange({ url: u || null })} />
        <input className="input input--sm" placeholder="Image label" value={label ?? ''} onChange={(e) => onChange({ label: e.target.value })} />
        <Reorder />
      </div>
    </div>
  )
}

export function PaletteField({ value, max, onChange }) {
  const list = value ?? []
  const patch = (i, p) => onChange(list.map((c, j) => (j === i ? { ...c, ...p } : c)))
  const normal = (hex) => {
    const h = hex.trim().replace(/^#?/, '#').toUpperCase()
    return /^#[0-9A-F]{6}$/.test(h) ? h : null
  }
  return (
    <div className="pal">
      <div className="pal__head">
        <p className="sub-label">Colour palette</p>
        <span className="up-to">Up to {max}</span>
      </div>
      {list.map((c, i) => (
        <div className="pal__row" key={i}>
          <label className="pal__swatch" style={{ background: normal(c.hex ?? '') ?? '#ffffff' }}>
            <span className="sr-only">Pick colour {i + 1}</span>
            <input type="color" value={normal(c.hex ?? '') ?? '#ffffff'} onChange={(e) => patch(i, { hex: e.target.value.toUpperCase() })} />
          </label>
          <input className="input input--sm pal__name" placeholder="Colour name" value={c.name ?? ''} onChange={(e) => patch(i, { name: e.target.value })} />
          <input className="input input--sm pal__hex" placeholder="#000000" value={c.hex ?? ''} onChange={(e) => patch(i, { hex: e.target.value })} onBlur={(e) => normal(e.target.value) && patch(i, { hex: normal(e.target.value) })} />
          <button type="button" className="pal__x" aria-label={`Remove colour ${i + 1}`} onClick={() => onChange(list.filter((_, j) => j !== i))}>
            ×
          </button>
        </div>
      ))}
      {list.length < max && (
        <button type="button" className="pal__add" onClick={() => onChange([...list, { name: '', hex: '#F81500' }])}>
          <Icon name="plus-red" size={14} />
          Add colour <small>{list.length}/{max}</small>
        </button>
      )}
    </div>
  )
}

const FONT_LABELS = ['Primary font', 'Secondary font', 'Accent font']

export function FontsField({ value, max, onChange }) {
  const list = Array.from({ length: max }, (_, i) => value?.[i] ?? { name: '', usage: '' })
  const patch = (i, p) => onChange(list.map((f, j) => (j === i ? { ...f, ...p } : f)).filter((f) => f.name?.trim() || f.usage?.trim()))
  return (
    <div className="fonts">
      <div className="pal__head">
        <p className="sub-label">Typography</p>
        <span className="up-to">Up to {max}</span>
      </div>
      {list.map((f, i) => (
        <div className="fonts__row" key={i}>
          <span className="fonts__label">{FONT_LABELS[i]}</span>
          <input className="input input--sm" placeholder="Font name" value={f.name ?? ''} onChange={(e) => patch(i, { name: e.target.value })} />
          <input className="input input--sm" placeholder="Usage" value={f.usage ?? ''} onChange={(e) => patch(i, { usage: e.target.value })} />
        </div>
      ))}
    </div>
  )
}

export function GroupsField({ groups, items, max, folder, onChange, onAdd }) {
  const ungrouped = items.filter((im) => !groups.includes(im.caption))
  const all = ungrouped.length ? [...groups, null] : groups
  return (
    <div className="groups">
      {all.map((g) => {
        const own = g === null ? ungrouped : items.filter((im) => im.caption === g)
        return (
          <div className="group" key={g ?? 'other'}>
            <div className="pal__head">
              <p className="sub-label">{g ?? 'Other'}</p>
              <span className="up-to">{g === null ? 'Not in a group yet' : `Up to ${max} images`}</span>
            </div>
            <ImagesField
              items={own}
              max={g === null ? own.length : Math.max(max, own.length)}
              folder={folder}
              onChange={(next) => onChange(g, next)}
              onAdd={(url) => onAdd(g, url)}
            />
          </div>
        )
      })}
    </div>
  )
}

export function CardsField({ label, count, fields, value, folder, onChange }) {
  const list = Array.from({ length: Math.max(count, value?.length ?? 0) }, (_, i) => value?.[i] ?? {})
  const patch = (i, p) => onChange(list.map((c, j) => (j === i ? { ...c, ...p } : c)))
  return (
    <div className="cards-field">
      <p className="sub-label">{label}</p>
      <div className="cards-grid">
        {list.map((card, i) => (
          <div className="mini-card" key={i}>
            <span className="mini-card__n">{i + 1}</span>
            {fields.map((f) =>
              f.image ? (
                <UploadBox key={f.key} url={card[f.key]} folder={folder} compact onChange={(url) => patch(i, { [f.key]: url || null })} />
              ) : f.list ? (
                Array.from({ length: f.list }, (_, k) => (
                  <input
                    key={`${f.key}${k}`}
                    className="input input--sm"
                    placeholder={`${f.label} ${k + 1}`}
                    value={card[f.key]?.[k] ?? ''}
                    onChange={(e) => {
                      const arr = Array.from({ length: f.list }, (_, z) => card[f.key]?.[z] ?? '')
                      arr[k] = e.target.value
                      patch(i, { [f.key]: arr })
                    }}
                  />
                ))
              ) : f.multiline ? (
                <textarea key={f.key} className="textarea textarea--sm" placeholder={f.label} value={card[f.key] ?? ''} onChange={(e) => patch(i, { [f.key]: e.target.value })} />
              ) : (
                <input key={f.key} className="input input--sm" placeholder={f.label} value={card[f.key] ?? ''} onChange={(e) => patch(i, { [f.key]: e.target.value })} />
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function TestimonialField({ value, onChange }) {
  const t = value ?? {}
  return (
    <div className="testi">
      <Field label="Quote">
        <textarea className="textarea textarea--paper" rows={4} placeholder="Client quote" value={t.quote ?? ''} onChange={(e) => onChange({ ...t, quote: e.target.value })} />
      </Field>
      <div className="testi__row">
        <Field label="Name">
          <input className="input input--paper" value={t.author_name ?? ''} onChange={(e) => onChange({ ...t, author_name: e.target.value })} />
        </Field>
        <Field label="Role">
          <input className="input input--paper" value={t.role ?? ''} onChange={(e) => onChange({ ...t, role: e.target.value })} />
        </Field>
        <Field label="Company">
          <input className="input input--paper" value={t.company ?? ''} onChange={(e) => onChange({ ...t, company: e.target.value })} />
        </Field>
      </div>
    </div>
  )
}
