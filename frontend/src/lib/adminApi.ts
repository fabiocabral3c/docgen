import api from './api'

// ---- Types ----

export interface AdminStats {
  totalCompanies: number
  activeCompanies: number
  totalUsers: number
  totalRevenue: number
  globalTemplates: number
  signedDocuments: number
  recentCompanies: AdminCompany[]
  planDistribution: { plan: string; count: number }[]
}

export interface AdminCompany {
  id: string
  name: string
  slug: string
  email: string
  phone?: string | null
  plan: 'documents' | 'clinic'
  isActive: boolean
  credits: number
  notes?: string | null
  createdAt: string
  updatedAt: string
  _count?: {
    users: number
    templates: number
    formLinks: number
    documents: number
  }
  users?: Array<{
    id: string
    name: string
    email: string
    role: string
    createdAt: string
  }>
  subscriptions?: Subscription[]
}

export interface Subscription {
  id: string
  companyId: string
  plan: string
  status: string
  amount: number
  startDate: string
  endDate?: string | null
  createdAt: string
  company?: { id: string; name: string }
}

export interface AdminTemplate {
  id: string
  name: string
  description?: string | null
  content: string
  category: string
  variables: string
  isGlobal: boolean
  createdAt: string
  updatedAt: string
}

// ---- Admin API ----

export const adminApi = {
  // Stats
  stats: () =>
    api.get<AdminStats>('/admin/stats').then(r => r.data),

  // Companies
  companies: (params?: { search?: string; plan?: string; status?: string }) =>
    api.get<AdminCompany[]>('/admin/companies', { params }).then(r => r.data),

  company: (id: string) =>
    api.get<AdminCompany>(`/admin/companies/${id}`).then(r => r.data),

  updateCompany: (id: string, data: Partial<AdminCompany>) =>
    api.put<AdminCompany>(`/admin/companies/${id}`, data).then(r => r.data),

  addCredits: (id: string, data: { amount: number; credits: number; paymentMethod?: string; notes?: string }) =>
    api.post(`/admin/companies/${id}/credits`, data).then(r => r.data),

  // Subscriptions
  subscriptions: (params?: { companyId?: string; status?: string }) =>
    api.get<Subscription[]>('/admin/subscriptions', { params }).then(r => r.data),

  createSubscription: (data: { companyId: string; plan: string; amount: number; startDate: string; endDate?: string }) =>
    api.post<Subscription>('/admin/subscriptions', data).then(r => r.data),

  // Global templates
  templates: (params?: { search?: string; category?: string }) =>
    api.get<AdminTemplate[]>('/admin/templates', { params }).then(r => r.data),

  createTemplate: (data: Partial<AdminTemplate>) =>
    api.post<AdminTemplate>('/admin/templates', data).then(r => r.data),

  updateTemplate: (id: string, data: Partial<AdminTemplate>) =>
    api.put<AdminTemplate>(`/admin/templates/${id}`, data).then(r => r.data),

  deleteTemplate: (id: string) =>
    api.delete(`/admin/templates/${id}`).then(r => r.data),

  // Seed first superadmin
  seed: (data: { name: string; email: string; password: string }) =>
    api.post('/admin/seed', data).then(r => r.data),
}
