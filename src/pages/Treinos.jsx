import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle,
  ArrowLeft,
  PlayCircle,
  X,
  Activity,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Zap,
  Target,
} from 'lucide-react';
import {
  initializeAI,
  analisarBiomecanica,
  drawPose,
} from '../services/poseService';
import { supabase } from '../services/supabaseClient';

const VIDEO_PRO_URL =
  'https://rzkkcwkjkmcdoutajfsf.supabase.co/storage/v1/object/public/videos/malong.mp4';

const TREINOS_BIBLIOTECA = [
  {
    id: 'forehand',
    titulo: 'Fundamentos: Forehand',
    categoria: 'Golpes',
    duracao: '15 min',
    nivel: 'Iniciante / Intermediário',
    cor: '#10B981',
    golpeIA: 'forehand',
    temVideoPro: true,
    descricao:
      'Sombra (shadow play) e mecânica de aceleração do antebraço com rotação ativa de quadril e tronco.',
    passos: [
      '3x 20 repetições de sombra focando no giro do quadril antes de puxar o braço.',
      'Mantenha o cotovelo entre 90° e 115° sem colar o braço na costela.',
      'Finalize o movimento na altura da testa e recupere rápido para a base.',
    ],
  },
  {
    id: 'backhand',
    titulo: 'Fundamentos: Backhand',
    categoria: 'Golpes',
    duracao: '10 min',
    nivel: 'Iniciante / Intermediário',
    cor: '#3B82F6',
    golpeIA: 'backhand',
    temVideoPro: false,
    descricao:
      'Estabilidade de bloqueio e ataque de esquerda com cotovelo compacto à frente do abdômen.',
    passos: [
      '3x 20 repetições com os ombros paralelos à mesa (tronco mais frontal).',
      'Posicione a raquete à frente do abdômen com o cotovelo flexionado (75°–115°).',
      'Acelere o antebraço e o punho para frente e levemente para cima no contato.',
    ],
  },
  {
    id: 'postura',
    titulo: 'Base, Postura e Empunhadura',
    categoria: 'Base & Footwork',
    duracao: '10 min',
    nivel: 'Iniciante',
    cor: '#A855F7',
    golpeIA: 'forehand',
    temVideoPro: false,
    descricao:
      'Alinhamento do centro de gravidade, posição neutra de espera e pegada clássica relaxada.',
    passos: [
      'Pés mais largos que a linha dos ombros, joelhos semiflexionados e peso na ponta dos pés.',
      'Incline o tronco levemente à frente mantendo a raquete sempre na altura da rede.',
      'Segure o cabo firme sem travar o punho; o dedo indicador apoia atrás da borracha.',
    ],
  },
  {
    id: 'push',
    titulo: 'Push e Controle de Backspin',
    categoria: 'Saque & Controle',
    duracao: '12 min',
    nivel: 'Iniciante',
    cor: '#10B981',
    golpeIA: 'backhand',
    temVideoPro: false,
    descricao:
      'Devolução curta e controlada de bolas com efeito para baixo, evitando levantar a bola fácil.',
    passos: [
      'Entre com a perna dominante sob a mesa para alcançar a bola curta com equilíbrio.',
      'Abra o ângulo da raquete (~45° para cima) e toque embaixo da bola na subida do quique.',
      'Use um empurrão curto e suave do antebraço buscando dois quiques na mesa adversária.',
    ],
  },
  {
    id: 'footwork',
    titulo: 'Movimentação Lateral (Footwork)',
    categoria: 'Base & Footwork',
    duracao: '15 min',
    nivel: 'Iniciante / Intermediário',
    cor: '#3B82F6',
    golpeIA: 'forehand',
    temVideoPro: false,
    descricao:
      'Deslocamento lateral em 2 pontos (meio e canto) sem cruzar as pernas para chegar inteiro na bola.',
    passos: [
      '3 séries de 40 segundos alternando passo lateral para direita e centro com sombra de Forehand.',
      'Mova primeiro o pé do lado para onde você vai, mantendo a cabeça na mesma altura.',
      'Complete o deslocamento antes de iniciar a rotação do tronco para o golpe.',
    ],
  },
  {
    id: 'saque',
    titulo: 'Saque Pêndulo Básico',
    categoria: 'Saque & Controle',
    duracao: '15 min',
    nivel: 'Iniciante / Intermediário',
    cor: '#A855F7',
    golpeIA: 'forehand',
    temVideoPro: false,
    descricao:
      'Lançamento vertical regulamentar e contato fino com o punho para gerar backspin e sidespin.',
    passos: [
      'Lance a bola verticalmente com a palma aberta (mínimo 16 cm acima da mão).',
      'Faça o contato próximo à linha da cintura para a bola passar baixa sobre a rede.',
      'Alterne 15 saques curtos (efeito para baixo) e 15 longos rápidos no fundo da mesa.',
    ],
  },
];

