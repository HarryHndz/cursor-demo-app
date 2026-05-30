import { useCallback, useEffect, useState } from 'react'
import { Alert } from '../components/Alert'
import { Spinner } from '../components/Spinner'
import { api } from '../lib/api'
import type { UserListItem } from '../types/api'

export function UsersPage() {
  const [users, setUsers] = useState<UserListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [createSuccess, setCreateSuccess] = useState<string | null>(null)

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getUsers()
      setUsers(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar usuarios')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setCreateError('El nombre es obligatorio')
      return
    }

    setCreating(true)
    setCreateError(null)
    setCreateSuccess(null)

    try {
      await api.createUser({
        name: name.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
      })
      setName('')
      setEmail('')
      setCreateSuccess('Usuario creado correctamente')
      await loadUsers()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Error al crear usuario')
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (user: UserListItem) => {
    if (user.membershipCount > 0) return
    if (!window.confirm(`¿Eliminar a ${user.name}?`)) return

    setDeletingId(user.id)
    setDeleteError(null)

    try {
      await api.deleteUser(user.id)
      await loadUsers()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Error al eliminar')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Usuarios</h1>
          <p className="page-subtitle">
            Gestiona las personas que participan en tus grupos
          </p>
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {deleteError && <Alert>{deleteError}</Alert>}

      <div className="panel section">
        <div className="panel-header">Nuevo usuario</div>
        <div className="panel-body">
          <form onSubmit={handleCreate}>
            {createError && (
              <div style={{ marginBottom: '1rem' }}>
                <Alert>{createError}</Alert>
              </div>
            )}
            {createSuccess && (
              <div style={{ marginBottom: '1rem' }}>
                <Alert variant="success">{createSuccess}</Alert>
              </div>
            )}
            <div className="form-row">
              <div className="input-group">
                <label className="input-label" htmlFor="user-name">
                  Nombre
                </label>
                <input
                  id="user-name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="María García"
                  disabled={creating}
                />
              </div>
              <div className="input-group">
                <label className="input-label" htmlFor="user-email">
                  Email{' '}
                  <span className="input-label-optional">(opcional)</span>
                </label>
                <input
                  id="user-email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maria@ejemplo.com"
                  disabled={creating}
                />
              </div>
              <div className="input-group" style={{ flex: '0 0 auto' }}>
                <label className="input-label" style={{ visibility: 'hidden' }}>
                  Acción
                </label>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating}
                >
                  {creating ? <Spinner /> : null}
                  Crear
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          {loading ? 'Cargando…' : `${users.length} usuario${users.length !== 1 ? 's' : ''}`}
        </div>
        {loading ? (
          <div className="loading-center">
            <Spinner size="lg" />
          </div>
        ) : users.length === 0 ? (
          <div className="panel-body">
            <div className="empty-state" style={{ border: 'none', padding: '2rem' }}>
              <p className="empty-state-text">No hay usuarios registrados.</p>
            </div>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Grupos</th>
                <th style={{ width: 100 }}></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.name}</strong>
                  </td>
                  <td style={{ color: 'var(--color-text-muted)' }}>
                    {user.email ?? '—'}
                  </td>
                  <td>
                    <span className="badge badge-primary">
                      {user.membershipCount}
                    </span>
                  </td>
                  <td>
                    {user.membershipCount === 0 ? (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => void handleDelete(user)}
                        disabled={deletingId === user.id}
                      >
                        {deletingId === user.id ? <Spinner /> : 'Eliminar'}
                      </button>
                    ) : (
                      <span
                        className="badge"
                        title="No se puede eliminar: pertenece a grupos"
                      >
                        En uso
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
