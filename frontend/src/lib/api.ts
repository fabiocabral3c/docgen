import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// ---- Types ----

export interface Company {
  id: string
  name: string
  slug: string
  email: string
  createdAt: string
  updatedAt: string
  _count?: { templates: number; formLinks: number }
}

export interface TemplateVariable {
  key: string
  label: string
  type: 'text' | 'email' | 'phone' | 'date' | 'cpf' | 'select' | 'textarea'
  required: boolean
  options?: string[]
  system?: boolean // true = auto-filled from system data when available
}

export interface Template {
  id: string
  name: string
  description?: string
  content: string
  variables: string // JSON string
  companyId?: string | null
  isGlobal?: boolean
  category?: string | null
  createdAt: string
  updatedAt: string
  company?: { id: string; name: string; slug: string } | null
  _count?: { formLinks: number }
}

export interface FormLink {
  id: string
  token: string
  templateId: string
  companyId: string
  recipientName?: string
  recipientEmail?: string
  status: 'pending' | 'filled' | 'signed' | 'cancelled'
  formData?: string
  createdAt: string
  updatedAt: string
  expiresAt?: string
  template?: { id: string; name: string; description?: string }
  company?: { id: string; name: string }
  document?: Document
}

export interface Document {
  id: string
  formLinkId: string
  pdfPath: string
  zapSignId?: string
  zapSignUrl?: string
  status: 'generated' | 'sent' | 'signed' | 'cancelled'
  signers?: string
  signedAt?: string
  createdAt: string
  updatedAt: string
  formLink?: FormLink
}

export interface PublicFormData {
  token: string
  status: string
  recipientName?: string
  recipientEmail?: string
  expiresAt?: string
  prefilled?: Record<string, string>
  template: {
    id: string
    name: string
    description?: string
    variables: (TemplateVariable & { system?: boolean; prefilled?: string })[]
  }
  company: { id: string; name: string; slug: string }
}

// ---- Auth ----

export const authApi = {
  register: (data: { companyName: string; companyEmail?: string; userName: string; email: string; password: string }) =>
    api.post('/auth/register', data).then(r => r.data),

  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then(r => r.data),

  me: () =>
    api.get('/auth/me').then(r => r.data),

  logout: () =>
    api.post('/auth/logout').then(r => r.data),

  registerGoogle: (data: { companyName: string; googleToken: string }) =>
    api.post('/auth/register-google', data).then(r => r.data),
}

// ---- Users ----

export interface UserProfile {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
  createdAt: string
}

export const usersApi = {
  list: () =>
    api.get<UserProfile[]>('/users').then(r => r.data),

  create: (data: { name: string; email: string; password: string; role?: string }) =>
    api.post<UserProfile>('/users', data).then(r => r.data),

  update: (id: string, data: { name?: string; role?: string }) =>
    api.put<UserProfile>(`/users/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/users/${id}`).then(r => r.data),
}

// ---- Training Videos ----

export interface TrainingVideo {
  id: string
  title: string
  description?: string
  videoUrl: string
  thumbnail?: string
  category?: string
  duration?: string
  order: number
  isGlobal: boolean
  companyId?: string
  createdAt: string
  updatedAt: string
}

export const videosApi = {
  list: () =>
    api.get<TrainingVideo[]>('/videos').then(r => r.data),

  get: (id: string) =>
    api.get<TrainingVideo>(`/videos/${id}`).then(r => r.data),

  create: (data: {
    title: string
    description?: string
    videoUrl: string
    category?: string
    duration?: string
    order?: number
    isGlobal?: boolean
  }) => api.post<TrainingVideo>('/videos', data).then(r => r.data),

  update: (id: string, data: Partial<{
    title: string
    description: string
    videoUrl: string
    category: string
    duration: string
    order: number
    isGlobal: boolean
  }>) => api.put<TrainingVideo>(`/videos/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/videos/${id}`).then(r => r.data),

  seed: () =>
    api.post<TrainingVideo[]>('/videos/seed').then(r => r.data),
}

// ---- Companies ----

