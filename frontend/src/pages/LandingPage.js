import React from 'react';
import { Link } from 'react-router-dom';
import { Wallet, TrendingDown, Sparkles, Shield, BarChart3, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import AuthModal from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';

const LandingPage = () => {
  const [showAuth, setShowAuth] = React.useState(false);
  const { user } = useAuth();

  if (user) {
    window.location.href = '/dashboard';
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F6F9F8]">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-[#022C22]" style={{ fontFamily: 'Outfit' }}>
                Financial Flow
              </h1>
            </div>
            <Button
              data-testid="header-login-btn"
              onClick={() => setShowAuth(true)}
              className="bg-cyan-500 hover:bg-cyan-600 text-white rounded-xl px-6 py-2 font-semibold"
            >
              Entrar
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 md:py-32">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1761645502918-d0113463c664?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTN8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMGdyZWVuJTIwY3lhbiUyMGdyYWRpZW50JTIwYmFja2dyb3VuZHxlbnwwfHx8fDE3NzQ5MDY5NjZ8MA&ixlib=rb-4.1.0&q=85)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        ></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center max-w-4xl mx-auto">
            <h2
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#022C22] mb-6 tracking-tight"
              style={{ fontFamily: 'Outfit' }}
            >
              Controle seus gastos com{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-cyan-500">
                inteligência artificial
              </span>
            </h2>
            <p className="text-base sm:text-lg text-[#022C22]/70 mb-8 leading-relaxed font-medium max-w-2xl mx-auto">
              Gerencie suas despesas pessoais de forma inteligente. Categorização automática, relatórios detalhados e dicas
              personalizadas para economizar mais.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                data-testid="get-started-btn"
                onClick={() => setShowAuth(true)}
                className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl px-8 py-6 text-lg font-semibold hover:-translate-y-1 transition-all shadow-lg"
              >
                Começar Agora
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h3
              className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#022C22] mb-4"
              style={{ fontFamily: 'Outfit' }}
            >
              Recursos Poderosos
            </h3>
            <p className="text-base text-[#022C22]/70 font-medium">Tudo que você precisa para controlar suas finanças</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl border border-gray-200 p-8 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-semibold text-[#022C22] mb-3" style={{ fontFamily: 'Outfit' }}>
                Categorização com IA
              </h4>
              <p className="text-[#022C22]/70 leading-relaxed">
                Suas despesas são categorizadas automaticamente usando inteligência artificial.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-8 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-semibold text-[#022C22] mb-3" style={{ fontFamily: 'Outfit' }}>
                Relatórios Detalhados
              </h4>
              <p className="text-[#022C22]/70 leading-relaxed">
                Visualize seus gastos por categoria com gráficos interativos e análises completas.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-8 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 flex items-center justify-center mb-4">
                <TrendingDown className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-semibold text-[#022C22] mb-3" style={{ fontFamily: 'Outfit' }}>
                Dicas de Economia
              </h4>
              <p className="text-[#022C22]/70 leading-relaxed">
                Receba dicas personalizadas de como economizar baseadas nos seus hábitos de consumo.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-8 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-semibold text-[#022C22] mb-3" style={{ fontFamily: 'Outfit' }}>
                Seguro e Privado
              </h4>
              <p className="text-[#022C22]/70 leading-relaxed">
                Seus dados financeiros são protegidos com criptografia de ponta a ponta.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-8 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 flex items-center justify-center mb-4">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-semibold text-[#022C22] mb-3" style={{ fontFamily: 'Outfit' }}>
                Gestão Simples
              </h4>
              <p className="text-[#022C22]/70 leading-relaxed">
                Interface moderna e intuitiva para adicionar e gerenciar suas despesas rapidamente.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-8 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/30 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-xl font-semibold text-[#022C22] mb-3" style={{ fontFamily: 'Outfit' }}>
                Multi-plataforma
              </h4>
              <p className="text-[#022C22]/70 leading-relaxed">
                Acesse de qualquer dispositivo: navegador, Android ou iOS.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-[#F6F9F8]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3
            className="text-3xl sm:text-4xl font-bold text-[#022C22] mb-6"
            style={{ fontFamily: 'Outfit' }}
          >
            Comece a economizar hoje
          </h3>
          <p className="text-lg text-[#022C22]/70 mb-8 font-medium">
            Crie sua conta gratuitamente e tenha controle total das suas finanças.
          </p>
          <Button
            data-testid="cta-signup-btn"
            onClick={() => setShowAuth(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl px-8 py-6 text-lg font-semibold hover:-translate-y-1 transition-all shadow-lg"
          >
            Criar Conta Grátis
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center text-[#022C22]/60">
            <p>© 2026 Financial Flow. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal open={showAuth} onOpenChange={setShowAuth} />
    </div>
  );
};

export default LandingPage;