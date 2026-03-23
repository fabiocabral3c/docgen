import { useState, useEffect } from 'react'
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, FileText, Link2, FileSignature, Sparkles, PlayCircle, Users, LogOut,
  Calendar, UserCircle, ClipboardList, Stethoscope, Syringe, Package,
  DollarSign, Receipt, CreditCard, ChevronDown, Settings, Crown, ArrowUpCircle,
} from 'lucide-react'
import { cn } from '../lib/utils'
import { useAuth } from '../contexts/AuthContext'

type Plan = 'documents' | 'clinic'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  adminOnly?: boolean
  plans?: Plan[]
}

interface NavGroup {
  label: string
  icon: React.ComponentType<{ className?: string }>
  storageKey: string
  adminOnly?: boolean
  plans?: Plan[]
  items: NavItem[]
}

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, company, logout } = useAuth()

  const isAdmin = user && ['owner', 'admin'].includes(user.role)

  // Collapsible group state from localStorage
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem('sidebar_collapsed')
      return stored ? JSON.parse(stored) : {}
    } catch { return {} }
  })

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', JSON.stringify(collapsed))
  }, [collapsed])

  function toggleGroup(key: string) {
    setCollapsed(prev => ({ ...prev, [key]: !prev[key] }))
  }

  function getInitials(name: string) {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
  }

  const roleLabels: Record<string, string> = {
    owner: 'Proprietario',
    admin: 'Admin',
    member: 'Membro',
  }

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  const plan = company?.plan || 'documents'

  const topItems: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/schedule', label: 'Agenda', icon: Calendar, plans: ['clinic'] },
    { to: '/patients', label: 'Pacientes', icon: UserCircle, plans: ['clinic'] },
    { to: '/contracts', label: 'Contratos', icon: ClipboardList, plans: ['clinic'] },
  ]

  const groups: NavGroup[] = [
    {
      label: 'Clinica',
      icon: Stethoscope,
      storageKey: 'clinica',
      plans: ['clinic'],
      items: [
        { to: '/professionals', label: 'Profissionais', icon: Users },
        { to: '/procedures', label: 'Procedimentos', icon: Syringe },
        { to: '/packages', label: 'Pacotes', icon: Package },
      ],
    },
    {
      label: 'Financeiro',
      icon: DollarSign,
      storageKey: 'financeiro',
      adminOnly: true,
      plans: ['clinic'],
      items: [
        { to: '/financial', label: 'Resumo', icon: DollarSign },
        { to: '/financial/payments', label: 'A Receber', icon: CreditCard },
        { to: '/financial/expenses', label: 'A Pagar', icon: Receipt },
      ],
    },
    {
      label: 'Documentos',
      icon: FileText,
      storageKey: 'documentos',
      items: [
        { to: '/templates', label: 'Templates', icon: FileText },
        { to: '/forms', label: 'Formularios', icon: Link2 },
      ],
    },
    {
      label: 'Configuracoes',
      icon: Settings,
      storageKey: 'config',
      items: [
        { to: '/settings/plans', label: 'Planos', icon: Crown, adminOnly: true },
        { to: '/settings/users', label: 'Usuarios', icon: Users, adminOnly: true },
        { to: '/videos', label: 'Treinamentos', icon: PlayCircle },
      ],
    },
  ]

  function renderNavLink(item: NavItem) {
    if (item.adminOnly && !isAdmin) return null
    if (item.plans && !item.plans.includes(plan as Plan)) return null
    const isActive =
      item.to === '/dashboard'
        ? location.pathname === '/dashboard'
        : item.to === '/financial'
          ? location.pathname === '/financial'
          : location.pathname.startsWith(item.to)

    return (
      <NavLink
        key={item.to}
        to={item.to}
        className={cn(
          'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all',
          isActive
            ? 'bg-primary-50 text-primary-700'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        )}
      >
        <item.icon className={cn('w-4 h-4', isActive ? 'text-primary-600' : 'text-gray-400')} />
        {item.label}
      </NavLink>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
        {/* Logo */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-gray-900 text-lg leading-none">DocGen</span>
              <p className="text-xs text-gray-400 leading-none mt-0.5">Clinicas Esteticas</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {topItems.map(item => renderNavLink(item))}

          {groups.map(group => {
            if (group.adminOnly && !isAdmin) return null
            if (group.plans && !group.plans.includes(plan as Plan)) return null
            const isOpen = !collapsed[group.storageKey]
            const hasActiveChild = group.items.some(item =>
              item.to === '/financial'
                ? location.pathname === '/financial'
                : location.pathname.startsWith(item.to)
            )

            return (
              <div key={group.storageKey} className="pt-3">
                <button
                  onClick={() => toggleGroup(group.storageKey)}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium uppercase tracking-wider transition-colors',
                    hasActiveChild ? 'text-primary-600' : 'text-gray-400 hover:text-gray-600'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <group.icon className="w-3.5 h-3.5" />
                    {group.label}
                  </div>
                  <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', !isOpen && '-rotate-90')} />
                </button>
                {isOpen && (
                  <div className="mt-1 space-y-0.5 ml-1">
                    {group.items.map(item => renderNavLink(item))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Upgrade CTA or ZapSign badge */}
        <div className="px-4 pb-3">
          {plan === 'documents' && isAdmin ? (
            <NavLink
              to="/settings/plans"
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 transition-all group"
            >
              <ArrowUpCircle className="w-5 h-5 text-white flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-white">Upgrade para Gestão</p>
                <p className="text-[10px] text-pink-100">Agenda, contratos, financeiro</p>
              </div>
            </NavLink>
          ) : (
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-primary-50">
              <FileSignature className="w-4 h-4 text-primary-600 flex-shrink-0" />
              <div>
                <p className="text-xs font-medium text-primary-700">Assinatura Digital</p>
                <p className="text-xs text-primary-500">via ZapSign</p>
              </div>
            </div>
          )}
        </div>

        {/* User info + logout */}
        {user && (
          <div className="border-t border-gray-100 p-4">
            <div className="flex items-center gap-3">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {getInitials(user.name)}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{user.name}</p>
                <p className="text-xs text-gray-400 truncate">
                  {roleLabels[user.role] || user.role} · {company?.name}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title="Sair"
                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