export const companiesApi = {
  create: (data: { name: string; slug: string; email: string }) =>
    api.post<Company>('/companies', data).then(r => r.data),

  list: () =>
    api.get<Company[]>('/companies').then(r => r.data),

  get: (id: string) =>
    api.get<Company>(`/companies/${id}`).then(r => r.data),

  update: (id: string, data: Partial<{ name: string; email: string }>) =>
    api.put<Company>(`/companies/${id}`, data).then(r => r.data),

  me: () => api.get('/companies/me').then(r => r.data),

  upgradePlan: (plan: 'documents' | 'clinic') =>
    api.patch('/companies/plan', { plan }).then(r => r.data),
}

// ---- Templates ----

export const templatesApi = {
  create: (data: {
    name: string
    description?: string
    content: string
    variables?: TemplateVariable[]
  }) => api.post<Template>('/templates', data).then(r => r.data),

  list: () =>
    api.get<Template[]>('/templates').then(r => r.data),

  get: (id: string) =>
    api.get<Template>(`/templates/${id}`).then(r => r.data),

  update: (
    id: string,
    data: Partial<{
      name: string
      description: string
      content: string
      variables: TemplateVariable[]
    }>
  ) => api.put<Template>(`/templates/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/templates/${id}`).then(r => r.data),

  seed: () =>
    api.post<Template>('/templates/seed').then(r => r.data),

  getVariables: (id: string) =>
    api
      .get<{ variables: TemplateVariable[]; raw: string[] }>(`/templates/${id}/variables`)
      .then(r => r.data),
}

// ---- Forms ----

export const formsApi = {
  create: (data: {
    templateId: string
    recipientName?: string
    recipientEmail?: string
  }) => api.post<FormLink>('/forms', data).then(r => r.data),

  list: () =>
    api.get<FormLink[]>('/forms').then(r => r.data),

  get: (id: string) =>
    api.get<FormLink>(`/forms/${id}`).then(r => r.data),

  getPublic: (token: string) =>
    api.get<PublicFormData>(`/forms/${token}/public`).then(r => r.data),

  submit: (token: string, data: Record<string, string>) =>
    api
      .post<{
        message: string
        document: { id: string; status: string; zapSignUrl?: string; pdfPath: string }
      }>(`/forms/${token}/submit`, data)
      .then(r => r.data),

  cancel: (id: string) =>
    api.patch<FormLink>(`/forms/${id}/cancel`).then(r => r.data),
}

// ---- Documents ----

export const documentsApi = {
  list: () =>
    api.get<Document[]>('/documents').then(r => r.data),

  get: (id: string) =>
    api.get<Document>(`/documents/${id}`).then(r => r.data),

  getStatus: (id: string) =>
    api
      .get<{ id: string; status: string; zapSignStatus?: string }>(`/documents/${id}/status`)
      .then(r => r.data),
}

// ---- Schedule Types ----

export interface ProfessionalScheduleDay {
  dayOfWeek: number
  startTime: string
  endTime: string
  isActive: boolean
  breaks: Array<{ id?: string; startTime: string; endTime: string; label?: string }>
}

export interface AvailabilityResponse {
  available: boolean
  reason?: string
  date: string
  dayOfWeek: number
  schedule?: { startTime: string; endTime: string }
  duration: number
  slots: string[]
  breaks?: Array<{ startTime: string; endTime: string }>
}

// ---- Clinic Types ----

export interface Professional {
  id: string
  companyId: string
  name: string
  email?: string | null
  phone?: string | null
  specialty: string
  licenseCode?: string | null
  bio?: string | null
  avatarUrl?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  _count?: { appointments: number }
  procedures?: Array<{ procedure: { id: string; name: string } }>
}

