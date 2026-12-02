import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Activity } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (carregando) return;
    setErro('');

    if (!email.trim() || !senha) {
      setErro('Informe seu e-mail e senha.');
      return;
    }

    setCarregando(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      });

      if (error) throw error;

      if (data.user) {
        const { data: perfil } = await supabase
          .from('perfis')
          .select('nome')
          .eq('id', data.user.id)
          .single();

        const nomeUsuario =
          perfil?.nome || data.user.user_metadata?.nome || 'Atleta';
        localStorage.setItem('banco_nome', nomeUsuario);
      }

      navigate('/dashboard');
    } catch (err) {
      setErro('E-mail ou senha incorretos.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#090A0C] text-[#F5F7FA] selection:bg-[#10B981]/30">
      {/* COLUNA ESQUERDA - BRANDING/ATMOSFERA (Oculta no mobile, 50% no Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#090A0C] border-r border-[#1E232B] overflow-hidden">
        {/* Imagem de Fundo (Esportiva, Discreta, com overlay escuro) */}
        <img
          src="https://images.unsplash.com/photo-1609710228159-0fa9bd7c0827?q=80&w=2070&auto=format&fit=crop"
          alt="Atleta de Tênis de Mesa"
          className="absolute inset-0 w-full h-full object-cover opacity-20 grayscale mix-blend-overlay"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-transparent to-transparent"></div>

        {/* Conteúdo da Esquerda */}
        <div className="relative z-10 flex flex-col justify-between p-12 lg:p-20 h-full w-full">
          {/* Logo */}
          <div
            onClick={() => navigate('/')}
            className="flex items-center gap-3 cursor-pointer group w-max"
          >
            <Activity size={28} className="text-[#10B981]" />
            <span className="font-extrabold text-2xl tracking-tight text-[#F5F7FA]">
              NEXT<span className="text-[#94A0AE] font-medium">SPIN</span>
            </span>
          </div>

          {/* Slogan */}
          <div className="mb-10">
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-5 leading-tight text-[#F5F7FA]">
              A tecnologia a favor
              <br /> do seu movimento.
            </h1>
            <p className="text-[#94A0AE] text-lg max-w-md leading-relaxed">
              O seu treinador digital. Analise, corrija e evolua a sua técnica
              com base em dados biomecânicos reais.
            </p>
          </div>
        </div>
      </div>

      {/* COLUNA DIREITA - AUTENTICAÇÃO */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-6 sm:p-12 relative">
        {/* Header Mobile (Logo aparece apenas no mobile) */}
        <div
          className="lg:hidden absolute top-8 left-6 sm:left-12 flex items-center gap-2 cursor-pointer"
          onClick={() => navigate('/')}
        >
          <Activity size={24} className="text-[#10B981]" />
          <span className="font-extrabold text-xl tracking-tight">
            NEXT<span className="text-[#94A0AE] font-medium">SPIN</span>
          </span>
        </div>

        {/* Container do Formulário */}
        <div className="w-full max-w-sm mt-16 lg:mt-0 animate-fade-in">
          <div className="mb-10">
            <h2 className="text-3xl font-extrabold tracking-tight mb-2 text-[#F5F7FA]">
              Entrar
            </h2>
            <p className="text-[#94A0AE]">
              Bem-vindo de volta. Pronto para o treino?
            </p>
          </div>

          {erro && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm text-center">
              {erro}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#94A0AE] ml-1">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-[#12161B] border border-[#1E232B] hover:border-[#333A45] focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] rounded-xl px-4 py-3.5 text-[#F5F7FA] outline-none transition-all placeholder-[#475569]"
                placeholder="seu@email.com"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between ml-1">
                <label className="text-sm font-medium text-[#94A0AE]">
                  Senha
                </label>
                <a
                  href="#"
                  className="text-xs font-medium text-[#94A0AE] hover:text-[#F5F7FA] transition-colors"
                >
                  Esqueceu a senha?
                </a>
              </div>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="w-full bg-[#12161B] border border-[#1E232B] hover:border-[#333A45] focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] rounded-xl px-4 py-3.5 text-[#F5F7FA] outline-none transition-all placeholder-[#475569]"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#10B981] hover:bg-[#059669] text-[#090A0C] font-bold py-3.5 rounded-xl transition-colors flex justify-center items-center gap-2 mt-8"
            >
              Entrar no Painel <ArrowRight size={20} />
            </button>
          </form>

          <div className="mt-10 text-center border-t border-[#1E232B] pt-6">
            <p className="text-[#94A0AE] text-sm">
              Ainda não tem conta?{' '}
              <button
                onClick={() => navigate('/cadastro')}
                className="text-[#F5F7FA] font-bold hover:text-[#10B981] transition-colors ml-1"
              >
                Criar conta
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
