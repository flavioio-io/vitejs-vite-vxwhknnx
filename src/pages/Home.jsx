import atletaImg from '../assets/atleta.jpg';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Target, Zap, PlayCircle, ArrowDown } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();

  const irParaFuncionalidades = () => {
    const secao = document.getElementById('funcionalidades');
    if (secao) {
      secao.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F7FA] selection:bg-[#10B981]/30 flex flex-col">
      {/* HERO SECTION (Sem as bolas borradas ao fundo) */}
      <main className="flex-1 flex flex-col items-center justify-center relative px-6 py-20 overflow-hidden">
        <div className="relative z-10 w-full max-w-4xl mx-auto text-center animate-fade-in">
          {/* Badge de Lançamento */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#121618] border border-[#1E2328] mb-8">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>
            <span className="text-xs font-bold text-[#94A3B8] tracking-widest uppercase">
              Motor Biomecânico Ativo
            </span>
          </div>

          {/* Títulos e Subtítulos */}
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6">
            Next Spin.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10B981] to-[#3B82F6]">
              Evolua com precisão.
            </span>
          </h1>

          <p className="text-lg md:text-xl text-[#94A3B8] max-w-2xl mx-auto mb-10">
            O treinador digital de tênis de mesa que utiliza Inteligência
            Artificial para avaliar, corrigir e potencializar o seu movimento em
            tempo real.
          </p>

          {/* Botões de Ação */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={irParaFuncionalidades}
              className="w-full sm:w-auto px-8 py-4 bg-[#10B981] hover:bg-[#059669] text-[#0A0A0A] font-bold rounded-lg flex items-center justify-center gap-2 transition-all"
            >
              Sobre o site <ArrowDown size={20} />
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto px-8 py-4 bg-[#121618] hover:bg-[#1E2328] text-white font-medium rounded-lg border border-[#1E2328] flex items-center justify-center gap-2 transition-all"
            >
              <PlayCircle size={20} /> Já tenho conta
            </button>
          </div>

          {/* FOTO DO ATLETA - Enquadrada na parte de baixo (rosto + raquete do Ma Long) */}
          <div
            className="relative mt-8 w-full max-w-2xl mx-auto flex justify-center overflow-hidden pointer-events-none select-none"
            style={{ height: '460px' }}
          >
            <img
              src={atletaImg}
              alt="Atleta de Tênis de Mesa em ação"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center bottom',
                mixBlendMode: 'lighten',
                display: 'block',
              }}
            />
            {/* Suavização nas bordas laterais e no topo */}
            <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0A0A0A] to-transparent"></div>
            <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#0A0A0A] to-transparent"></div>
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0A0A0A] to-transparent"></div>
          </div>
        </div>
      </main>

      {/* Seção de Funcionalidades */}
      <section
        id="funcionalidades"
        className="py-20 bg-[#0A0A0A] relative z-20"
      >
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            A arte da técnica em ação.
          </h2>
          <p className="text-[#94A3B8] mb-12">
            Três pilares fundamentais para transformar o seu jogo.
          </p>

          {/* Cards de Recursos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            <div className="p-6 rounded-2xl bg-[#121618] border border-[#1E2328] hover:border-[#10B981]/50 transition-colors">
              <Activity className="text-[#10B981] mb-4" size={32} />
              <h3 className="text-xl font-bold mb-2">Análise em Tempo Real</h3>
              <p className="text-[#94A3B8]">
                Feedback instantâneo sobre a sua postura e execução durante o
                movimento.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#121618] border border-[#1E2328] hover:border-[#3B82F6]/50 transition-colors">
              <Target className="text-[#3B82F6] mb-4" size={32} />
              <h3 className="text-xl font-bold mb-2">Correção de Precisão</h3>
              <p className="text-[#94A3B8]">
                Identificação de falhas biomecânicas com sugestões diretas de
                melhoria.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[#121618] border border-[#1E2328] hover:border-[#8B5CF6]/50 transition-colors">
              <Zap className="text-[#8B5CF6] mb-4" size={32} />
              <h3 className="text-xl font-bold mb-2">Evolução Contínua</h3>
              <p className="text-[#94A3B8]">
                Histórico de progresso e planos de treino adaptados ao seu
                nível.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