export interface Procedure {
  id: string
  companyId: string
  name: string
  description?: string | null
  durationMinutes: number
  price: number
  category?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PackageItem {
  id: string
  packageId: string
  procedureId: string
  quantity: number
  procedure?: { id: string; name: string; price: number; durationMinutes: number }
}

export interface Package {
  id: string
  companyId: string
  name: string
  description?: string | null
  totalPrice: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  items?: PackageItem[]
}

export interface Patient {
  id: string
  companyId: string
  name: string
  cpf?: string | null
  birthDate?: string | null
  gender?: string | null
  phone?: string | null
  email?: string | null
  address?: string | null
  notes?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  _count?: { contracts: number; appointments: number; records: number }
}

export interface ContractSession {
  id: string
  contractId: string
  contractItemId: string
  sessionNumber: number
  status: string
  appointmentId?: string | null
  appointment?: {
    id: string
    scheduledAt: string
    status: string
    professional?: { name: string }
  } | null
  contractItem?: {
    id: string
    procedure: { id: string; name: string }
  }
}

export interface ContractItem {
  id: string
  contractId: string
  procedureId: string
  quantity: number
  unitPrice: number
  procedure?: { id: string; name: string; durationMinutes?: number }
  sessions?: ContractSession[]
}

export interface Contract {
  id: string
  companyId: string
  patientId: string
  professionalId?: string | null
  packageId?: string | null
  status: string
  totalAmount: number
  paidAmount: number
  notes?: string | null
  signedAt?: string | null
  createdAt: string
  updatedAt: string
  patient?: { id: string; name: string; cpf?: string; phone?: string; email?: string }
  professional?: { id: string; name: string; specialty?: string } | null
  package?: { id: string; name: string } | null
  items?: ContractItem[]
  sessions?: ContractSession[]
  payments?: Payment[]
  _count?: { sessions: number; payments: number }
}

export interface Appointment {
  id: string
  companyId: string
  patientId: string
  professionalId: string
  procedureId?: string | null
  contractSessionId?: string | null
  scheduledAt: string
  durationMinutes: number
  status: string
  notes?: string | null
  cancellationReason?: string | null
  createdAt: string
  updatedAt: string
  patient?: { id: string; name: string; phone?: string; email?: string }
  professional?: { id: string; name: string; specialty?: string }
  procedure?: { id: string; name: string; durationMinutes?: number } | null
  contractSession?: { id: string; sessionNumber: number; contractId: string } | null
  record?: MedicalRecord | null
}

export interface MedicalRecord {
  id: string
  companyId: string
  patientId: string
  professionalId: string
  appointmentId?: string | null
  title?: string | null
  content: string
  attachments?: string | null
  createdAt: string
  updatedAt: string
  patient?: { id: string; name: string }
  professional?: { id: string; name: string }
  appointment?: { id: string; scheduledAt: string } | null
}

export interface Payment {
  id: string
  companyId: string
  contractId: string
  amount: number
  method: string
  installments: number
  status: string
  paidAt?: string | null
  dueDate?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  contract?: { id: string; patient: { id: string; name: string } }
}

export interface Expense {
  id: string
  companyId: string
  description: string
  amount: number
  category?: string | null
  dueDate?: string | null
  paidAt?: string | null
  status: string
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface DocumentRequirement {
  id: string
  companyId: string
  procedureId?: string | null
  packageId?: string | null
  templateId: string
  documentType: string
  label?: string | null
  triggerOn: string
  order: number
  isRequired: boolean
  createdAt: string
  template?: { id: string; name: string; description?: string }
}

export interface ContractDocument {
  id: string
  contractId: string
  requirementId: string
  formLinkId?: string | null
  status: string
  sentAt?: string | null
  createdAt: string
  updatedAt: string
  requirement?: DocumentRequirement
  formLink?: { id: string; token: string; status: string; recipientName?: string; recipientEmail?: string }
}

export interface Orientation {
  id: string
  companyId: string
  procedureId?: string | null
  packageId?: string | null
  title: string
  content: string
  videoUrl?: string | null
  type: string
  order: number
  createdAt: string
  updatedAt: string
}

export interface FinancialSummary {
  revenue: number
  expenses: number
  netResult: number
  pendingReceivables: number
  overdueReceivables: number
  contractsActive: number
  contractsCompleted: number
  topProcedures: Array<{ name: string; count: number }>
}

// ---- Professionals API ----

export const professionalsApi = {
  list: () => api.get<Professional[]>('/professionals').then(r => r.data),
  get: (id: string) => api.get<Professional>(`/professionals/${id}`).then(r => r.data),
  create: (data: Partial<Professional>) => api.post<Professional>('/professionals', data).then(r => r.data),
  update: (id: string, data: Partial<Professional>) => api.put<Professional>(`/professionals/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/professionals/${id}`).then(r => r.data),
  getSchedule: (id: string) => api.get<ProfessionalScheduleDay[]>(`/professionals/${id}/schedule`).then(r => r.data),
  updateSchedule: (id: string, schedule: ProfessionalScheduleDay[]) =>
    api.put(`/professionals/${id}/schedule`, { schedule }).then(r => r.data),
  getAvailability: (id: string, params: { date: string; duration?: number; procedureId?: string }) =>
    api.get<AvailabilityResponse>(`/professionals/${id}/availability`, { params }).then(r => r.data),
  getProcedures: (id: string) =>
    api.get<Procedure[]>(`/professionals/${id}/procedures`).then(r => r.data),
  updateProcedures: (id: string, procedureIds: string[]) =>
    api.put<Procedure[]>(`/professionals/${id}/procedures`, { procedureIds }).then(r => r.data),
}

// ---- Procedures API ----

export const proceduresApi = {
  list: (category?: string) => api.get<Procedure[]>('/procedures', { params: category ? { category } : {} }).then(r => r.data),
  get: (id: string) => api.get<Procedure>(`/procedures/${id}`).then(r => r.data),
  create: (data: Partial<Procedure>) => api.post<Procedure>('/procedures', data).then(r => r.data),
  update: (id: string, data: Partial<Procedure>) => api.put<Procedure>(`/procedures/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/procedures/${id}`).then(r => r.data),
}

// ---- Packages API ----

export const packagesApi = {
  list: () => api.get<Package[]>('/packages').then(r => r.data),
  get: (id: string) => api.get<Package>(`/packages/${id}`).then(r => r.data),
  create: (data: { name: string; description?: string; totalPrice: number; items: Array<{ procedureId: string; quantity: number }> }) =>
    api.post<Package>('/packages', data).then(r => r.data),
  update: (id: string, data: any) => api.put<Package>(`/packages/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/packages/${id}`).then(r => r.data),
}

// ---- Patients API ----

export const patientsApi = {
  list: (q?: string) => api.get<Patient[]>('/patients', { params: q ? { q } : {} }).then(r => r.data),
  get: (id: string) => api.get<Patient>(`/patients/${id}`).then(r => r.data),
  create: (data: Partial<Patient>) => api.post<Patient>('/patients', data).then(r => r.data),
  update: (id: string, data: Partial<Patient>) => api.put<Patient>(`/patients/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/patients/${id}`).then(r => r.data),
  contracts: (id: string) => api.get<Contract[]>(`/patients/${id}/contracts`).then(r => r.data),
  appointments: (id: string) => api.get<Appointment[]>(`/patients/${id}/appointments`).then(r => r.data),
  records: (id: string) => api.get<MedicalRecord[]>(`/patients/${id}/records`).then(r => r.data),
}

// ---- Contracts API ----

export const contractsApi = {
  list: (params?: { status?: string; patientId?: string }) =>
    api.get<Contract[]>('/contracts', { params }).then(r => r.data),
  get: (id: string) => api.get<Contract>(`/contracts/${id}`).then(r => r.data),
  create: (data: any) => api.post<Contract>('/contracts', data).then(r => r.data),
  update: (id: string, data: any) => api.put<Contract>(`/contracts/${id}`, data).then(r => r.data),
  sessions: (id: string) => api.get<ContractSession[]>(`/contracts/${id}/sessions`).then(r => r.data),
  addPayment: (id: string, data: any) => api.post<Payment>(`/contracts/${id}/payments`, data).then(r => r.data),
  payments: (id: string) => api.get<Payment[]>(`/contracts/${id}/payments`).then(r => r.data),
  cancel: (id: string) => api.patch<Contract>(`/contracts/${id}/cancel`).then(r => r.data),
  contractDocuments: (id: string) => api.get<ContractDocument[]>(`/contracts/${id}/documents`).then(r => r.data),
  sendDocument: (contractId: string, docId: string) =>
    api.post<ContractDocument>(`/contracts/${contractId}/documents/${docId}/send`).then(r => r.data),
  sendAllDocuments: (contractId: string) =>
    api.post<ContractDocument[]>(`/contracts/${contractId}/documents/send-all`).then(r => r.data),
}

// ---- Requirements & Orientations API ----

export const requirementsApi = {
  // Document requirements
  listForProcedure: (procedureId: string) =>
    api.get<DocumentRequirement[]>(`/procedures/${procedureId}/requirements`).then(r => r.data),
  addToProcedure: (procedureId: string, data: Partial<DocumentRequirement>) =>
    api.post<DocumentRequirement>(`/procedures/${procedureId}/requirements`, data).then(r => r.data),
  listForPackage: (packageId: string) =>
    api.get<DocumentRequirement[]>(`/packages/${packageId}/requirements`).then(r => r.data),
  addToPackage: (packageId: string, data: Partial<DocumentRequirement>) =>
    api.post<DocumentRequirement>(`/packages/${packageId}/requirements`, data).then(r => r.data),
  update: (id: string, data: Partial<DocumentRequirement>) =>
    api.put<DocumentRequirement>(`/requirements/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/requirements/${id}`).then(r => r.data),

  // Orientations
  listOrientationsForProcedure: (procedureId: string) =>
    api.get<Orientation[]>(`/procedures/${procedureId}/orientations`).then(r => r.data),
  addOrientationToProcedure: (procedureId: string, data: Partial<Orientation>) =>
    api.post<Orientation>(`/procedures/${procedureId}/orientations`, data).then(r => r.data),
  listOrientationsForPackage: (packageId: string) =>
    api.get<Orientation[]>(`/packages/${packageId}/orientations`).then(r => r.data),
  addOrientationToPackage: (packageId: string, data: Partial<Orientation>) =>
    api.post<Orientation>(`/packages/${packageId}/orientations`, data).then(r => r.data),
  updateOrientation: (id: string, data: Partial<Orientation>) =>
    api.put<Orientation>(`/orientations/${id}`, data).then(r => r.data),
  deleteOrientation: (id: string) => api.delete(`/orientations/${id}`).then(r => r.data),
}

// ---- Appointments API ----

export const appointmentsApi = {
  list: (params?: { start?: string; end?: string; professionalId?: string; patientId?: string; status?: string }) =>
    api.get<Appointment[]>('/appointments', { params }).then(r => r.data),
  get: (id: string) => api.get<Appointment>(`/appointments/${id}`).then(r => r.data),
  create: (data: any) => api.post<Appointment>('/appointments', data).then(r => r.data),
  update: (id: string, data: any) => api.put<Appointment>(`/appointments/${id}`, data).then(r => r.data),
  updateStatus: (id: string, data: { status: string; cancellationReason?: string }) =>
    api.patch<Appointment>(`/appointments/${id}/status`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/appointments/${id}`).then(r => r.data),
}

// ---- Records API ----

export const recordsApi = {
  list: (params?: { patientId?: string; professionalId?: string }) =>
    api.get<MedicalRecord[]>('/records', { params }).then(r => r.data),
  get: (id: string) => api.get<MedicalRecord>(`/records/${id}`).then(r => r.data),
  create: (data: any) => api.post<MedicalRecord>('/records', data).then(r => r.data),
  update: (id: string, data: any) => api.put<MedicalRecord>(`/records/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/records/${id}`).then(r => r.data),
}

// ---- Financial API ----

export const financialApi = {
  payments: (params?: { status?: string; contractId?: string; start?: string; end?: string }) =>
    api.get<Payment[]>('/payments', { params }).then(r => r.data),
  confirmPayment: (id: string) => api.patch<Payment>(`/payments/${id}/confirm`).then(r => r.data),
  refundPayment: (id: string) => api.patch<Payment>(`/payments/${id}/refund`).then(r => r.data),
  expenses: (params?: { status?: string; category?: string; start?: string; end?: string }) =>
    api.get<Expense[]>('/expenses', { params }).then(r => r.data),
  createExpense: (data: Partial<Expense>) => api.post<Expense>('/expenses', data).then(r => r.data),
  updateExpense: (id: string, data: Partial<Expense>) => api.put<Expense>(`/expenses/${id}`, data).then(r => r.data),
  payExpense: (id: string) => api.patch<Expense>(`/expenses/${id}/pay`).then(r => r.data),
  deleteExpense: (id: string) => api.delete(`/expenses/${id}`).then(r => r.data),
  summary: (params?: { start?: string; end?: string }) =>
    api.get<FinancialSummary>('/financial/summary', { params }).then(r => r.data),
}

export default api
