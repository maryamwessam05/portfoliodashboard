import { useEffect, useState } from 'react'
import Icon from './Icon'
import { CloseButton, Modal, useToast } from './ui'
import { deleteProject, projectDeleteImpact, setProjectFields } from '../lib/api'

export default function DeleteProjectModal({ project, onClose, onDone }) {
  const toast = useToast()
  const [impact, setImpact] = useState(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    projectDeleteImpact(project.id).then(setImpact).catch(() => setImpact({ images: 0, tools: 0, testimonials: 0 }))
  }, [project.id])

  const ok = typed.trim().toLowerCase() === project.title.trim().toLowerCase()

  const run = async (fn, msg) => {
    setBusy(true)
    try {
      await fn()
      toast(msg)
      onDone?.()
    } catch (e) {
      toast(e.message, 'error')
      setBusy(false)
    }
  }

  const meta = [project.category?.name, project.basics?.year].filter(Boolean).join(' · ')

  return (
    <Modal onClose={onClose} labelledBy="del-project-title">
      <CloseButton onClick={onClose} />
      <div className="modal__icon">
        <Icon name="trash-red" size={22} />
      </div>
      <p className="modal__eyebrow">Permanent action</p>
      <h2 className="modal__title" id="del-project-title">Delete project?</h2>

      <div className="del-proj">
        <span className="del-proj__art">{project.thumbnail_url && <img src={project.thumbnail_url} alt="" />}</span>
        <span>
          <b>{project.title}</b>
          <small>{meta}</small>
        </span>
      </div>

      <p className="modal__text">This can’t be undone. This will also permanently delete:</p>
      <ul className="del-list">
        <li>
          <b>{impact?.images ?? '…'}</b> project_images
        </li>
        <li>
          <b>{impact?.tools ?? '…'}</b> project_tools links <span>(tools are kept)</span>
        </li>
        <li>
          <b>1</b> project_categories link and its case-study content
        </li>
        <li>
          <b>{impact?.testimonials ?? '…'}</b> testimonial is kept but unlinked
        </li>
      </ul>

      {project.status !== 'archived' && (
        <button type="button" className="archive-link" disabled={busy} onClick={() => run(() => setProjectFields(project, { status: 'archived' }), `${project.title} archived`)}>
          Archive instead →
        </button>
      )}

      <label className="field confirm-field">
        <span className="field__label">Type “{project.title}” to confirm</span>
        <input className="input" value={typed} placeholder={project.title} onChange={(e) => setTyped(e.target.value)} autoFocus />
      </label>

      <div className="modal__actions">
        <button type="button" className="btn btn--outline" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger-outline" disabled={!ok || busy} onClick={() => run(() => deleteProject(project), `${project.title} deleted`)}>
          {busy ? 'Deleting…' : 'Delete project'}
        </button>
      </div>
    </Modal>
  )
}
