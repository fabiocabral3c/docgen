import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '../lib/api'

interface User {
  id: string
  name: string
  email: string
  role: string
  avatar?: string
}

interface Company {
  id: string
  name: string
  slug: string
  plan: 'documents' | 'clinic'
}

interface AuthContextType {
  user: User | null
  company: Company | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  setAuthData: (token: string, user: User, company: Company | null) => void
  updateCompany: (company: Company) => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [company, setCompany] = useState<Company | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem('docgen_token')
    if (storedToken) {
      api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`
      api.get('/auth/me')
        .then(res => {
          setUser(res.data.user)
          setCompany(res.data.company)
          setToken(storedToken)
        })
        .catch(() => {
          localStorage.removeItem('docgen_token')
          delete api.defaults.headers.common['Authorization']
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const setAuthData = (newToken: string, newUser: User, newCompany: Company | null) => {
    localStorage.setItem('docgen_token', newToken)
    api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    setToken(newToken)
    setUser(newUser)
    setCompany(newCompany)
  }

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password })
    setAuthData(res.data.token, res.data.user, res.data.company)
  }

  const updateCompany = (newCompany: Company) => {
    setCompany(newCompany)
  }

  const logout = async () => {
    await api.post('/auth/logout').catch(() => {})
    localStorage.removeItem('docgen_token')
    delete api.defaults.headers.common['Authorization']
    setToken(null)
    setUser(null)
    setCompany(null)
  }

  return (
    <AuthContext.Provider value={{ user, company, token, loading, login, logout, setAuthData, updateCompany }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
