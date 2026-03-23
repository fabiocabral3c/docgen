import { useState, useEffect } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import api from '../lib/api'

export default function Register() {
  const [step, setStep] = useState(1)
  const [companyName, setCompanyName] = useState('')
  const [companyEmail, setCompanyEmail] = useState('')
  const [userName, setUserName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleToken, setGoogleToken] = useState<string | null>(null)
  const [googleUserName, setGoogleUserName] = useState('')

  const { setAuthData } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const googleParam = searchParams.get('google')
    if (googleParam) {
      try {
        const decoded = JSON.parse(atob(googleParam))
        setGoogleToken(googleParam)
        setGoogleUserName(decoded.name || '')
        setEmail(decoded.email || '')
        // Skip to step 1 but only show company name
      } catch {
        setError('Token Google inválido')
      }
    }
  }, [searchParams])

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault()
    if (!companyName.trim()) {
      setError('Nome da clínica é obrigatório')
      return
    }
    setError('')
    setStep(2)
  }

  const handleStep2 = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (googleToken) {
      // Google flow - just need company name
      setLoading(true)
      try {
        const res = await api.post('/auth/register-google', {
          companyName,
          googleToken,
        })
        setAuthData(res.data.token, res.data.user, res.data.company)
        setStep(3)
        setTimeout(() => navigate('/dashboard'), 2000)
      } catch (err: any) {
        setError(err.response?.data?.error || 'Erro ao cadastrar')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!userName.trim()) {
      setError('Seu nome é obrigatório')
      return
    }
    if (!email.trim()) {
      setError('Email é obrigatório')
      return
    }
    if (password.length < 6) {
      setError('Senha deve ter pelo menos 6 caracteres')
      return
    }
    if (password !== confirmPassword) {
      setError('Senhas não conferem')
      return
    }

    setLoading(true)
    try {
      const res = await api.post('/auth/register', {
        companyName,
        companyEmail: companyEmail || email,
        userName,
        email,
        password,
      })
      setAuthData(res.data.token, res.data.user, res.data.company)
      setStep(3)
      setTimeout(() => navigate('/dashboard'), 2000)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Erro ao cadastrar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-rose-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-rose-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">D</span>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">DocGen</span>
          </div>
          <p className="text-gray-500 text-sm">Cadastre sua clínica gratuitamente</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Step indicators */}
          {step < 3 && (
            <div className="flex items-center gap-2 mb-6">
              {[1, 2].map(s => (
                <div key={s} className="flex items-center gap-2 flex-1">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    step >= s
                      ? 'bg-gradient-to-br from-pink-500 to-rose-600 text-white'
                      : 'bg-gray-100 text-gray-400'
                  }`}>
                    {s}
                  </div>
                  <span className={`text-xs font-medium hidden sm:inline ${step >= s ? 'text-pink-600' : 'text-gray-400'}`}>
                    {s === 1 ? 'Dados da Clínica' : 'Seu Acesso'}
                  </span>
                  {s < 2 && <div className={`flex-1 h-px ${step > s ? 'bg-pink-300' : 'bg-gray-200'}`} />}
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          {/* Step 3 - Success */}
          {step === 3 && (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Clínica cadastrada com sucesso!</h2>
              <p className="text-gray-500 text-sm">Redirecionando para o dashboard...</p>
              <div className="mt-4 flex justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-pink-500"></div>
              </div>
            </div>
          )}

          {/* Step 1 - Clinic Data */}
          {step === 1 && (
            <form onSubmit={handleStep1} className="space-y-4">
              <div>
                <h1 className="text-xl font-semibold text-gray-800 mb-1">Dados da Clínica</h1>
                <p className="text-sm text-gray-500 mb-4">Como se chama sua clínica ou negócio?</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Clínica *</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent"
                  placeholder="Ex: Clínica Beleza Natural"
                  required
                />
              </div>

              {!googleToken && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email da Clínica (opcional)</label>
                  <input
                    type="email"
                    value={companyEmail}
                    onChange={e => setCompanyEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent"
                    placeholder="contato@clinica.com.br"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-pink-500 to-rose-600 text-white font-semibold rounded-xl hover:from-pink-600 hover:to-rose-700 transition-all duration-200"
              >
                Continuar
              </button>
            </form>
          )}

          {/* Step 2 - User Access */}
          {step === 2 && (
            <form onSubmit={handleStep2} className="space-y-4">
              <div>
                <h1 className="text-xl font-semibold text-gray-800 mb-1">Seu Acesso</h1>
                <p className="text-sm text-gray-500 mb-4">
                  {googleToken
                    ? `Bem-vinda, ${googleUserName}! Confirme sua conta.`
                    : 'Crie suas credenciais de acesso.'}
                </p>
              </div>

              {googleToken ? (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
                  <svg width="20" height="20" viewBox="0 0 24 24" className="flex-shrink-0">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-blue-800">{googleUserName}</p>
                    <p className="text-xs text-blue-600">{email}</p>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Seu Nome *</label>
                    <input
                      type="text"
                      value={userName}
                      onChange={e => setUserName(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent"
                      placeholder="Seu nome completo"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent"
                      placeholder="seu@email.com"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Senha *</label>
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent"
                      placeholder="Mínimo 6 caracteres"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar Senha *</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setStep(1); setError('') }}
                  className="flex-1 py-3 border border-gray-200 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-all duration-200"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 bg-gradient-to-r from-pink-500 to-rose-600 text-white font-semibold rounded-xl hover:from-pink-600 hover:to-rose-700 transition-all duration-200 disabled:opacity-50"
                >
                  {loading ? 'Cadastrando...' : 'Cadastrar'}
                </button>
              </div>
            </form>
          )}

          {step < 3 && (
            <p className="text-center text-sm text-gray-500 mt-6">
              Já tem conta?{' '}
              <Link to="/login" className="text-pink-600 font-medium hover:underline">
                Entrar
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
