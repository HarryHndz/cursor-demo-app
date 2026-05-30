import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Spinner } from '../components/Spinner'
import { api } from '../lib/api'
import type { GroupDetail, UserListItem } from '../types/api'

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [group, setGroup] = useState<GroupDetail | null>(null)
  const [allUsers, setAllUsers] = useState<UserListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedUserId, setSelectedUserId] = useState('')
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [creatingUser, setCreatingUser] = useState(false)
  const [createUserError, setCreateUserError] = useState<string | null>(null)

  const [removingUserId, setRemovingUserId] = useState<string | null>(null)
  const [removeError, setRemoveError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [groupData, usersData] = await Promise.all([
        api.getGroup(id),
        api.getUsers(),
      ])
      setGroup(groupData)
      setAllUsers(usersData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar grupo')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const memberUserIds = useMemo(
    () => new Set(group?.members.map((m) => m.user.id) ?? []),
    [group],
  )

  const nonMembers = useMemo(
    () => allUsers.filter((u) => !memberUserIds.has(u.id)),
    [allUsers, memberUserIds],
  )

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !selectedUserId) return

    setAdding(true)
    setAddError(null)

    try {
      await api.addMember(id, { userId: selectedUserId })
      setSelectedUserId('')
      await loadData()
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Error al agregar miembro')
    } finally {
      setAdding(false)
    }
  }

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !newName.trim()) {
      setCreateUserError('El nombre es obligatorio')
      return
    }

    setCreatingUser(true)
    setCreateUserError(null)

    try {
      await api.addMemberWithUser(id, {
        name: newName.trim(),
        ...(newEmail.trim() ? { email: newEmail.trim() } : {}),
      })
      setNewName('')
      setNewEmail('')
      await loadData()
    } catch (err) {
      setCreateUserError(
        err instanceof Error ? err.message : 'Error al crear usuario',
      )
    } finally {
      setCreatingUser(false)
    }
  }

  const handleRemoveMember = async (userId: string, userName: string) => {
    if (!id) return
    if (!window.confirm(`¿Quitar a ${userName} del grupo?`)) return

    setRemovingUserId(userId)
    setRemoveError(null)

    try {
      await api.removeMember(id, userId)
      await loadData()
    } catch (err) {
      setRemoveError(
        err instanceof Error ? err.message : 'Error al quitar miembro',
      )
    } finally {
      setRemovingUserId(null)
    }
  }

  if (loading) {
    return (
      <div className="loading-center">
        <Spinner size="lg" />
        <span>Cargando grupo…</span>
      </div>
    )
  }

  if (error || !group) {
    return (
      <div className="animate-in">
        <Link to="/" className="back-link">
          ← Volver a grupos
        </Link>
        <Alert>{error ?? 'Grupo no encontrado'}</Alert>
      </div>
    )
  }

  return (
    <div className="animate-in">
      <Link to="/" className="back-link">
        ← Volver a grupos
      </Link>

      <div className="group-detail-header">
        <h1 className="group-detail-title">{group.name}</h1>
        {group.description && (
          <p className="group-detail-description">{group.description}</p>
        )}
        <div className="card-meta">
          <span className="badge badge-primary">
            {group.members.length}{' '}
            {group.members.length === 1 ? 'miembro' : 'miembros'}
          </span>
          <span className="badge">{group.currency}</span>
        </div>
      </div>

      {removeError && (
        <div style={{ marginBottom: '1rem' }}>
          <Alert>{removeError}</Alert>
        </div>
      )}

      <div className="panel section">
        <div className="panel-header">Miembros</div>
        <div className="panel-body">
          {group.members.length === 0 ? (
            <div className="empty-state" style={{ border: 'none', padding: '1.5rem' }}>
              <p className="empty-state-text">
                Este grupo aún no tiene miembros.
              </p>
            </div>
          ) : (
            <div className="member-list">
              {group.members.map((member) => (
                <div key={member.id} className="member-item">
                  <div className="member-info">
                    <span className="member-name">{member.user.name}</span>
                    {member.user.email && (
                      <span className="member-email">{member.user.email}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      void handleRemoveMember(member.user.id, member.user.name)
                    }
                    disabled={removingUserId === member.user.id}
                    aria-label={`Quitar a ${member.user.name}`}
                  >
                    {removingUserId === member.user.id ? (
                      <Spinner />
                    ) : (
                      'Quitar'
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">Agregar miembro</div>
        <div className="panel-body add-member-section">
          {addError && <Alert>{addError}</Alert>}

          <form onSubmit={handleAddMember}>
            <div className="add-member-row">
              <div className="input-group">
                <label className="input-label" htmlFor="existing-user">
                  Usuario existente
                </label>
                <select
                  id="existing-user"
                  className="select"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  disabled={adding || nonMembers.length === 0}
                >
                  <option value="">
                    {nonMembers.length === 0
                      ? 'Todos los usuarios ya son miembros'
                      : 'Seleccionar usuario…'}
                  </option>
                  {nonMembers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                      {user.email ? ` (${user.email})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={adding || !selectedUserId}
              >
                {adding ? <Spinner /> : null}
                Agregar
              </button>
            </div>
          </form>

          <div className="divider">o crear nuevo</div>

          {createUserError && <Alert>{createUserError}</Alert>}

          <form onSubmit={handleCreateAndAdd}>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label" htmlFor="new-member-name">
                  Nombre
                </label>
                <input
                  id="new-member-name"
                  className="input"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nuevo participante"
                  disabled={creatingUser}
                />
              </div>
              <div className="input-group">
                <label className="input-label" htmlFor="new-member-email">
                  Email{' '}
                  <span className="input-label-optional">(opcional)</span>
                </label>
                <input
                  id="new-member-email"
                  type="email"
                  className="input"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="email@ejemplo.com"
                  disabled={creatingUser}
                />
              </div>
              <div className="input-group" style={{ flex: '0 0 auto' }}>
                <label className="input-label" style={{ visibility: 'hidden' }}>
                  Acción
                </label>
                <button
                  type="submit"
                  className="btn btn-secondary"
                  disabled={creatingUser}
                >
                  {creatingUser ? <Spinner /> : null}
                  Crear y agregar
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
