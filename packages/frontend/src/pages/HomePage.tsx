import { useCallback, useEffect, useState } from 'react'
import { Alert } from '../components/Alert'
import { CreateGroupModal } from '../components/CreateGroupModal'
import { GroupCard } from '../components/GroupCard'
import { Spinner } from '../components/Spinner'
import { api } from '../lib/api'
import type { GroupListItem } from '../types/api'

export function HomePage() {
  const [groups, setGroups] = useState<GroupListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

  const loadGroups = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getGroups()
      setGroups(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar grupos')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadGroups()
  }, [loadGroups])

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Grupos</h1>
          <p className="page-subtitle">
            Administra tus grupos de gastos compartidos
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowModal(true)}
        >
          + Nuevo Grupo
        </button>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <div className="loading-center">
          <Spinner size="lg" />
          <span>Cargando grupos…</span>
        </div>
      ) : groups.length === 0 ? (
        <div className="empty-state">
          <h2 className="empty-state-title">Sin grupos aún</h2>
          <p className="empty-state-text">
            Crea tu primer grupo para empezar a dividir gastos.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
          >
            Crear primer grupo
          </button>
        </div>
      ) : (
        <div className="card-grid">
          {groups.map((group) => (
            <GroupCard key={group.id} group={group} />
          ))}
        </div>
      )}

      {showModal && (
        <CreateGroupModal
          onClose={() => setShowModal(false)}
          onCreated={loadGroups}
        />
      )}
    </div>
  )
}
