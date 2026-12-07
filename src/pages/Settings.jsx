import { useEffect, useState } from 'react'
import { Page } from '../components/Shell'
import Icon from '../components/Icon'
import { Field, Toggle, useToast } from '../components/ui'
import { useUpload } from '../components/editor/fields'
import { useLive } from '../lib/live'
import { getSettings, updateSettings } from '../lib/api'
import ContentEditor from '../components/ContentEditor'
import { LIVE_SITE_URL } from '../lib/supabase'
import { cls } from '../lib/util'
import '../styles/editor.css'
import '../styles/manage.css'

const FIELDS = ['available_for_freelance', 'availability_note', 'reply_time', 'email', 'whatsapp_url', 'instagram_url', 'cv_url']

export default function Settings() {
  const toast = useToast()
  const settings = useLive(getSettings, ['site_settings'])
  const [f, setF] = useState(null)
  const [busy, setBusy] = useState(false)
  const up = useUpload('cv')

  useEffect(() => {
    if (settings.data && !f) setF(Object.fromEntries(FIELDS.map((k) => [k, settings.data[k] ?? (k === 'available_for_freelance' ? true : '')])))
  }, [settings.data, f])

  const dirty = f && settings.data && FIELDS.some((k) => (settings.data[k] ?? '') !== (f[k] ?? ''))
  const set = (p) => setF((x) => ({ ...x, ...p }))

  const save = async () => {
    setBusy(true)
    try {
      await updateSettings(settings.data.id, Object.fromEntries(FIELDS.map((k) => [k, typeof f[k] === 'string' ? f[k].trim() || null : f[k]])))
      await settings.reload()
      setF(null)
      toast('Settings saved — your site is up to date')
    } catch (e) {
      toast(e.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page title="Site settings" crumb="Settings">
      <div className="page-head">
        <div>
          <p className="page-head__count">Site settings</p>
          <p className="page-head__sub">Availability, contact links, your CV and the words on your site.</p>
        </div>
      </div>

      {settings.error && <p className="err-line">{settings.error.message}</p>}
      {!f && <p className="loading-line">Loading settings…</p>}

      {f && (
        <div className="st-grid">
          <section className="card ed-sec">
            <div className="ed-sec__head">
              <span className="ed-num">01</span>
              <div>
                <h3>Availability</h3>
                <p>Shown in the footer and on the contact page.</p>
              </div>
            </div>
            <div className="pub__feat" style={{ marginTop: 6 }}>
              <div>
                <b>Available for freelance</b>
                <small>{f.available_for_freelance ? 'Your site shows you as available.' : 'Your site shows you as booked.'}</small>
              </div>
              <Toggle checked={f.available_for_freelance} onChange={(v) => set({ available_for_freelance: v })} label="Available for freelance" />
            </div>
            <div className="st-fields">
              <Field label="Availability note">
                <textarea className="textarea" rows={2} value={f.availability_note ?? ''} onChange={(e) => set({ availability_note: e.target.value })} />
              </Field>
              <Field label="Typical reply time">
                <input className="input" placeholder="Within 24 hours" value={f.reply_time ?? ''} onChange={(e) => set({ reply_time: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="card ed-sec">
            <div className="ed-sec__head">
              <span className="ed-num">02</span>
              <div>
                <h3>Contact & CV</h3>
                <p>Links people use to reach you.</p>
              </div>
            </div>
            <div className="st-fields">
              <Field label="Email">
                <input className="input" type="email" value={f.email ?? ''} onChange={(e) => set({ email: e.target.value })} />
              </Field>
              <Field label="WhatsApp link">
                <input className="input" placeholder="https://wa.me/20…" value={f.whatsapp_url ?? ''} onChange={(e) => set({ whatsapp_url: e.target.value })} />
              </Field>
              <Field label="Instagram link">
                <input className="input" value={f.instagram_url ?? ''} onChange={(e) => set({ instagram_url: e.target.value })} />
              </Field>
              <div className="field">
                <span className="field__label">CV (PDF)</span>
                <div className="st-cv">
                  {up.el}
                  <span className="st-cv__ic">
                    <Icon name="doc" size={18} />
                  </span>
                  <span className="st-cv__name">{f.cv_url ? decodeURIComponent(f.cv_url.split('/').pop().split('?')[0]) : 'No CV uploaded'}</span>
                  {f.cv_url && (
                    <a className="link-red" href={f.cv_url} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn--outline"
                    style={{ minHeight: 32, padding: '0 14px', fontSize: 14 }}
                    onClick={() => up.pick((url) => set({ cv_url: `${url}?download=Maryam_Wessam_CV.pdf` }), 'application/pdf')}
                  >
                    {up.busy ? 'Uploading…' : f.cv_url ? 'Replace' : 'Upload'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div className="st-save">
            <span className={cls('ed-saved', dirty && 'is-dirty')}>{dirty ? '● Unsaved changes' : '✓ Saved'}</span>
            <button type="button" className="btn btn--ghost" disabled={!dirty || busy} onClick={() => setF(null)}>
              Discard
            </button>
            <button type="button" className="btn btn--red" disabled={!dirty || busy} onClick={save}>
              {busy ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
      )}

      <section className="card ed-sec" style={{ marginTop: 16 }}>
        <div className="ed-sec__head">
          <span className="ed-num">03</span>
          <div>
            <h3>Site copy</h3>
            <p>The words and pictures on each page of your site. Pick a page, edit a section, then save it.</p>
          </div>
          <a className="btn btn--outline" style={{ marginLeft: 'auto', minHeight: 34, fontSize: 14 }} href={LIVE_SITE_URL} target="_blank" rel="noreferrer">
            View site <Icon name="external" size={13} />
          </a>
        </div>
        <ContentEditor />
      </section>
    </Page>
  )
}
