import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Activity,
  Camera,
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { analyzeAthleteProfile } from '../services/coachService';

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    idade: '',
    maoDominante: '',
    tempoPratica: '',
    localTreino: '',
    localTreinoOutro: '',
    experienciaCompeticao: '',
    fundamentos: [],
    objetivo: '',
    objetivoOutro: '',
    principalDificuldade: '',
    detalheDificuldade: '', // <--- NOVO CAMPO ADICIONADO
    frequenciaTreino: '',
  });

  const [error, setError] = useState('');
  const [salvando, setSalvando] = useState(false);

  const handleSelect = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError('');
  };

  const toggleFundamento = (fundamento) => {
    setError('');
    if (fundamento === 'Ainda estou começando') {
      setFormData((prev) => ({
        ...prev,
        fundamentos: ['Ainda estou começando'],
      }));
      return;
    }

    setFormData((prev) => {
      let novos = prev.fundamentos.filter((f) => f !== 'Ainda estou começando');
      if (novos.includes(fundamento)) {
        novos = novos.filter((f) => f !== fundamento);
      } else {
        novos.push(fundamento);
      }
      return { ...prev, fundamentos: novos };
    });
  };

  const validateStep = () => {
    switch (step) {
      case 2:
        if (!formData.idade || formData.idade <= 0 || !formData.maoDominante)
          return 'Preencha a sua idade e mão dominante.';
        break;
      case 3:
        if (!formData.tempoPratica || !formData.localTreino)
          return 'Responda às duas perguntas para continuar.';
        if (
          formData.localTreino === 'Outro' &&
          !formData.localTreinoOutro.trim()
        )
          return 'Especifique o seu local de treino.';
        break;
      case 4:
        if (!formData.experienciaCompeticao)
          return 'Selecione a sua experiência com competições.';
        break;
      case 5:
        if (formData.fundamentos.length === 0)
          return 'Selecione pelo menos uma opção.';
        break;
      case 6:
        if (!formData.objetivo) return 'Selecione um objetivo.';
        if (formData.objetivo === 'Outro' && !formData.objetivoOutro.trim())
          return 'Especifique o seu objetivo.';
        break;
      case 7:
        if (!formData.principalDificuldade)
          return 'Selecione a sua principal dificuldade.';
        break;
      case 8:
        if (!formData.frequenciaTreino)
          return 'Selecione a frequência dos treinos.';
        break;
      default:
        return '';
    }
    return '';
  };

  const handleNext = () => {
    const errorMsg = validateStep();
    if (errorMsg) {
      setError(errorMsg);
      return;
    }
    setError('');
    setStep((prev) => prev + 1);
  };

  const handlePrev = () => {
    setError('');
    setStep((prev) => prev - 1);
  };

  const concluirOnboarding = async (destino) => {
    if (salvando) return;
    setSalvando(true);
    setError('');

    try {
      // 1. Mantém uma cópia local imediata
      localStorage.setItem('nextSpin_athleteProfile', JSON.stringify(formData));

      // 2. Descobre qual usuário está autenticado no Supabase
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        // 3. Gera o diagnóstico inicial com base nas respostas
        let diagnosticoGerado = {};
        try {
          diagnosticoGerado = await analyzeAthleteProfile(formData);
        } catch (iaError) {
          console.error('Erro ao gerar diagnóstico:', iaError);
        }

        // 4. Salva as respostas e o diagnóstico na tabela 'perfis' daquele usuário
        const { error: dbError } = await supabase.from('perfis').upsert({
          id: user.id,
          nome:
            user.user_metadata?.nome ||
            localStorage.getItem('banco_nome') ||
            'Atleta',
          email: user.email,
          dados_onboarding: formData,
          diagnostico: diagnosticoGerado,
          updated_at: new Date().toISOString(),
        });

        if (dbError) {
          console.error('Erro ao salvar onboarding no Supabase:', dbError);
        }
      }

      navigate(destino);
    } catch (err) {
      console.error('Erro ao concluir onboarding:', err);
      setError('Não foi possível salvar seu perfil na nuvem. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const OptionButton = ({ label, selected, onClick }) => (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl border transition-all ${
        selected
          ? 'bg-[#10B981]/10 border-[#10B981] text-[#10B981] font-bold'
          : 'bg-[#12161B] border-[#1E232B] text-[#F5F7FA] hover:border-[#333A45]'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[#090A0C] text-[#F5F7FA] flex flex-col selection:bg-[#10B981]/30">
      <header className="p-6 max-w-3xl mx-auto w-full flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 text-[#94A0AE]">
          <Activity size={24} className="text-[#10B981]" />
          <span className="font-bold tracking-tight">NEXTSPIN</span>
        </div>
        {step >= 2 && step <= 8 && (
          <div className="text-sm font-medium text-[#94A0AE]">
            Etapa {step - 1} de 7
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 pb-24">
        <div className="max-w-xl w-full">
          {step === 1 && (
            <div className="text-center animate-fade-in">
              <div className="w-16 h-16 bg-[#10B981]/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-[#10B981]/20">
                <Activity size={32} className="text-[#10B981]" />
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight">
                Vamos conhecer o seu jogo.
              </h1>
              <p className="text-[#94A0AE] text-lg mb-10">
                Antes de montar a sua jornada técnica, precisamos entender
                exatamente onde está hoje.
              </p>
              <button
                onClick={() => setStep(2)}
                className="bg-[#10B981] text-[#090A0C] font-bold py-4 px-10 rounded-xl hover:bg-[#059669] transition-colors inline-flex items-center gap-2 text-lg shadow-lg shadow-[#10B981]/10"
              >
                Começar o perfil <ArrowRight size={20} />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-8 text-[#F5F7FA]">
                Perfil do Atleta
              </h2>
              <div className="mb-6">
                <label className="block text-[#94A0AE] text-sm font-medium mb-3">
                  Qual é a sua idade?
                </label>
                <input
                  type="number"
                  min="5"
                  max="100"
                  value={formData.idade}
                  onChange={(e) => handleSelect('idade', e.target.value)}
                  className="w-full bg-[#12161B] border border-[#1E232B] rounded-xl p-4 text-[#F5F7FA] outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-all"
                  placeholder="Ex: 24"
                />
              </div>
              <div>
                <label className="block text-[#94A0AE] text-sm font-medium mb-3">
                  Qual a sua mão dominante?
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <OptionButton
                    label="Direita (Destro)"
                    selected={formData.maoDominante === 'Direita'}
                    onClick={() => handleSelect('maoDominante', 'Direita')}
                  />
                  <OptionButton
                    label="Esquerda (Canhoto)"
                    selected={formData.maoDominante === 'Esquerda'}
                    onClick={() => handleSelect('maoDominante', 'Esquerda')}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-8 text-[#F5F7FA]">
                A sua Experiência
              </h2>
              <div className="mb-8">
                <label className="block text-[#94A0AE] text-sm font-medium mb-3">
                  Há quanto tempo joga ténis de mesa?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    'Estou a começar agora',
                    'Menos de 1 mês',
                    '1–3 meses',
                    '3–6 meses',
                    '6–12 meses',
                    '1–2 anos',
                    '2–5 anos',
                    '5+ anos',
                  ].map((opt) => (
                    <OptionButton
                      key={opt}
                      label={opt}
                      selected={formData.tempoPratica === opt}
                      onClick={() => handleSelect('tempoPratica', opt)}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[#94A0AE] text-sm font-medium mb-3">
                  Onde costuma treinar?
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  {[
                    'Clube',
                    'Escola',
                    'Academia / Centro',
                    'Em casa',
                    'Espaço público',
                    'Outro',
                  ].map((opt) => (
                    <OptionButton
                      key={opt}
                      label={opt}
                      selected={formData.localTreino === opt}
                      onClick={() => handleSelect('localTreino', opt)}
                    />
                  ))}
                </div>
                {formData.localTreino === 'Outro' && (
                  <input
                    type="text"
                    value={formData.localTreinoOutro}
                    onChange={(e) =>
                      handleSelect('localTreinoOutro', e.target.value)
                    }
                    className="w-full bg-[#12161B] border border-[#1E232B] rounded-xl p-4 text-[#F5F7FA] outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-all mt-2"
                    placeholder="Especifique o local..."
                  />
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-8 text-[#F5F7FA]">
                Competição
              </h2>
              <label className="block text-[#94A0AE] text-sm font-medium mb-4">
                Já participou em competições?
              </label>
              <div className="flex flex-col gap-3">
                {[
                  'Nunca',
                  'Torneios recreativos',
                  'Competições oficiais',
                  'Participo regularmente',
                ].map((opt) => (
                  <OptionButton
                    key={opt}
                    label={opt}
                    selected={formData.experienciaCompeticao === opt}
                    onClick={() => handleSelect('experienciaCompeticao', opt)}
                  />
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-2 text-[#F5F7FA]">
                Fundamentos Técnicos
              </h2>
              <p className="text-[#94A0AE] text-sm mb-6">
                Quais fundamentos já consegue executar?
              </p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {[
                  'Saque',
                  'Forehand',
                  'Backhand',
                  'Push',
                  'Bloqueio',
                  'Topspin',
                  'Smash',
                  'Footwork',
                ].map((opt) => (
                  <OptionButton
                    key={opt}
                    label={opt}
                    selected={formData.fundamentos.includes(opt)}
                    onClick={() => toggleFundamento(opt)}
                  />
                ))}
              </div>
              <div className="border-t border-[#1E232B] pt-6">
                <OptionButton
                  label="Ainda estou a começar"
                  selected={formData.fundamentos.includes(
                    'Ainda estou a começar'
                  )}
                  onClick={() => toggleFundamento('Ainda estou a começar')}
                />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-8 text-[#F5F7FA]">
                Qual o seu objetivo?
              </h2>
              <div className="flex flex-col gap-3 mb-3">
                {[
                  'Aprender a jogar',
                  'Melhorar a minha técnica',
                  'Começar a competir',
                  'Melhorar desempenho',
                  'Nível avançado',
                  'Outro',
                ].map((opt) => (
                  <OptionButton
                    key={opt}
                    label={opt}
                    selected={formData.objetivo === opt}
                    onClick={() => handleSelect('objetivo', opt)}
                  />
                ))}
              </div>
              {formData.objetivo === 'Outro' && (
                <input
                  type="text"
                  value={formData.objetivoOutro}
                  onChange={(e) =>
                    handleSelect('objetivoOutro', e.target.value)
                  }
                  className="w-full bg-[#12161B] border border-[#1E232B] rounded-xl p-4 text-[#F5F7FA] outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] transition-all mt-2"
                  placeholder="Escreva o seu objetivo..."
                />
              )}
            </div>
          )}

          {/* NOVA ETAPA 7: COM CAMPO DE TEXTO LIVRE */}
          {step === 7 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-8 text-[#F5F7FA]">
                Maior Dificuldade
              </h2>
              <label className="block text-[#94A0AE] text-sm font-medium mb-4">
                Onde sente mais dificuldade atualmente?
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                {[
                  'Técnica',
                  'Saque',
                  'Recepção',
                  'Movimentação',
                  'Consistência',
                  'Potência',
                  'Tática',
                  'Ainda não sei',
                ].map((opt) => (
                  <OptionButton
                    key={opt}
                    label={opt}
                    selected={formData.principalDificuldade === opt}
                    onClick={() => handleSelect('principalDificuldade', opt)}
                  />
                ))}
              </div>

              {/* O campo de texto só aparece DEPOIS que ele escolhe o botão */}
              {formData.principalDificuldade && (
                <div className="animate-fade-in mt-6 p-5 bg-[#12161B] rounded-2xl border border-[#1E232B]">
                  <label className="block text-[#10B981] text-sm font-bold mb-3 flex items-center gap-2">
                    <Activity size={16} /> Quer detalhar mais o seu problema?
                    (Opcional)
                  </label>
                  <p className="text-[#94A0AE] text-xs mb-3">
                    O nosso motor de IA vai analisar o seu texto para criar um
                    treino sob medida.
                  </p>
                  <textarea
                    value={formData.detalheDificuldade}
                    onChange={(e) =>
                      handleSelect('detalheDificuldade', e.target.value)
                    }
                    className="w-full bg-[#090A0C] border border-[#1E232B] hover:border-[#333A45] focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] rounded-xl p-4 text-[#F5F7FA] outline-none transition-all placeholder-[#475569] resize-none h-28 text-sm leading-relaxed"
                    placeholder="Ex: Tenho muita dificuldade em ler o efeito lateral invertido nos saques..."
                  />
                </div>
              )}
            </div>
          )}

          {step === 8 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-8 text-[#F5F7FA]">
                Frequência
              </h2>
              <label className="block text-[#94A0AE] text-sm font-medium mb-4">
                Quantas vezes por semana consegue treinar?
              </label>
              <div className="flex flex-col gap-3">
                {['1x', '2x', '3x', '4x ou mais'].map((opt) => (
                  <OptionButton
                    key={opt}
                    label={opt}
                    selected={formData.frequenciaTreino === opt}
                    onClick={() => handleSelect('frequenciaTreino', opt)}
                  />
                ))}
              </div>
            </div>
          )}

          {step === 9 && (
            <div className="text-center animate-fade-in py-10">
              <div className="w-16 h-16 bg-[#10B981] rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                <CheckCircle2 size={36} className="text-[#090A0C]" />
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight">
                O seu perfil está pronto.
              </h1>
              <p className="text-[#94A0AE] text-lg mb-10 max-w-md mx-auto">
                Se quiser, já podemos fazer uma rápida demonstração da
                Inteligência Artificial capturando os seus movimentos na câmara.
              </p>

              <div className="flex flex-col gap-4 max-w-sm mx-auto">
                <button
                  disabled={salvando}
                  onClick={() => concluirOnboarding('/analise')}
                  className="bg-[#10B981] text-[#090A0C] font-bold py-4 px-6 rounded-xl hover:bg-[#059669] transition-colors flex items-center justify-center gap-2 text-lg shadow-lg shadow-[#10B981]/10 disabled:opacity-60"
                >
                  <Camera size={20} />{' '}
                  {salvando ? 'Salvando perfil...' : 'Sim, testar câmara agora'}
                </button>
                <button
                  disabled={salvando}
                  onClick={() => concluirOnboarding('/dashboard')}
                  className="bg-[#12161B] text-[#F5F7FA] border border-[#1E232B] hover:border-[#333A45] font-bold py-4 px-6 rounded-xl transition-all disabled:opacity-60"
                >
                  {salvando
                    ? 'Salvando perfil...'
                    : 'Não, pular e ir para o Painel'}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm font-medium text-center">
              {error}
            </div>
          )}
        </div>
      </main>

      {step > 1 && step <= 8 && (
        <footer className="sticky bottom-0 left-0 w-full bg-[#090A0C] border-t border-[#1E232B] p-4 z-40">
          <div className="max-w-3xl mx-auto flex justify-between items-center px-2">
            <button
              onClick={handlePrev}
              className="text-[#94A0AE] hover:text-[#F5F7FA] font-medium flex items-center gap-2 px-4 py-2 transition-colors"
            >
              <ArrowLeft size={18} /> Voltar
            </button>
            <button
              onClick={handleNext}
              className="bg-[#F5F7FA] hover:bg-[#E2E8F0] text-[#090A0C] font-bold py-3 px-8 rounded-lg transition-colors flex items-center gap-2"
            >
              Próximo <ArrowRight size={18} />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
