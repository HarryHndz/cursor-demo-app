import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Modal } from '../components/Modal'
import { Spinner } from '../components/Spinner'
import { api } from '../lib/api'
import type {
  BalanceSettlement,
  Expense,
  GroupDetail,
  UserListItem,
} from '../types/api'

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
  }).format(amount)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [group, setGroup] = useState<GroupDetail | null>(null)
  const [allUsers, setAllUsers] = useState<UserListItem[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [balances, setBalances] = useState<BalanceSettlement[]>([])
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

  const [financialError, setFinancialError] = useState<string | null>(null)
  const [showExpenseModal, setShowExpenseModal] = useState(false)
  const [expenseDescription, setExpenseDescription] = useState('')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expensePaidById, setExpensePaidById] = useState('')
  const [expenseParticipantIds, setExpenseParticipantIds] = useState<Set<string>>(
    new Set(),
  )
  const [creatingExpense, setCreatingExpense] = useState(false)
  const [createExpenseError, setCreateExpenseError] = useState<string | null>(null)
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null)
  const [deleteExpenseError, setDeleteExpenseError] = useState<string | null>(null)

  const loadFinancialData = useCallback(async () => {
    if (!id) return
    setFinancialError(null)
    try {
      const [expensesData, balancesData] = await Promise.all([
        api.getExpenses(id),
        api.getBalances(id),
      ])
      setExpenses(expensesData)
      setBalances(balancesData)
    } catch (err) {
      setFinancialError(
        err instanceof Error ? err.message : 'Error al cargar gastos y balances',
      )
    }
  }, [id])

  const loadData = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [groupData, usersData, expensesData, balancesData] = await Promise.all([
        api.getGroup(id),
        api.getUsers(),
        api.getExpenses(id),
        api.getBalances(id),
      ])
      setGroup(groupData)
      setAllUsers(usersData)
      setExpenses(expensesData)
      setBalances(balancesData)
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

  const activeBalances = useMemo(
    () => balances.filter((b) => b.amount > 0),
    [balances],
  )

  const openExpenseModal = () => {
    const memberIds = group?.members.map((m) => m.user.id) ?? []
    setExpenseDescription('')
    setExpenseAmount('')
    setExpensePaidById(memberIds[0] ?? '')
    setExpenseParticipantIds(new Set(memberIds))
    setCreateExpenseError(null)
    setShowExpenseModal(true)
  }

  const toggleParticipant = (userId: string) => {
    setExpenseParticipantIds((prev) => {
      const next = new Set(prev)
      if (next.has(userId)) {
        next.delete(userId)
      } else {
        next.add(userId)
      }
      return next
    })
  }

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    const amount = parseFloat(expenseAmount)
    if (!expenseDescription.trim()) {
      setCreateExpenseError('La descripción es obligatoria')
      return
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setCreateExpenseError('Ingresa un monto válido mayor a cero')
      return
    }
    if (!expensePaidById) {
      setCreateExpenseError('Selecciona quién pagó')
      return
    }
    if (expenseParticipantIds.size === 0) {
      setCreateExpenseError('Selecciona al menos un participante')
      return
    }

    setCreatingExpense(true)
    setCreateExpenseError(null)

    try {
      await api.createExpense(id, {
        description: expenseDescription.trim(),
        amount,
        paidById: expensePaidById,
        participantIds: [...expenseParticipantIds],
      })
      setShowExpenseModal(false)
      await loadFinancialData()
    } catch (err) {
      setCreateExpenseError(
        err instanceof Error ? err.message : 'Error al crear gasto',
      )
    } finally {
      setCreatingExpense(false)
    }
  }

  const handleDeleteExpense = async (expense: Expense) => {
    if (!id) return
    if (
      !window.confirm(
        `¿Eliminar el gasto "${expense.description}" (${formatCurrency(expense.amount, group?.currency ?? 'MXN')})?`,
      )
    ) {
      return
    }

    setDeletingExpenseId(expense.id)
    setDeleteExpenseError(null)

    try {
      await api.deleteExpense(id, expense.id)
      await loadFinancialData()
    } catch (err) {
      setDeleteExpenseError(
        err instanceof Error ? err.message : 'Error al eliminar gasto',
      )
    } finally {
      setDeletingExpenseId(null)
    }
  }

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

      {(financialError || deleteExpenseError) && (
        <div style={{ marginBottom: '1rem' }}>
          {financialError && <Alert>{financialError}</Alert>}
          {deleteExpenseError && <Alert>{deleteExpenseError}</Alert>}
        </div>
      )}

      <div className="panel section">
        <div className="panel-header panel-header-row">
          <span>Gastos</span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openExpenseModal}
            disabled={group.members.length === 0}
          >
            Agregar Gasto
          </button>
        </div>
        <div className="panel-body">
          {group.members.length === 0 ? (
            <div className="empty-state" style={{ border: 'none', padding: '1.5rem' }}>
              <p className="empty-state-text">
                Agrega miembros al grupo para registrar gastos.
              </p>
            </div>
          ) : expenses.length === 0 ? (
            <div className="empty-state" style={{ border: 'none', padding: '1.5rem' }}>
              <p className="empty-state-text">
                Aún no hay gastos registrados en este grupo.
              </p>
            </div>
          ) : (
            <div className="expense-list">
              {expenses.map((expense) => (
                <div key={expense.id} className="expense-item">
                  <div className="expense-info">
                    <span className="expense-description">
                      {expense.description}
                    </span>
                    <div className="expense-meta">
                      <span>Pagó: {expense.paidBy.name}</span>
                      <span>{formatDate(expense.date)}</span>
                      <span>
                        {expense.participants.length}{' '}
                        {expense.participants.length === 1
                          ? 'participante'
                          : 'participantes'}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="expense-amount">
                      {formatCurrency(expense.amount, group.currency)}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => void handleDeleteExpense(expense)}
                      disabled={deletingExpenseId === expense.id}
                      aria-label={`Eliminar gasto ${expense.description}`}
                    >
                      {deletingExpenseId === expense.id ? (
                        <Spinner />
                      ) : (
                        'Eliminar'
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel section">
        <div className="panel-header">Balances</div>
        <div className="panel-body">
          {activeBalances.length === 0 ? (
            <p className="balance-settled">
              Todas las cuentas están saldadas ✅
            </p>
          ) : (
            <div className="balance-list">
              {activeBalances.map((balance, index) => (
                <div
                  key={`${balance.from.id}-${balance.to.id}-${index}`}
                  className="balance-item"
                >
                  <span className="balance-text">
                    {balance.from.name} le debe{' '}
                    {formatCurrency(balance.amount, group.currency)} a{' '}
                    {balance.to.name}
                  </span>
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

      {showExpenseModal && (
        <Modal title="Agregar Gasto" onClose={() => setShowExpenseModal(false)}>
          <form className="modal-form" onSubmit={handleCreateExpense}>
            {createExpenseError && <Alert>{createExpenseError}</Alert>}

            <div className="input-group">
              <label className="input-label" htmlFor="expense-description">
                Descripción
              </label>
              <input
                id="expense-description"
                className="input"
                value={expenseDescription}
                onChange={(e) => setExpenseDescription(e.target.value)}
                placeholder="Cena, transporte, etc."
                autoFocus
                disabled={creatingExpense}
              />
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="expense-amount">
                Monto ({group.currency})
              </label>
              <input
                id="expense-amount"
                type="number"
                className="input"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                placeholder="0.00"
                min="0.01"
                step="0.01"
                disabled={creatingExpense}
              />
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="expense-paid-by">
                Pagó
              </label>
              <select
                id="expense-paid-by"
                className="select"
                value={expensePaidById}
                onChange={(e) => setExpensePaidById(e.target.value)}
                disabled={creatingExpense}
              >
                {group.members.map((member) => (
                  <option key={member.user.id} value={member.user.id}>
                    {member.user.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <span className="input-label">Participantes</span>
              <div className="participant-checkboxes">
                {group.members.map((member) => (
                  <label
                    key={member.user.id}
                    className="participant-checkbox"
                  >
                    <input
                      type="checkbox"
                      checked={expenseParticipantIds.has(member.user.id)}
                      onChange={() => toggleParticipant(member.user.id)}
                      disabled={creatingExpense}
                    />
                    {member.user.name}
                  </label>
                ))}
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowExpenseModal(false)}
                disabled={creatingExpense}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={creatingExpense}
              >
                {creatingExpense ? <Spinner /> : null}
                Guardar gasto
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
