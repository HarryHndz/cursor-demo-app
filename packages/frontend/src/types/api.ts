export interface ApiSuccessResponse<T> {
  success: true
  data: T
  message: string
}

export interface ApiErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export interface User {
  id: string
  name: string
  email: string | null
  avatarUrl: string | null
  createdAt: string
  updatedAt: string
}

export interface UserListItem extends User {
  membershipCount: number
}

export interface UserWithGroups extends User {
  groups: {
    id: string
    name: string
    description: string | null
    currency: string
    joinedAt: string
    membershipId: string
  }[]
}

export interface Group {
  id: string
  name: string
  description: string | null
  currency: string
  createdAt: string
  updatedAt: string
}

export interface GroupListItem extends Group {
  memberCount: number
}

export interface GroupMemberUser {
  id: string
  name: string
  email: string | null
  avatarUrl: string | null
}

export interface GroupMember {
  id: string
  joinedAt: string
  user: GroupMemberUser
}

export interface GroupDetail extends Group {
  members: GroupMember[]
}

export interface CreateUserInput {
  name: string
  email?: string
}

export interface CreateGroupInput {
  name: string
  description?: string
  currency?: string
}

export interface AddMemberInput {
  userId: string
}

export interface AddMemberWithUserInput {
  name: string
  email?: string
}

export interface ExpenseParticipant {
  userId: string
  splitAmount: number
  user: { id: string; name: string }
}

export interface Expense {
  id: string
  groupId: string
  paidById: string
  description: string
  amount: number
  date: string
  paidBy: { id: string; name: string }
  participants: ExpenseParticipant[]
}

export interface BalanceSettlement {
  from: { id: string; name: string }
  to: { id: string; name: string }
  amount: number
}

export interface CreateExpenseInput {
  description: string
  amount: number
  paidById: string
  participantIds: string[]
  date?: string
}