const CATEGORIAS = ['Todos', 'Golpes', 'Base & Footwork', 'Saque & Controle'];

export default function Treinos() {
  const navigate = useNavigate();

  // Filtros, cards expandidos e progresso
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [cardAberto, setCardAberto] = useState('forehand');
  const [concluidos, setConcluidos] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('treinosConcluidosIds') || '[]');
    } catch {
      return [];
    }
  });
  const [toastMsg, setToastMsg] = useState('');

  // Estados do Modal Pró (MediaPipe Real no vídeo do Ma Long via Supabase Storage)
  const [modalProAberto, setModalProAberto] = useState(false);
  const [statusIA, setStatusIA] = useState('Inicializando MediaPipe...');
  const [erroVideo, setErroVideo] = useState(null);
  const [cameraLenta, setCameraLenta] = useState(false);
  const [pausado, setPausado] = useState(false);

  const [metricas, setMetricas] = useState({
    detectado: false,
    anguloCotovelo: 0,
    statusCotovelo: 'Aguardando',
    velocidadeKmh: 0,
    statusVelocidade: 'Parado',
    rotacaoTronco: 0,
    statusTronco: 'Aguardando',
    dica: 'Iniciando rastreamento biomecânico do atleta de referência...',
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Motor Biomecânico REAL rodando sobre o vídeo do Ma Long
  useEffect(() => {
    if (!modalProAberto) return;

    let ativo = true;
    let animationFrameId = null;
    let lastVideoTime = -1;
    let lastDetectTimestamp = 0;
    let ultimoPunho = null;
    let ultimoTimestamp = null;
    let ultimaAtualizacaoUI = 0;

    setErroVideo(null);
    setCameraLenta(false);
    setPausado(false);
    setStatusIA('Carregando MediaPipe...');

    const iniciarAnaliseVideo = async () => {
      try {
        const landmarker = await initializeAI();
        if (!ativo) return;

        setStatusIA('IA Ativa — Rastreamento Real');

        const processarFrame = () => {
          if (!ativo) return;

          const video = videoRef.current;
          const canvas = canvasRef.current;

          if (
            video &&
            canvas &&
            video.readyState >= 2 &&
            video.videoWidth > 0 &&
            !video.paused
          ) {
            if (
              canvas.width !== video.videoWidth ||
              canvas.height !== video.videoHeight
            ) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
            }

            if (video.currentTime !== lastVideoTime) {
              // Se o vídeo reiniciou o loop, limpa o histórico do punho para não gerar pico falso
              if (video.currentTime < lastVideoTime) {
                ultimoPunho = null;
                ultimoTimestamp = null;
              }
              lastVideoTime = video.currentTime;

              const now = Math.max(performance.now(), lastDetectTimestamp + 1);
              lastDetectTimestamp = now;

              try {
                const results = landmarker.detectForVideo(video, now);
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                if (results.landmarks && results.landmarks.length > 0) {
                  drawPose(ctx, results.landmarks);

                  const analise = analisarBiomecanica(results.landmarks, {
                    golpe: 'forehand',
                    maoDominante: 'Direita',
                    ultimoPunho,
                    ultimoTimestamp,
                    timestampAtual: now,
                  });

                  ultimoPunho = analise.punhoAtual;
                  ultimoTimestamp = analise.timestampAtual;

                  // Atualiza os números na tela a cada 120ms para leitura limpa
                  if (now - ultimaAtualizacaoUI >= 120) {
                    ultimaAtualizacaoUI = now;
                    setMetricas({
                      detectado: analise.detectado,
                      anguloCotovelo: analise.anguloCotovelo,
                      statusCotovelo: analise.statusCotovelo,
                      velocidadeKmh: analise.velocidadeKmh,
                      statusVelocidade: analise.statusVelocidade,
                      rotacaoTronco: analise.rotacaoTronco,
                      statusTronco: analise.statusTronco,
                      dica: analise.dica,
                    });
                  }
                }
              } catch (frameErr) {
                console.error('Erro na leitura de frame do vídeo:', frameErr);
                setErroVideo(
                  'Não foi possível ler os frames do vídeo. Confirme se o bucket "videos" está marcado como Public no Supabase.'
                );
                setStatusIA('Erro de leitura');
                return;
              }
            }
          }

          animationFrameId = requestAnimationFrame(processarFrame);
        };

        animationFrameId = requestAnimationFrame(processarFrame);
      } catch (err) {
        console.error('Erro ao iniciar MediaPipe no vídeo:', err);
        if (ativo) {
          setErroVideo('Erro ao inicializar o motor MediaPipe.');
          setStatusIA('Falha na IA');
        }
      }
    };

    iniciarAnaliseVideo();

    return () => {
      ativo = false;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [modalProAberto]);

  const alternarVelocidade = () => {
    const video = videoRef.current;
    if (!video) return;
    const novoLento = !cameraLenta;
    video.playbackRate = novoLento ? 0.5 : 1.0;
    setCameraLenta(novoLento);
  };

  const alternarPausa = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setPausado(false);
    } else {
      video.pause();
      setPausado(true);
    }
  };

  const handleConcluirTreino = async (treino) => {
    // 1. Atualiza estado local e localStorage imediatamente
    const treinosAtuais = parseInt(
      localStorage.getItem('totalTreinosConcluidos') || '0',
      10
    );
    localStorage.setItem('totalTreinosConcluidos', String(treinosAtuais + 1));

    const novosIds = concluidos.includes(treino.id)
      ? concluidos
      : [...concluidos, treino.id];
    setConcluidos(novosIds);
    localStorage.setItem('treinosConcluidosIds', JSON.stringify(novosIds));

    setToastMsg(`"${treino.titulo}" concluído! Progresso atualizado.`);
    setTimeout(() => setToastMsg(''), 2800);

    // 2. Sincroniza com a tabela perfis no Supabase (caso o usuário esteja logado)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: perfil } = await supabase
          .from('perfis')
          .select('treinos_concluidos')
          .eq('id', user.id)
          .single();

        const totalBanco = perfil?.treinos_concluidos || 0;

        await supabase
          .from('perfis')
          .update({ treinos_concluidos: totalBanco + 1 })
          .eq('id', user.id);
      }
    } catch (err) {
      console.warn('Sincronização com Supabase ignorada:', err);
    }
  };

  const treinosFiltrados =
    categoriaAtiva === 'Todos'
      ? TREINOS_BIBLIOTECA
      : TREINOS_BIBLIOTECA.filter((t) => t.categoria === categoriaAtiva);

  return (
    <div className="bg-[#090A0C] text-[#F5F7FA] min-h-screen p-6 w-full relative selection:bg-[#10B981]/30">
      {/* Toast de feedback */}
      {toastMsg && (
        <div className="fixed top-6 right-6 z-50 bg-[#10B981] text-[#090A0C] px-5 py-3 rounded-2xl shadow-xl font-bold flex items-center gap-3 animate-fade-in">
          <CheckCircle size={22} />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto pt-20 pb-12">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Biblioteca de Treinos</h1>
            <p className="text-[#94A0AE]">
              Escolha o seu foco de hoje, estude a biomecânica e pratique com a
              Câmera IA.
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-[#94A0AE] hover:text-[#F5F7FA] flex items-center gap-2 transition-colors self-start sm:self-auto"
          >
            <ArrowLeft size={20} /> Voltar ao Painel
          </button>
        </div>

        {/* Filtros por categoria */}
        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIAS.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoriaAtiva(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                categoriaAtiva === cat
                  ? 'bg-[#10B981] text-[#090A0C] border-[#10B981]'
                  : 'bg-[#12161B] text-[#94A0AE] border-[#1E232B] hover:border-[#333A45] hover:text-[#F5F7FA]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Grade de Treinos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {treinosFiltrados.map((treino) => {
            const jaConcluido = concluidos.includes(treino.id);
            const aberto = cardAberto === treino.id;

            return (
              <div
                key={treino.id}
                className="bg-[#12161B] rounded-2xl p-6 border border-[#1E232B] hover:border-[#333A45] transition-colors flex flex-col justify-between"
              >
                <div>
                  {/* Topo do Card */}
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A0AE]">
                        {treino.categoria} • {treino.nivel}
                      </span>
                      <h2
                        className="text-xl font-bold mt-1"
                        style={{ color: treino.cor }}
                      >
                        {treino.titulo}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {jaConcluido && (
                        <span className="text-xs font-bold bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 px-2.5 py-1 rounded-full flex items-center gap-1">
                          <CheckCircle size={12} /> Feito
                        </span>
                      )}
                      <span className="text-xs font-bold bg-[#090A0C] border border-[#1E232B] px-3 py-1 rounded-full text-[#94A0AE]">
                        ⏱ {treino.duracao}
                      </span>
                    </div>
                  </div>

                  <p className="text-[#94A0AE] text-sm mb-4 leading-relaxed">
                    {treino.descricao}
                  </p>

                  {/* Acordeão com o Passo a Passo do Exercício */}
                  <div className="mb-5 bg-[#090A0C] rounded-xl border border-[#1E232B] overflow-hidden">
                    <button
                      onClick={() => setCardAberto(aberto ? null : treino.id)}
                      className="w-full px-4 py-3 flex justify-between items-center text-xs font-bold uppercase tracking-wider text-[#94A0AE] hover:text-[#F5F7FA] transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Target size={14} className="text-[#10B981]" /> Roteiro
                        de Execução
                      </span>
                      {aberto ? (
                        <ChevronUp size={16} />
                      ) : (
                        <ChevronDown size={16} />
                      )}
                    </button>

                    {aberto && (
                      <ul className="px-4 pb-4 space-y-2 text-xs text-[#CBD5E1] border-t border-[#1E232B] pt-3">
                        {treino.passos.map((passo, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-[#10B981] font-bold">
                              {idx + 1}.
                            </span>
                            <span>{passo}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Botões de Ação */}
                <div className="space-y-3">
                  {treino.temVideoPro && (
                    <button
                      onClick={() => setModalProAberto(true)}
                      className="w-full bg-[#3B82F6]/10 hover:bg-[#3B82F6]/20 text-[#3B82F6] border border-[#3B82F6]/30 p-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      <PlayCircle size={20} /> Ver Análise Pró (Ma Long — IA
                      Real)
                    </button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() =>
                        navigate('/analise', {
                          state: { golpe: treino.golpeIA },
                        })
                      }
                      className="w-full bg-[#090A0C] border border-[#1E232B] hover:border-[#10B981] hover:text-[#10B981] text-[#F5F7FA] p-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
                    >
                      <Camera size={18} /> Câmera IA (
                      {treino.golpeIA === 'backhand' ? 'Backhand' : 'Forehand'})
                    </button>

                    <button
                      onClick={() => handleConcluirTreino(treino)}
                      className="w-full bg-[#10B981] hover:bg-[#059669] text-[#090A0C] p-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all"
                    >
                      <CheckCircle size={18} />{' '}
                      {jaConcluido ? 'Registrar Novamente' : 'Marcar Concluído'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL PRO: ANÁLISE BIOMECÂNICA REAL NO VÍDEO DO MA LONG */}
      {modalProAberto && (
        <div className="fixed inset-0 bg-[#090A0C]/90 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in">
          <div className="bg-[#12161B] border border-[#1E232B] rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col lg:flex-row">
            {/* Vídeo + Canvas do Esqueleto MediaPipe */}
            <div className="lg:w-3/5 bg-black relative flex items-center justify-center min-h-[360px]">
              <video
                ref={videoRef}
                src={VIDEO_PRO_URL}
                crossOrigin="anonymous"
                autoPlay
                loop
                muted
                playsInline
                onError={() =>
                  setErroVideo(
                    'Erro ao carregar o vídeo do Supabase Storage. Verifique se o bucket "videos" está como Public.'
                  )
                }
                className="w-full h-full max-h-[540px] object-contain"
              />
              {/* Overlay exato do esqueleto desenhado pelo MediaPipe */}
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full max-h-[540px] object-contain pointer-events-none"
              />

              {/* Badge de Status */}
              <div className="absolute top-4 left-4 bg-[#090A0C]/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#1E232B] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse"></span>
                <span className="text-xs font-medium text-[#F5F7FA]">
                  Ma Long — {statusIA}
                </span>
              </div>

              {/* Controles de Demonstração (0.5x e Pausar para a banca) */}
              <div className="absolute bottom-4 left-4 flex gap-2">
                <button
                  onClick={alternarVelocidade}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border backdrop-blur-md transition-all flex items-center gap-1.5 ${
                    cameraLenta
                      ? 'bg-[#10B981] text-[#090A0C] border-[#10B981]'
                      : 'bg-[#090A0C]/80 text-[#F5F7FA] border-[#1E232B] hover:border-[#333A45]'
                  }`}
                >
                  <Zap size={13} />{' '}
                  {cameraLenta ? '0.5x Ativo' : 'Câmera Lenta 0.5x'}
                </button>
                <button
                  onClick={alternarPausa}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#090A0C]/80 text-[#F5F7FA] border border-[#1E232B] hover:border-[#333A45] backdrop-blur-md transition-all"
                >
                  {pausado ? 'Continuar' : 'Pausar Frame'}
                </button>
              </div>
            </div>

            {/* Painel de Telemetria Real */}
            <div className="lg:w-2/5 p-6 flex flex-col justify-between bg-[#12161B]">
              <div>
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-[#10B981]/10 rounded-xl border border-[#10B981]/20 text-[#10B981]">
                      <Activity size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#F5F7FA]">
                        Telemetria Biomecânica
                      </h3>
                      <p className="text-[11px] text-[#94A0AE]">
                        Calculado em tempo real via MediaPipe Pose
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setModalProAberto(false)}
                    className="text-[#94A0AE] hover:text-[#F5F7FA] p-2 rounded-xl bg-[#0B0D10] border border-[#1E232B] hover:border-[#333A45] transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                {erroVideo && (
                  <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <span>{erroVideo}</span>
                  </div>
                )}

                <div className="space-y-3 font-mono">
                  <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#1E232B] flex justify-between items-center">
                    <div>
                      <p className="text-[#94A0AE] text-xs mb-1">
                        Ângulo do Cotovelo
                      </p>
                      <p className="text-2xl font-bold text-[#10B981]">
                        {metricas.detectado
                          ? `${metricas.anguloCotovelo}º`
                          : '--'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-2.5 py-1 rounded-lg">
                      {metricas.statusCotovelo}
                    </span>
                  </div>

                  <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#1E232B] flex justify-between items-center">
                    <div>
                      <p className="text-[#94A0AE] text-xs mb-1">
                        Vel. Estimada do Punho
                      </p>
                      <p className="text-2xl font-bold text-[#3B82F6]">
                        {metricas.detectado ? metricas.velocidadeKmh : '--'}{' '}
                        <span className="text-sm font-normal text-[#94A0AE]">
                          km/h
                        </span>
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#3B82F6] bg-[#3B82F6]/10 px-2.5 py-1 rounded-lg">
                      {metricas.statusVelocidade}
                    </span>
                  </div>

                  <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#1E232B] flex justify-between items-center">
                    <div>
                      <p className="text-[#94A0AE] text-xs mb-1">
                        Rotação do Tronco
                      </p>
                      <p className="text-2xl font-bold text-[#A855F7]">
                        {metricas.detectado
                          ? `${metricas.rotacaoTronco}º`
                          : '--'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#A855F7] bg-[#A855F7]/10 px-2.5 py-1 rounded-lg">
                      {metricas.statusTronco}
                    </span>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-[#0B0D10] rounded-xl border border-[#1E232B] text-xs text-[#94A0AE] leading-relaxed">
                  <strong className="text-[#10B981] font-semibold block mb-1">
                    Leitura da IA em Tempo Real:
                  </strong>
                  {metricas.dica}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#1E232B] flex gap-3">
                <button
                  onClick={() => {
                    setModalProAberto(false);
                    navigate('/analise', { state: { golpe: 'forehand' } });
                  }}
                  className="w-full bg-[#10B981] hover:bg-[#059669] text-[#090A0C] font-bold py-3.5 rounded-xl transition-colors"
                >
                  Praticar na Câmera IA
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
