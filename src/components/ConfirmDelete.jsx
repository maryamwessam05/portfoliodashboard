import { useState } from 'react'
import Icon from './Icon'
import { CloseButton, Modal, useToast } from './ui'

export default function ConfirmDelete({ title, text, confirmLabel = 'Delete', typeToConfirm, onConfirm, onClose, doneMessage }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [typed, setTyped] = useState('')
  const ok = !typeToConfirm || typed.trim().toLowerCase() === typeToConfirm.trim().toLowerCase()

  const go = async () => {
    setBusy(true)
    try {
      await onConfirm()
      toast(doneMessage ?? 'Deleted')
      onClose()
    } catch (e) {
      toast(e.message, 'error')
      setBusy(false)
    }
  }

  return (
    <Modal small onClose={onClose} labelledBy="confirm-del-title">
      <CloseButton onClick={onClose} />
      <div className="modal__icon">
        <Icon name="trash-red" size={22} />
      </div>
      <p className="modal__eyebrow">Permanent action</p>
      <h2 className="modal__title" id="confirm-del-title">
        {title}
      </h2>
      <p className="modal__text">{text}</p>
      {typeToConfirm && (
        <label className="field confirm-field">
          <span className="field__label">Type “{typeToConfirm}” to confirm</span>
          <input className="input" placeholder={typeToConfirm} value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
        </label>
      )}
      <div className="modal__actions">
        <button type="button" className="btn btn--outline" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger-outline" disabled={!ok || busy} onClick={go}>
          {busy ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
