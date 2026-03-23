import { useState, useEffect } from 'react'
import { useNavigate } from "react-router-dom"

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [email, setEmail] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollTo = (id: string) => {
    setMenuOpen(false)
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-white font-sans" style={{ scrollBehavior: 'smooth' }}>
      {/* ── GLOBAL STYLES ── */}
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-12px); }
        }
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.6; }
          50%       { opacity: 1; }
        }
        .fade-up { animation: fadeUp 0.7s ease both; }
        .fade-up-d1 { animation: fadeUp 0.7s 0.1s ease both; }
        .fade-up-d2 { animation: fadeUp 0.7s 0.2s ease both; }
        .fade-up-d3 { animation: fadeUp 0.7s 0.3s ease both; }
        .fade-up-d4 { animation: fadeUp 0.7s 0.4s ease both; }
        .float-anim { animation: float 3.5s ease-in-out infinite; }
        .pulse-soft { animation: pulse-soft 2.5s ease-in-out infinite; }
        .hero-grid {
          background-image:
            radial-gradient(circle, rgba(236,72,153,0.08) 1px, transparent 1px);
          background-size: 32px 32px;
        }
        .gradient-text {
          background: linear-gradient(135deg, #ec4899, #e11d48);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .gradient-text-purple {
          background: linear-gradient(135deg, #8b5cf6, #6d28d9);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .blob {
          border-radius: 50% 60% 70% 40% / 50% 40% 60% 70%;
        }
        .step-connector {
          background: linear-gradient(to right, #ec4899, #e11d48);
        }
        .card-hover {
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .card-hover:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(236,72,153,0.15);
        }
        .card-hover-purple:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(139,92,246,0.15);
        }
        .pricing-popular {
          background: linear-gradient(135deg, #ec4899 0%, #e11d48 100%);
        }
        .pricing-popular-purple {
          background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);
        }
        .doc-highlight {
          background: rgba(236,72,153,0.12);
          border-left: 3px solid #ec4899;
        }
      `}</style>

      {/* ══════════════════════════════════════════
          1. NAVBAR
      ══════════════════════════════════════════ */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled ? 'backdrop-blur-md bg-white/85 shadow-sm' : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}>
                <span className="text-white text-lg">✨</span>
              </div>
              <span className="text-xl font-bold text-gray-900">DocGen</span>
            </div>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-8">
              {[
                { label: 'Documentos', id: 'documentos' },
                { label: 'Gestao', id: 'gestao' },
                { label: 'Precos', id: 'pricing-docs' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className="text-gray-600 hover:text-pink-500 font-medium transition-colors duration-200 text-sm"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* CTA */}
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => navigate('/login')}
                className="px-5 py-2.5 rounded-xl text-gray-700 text-sm font-semibold transition-all duration-200 hover:bg-gray-100"
              >
                Entrar
              </button>
              <button
                onClick={() => navigate('/register')}
                className="px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-all duration-200 hover:opacity-90 hover:shadow-lg hover:shadow-pink-200"
                style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
              >
                Criar conta
              </button>
            </div>

            {/* Hamburger */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
              aria-label="Menu"
            >
              {menuOpen ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 shadow-lg">
            <div className="px-4 py-4 space-y-3">
              {[
                { label: 'Documentos', id: 'documentos' },
                { label: 'Gestao', id: 'gestao' },
                { label: 'Precos', id: 'pricing-docs' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className="block w-full text-left py-2.5 text-gray-700 font-medium border-b border-gray-50 last:border-0"
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={() => navigate('/login')}
                className="w-full mt-2 px-5 py-3 rounded-xl text-gray-700 font-semibold border border-gray-200"
              >
                Entrar
              </button>
              <button
                onClick={() => navigate('/register')}
                className="w-full mt-2 px-5 py-3 rounded-xl text-white font-semibold"
                style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
              >
                Criar conta
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* ══════════════════════════════════════════
          2. HERO SECTION
      ══════════════════════════════════════════ */}
      <section className="relative min-h-screen flex items-center overflow-hidden hero-grid pt-16" style={{ background: 'linear-gradient(135deg, #fff0f6 0%, #fff5f7 40%, #fdf2f8 100%)' }}>
        {/* Blobs */}
        <div className="absolute top-20 -left-32 w-96 h-96 blob opacity-40 pulse-soft" style={{ background: 'linear-gradient(135deg, rgba(236,72,153,0.3), rgba(225,29,72,0.15))' }} />
        <div className="absolute bottom-10 -right-24 w-80 h-80 blob opacity-30 pulse-soft" style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.2), rgba(236,72,153,0.2))', animationDelay: '1.2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] blob opacity-10" style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.4), transparent)' }} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center py-16 lg:py-24">
            {/* Text */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pink-50 border border-pink-100 mb-6 fade-up">
                <span className="text-pink-500 text-sm">✨</span>
                <span className="text-pink-600 text-sm font-semibold">Documentos + Gestao para clinicas</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight tracking-tight mb-4 fade-up-d1">
                Documentos seguros.{' '}
                <span className="gradient-text">Clinica organizada.</span>
                <br />
                <span className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-700">
                  Tudo que sua clinica de estetica precisa em um so lugar.
                </span>
              </h1>

              <p className="text-lg text-gray-500 leading-relaxed mb-8 max-w-xl mx-auto lg:mx-0 fade-up-d2">
                Contratos com assinatura eletronica, agenda inteligente, prontuario, financeiro e muito mais. Comece pelos documentos ou va direto para a gestao completa.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-10 fade-up-d3">
                <button
                  onClick={() => navigate('/register')}
                  className="px-8 py-4 rounded-2xl text-white font-bold text-lg transition-all duration-200 hover:opacity-90 hover:shadow-xl hover:shadow-pink-200 hover:-translate-y-0.5"
                  style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
                >
                  Comecar gratis →
                </button>
                <button
                  onClick={() => scrollTo('how-it-works')}
                  className="px-8 py-4 rounded-2xl font-bold text-lg border-2 border-pink-300 text-pink-600 bg-white hover:bg-pink-50 transition-all duration-200 hover:-translate-y-0.5"
                >
                  Ver como funciona
                </button>
              </div>

              {/* Trust badges */}
              <div className="flex flex-wrap justify-center lg:justify-start gap-4 fade-up-d4">
                {['✓ Menos de R$1 por documento', '✓ Gestao completa', '✓ Valido juridicamente'].map((badge) => (
                  <span key={badge} className="flex items-center gap-1.5 text-sm font-medium text-gray-600 bg-white/70 px-3 py-1.5 rounded-full shadow-sm border border-gray-100">
                    {badge}
                  </span>
                ))}
              </div>
            </div>

            {/* Phone mockup */}
            <div className="flex justify-center items-center float-anim">
              <div className="relative">
                {/* Glow behind phone */}
                <div className="absolute inset-0 -m-8 rounded-[3rem] blur-2xl opacity-30" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }} />

                {/* Phone frame */}
                <div className="relative w-[260px] sm:w-[300px] h-[520px] sm:h-[580px] rounded-[2.5rem] border-4 border-gray-800 bg-white shadow-2xl overflow-hidden">
                  {/* Status bar */}
                  <div className="h-8 bg-gray-800 flex items-center justify-between px-5">
                    <span className="text-white text-xs">9:41</span>
                    <div className="w-20 h-4 bg-gray-700 rounded-full" />
                    <div className="flex gap-1">
                      <div className="w-3 h-2 bg-white rounded-sm opacity-80" />
                      <div className="w-1.5 h-2 bg-white rounded-sm opacity-60" />
                    </div>
                  </div>

                  {/* Screen content */}
                  <div className="flex-1 overflow-hidden" style={{ background: 'linear-gradient(180deg, #fff0f6 0%, #ffffff 100%)', height: 'calc(100% - 2rem)' }}>
                    {/* App header */}
                    <div className="px-4 py-3 flex items-center gap-2 border-b border-pink-50">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}>
                        <span className="text-white text-xs">✨</span>
                      </div>
                      <span className="text-sm font-bold text-gray-800">DocGen</span>
                    </div>

                    {/* Form content */}
                    <div className="px-4 py-4 space-y-3">
                      <div className="text-xs font-bold text-gray-800 text-center mb-4">Termo de Consentimento</div>

                      {/* Fake form fields */}
                      {['Nome completo', 'CPF', 'Data de nascimento'].map((label) => (
                        <div key={label}>
                          <div className="text-xs text-gray-400 mb-1">{label}</div>
                          <div className="h-8 bg-gray-50 border border-gray-200 rounded-lg" />
                        </div>
                      ))}

                      {/* Procedure field */}
                      <div>
                        <div className="text-xs text-gray-400 mb-1">Procedimento</div>
                        <div className="h-8 bg-pink-50 border border-pink-200 rounded-lg flex items-center px-2">
                          <span className="text-xs text-pink-400">Botox labial</span>
                        </div>
                      </div>

                      {/* Consent text preview */}
                      <div className="bg-gray-50 rounded-xl p-2.5 space-y-1">
                        <div className="h-1.5 bg-gray-200 rounded w-full" />
                        <div className="h-1.5 bg-gray-200 rounded w-5/6" />
                        <div className="h-1.5 bg-gray-200 rounded w-4/6" />
                        <div className="h-1.5 bg-pink-200 rounded w-full" />
                        <div className="h-1.5 bg-gray-200 rounded w-3/4" />
                      </div>

                      {/* Sign button */}
                      <button className="w-full py-2.5 rounded-xl text-white text-xs font-bold" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}>
                        Assinar documento
                      </button>

                      {/* Status badge */}
                      <div className="flex items-center justify-center gap-1.5 mt-2">
                        <div className="w-2 h-2 rounded-full bg-green-400" />
                        <span className="text-xs text-gray-400">Conexao segura · SSL</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating badge: signed */}
                <div className="absolute -right-6 top-20 bg-white rounded-2xl shadow-xl px-3 py-2 flex items-center gap-2 border border-green-100">
                  <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-500 text-sm">✅</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-800">Assinado!</div>
                    <div className="text-xs text-gray-400">ha 2 min</div>
                  </div>
                </div>

                {/* Floating badge: PDF */}
                <div className="absolute -left-8 bottom-24 bg-white rounded-2xl shadow-xl px-3 py-2 flex items-center gap-2 border border-pink-100">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}>
                    <span className="text-white text-xs">📄</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-gray-800">PDF gerado</div>
                    <div className="text-xs text-gray-400">automatico</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          3. PROBLEM SECTION
      ══════════════════════════════════════════ */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Voce ainda faz isso? 🤦‍♀️
            </h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">
              A maioria das clinicas ainda perde tempo e corre riscos com processos manuais.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-14">
            {[
              {
                emoji: '📄',
                title: 'Contratos em Word editados manualmente',
                desc: 'Erros de digitacao, inconsistencias nas clausulas, retrabalho a cada novo paciente.',
                bg: 'bg-red-50',
                border: 'border-red-100',
              },
              {
                emoji: '✍️',
                title: 'Impressao + assinatura fisica',
                desc: 'Paciente some, documento se perde, sem rastreamento. E ainda gasta papel e tinta.',
                bg: 'bg-orange-50',
                border: 'border-orange-100',
              },
              {
                emoji: '📁',
                title: 'Documentos espalhados no computador',
                desc: 'Sem historico organizado, sem seguranca contra perda, sem controle do que esta assinado.',
                bg: 'bg-yellow-50',
                border: 'border-yellow-100',
              },
            ].map((item) => (
              <div key={item.title} className={`${item.bg} border ${item.border} rounded-2xl p-6 card-hover`}>
                <div className="text-4xl mb-4">{item.emoji}</div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">{item.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Arrow and bridge */}
          <div className="flex flex-col items-center gap-4">
            <div className="text-3xl animate-bounce">↓</div>
            <div
              className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl text-white font-bold text-lg shadow-lg cursor-pointer transition-all duration-200 hover:shadow-xl hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
              onClick={() => scrollTo('documentos')}
            >
              Existe uma forma melhor →
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          4. DOCGEN DOCUMENTOS SECTION
      ══════════════════════════════════════════ */}
      <section id="documentos" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-pink-600 bg-pink-50 text-sm font-semibold mb-4">DocGen Documentos</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Assinatura de Documentos <span className="gradient-text">Inteligente</span>
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              Automatize todo o fluxo documental da sua clinica: do template ao documento assinado, sem papel, sem retrabalho.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                emoji: '📝',
                title: 'Templates por Especialistas',
                desc: 'Contratos, termos de consentimento e anamneses criados por advogados especializados em estetica.',
              },
              {
                emoji: '🔗',
                title: 'Link de Preenchimento',
                desc: 'Envie um link para a paciente preencher no celular. Responsivo, bonito e intuitivo.',
              },
              {
                emoji: '⚡',
                title: 'PDF Automatico',
                desc: 'Os dados preenchidos sao inseridos no documento automaticamente. Zero retrabalho.',
              },
              {
                emoji: '✅',
                title: 'Assinatura Eletronica (ZapSign)',
                desc: 'Integrado com ZapSign. Assinatura com validade juridica sem imprimir nada.',
              },
              {
                emoji: '🎓',
                title: 'Treinamentos',
                desc: 'Videos ensinando como usar cada documento para maxima protecao juridica.',
              },
              {
                emoji: '🗄️',
                title: 'Historico Centralizado',
                desc: 'Todos os documentos assinados armazenados na nuvem, acessiveis a qualquer hora.',
              },
            ].map((feat, i) => (
              <div
                key={feat.title}
                className="group bg-white border border-gray-100 rounded-2xl p-7 card-hover shadow-sm hover:border-pink-100"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 text-2xl transition-all duration-300 group-hover:scale-110"
                  style={{ background: 'linear-gradient(135deg, rgba(236,72,153,0.12), rgba(225,29,72,0.08))' }}>
                  {feat.emoji}
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{feat.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          4b. HOW IT WORKS — DOCUMENTOS
      ══════════════════════════════════════════ */}
      <section id="how-it-works" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-pink-600 bg-pink-50 text-sm font-semibold mb-4">Simples assim</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Como funciona — 4 passos
            </h2>
            <p className="text-gray-500 text-lg">Do cadastro ao documento assinado em poucos minutos.</p>
          </div>

          {/* Steps */}
          <div className="relative">
            {/* Connector line – desktop only */}
            <div className="hidden lg:block absolute top-14 left-[12.5%] right-[12.5%] h-0.5 step-connector rounded-full" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { emoji: '🏥', step: '01', title: 'Cadastre sua clinica', desc: 'Crie sua conta em 2 minutos, sem cartao de credito.' },
                { emoji: '📋', step: '02', title: 'Escolha o template', desc: 'Templates prontos de especialistas ou crie o seu proprio.' },
                { emoji: '📲', step: '03', title: 'Envie o link', desc: 'A paciente preenche tudo no celular, de qualquer lugar.' },
                { emoji: '✅', step: '04', title: 'Documento assinado', desc: 'PDF gerado e assinado eletronicamente com validade juridica.' },
              ].map((step, i) => (
                <div key={step.step} className="flex flex-col items-center text-center relative">
                  {/* Circle with step number */}
                  <div className="relative mb-6">
                    <div
                      className="w-28 h-28 rounded-full flex flex-col items-center justify-center text-3xl bg-white shadow-lg border-4 border-white z-10 relative"
                      style={{ boxShadow: '0 0 0 4px rgba(236,72,153,0.15), 0 8px 24px rgba(236,72,153,0.12)' }}
                    >
                      {step.emoji}
                    </div>
                    <div
                      className="absolute -top-1 -right-1 w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center z-20"
                      style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
                    >
                      {i + 1}
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed max-w-[180px]">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="text-center mt-16">
            <button
              onClick={() => navigate('/register')}
              className="px-10 py-4 rounded-2xl text-white font-bold text-lg transition-all duration-200 hover:opacity-90 hover:shadow-xl hover:shadow-pink-200 hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
            >
              Comecar agora →
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          5. PRICING — PACOTES DE CREDITOS (DOCUMENTOS)
      ══════════════════════════════════════════ */}
      <section id="pricing-docs" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-4">
            <span className="inline-block px-4 py-1.5 rounded-full text-pink-600 bg-pink-50 text-sm font-semibold mb-4">Precos</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">
              Pacotes de Creditos — Documentos
            </h2>
            <p className="text-2xl font-bold mb-2">
              <span className="gradient-text">Mais barato que um cafezinho por documento</span>
            </p>
            <p className="text-gray-500 text-lg">Pague apenas pelo que usar.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mt-14 max-w-4xl mx-auto">
            {/* Starter */}
            <div className="bg-white border-2 border-gray-100 rounded-3xl p-8 card-hover flex flex-col">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900 mb-1">Starter</h3>
                <p className="text-gray-400 text-sm">Para experimentar</p>
              </div>
              <div className="mb-2">
                <span className="text-4xl font-extrabold text-gray-900">R$ 9,90</span>
              </div>
              <div className="mb-6">
                <span className="text-sm font-bold text-pink-500">10 creditos · R$ 0,99/doc</span>
              </div>
              <div className="space-y-3 mb-8 flex-1">
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> 10 creditos</div>
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Validade 6 meses</div>
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Todos os templates</div>
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Assinatura eletronica</div>
              </div>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-3.5 rounded-xl border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 transition-all duration-200"
              >
                Comecar com Starter
              </button>
            </div>

            {/* Essencial – POPULAR */}
            <div className="relative pricing-popular rounded-3xl p-1 shadow-2xl shadow-pink-200" style={{ transform: 'scale(1.04)' }}>
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-white text-pink-600 text-xs font-bold px-4 py-1.5 rounded-full shadow-md border border-pink-100 flex items-center gap-1">
                ⭐ Mais popular
              </div>
              <div className="bg-white rounded-[calc(1.5rem-4px)] p-8 h-full flex flex-col">
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-1">Essencial</h3>
                  <p className="text-gray-400 text-sm">Para quem ja usa regularmente</p>
                </div>
                <div className="mb-2">
                  <span className="text-4xl font-extrabold text-gray-900">R$ 34,90</span>
                </div>
                <div className="mb-6">
                  <span className="text-sm font-bold text-pink-500">50 creditos · R$ 0,70/doc</span>
                </div>
                <div className="space-y-3 mb-8 flex-1">
                  <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> <strong>50 creditos</strong></div>
                  <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Validade 1 ano</div>
                  <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Todos os templates</div>
                  <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Assinatura eletronica</div>
                  <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Treinamentos incluidos</div>
                </div>
                <button
                  onClick={() => navigate('/register')}
                  className="w-full py-3.5 rounded-xl text-white font-bold text-lg transition-all duration-200 hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
                >
                  Escolher Essencial
                </button>
              </div>
            </div>

            {/* Profissional */}
            <div className="bg-white border-2 border-gray-100 rounded-3xl p-8 card-hover flex flex-col">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900 mb-1">Profissional</h3>
                <p className="text-gray-400 text-sm">Para clinicas com alto volume</p>
              </div>
              <div className="mb-2">
                <span className="text-4xl font-extrabold text-gray-900">R$ 89,90</span>
              </div>
              <div className="mb-6">
                <span className="text-sm font-bold text-green-500">150 creditos · R$ 0,60/doc</span>
              </div>
              <div className="space-y-3 mb-8 flex-1">
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> <strong>150 creditos</strong></div>
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Validade 1 ano</div>
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Todos os templates</div>
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Assinatura eletronica</div>
                <div className="flex items-center gap-2 text-gray-600 text-sm"><span className="text-green-500">✓</span> Suporte prioritario</div>
              </div>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-3.5 rounded-xl border-2 border-pink-300 text-pink-600 font-bold hover:bg-pink-50 transition-all duration-200"
              >
                Escolher Profissional
              </button>
            </div>
          </div>

          {/* Note */}
          <div className="text-center mt-10">
            <div className="inline-flex items-start gap-2 bg-pink-50 border border-pink-100 rounded-2xl px-6 py-4 max-w-xl mx-auto">
              <span className="text-pink-500 text-lg mt-0.5">💡</span>
              <p className="text-gray-600 text-sm leading-relaxed text-left">
                <strong>1 credito = 1 documento enviado para assinatura.</strong> Templates e preenchimentos sao ilimitados.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          6. BRIDGE / DIVIDER — DOCUMENTOS → GESTAO
      ══════════════════════════════════════════ */}
      <section className="py-24 relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #fdf2f8 0%, #f5f3ff 50%, #ede9fe 100%)' }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="text-5xl mb-6">🚀</div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
            Sua clinica precisa de mais do que documentos?
          </h2>
          <p className="text-gray-500 text-lg leading-relaxed mb-8 max-w-2xl mx-auto">
            O DocGen nasceu para resolver documentos, mas cresceu para ser o sistema completo da sua clinica. Quando voce estiver pronto, a gestao completa esta aqui.
          </p>
          <div className="flex justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' }}>
                <span className="text-white text-xl">↓</span>
              </div>
              <button
                onClick={() => scrollTo('gestao')}
                className="px-8 py-4 rounded-2xl text-white font-bold text-lg transition-all duration-200 hover:opacity-90 hover:shadow-xl hover:shadow-purple-200 hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' }}
              >
                Conhecer Gestao Completa →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          7. DOCGEN GESTAO SECTION
      ══════════════════════════════════════════ */}
      <section id="gestao" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-purple-600 bg-purple-50 text-sm font-semibold mb-4">DocGen Gestao</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Gestao Completa da <span className="gradient-text-purple">Clinica</span>
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              Tudo integrado: da agenda ao financeiro, passando por contratos e prontuario.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                emoji: '📅',
                title: 'Agenda Inteligente',
                desc: 'Agenda por profissional com visualizacao diaria, semanal e mensal.',
              },
              {
                emoji: '👤',
                title: 'Cadastro de Pacientes',
                desc: 'Ficha completa com historico, documentos e evolucao centralizada.',
              },
              {
                emoji: '📑',
                title: 'Contratos com Sessoes',
                desc: 'Contratos que geram sessoes automaticamente. Controle total do atendimento.',
              },
              {
                emoji: '📄',
                title: 'Documentos por Contrato',
                desc: 'Documentos do plano de creditos integrados automaticamente aos contratos.',
              },
              {
                emoji: '💰',
                title: 'Gestao Financeira',
                desc: 'Receitas, despesas, fluxo de caixa e relatorios financeiros completos.',
              },
              {
                emoji: '🩺',
                title: 'Prontuario Eletronico',
                desc: 'Evolucao por sessao com fotos, anotacoes e historico do paciente.',
              },
              {
                emoji: '💉',
                title: 'Procedimentos e Pacotes',
                desc: 'Cadastro de procedimentos, pacotes com multiplas sessoes e precos.',
              },
              {
                emoji: '📋',
                title: 'Orientacoes Pre/Pos',
                desc: 'Orientacoes automaticas pre e pos procedimento para suas pacientes.',
              },
            ].map((feat, i) => (
              <div
                key={feat.title}
                className="group bg-white border border-gray-100 rounded-2xl p-6 card-hover card-hover-purple shadow-sm hover:border-purple-100"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 text-2xl transition-all duration-300 group-hover:scale-110"
                  style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(109,40,217,0.08))' }}>
                  {feat.emoji}
                </div>
                <h3 className="text-base font-bold text-gray-900 mb-2">{feat.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>

          {/* Integration highlight */}
          <div className="mt-12 text-center">
            <div className="inline-flex items-start gap-2 bg-purple-50 border border-purple-100 rounded-2xl px-6 py-4 max-w-2xl mx-auto">
              <span className="text-purple-500 text-lg mt-0.5">🔗</span>
              <p className="text-gray-600 text-sm leading-relaxed text-left">
                <strong>Integracao total:</strong> todos os documentos do plano de creditos sao integrados automaticamente aos contratos e prontuarios da gestao.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          8. PRICING — PLANO GESTAO
      ══════════════════════════════════════════ */}
      <section id="pricing-gestao" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="inline-block px-4 py-1.5 rounded-full text-purple-600 bg-purple-50 text-sm font-semibold mb-4">Plano Mensal</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Plano Gestao <span className="gradient-text-purple">Completa</span>
            </h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">
              Tudo que voce precisa para gerenciar sua clinica de ponta a ponta.
            </p>
          </div>

          <div className="max-w-lg mx-auto">
            <div className="relative pricing-popular-purple rounded-3xl p-1 shadow-2xl shadow-purple-200">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-white text-purple-600 text-xs font-bold px-4 py-1.5 rounded-full shadow-md border border-purple-100 flex items-center gap-1">
                ⭐ Gestao Completa
              </div>
              <div className="bg-white rounded-[calc(1.5rem-4px)] p-8 h-full flex flex-col items-center text-center">
                <div className="mb-2">
                  <h3 className="text-2xl font-bold text-gray-900 mb-1">Gestao Completa</h3>
                  <p className="text-gray-400 text-sm">Todas as funcionalidades em um unico plano</p>
                </div>
                <div className="my-6">
                  <span className="text-5xl font-extrabold text-gray-900">R$ 89,90</span>
                  <span className="text-gray-400 text-lg font-medium">/mes</span>
                </div>

                <div className="w-full space-y-3 mb-8 text-left">
                  <div className="text-xs font-bold text-purple-600 uppercase tracking-wider mb-2">Funcionalidades de gestao</div>
                  {[
                    'Agenda inteligente por profissional',
                    'Cadastro completo de pacientes',
                    'Contratos com sessoes automaticas',
                    'Gestao financeira (receitas/despesas)',
                    'Prontuario eletronico',
                    'Procedimentos e pacotes',
                    'Orientacoes pre/pos procedimento',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-gray-600 text-sm">
                      <span className="text-purple-500 flex-shrink-0">✓</span> {item}
                    </div>
                  ))}
                  <div className="border-t border-gray-100 pt-3 mt-3">
                    <div className="text-xs font-bold text-pink-600 uppercase tracking-wider mb-2">Inclui tambem</div>
                    {[
                      'Todos os templates de documentos',
                      'Documentos integrados aos contratos',
                      'Historico centralizado',
                      'Treinamentos com especialistas',
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-2 text-gray-600 text-sm mb-3">
                        <span className="text-pink-500 flex-shrink-0">✓</span> {item}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => navigate('/register')}
                  className="w-full py-4 rounded-xl text-white font-bold text-lg transition-all duration-200 hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)' }}
                >
                  Comecar com Gestao Completa
                </button>
              </div>
            </div>

            {/* Note */}
            <div className="text-center mt-8">
              <div className="inline-flex items-start gap-2 bg-purple-50 border border-purple-100 rounded-2xl px-6 py-4 max-w-xl mx-auto">
                <span className="text-purple-500 text-lg mt-0.5">💡</span>
                <p className="text-gray-600 text-sm leading-relaxed text-left">
                  <strong>Creditos de documentos adquiridos separadamente.</strong> O plano Gestao da acesso as funcionalidades, os creditos cobrem as assinaturas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          9. LEGAL SECURITY SECTION
      ══════════════════════════════════════════ */}
      <section id="legal" className="py-24 bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-pink-400 bg-pink-900/30 text-sm font-semibold mb-4">Seguranca Juridica</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
              Documentos criados por quem entende de{' '}
              <span className="gradient-text">estetica e direito</span>
            </h2>
          </div>

          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: text */}
            <div>
              <p className="text-gray-300 text-lg leading-relaxed mb-8">
                Nossos templates foram desenvolvidos por advogados especializados em direito do consumidor e regulamentacao de servicos esteticos. Cada clausula foi pensada para proteger voce e sua paciente.
              </p>

              <div className="space-y-4">
                {[
                  'Clausulas de consentimento informado (ANVISA/CFM)',
                  'Protecao de dados conforme LGPD',
                  'Politica de cancelamento e reembolso',
                  'Responsabilidade civil clara',
                  'Declaracao de saude do paciente',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}>
                      <span className="text-white text-xs">✓</span>
                    </div>
                    <span className="text-gray-200 font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: document card mockup */}
            <div className="flex justify-center">
              <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}>
                    <span className="text-white">📄</span>
                  </div>
                  <div>
                    <div className="font-bold text-gray-900 text-sm">Termo de Consentimento</div>
                    <div className="text-gray-400 text-xs">Botox Facial · v2.4</div>
                  </div>
                  <div className="ml-auto bg-green-100 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full">Valido</div>
                </div>

                <div className="space-y-3">
                  <div className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Clausula 3 — Consentimento Informado</div>

                  <div className="doc-highlight rounded-lg px-4 py-3">
                    <p className="text-xs text-gray-700 leading-relaxed">
                      "A paciente declara ter sido informada sobre os riscos, beneficios e alternativas ao procedimento, conforme resolucao CFM n 2.056/2013..."
                    </p>
                  </div>

                  <div className="doc-highlight rounded-lg px-4 py-3">
                    <p className="text-xs text-gray-700 leading-relaxed">
                      "Os dados pessoais coletados serao tratados conforme a <strong>Lei 13.709/2018 (LGPD)</strong>, com finalidade exclusiva de prestacao de servicos esteticos..."
                    </p>
                  </div>

                  <div className="bg-gray-50 rounded-lg px-4 py-3">
                    <div className="h-2 bg-gray-200 rounded w-full mb-1.5" />
                    <div className="h-2 bg-gray-200 rounded w-4/5 mb-1.5" />
                    <div className="h-2 bg-gray-200 rounded w-3/5" />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center">
                        <span className="text-pink-500 text-xs">✍️</span>
                      </div>
                      <div>
                        <div className="text-xs font-bold text-gray-800">Assinado digitalmente</div>
                        <div className="text-xs text-gray-400">ZapSign · SHA-256</div>
                      </div>
                    </div>
                    <div className="bg-green-100 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full">✓ Valido</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          10. TRAINING SECTION
      ══════════════════════════════════════════ */}
      <section id="training" className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-pink-600 bg-pink-50 text-sm font-semibold mb-4">Treinamentos</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Nao basta ter o documento certo —<br className="hidden sm:block" />
              <span className="gradient-text">voce precisa saber usa-lo</span>
            </h2>
            <p className="text-gray-500 text-lg max-w-2xl mx-auto">
              Videos praticos com especialistas para voce extrair o maximo de protecao juridica de cada documento.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {[
              { emoji: '🎥', title: 'Como criar contratos com seguranca juridica', duration: '12 min', color: 'from-pink-400 to-rose-500' },
              { emoji: '🎥', title: 'Termos de consentimento: o que nao pode faltar', duration: '18 min', color: 'from-purple-400 to-pink-500' },
              { emoji: '🎥', title: 'LGPD na clinica: guia pratico', duration: '22 min', color: 'from-rose-400 to-orange-400' },
            ].map((video) => (
              <div key={video.title} className="bg-white rounded-2xl overflow-hidden shadow-sm card-hover border border-gray-100 cursor-pointer group">
                {/* Thumbnail */}
                <div className={`relative h-44 bg-gradient-to-br ${video.color} flex items-center justify-center`}>
                  {/* Grid lines overlay */}
                  <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

                  {/* Play button */}
                  <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
                    <div className="w-0 h-0 ml-1" style={{ borderTop: '10px solid transparent', borderBottom: '10px solid transparent', borderLeft: '16px solid #e11d48' }} />
                  </div>

                  {/* Duration badge */}
                  <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-medium px-2 py-1 rounded-lg">
                    {video.duration}
                  </div>
                </div>

                {/* Card body */}
                <div className="p-5">
                  <h3 className="font-bold text-gray-900 text-sm leading-snug mb-2">{video.title}</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }} />
                    <span className="text-xs text-gray-400">Especialista DocGen</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center">
            <p className="text-gray-500 mb-6 font-medium">+ 12 videos disponiveis na plataforma</p>
            <button
              onClick={() => navigate('/register')}
              className="px-8 py-4 rounded-2xl border-2 border-pink-400 text-pink-600 font-bold text-lg hover:bg-pink-50 transition-all duration-200 hover:-translate-y-0.5"
            >
              Acessar treinamentos
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          11. AI TEASER — SOFIA
      ══════════════════════════════════════════ */}
      <section className="py-24 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1e0a2e 0%, #2d1144 50%, #1a0a2e 100%)' }}>
        {/* Blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full blur-3xl opacity-20" style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.6), transparent)' }} />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full blur-3xl opacity-15" style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.8), transparent)' }} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-purple-400/30 bg-purple-900/20 mb-6">
              <span className="text-lg">🚀</span>
              <span className="text-purple-300 text-sm font-semibold">Em breve</span>
            </div>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-white mb-3">
              Conheca a <span className="gradient-text">Sofia</span>
            </h2>
            <p className="text-2xl font-bold text-gray-300 mb-4">
              A secretaria virtual com IA da sua clinica
            </p>
            <p className="text-gray-400 text-lg max-w-xl mx-auto">
              Imagine ter uma assistente que nunca dorme, nunca esquece e cuida de toda a papelada por voce.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl mx-auto mb-16">
            {[
              { emoji: '🤖', text: 'Agendamento automatico via WhatsApp' },
              { emoji: '📄', text: 'Envia documentos automaticamente antes da consulta' },
              { emoji: '💬', text: 'Responde duvidas comuns das pacientes' },
              { emoji: '📊', text: 'Relatorios de documentos pendentes' },
              { emoji: '🔔', text: 'Lembretes de documentos nao assinados' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-5 py-4 opacity-70">
                <span className="text-2xl flex-shrink-0">{item.emoji}</span>
                <span className="text-gray-300 text-sm font-medium">{item.text}</span>
                <span className="ml-auto text-xs text-purple-400 bg-purple-900/40 px-2 py-1 rounded-full flex-shrink-0">em breve</span>
              </div>
            ))}
          </div>

          {/* Email capture */}
          <div className="max-w-lg mx-auto">
            <p className="text-center text-gray-300 font-medium mb-5">
              Cadastre-se para ser avisada quando lancar
            </p>
            <div className="flex gap-3 flex-col sm:flex-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com.br"
                className="flex-1 px-5 py-3.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:border-pink-400 transition-colors"
              />
              <button
                className="px-7 py-3.5 rounded-xl text-white font-bold transition-all duration-200 hover:opacity-90 hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}
                onClick={() => {
                  if (email) {
                    alert('Obrigada! Voce sera avisada quando a Sofia lancar 🚀')
                    setEmail('')
                  }
                }}
              >
                Me avisar
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          12. TESTIMONIALS
      ══════════════════════════════════════════ */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block px-4 py-1.5 rounded-full text-pink-600 bg-pink-50 text-sm font-semibold mb-4">Depoimentos</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Clinicas que ja confiam no DocGen
            </h2>
            <p className="text-gray-500 text-lg">Veja o que nossas clientes dizem sobre a plataforma.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote: 'Antes eu perdia horas criando contratos no Word. Agora envio um link e em 5 minutos esta assinado.',
                name: 'Dra. Camila S.',
                location: 'Sao Paulo, SP',
                avatar: 'CS',
                color: 'from-pink-400 to-rose-500',
              },
              {
                quote: 'A seguranca juridica que o DocGen trouxe para minha clinica e incomparavel. Vale cada centavo.',
                name: 'Patricia M.',
                location: 'Rio de Janeiro, RJ',
                avatar: 'PM',
                color: 'from-purple-400 to-pink-400',
              },
              {
                quote: 'Simples, barato e funciona. Minha clinica parece muito mais profissional para as clientes.',
                name: 'Fernanda L.',
                location: 'Belo Horizonte, MG',
                avatar: 'FL',
                color: 'from-rose-400 to-orange-400',
              },
            ].map((t) => (
              <div key={t.name} className="bg-gray-50 rounded-3xl p-8 card-hover border border-gray-100">
                {/* Stars */}
                <div className="flex gap-1 mb-5">
                  {[1,2,3,4,5].map((s) => (
                    <span key={s} className="text-yellow-400 text-lg">★</span>
                  ))}
                </div>
                <p className="text-gray-700 leading-relaxed mb-6 text-base italic">"{t.quote}"</p>
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${t.color} flex items-center justify-center text-white font-bold text-sm`}>
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-bold text-gray-900 text-sm">{t.name}</div>
                    <div className="text-gray-400 text-xs">{t.location}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          13. FINAL CTA
      ══════════════════════════════════════════ */}
      <section className="py-24 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #ec4899 0%, #e11d48 100%)' }}>
        {/* Subtle blobs */}
        <div className="absolute top-0 left-0 w-64 h-64 rounded-full blur-3xl opacity-20 bg-white" />
        <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full blur-3xl opacity-15 bg-white" />

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="text-5xl mb-6">🎉</div>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Comece pelos documentos ou va direto para a gestao completa
          </h2>
          <p className="text-pink-100 text-xl mb-10 leading-relaxed">
            Sua clinica merece o melhor. Escolha o caminho que faz sentido para voce.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/register')}
              className="inline-flex items-center justify-center gap-2 px-10 py-5 rounded-2xl bg-white text-pink-600 font-extrabold text-lg transition-all duration-200 hover:shadow-2xl hover:-translate-y-1"
            >
              Comecar com Documentos
            </button>
            <button
              onClick={() => navigate('/register')}
              className="inline-flex items-center justify-center gap-2 px-10 py-5 rounded-2xl border-2 border-white text-white font-extrabold text-lg transition-all duration-200 hover:bg-white/10 hover:-translate-y-1"
            >
              Quero Gestao Completa
            </button>
          </div>
          <p className="text-pink-200 text-sm mt-6">Mais de 500 clinicas ja usam o DocGen</p>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          14. FOOTER
      ══════════════════════════════════════════ */}
      <footer className="bg-gray-900 text-gray-300 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-10 mb-12">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ec4899, #e11d48)' }}>
                  <span className="text-white text-lg">✨</span>
                </div>
                <span className="text-xl font-bold text-white">DocGen</span>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed">
                Documentos e gestao para clinicas de estetica.<br />
                Simples, seguro e acessivel.
              </p>
            </div>

            {/* Produto */}
            <div>
              <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Produto</h4>
              <ul className="space-y-2.5">
                {[
                  { label: 'Documentos', id: 'documentos' },
                  { label: 'Gestao', id: 'gestao' },
                  { label: 'Precos', id: 'pricing-docs' },
                  { label: 'Treinamentos', id: 'training' },
                ].map((link) => (
                  <li key={link.id}>
                    <button
                      onClick={() => scrollTo(link.id)}
                      className="text-sm text-gray-400 hover:text-pink-400 transition-colors"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Juridico */}
            <div>
              <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Juridico</h4>
              <ul className="space-y-2.5">
                {['Termos de Uso', 'Privacidade', 'LGPD'].map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-gray-400 hover:text-pink-400 transition-colors">{link}</a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Empresa */}
            <div>
              <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Empresa</h4>
              <ul className="space-y-2.5">
                {['Sobre', 'Contato', 'Blog'].map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-gray-400 hover:text-pink-400 transition-colors">{link}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-gray-500 text-sm">
              Feito com ❤️ para clinicas de estetica brasileiras
            </p>
            <p className="text-gray-600 text-sm">
              © 2025 DocGen. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
