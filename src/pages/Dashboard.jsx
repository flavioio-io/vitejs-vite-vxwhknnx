import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlayCircle,
  Target,
  Zap,
  Activity,
  Brain,
  CheckCircle2,
  AlertTriangle,
  LogOut,
} from 'lucide-react';
import { analyzeAthleteProfile } from '../services/coachService';
import { supabase } from '../services/supabaseClient';

export default function Dashboard() {
  const navigate = useNavigate();
  const [atletaNome, setAtletaNome] = useState('Atleta');
  const [treinosConcluidos, setTreinosConcluidos] = useState(0);
  const [coachInsights, setCoachInsights] = useState(null);

  useEffect(() => {
    const carregarDadosDoAtleta = async () => {
      // 1. Verifica no Supabase se existe um usuário autenticado
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        navigate('/login');
        return;
      }

      // 2. Busca na tabela 'perfis' apenas a linha pertencente a esse usuário
      const { data: perfil, error } = await supabase
        .from('perfis')
        .select('nome, dados_onboarding, diagnostico, treinos_concluidos')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('Erro ao buscar perfil no Supabase:', error);
      }

      // 3. Atualiza nome e contagem de treinos vindos do banco
      const nomeFinal = perfil?.nome || user.user_metadata?.nome || 'Atleta';
      const treinosFinais = perfil?.treinos_concluidos || 0;

      setAtletaNome(nomeFinal);
      setTreinosConcluidos(treinosFinais);

      // 4. Carrega o diagnóstico salvo ou gera a partir do onboarding
      if (perfil?.diagnostico && perfil.diagnostico.nivelDetectado) {
        setCoachInsights(perfil.diagnostico);
      } else {
        const temOnboarding =
          perfil?.dados_onboarding &&
          Object.keys(perfil.dados_onboarding).length > 0;

        const plano = await analyzeAthleteProfile(
          temOnboarding ? perfil.dados_onboarding : null
        );
        setCoachInsights(plano);
      }
    };

    carregarDadosDoAtleta();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('banco_nome');
    localStorage.removeItem('nextSpin_athleteProfile');
    localStorage.removeItem('totalTreinosConcluidos');
    navigate('/login');
  };

  return (
    <div className="bg-[#0B0D10] min-h-screen text-[#F5F7FA] p-6 pb-24 w-full selection:bg-[#10B981]/30">
      <div className="max-w-7xl mx-auto pt-6">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              Painel do Atleta.
            </h1>
            <p className="text-[#94A0AE]">
              Olá,{' '}
              <span className="text-[#F5F7FA] font-medium">{atletaNome}</span>.
              Aqui está o seu panorama de evolução.
            </p>
          </div>

          {/* Badge do Nível (Dinâmico) + Botão Sair */}
          <div className="flex items-center gap-3">
            <div className="bg-[#12161B] border border-[#181D23] px-5 py-3 rounded-2xl flex items-center gap-3">
              <Zap size={20} className="text-[#3B82F6]" />
              <div>
                <p className="text-xs text-[#94A0AE] font-bold uppercase tracking-wider">
                  Nível Identificado
                </p>
                <p className="font-bold text-lg">
                  {coachInsights?.nivelDetectado || 'A Carregar...'}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Sair da conta"
              className="bg-[#12161B] border border-[#181D23] hover:border-red-500/40 text-[#94A0AE] hover:text-red-400 px-4 py-4 rounded-2xl transition-colors flex items-center gap-2 text-sm font-semibold"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* COLUNA PRINCIPAL: TREINADOR INTELIGENTE (2/3 da largura) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#12161B] border border-[#181D23] rounded-3xl p-6 relative overflow-hidden shadow-2xl">
              {/* Efeito Glow Subtil */}
              <div className="absolute -top-32 -right-32 w-80 h-80 bg-[#3B82F6] opacity-[0.02] blur-[100px] rounded-full pointer-events-none"></div>

              <div className="flex items-center gap-3 mb-8">
                <div className="bg-[#3B82F6]/10 p-2.5 rounded-xl border border-[#3B82F6]/20">
                  <Brain size={24} className="text-[#3B82F6]" />
                </div>
                <h2 className="text-2xl font-bold">Diagnóstico do Treinador</h2>
              </div>

              {coachInsights ? (
                <div className="animate-fade-in relative z-10">
                  <div className="mb-8">
                    <p className="text-xs font-bold text-[#3B82F6] uppercase tracking-wider mb-2 flex items-center gap-2">
                      <Target size={14} /> Foco Atual Prioritário
                    </p>
                    <h3 className="text-2xl font-extrabold text-[#F5F7FA] mb-4">
                      {coachInsights.prioridade}
                    </h3>
                    <p className="text-[#94A0AE] text-lg leading-relaxed border-l-2 border-[#3B82F6]/30 pl-4">
                      {coachInsights.diagnostico}
                    </p>
                  </div>

                  <div className="bg-[#0B0D10] border border-[#181D23] rounded-2xl p-6">
                    <p className="text-sm font-bold text-[#F5F7FA] mb-5 flex items-center gap-2">
                      <Activity size={18} className="text-[#10B981]" /> O que
                      deve praticar esta semana:
                    </p>
                    <ul className="space-y-4">
                      {(coachInsights.recomendacoes || []).map((rec, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-3 text-[#94A0AE]"
                        >
                          <CheckCircle2
                            size={20}
                            className="text-[#10B981] mt-0.5 shrink-0"
                          />
                          <span className="leading-snug">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <Activity
                    size={32}
                    className="text-[#181D23] mx-auto mb-4 animate-pulse"
                  />
                  <p className="text-[#94A0AE]">
                    A processar os seus dados biomecânicos...
                  </p>
                </div>
              )}
            </div>

            {/* CTA Secundário para a Biblioteca de Treinos */}
            <button
              onClick={() => navigate('/treinos')}
              className="w-full bg-[#10B981] hover:bg-[#059669] text-[#0B0D10] font-bold py-5 rounded-2xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.15)] flex justify-center items-center gap-2 text-lg"
            >
              <PlayCircle size={24} /> Aceder à Biblioteca de Treinos
            </button>
          </div>

          {/* COLUNA LATERAL: STATUS & ESTATÍSTICAS (1/3 da largura) */}
          <div className="space-y-6">
            {/* Card de Alerta se o Perfil não estiver completo (Fallback) */}
            {coachInsights?.nivelDetectado === 'Desconhecido' && (
              <div className="bg-[#181D23] border border-yellow-500/20 rounded-3xl p-6 flex flex-col items-center text-center">
                <AlertTriangle size={32} className="text-yellow-500 mb-4" />
                <h3 className="font-bold text-yellow-500 mb-2">
                  Perfil Incompleto
                </h3>
                <p className="text-sm text-[#94A0AE] mb-4">
                  Aceda ao Onboarding para obtermos métricas exatas do seu
                  nível.
                </p>
                <button
                  onClick={() => navigate('/onboarding')}
                  className="bg-[#12161B] text-[#F5F7FA] border border-[#181D23] hover:border-[#94A0AE] text-sm font-bold py-2 px-4 rounded-lg w-full transition-colors"
                >
                  Completar Perfil
                </button>
              </div>
            )}

            {/* Painel de Estatísticas */}
            <div className="bg-[#12161B] border border-[#181D23] rounded-3xl p-6">
              <h3 className="text-lg font-bold mb-6">Suas Estatísticas</h3>

              <div className="bg-[#0B0D10] border border-[#181D23] p-5 rounded-2xl flex justify-between items-center mb-4">
                <div>
                  <p className="text-[#94A0AE] text-sm mb-1">
                    Treinos Concluídos
                  </p>
                  <p className="text-3xl font-bold text-[#F5F7FA]">
                    {treinosConcluidos}
                  </p>
                </div>
                <div className="w-12 h-12 bg-[#10B981]/10 rounded-full flex items-center justify-center">
                  <CheckCircle2 size={24} className="text-[#10B981]" />
                </div>
              </div>

              <div className="bg-[#0B0D10] border border-[#181D23] p-5 rounded-2xl flex justify-between items-center">
                <div>
                  <p className="text-[#94A0AE] text-sm mb-1">
                    Motor Biomecânico
                  </p>
                  <p className="text-lg font-bold text-[#F5F7FA]">
                    MediaPipe Pose
                  </p>
                </div>
                <div className="w-12 h-12 bg-[#3B82F6]/10 rounded-full flex items-center justify-center">
                  <Activity size={24} className="text-[#3B82F6]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
