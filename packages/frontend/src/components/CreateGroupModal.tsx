import { useState } from 'react'
import { Alert } from './Alert'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { api } from '../lib/api'
import type { CreateGroupInput } from '../types/api'

interface CreateGroupModalProps {
  onClose: () => void
  onCreated: () => void
}

const CURRENCIES = ['MXN', 'USD', 'EUR', 'COP', 'ARS', 'CLP']

export function CreateGroupModal({ onClose, onCreated }: CreateGroupModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [currency, setCurrency] = useState('MXN')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('El nombre es obligatorio')
      return
    }

    setLoading(true)
    setError(null)

    const payload: CreateGroupInput = {
      name: name.trim(),
      currency,
    }
    if (description.trim()) {
      payload.description = description.trim()
    }

    try {
      await api.createGroup(payload)
      onCreated()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear grupo')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Nuevo grupo" onClose={onClose}>
      <form className="modal-form" onSubmit={handleSubmit}>
        {error && <Alert>{error}</Alert>}

        <div className="input-group">
          <label className="input-label" htmlFor="group-name">
            Nombre
          </label>
          <input
            id="group-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Viaje a la playa"
            autoFocus
            disabled={loading}
          />
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="group-description">
            Descripción{' '}
            <span className="input-label-optional">(opcional)</span>
          </label>
          <textarea
            id="group-description"
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Gastos compartidos del fin de semana"
            disabled={loading}
          />
        </div>

        <div className="input-group">
          <label className="input-label" htmlFor="group-currency">
            Moneda
          </label>
          <select
            id="group-currency"
            className="select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            disabled={loading}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <Spinner /> : null}
            Crear grupo
          </button>
        </div>
      </form>
    </Modal>
  )
}
