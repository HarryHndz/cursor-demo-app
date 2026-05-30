import type {
  AddMemberInput,
  AddMemberWithUserInput,
  ApiErrorResponse,
  ApiSuccessResponse,
  BalanceSettlement,
  CreateExpenseInput,
  CreateGroupInput,
  CreateUserInput,
  Expense,
  GroupDetail,
  GroupListItem,
  UserListItem,
} from '../types/api'

const API_BASE = import.meta.env.VITE_API_URL ?? ''

class ApiError extends Error {
  code: string
  status: number

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  if (response.status === 204) {
    return undefined as T
  }

  const body = (await response.json()) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse

  if (!response.ok || !body.success) {
    const errorBody = body as ApiErrorResponse
    throw new ApiError(
      response.status,
      errorBody.error?.code ?? 'UNKNOWN',
      errorBody.error?.message ?? 'Error desconocido',
    )
  }

  return (body as ApiSuccessResponse<T>).data
}

export const api = {
  health: () => request<{ status: string }>('/health'),

  getUsers: () => request<UserListItem[]>('/api/users'),

  createUser: (data: CreateUserInput) =>
    request<UserListItem>('/api/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteUser: (id: string) =>
    request<void>(`/api/users/${id}`, { method: 'DELETE' }),

  getGroups: () => request<GroupListItem[]>('/api/groups'),

  createGroup: (data: CreateGroupInput) =>
    request<GroupListItem>('/api/groups', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getGroup: (id: string) => request<GroupDetail>(`/api/groups/${id}`),

  addMember: (groupId: string, data: AddMemberInput) =>
    request<unknown>(`/api/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  removeMember: (groupId: string, userId: string) =>
    request<void>(`/api/groups/${groupId}/members/${userId}`, {
      method: 'DELETE',
    }),

  addMemberWithUser: (groupId: string, data: AddMemberWithUserInput) =>
    request<unknown>(`/api/groups/${groupId}/members/with-user`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getExpenses: (groupId: string) =>
    request<Expense[]>(`/api/groups/${groupId}/expenses`),

  createExpense: (groupId: string, data: CreateExpenseInput) =>
    request<Expense>(`/api/groups/${groupId}/expenses`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteExpense: (groupId: string, expenseId: string) =>
    request<void>(`/api/groups/${groupId}/expenses/${expenseId}`, {
      method: 'DELETE',
    }),

  getBalances: (groupId: string) =>
    request<BalanceSettlement[]>(`/api/groups/${groupId}/balances`),
}

export { ApiError }
