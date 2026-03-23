import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Templates from './pages/Templates'
import TemplateEditor from './pages/TemplateEditor'
import FormLinks from './pages/FormLinks'
import PublicForm from './pages/PublicForm'
import Login from './pages/Login'
import Register from './pages/Register'
import Videos from './pages/Videos'
import DocumentViewer from './pages/DocumentViewer'
import UsersPage from './pages/Users'
import LandingPage from './pages/LandingPage'
import Professionals from './pages/clinic/Professionals'
import Procedures from './pages/clinic/Procedures'
import Packages from './pages/clinic/Packages'
import Patients from './pages/patients/Patients'
import PatientForm from './pages/patients/PatientForm'
import PatientProfile from './pages/patients/PatientProfile'
import Contracts from './pages/contracts/Contracts'
import ContractWizard from './pages/contracts/ContractWizard'
import ContractDetail from './pages/contracts/ContractDetail'
import Schedule from './pages/schedule/Schedule'
import Financial from './pages/financial/Financial'
import Payments from './pages/financial/Payments'
import Expenses from './pages/financial/Expenses'
import Plans from './pages/Plans'
import AdminLayout from './components/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminCompanies from './pages/admin/AdminCompanies'
import AdminTemplates from './pages/admin/AdminTemplates'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500"></div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function ClinicRoute({ children }: { children: React.ReactNode }) {
  const { company } = useAuth()
  if (company?.plan !== 'clinic') return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function SuperAdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    )
  }
  if (!user || user.role !== 'superadmin') return <Navigate to="/login" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      {/* Landing page */}
      <Route path="/" element={<LandingPage />} />

      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Public form - no sidebar, no auth required */}
      <Route path="/form/:token" element={<PublicForm />} />

      {/* Protected app routes with sidebar layout */}
      <Route
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/templates/new" element={<TemplateEditor />} />
        <Route path="/templates/:id/edit" element={<TemplateEditor />} />
        <Route path="/forms" element={<FormLinks />} />
        <Route path="/videos" element={<Videos />} />
        <Route path="/documents/:id/view" element={<DocumentViewer />} />
        <Route path="/settings/users" element={<UsersPage />} />
        <Route path="/settings/plans" element={<Plans />} />

        {/* Clinic-only routes */}
        <Route path="/professionals" element={<ClinicRoute><Professionals /></ClinicRoute>} />
        <Route path="/procedures" element={<ClinicRoute><Procedures /></ClinicRoute>} />
        <Route path="/packages" element={<ClinicRoute><Packages /></ClinicRoute>} />
        <Route path="/patients" element={<ClinicRoute><Patients /></ClinicRoute>} />
        <Route path="/patients/new" element={<ClinicRoute><PatientForm /></ClinicRoute>} />
        <Route path="/patients/:id" element={<ClinicRoute><PatientProfile /></ClinicRoute>} />
        <Route path="/patients/:id/edit" element={<ClinicRoute><PatientForm /></ClinicRoute>} />
        <Route path="/contracts" element={<ClinicRoute><Contracts /></ClinicRoute>} />
        <Route path="/contracts/new" element={<ClinicRoute><ContractWizard /></ClinicRoute>} />
        <Route path="/contracts/:id" element={<ClinicRoute><ContractDetail /></ClinicRoute>} />
        <Route path="/schedule" element={<ClinicRoute><Schedule /></ClinicRoute>} />
        <Route path="/financial" element={<ClinicRoute><Financial /></ClinicRoute>} />
        <Route path="/financial/payments" element={<ClinicRoute><Payments /></ClinicRoute>} />
        <Route path="/financial/expenses" element={<ClinicRoute><Expenses /></ClinicRoute>} />
      </Route>

      {/* Admin portal */}
      <Route
        element={
          <SuperAdminRoute>
            <AdminLayout />
          </SuperAdminRoute>
        }
      >
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/companies" element={<AdminCompanies />} />
        <Route path="/admin/templates" element={<AdminTemplates />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
