import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Activity } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

export default function Cadastro() {
  const navigate = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (carregando) return;
    setErro('');

    if (nome.trim() === '' || email.trim() === '' || senha.length < 6) {
      setErro(
        'Preencha todos os campos (a senha precisa ter pelo menos 6 caracteres).'
      );
      return;
    }

    setCarregando(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: {
          data: { nome: nome.trim() },
        },
      });

      if (error) throw error;

      if (data.user) {
        const { error: perfilError } = await supabase.from('perfis').upsert({
          id: data.user.id,
          nome: nome.trim(),
          email: email.trim(),
        });

        if (perfilError) console.error('Erro ao salvar perfil:', perfilError);
      }

      localStorage.setItem('banco_nome', nome.trim());
      navigate('/onboarding');
    } catch (err) {
      if (err.message?.includes('already registered')) {
        setErro('Este e-mail já está cadastrado. Tente fazer login.');
      } else {
        setErro(err.message || 'Erro ao criar conta. Tente novamente.');
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F5F7FA] flex items-center justify-center p-6 relative">
      <div className="max-w-md w-full bg-[#12161B] border border-[#181D23] p-8 rounded-3xl shadow-2xl relative z-10">
        <div className="flex justify-center mb-6">
          <div className="bg-[#10B981]/10 p-3 rounded-xl border border-[#10B981]/20">
            <Activity size={28} className="text-[#10B981]" />
          </div>
        </div>

        <h2 className="text-3xl font-extrabold text-center mb-2 tracking-tight">
          Criar Conta
        </h2>
        <p className="text-center text-[#94A0AE] mb-8">
          O primeiro passo da sua evolução.
          {erro && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm text-center">
              {erro}
            </div>
          )}
        </p>

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#94A0AE] mb-1">
              Nome completo
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              className="w-full bg-[#0B0D10] border border-[#181D23] focus:border-[#10B981] rounded-xl px-4 py-3 text-white outline-none transition-colors"
              placeholder="Ex: João Silva"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#94A0AE] mb-1">
              E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#0B0D10] border border-[#181D23] focus:border-[#10B981] rounded-xl px-4 py-3 text-white outline-none transition-colors"
              placeholder="seu@email.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#94A0AE] mb-1">
              Senha
            </label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              className="w-full bg-[#0B0D10] border border-[#181D23] focus:border-[#10B981] rounded-xl px-4 py-3 text-white outline-none transition-colors"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#10B981] hover:bg-[#059669] text-[#0B0D10] font-bold py-3.5 rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)] flex justify-center items-center gap-2 mt-4"
          >
            Começar Jornada <ArrowRight size={20} />
          </button>
        </form>

        <p className="text-center text-sm text-[#94A0AE] mt-6">
          Já tem conta?{' '}
          <button
            onClick={() => navigate('/login')}
            className="text-[#F5F7FA] font-bold hover:text-[#10B981] transition-colors"
          >
            Entre aqui
          </button>
        </p>
      </div>
    </div>
  );
}
