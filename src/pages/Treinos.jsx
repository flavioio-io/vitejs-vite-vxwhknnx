import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera, CheckCircle, ArrowLeft, PlayCircle, X, Activity,
  ChevronDown, ChevronUp, AlertCircle, Zap, Target, BarChart3, RotateCcw,
} from 'lucide-react';
import {
  initializeAI, analisarBiomecanica, criarSuavizadorBiomecanico, drawPose,
} from '../services/poseService';
import { supabase } from '../services/supabaseClient';

const VIDEO_PRO_URL = 'https://rzkkcwkjkmcdoutajfsf.supabase.co/storage/v1/object/public/videos/malong.mp4';
const CATEGORIAS = ['Todos', 'Golpes', 'Base & Footwork', 'Saque & Controle'];
const VELOCIDADES_VIDEO = [1, 0.5, 0.25];

const TREINOS_BIBLIOTECA = [
  {
    id: 'forehand', titulo: 'Fundamentos: Forehand', categoria: 'Golpes', duracao: '15 min',
    nivel: 'Iniciante / Intermediário', cor: '#10B981', golpeIA: 'forehand', temVideoPro: true,
    descricao: 'Sombra (shadow play) e mecânica de aceleração do antebraço com rotação ativa de quadril e tronco.',
    passos: [
      '3x 20 repetições de sombra focando no giro do quadril antes de puxar o braço.',
      'Mantenha o cotovelo entre 90° e 115° sem colar o braço na costela.',
      'Finalize o movimento na altura da testa e recupere rápido para a base.',
    ],
  },
  {
    id: 'backhand', titulo: 'Fundamentos: Backhand', categoria: 'Golpes', duracao: '10 min',
    nivel: 'Iniciante / Intermediário', cor: '#3B82F6', golpeIA: 'backhand', temVideoPro: false,
    descricao: 'Estabilidade de bloqueio e ataque de esquerda com cotovelo compacto à frente do abdômen.',
    passos: [
      '3x 20 repetições com os ombros paralelos à mesa (tronco mais frontal).',
      'Posicione a raquete à frente do abdômen com o cotovelo flexionado (75°–115°).',
      'Acelere o antebraço e o punho para frente e levemente para cima no contato.',
    ],
  },
  {
    id: 'postura', titulo: 'Base, Postura e Empunhadura', categoria: 'Base & Footwork', duracao: '10 min',
    nivel: 'Iniciante', cor: '#A855F7', golpeIA: 'forehand', temVideoPro: false,
    descricao: 'Alinhamento do centro de gravidade, posição neutra de espera e pegada clássica relaxada.',
    passos: [
      'Pés mais largos que a linha dos ombros, joelhos semiflexionados e peso na ponta dos pés.',
      'Incline o tronco levemente à frente mantendo a raquete sempre na altura da rede.',
      'Segure o cabo firme sem travar o punho; o dedo indicador apoia atrás da borracha.',
    ],
  },
  {
    id: 'push', titulo: 'Push e Controle de Backspin', categoria: 'Saque & Controle', duracao: '12 min',
    nivel: 'Iniciante', cor: '#10B981', golpeIA: 'backhand', temVideoPro: false,
    descricao: 'Devolução curta e controlada de bolas com efeito para baixo, evitando levantar a bola fácil.',
    passos: [
      'Entre com a perna dominante sob a mesa para alcançar a bola curta com equilíbrio.',
      'Abra o ângulo da raquete (~45° para cima) e toque embaixo da bola na subida do quique.',
      'Use um empurrão curto e suave do antebraço buscando dois quiques na mesa adversária.',
    ],
  },
  {
    id: 'footwork', titulo: 'Movimentação Lateral (Footwork)', categoria: 'Base & Footwork', duracao: '15 min',
    nivel: 'Iniciante / Intermediário', cor: '#3B82F6', golpeIA: 'forehand', temVideoPro: false,
    descricao: 'Deslocamento lateral em 2 pontos (meio e canto) sem cruzar as pernas para chegar inteiro na bola.',
    passos: [
      '3 séries de 40 segundos alternando passo lateral para direita e centro com sombra de Forehand.',
      'Mova primeiro o pé do lado para onde você vai, mantendo a cabeça na mesma altura.',
      'Complete o deslocamento antes de iniciar a rotação do tronco para o golpe.',
    ],
  },
  {
    id: 'saque', titulo: 'Saque Pêndulo Básico', categoria: 'Saque & Controle', duracao: '15 min',
    nivel: 'Iniciante / Intermediário', cor: '#A855F7', golpeIA: 'forehand', temVideoPro: false,
    descricao: 'Lançamento vertical regulamentar e contato fino com o punho para gerar backspin e sidespin.',
    passos: [
      'Lance a bola verticalmente com a palma aberta (mínimo 16 cm acima da mão).',
      'Faça o contato próximo à linha da cintura para a bola passar baixa sobre a rede.',
      'Alterne 15 saques curtos (efeito para baixo) e 15 longos rápidos no fundo da mesa.',
    ],
  },
];

function MiniGraficoLinha({ dados, chave, cor, indiceDestaque = 0, minVal = 0, maxVal = 180 }) {
  const w = 180, h = 48, pad = 6;
  if (!dados || dados.length < 2) {
    return <div className="w-[180px] h-[48px] rounded-lg bg-[#090A0C] border border-[#1E232B] flex items-center justify-center text-[10px] text-[#64748B]">Aguardando...</div>;
  }
  const coords = dados.map((item, i) => {
    const x = pad + (i / (dados.length - 1)) * (w - pad * 2);
    const val = Math.max(minVal, Math.min(maxVal, item[chave] ?? 0));
    const y = h - pad - ((val - minVal) / Math.max(maxVal - minVal, 1)) * (h - pad * 2);
    return { x, y };
  });
  const linha = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${pad},${h - pad} ${linha} ${w - pad},${h - pad}`;
  const d = coords[Math.min(indiceDestaque, coords.length - 1)];

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="rounded-lg bg-[#090A0C] border border-[#1E232B] shrink-0">
      <line x1={pad} y1={h / 2} x2={w - pad} y2={h / 2} stroke="#1E232B" strokeDasharray="3 3" strokeWidth="1" />
      <polygon points={area} fill={cor} fillOpacity="0.14" />
      <polyline fill="none" stroke={cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={linha} />
      {d && (
        <>
          <circle cx={d.x} cy={d.y} r="5.5" fill={cor} fillOpacity="0.25" />
          <circle cx={d.x} cy={d.y} r="3.2" fill="#F5F7FA" stroke={cor} strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

function gerarResumoDemonstracao(amostras) {
  if (!amostras || amostras.length === 0) return null;
  let idxCot = 0, menorDif = Infinity, idxVel = 0, idxTro = 0;
  const emMov = amostras.some((a) => a.vel >= 8);

  amostras.forEach((a, i) => {
    if (!emMov || a.vel >= 8) {
      const dif = Math.abs(a.cotovelo - 100);
      if (dif < menorDif) { menorDif = dif; idxCot = i; }
    }
    if (a.vel > amostras[idxVel].vel) idxVel = i;
    if (a.tronco > amostras[idxTro].tronco) idxTro = i;
  });

  const c = amostras[idxCot], v = amostras[idxVel], t = amostras[idxTro];
  return {
    amostras,
    cotovelo: { valor: c.cotovelo, tempo: c.t.toFixed(1), indice: idxCot, status: c.cotovelo >= 85 && c.cotovelo <= 120 ? 'Zona de Impacto' : 'Ajustável' },
    velocidade: { valor: v.vel, tempo: v.t.toFixed(1), indice: idxVel, status: v.vel >= 45 ? 'Explosivo' : v.vel >= 20 ? 'Médio / Forte' : 'Controle' },
    tronco: { valor: t.tronco, tempo: t.t.toFixed(1), indice: idxTro, status: t.tronco >= 38 ? 'Giro Explosivo' : t.tronco >= 25 ? 'Momento Ideal' : 'Base Neutra' },
  };
}

export default function Treinos() {
  const navigate = useNavigate();
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos');
  const [cardAberto, setCardAberto] = useState('forehand');
  const [concluidos, setConcluidos] = useState(() => {
    try { return JSON.parse(localStorage.getItem('treinosConcluidosIds') || '[]'); } catch { return []; }
  });
  const [toastMsg, setToastMsg] = useState('');

  const [modalProAberto, setModalProAberto] = useState(false);
  const [telaModal, setTelaModal] = useState('video');
  const [execucaoId, setExecucaoId] = useState(0);
  const [resumoFinal, setResumoFinal] = useState(null);
  const [statusIA, setStatusIA] = useState('Inicializando MediaPipe...');
  const [erroVideo, setErroVideo] = useState(null);
  const [velocidadeVideo, setVelocidadeVideo] = useState(0.5);
  const [pausado, setPausado] = useState(false);
  const [metricas, setMetricas] = useState({
    detectado: false, anguloCotovelo: 0, statusCotovelo: 'Aguardando',
    velocidadeKmh: 0, statusVelocidade: 'Parado', rotacaoTronco: 0,
    rotacaoPico: 0, statusTronco: 'Aguardando', troncoIdealAtivo: false,
    dica: 'Iniciando rastreamento biomecânico do atleta de referência...',
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const historicoRef = useRef([]);
  const velocidadeVideoRef = useRef(0.5);

  const abrirModalPro = () => {
    historicoRef.current = []; setResumoFinal(null); setTelaModal('video');
    setVelocidadeVideo(0.5); velocidadeVideoRef.current = 0.5; setModalProAberto(true);
  };
  const fecharModalPro = () => { setModalProAberto(false); setTelaModal('video'); setResumoFinal(null); };
  const finalizarDemonstracao = () => {
    if (videoRef.current && !videoRef.current.paused) videoRef.current.pause();
    setResumoFinal(gerarResumoDemonstracao(historicoRef.current));
    setTelaModal('resumo');
  };
  const repetirDemonstracao = () => {
    historicoRef.current = []; setResumoFinal(null); setTelaModal('video'); setExecucaoId((id) => id + 1);
  };

  useEffect(() => {
    if (!modalProAberto || telaModal !== 'video') return;
    let ativo = true, rafId = null, lastVideoTime = -1, lastDetectTs = 0;
    let ultimoPunho = null, ultimoTsVideo = null, ultimaUI = 0, ultimaAmostra = -1, troncoIdealAte = 0;
    historicoRef.current = [];

    const suavizador = criarSuavizadorBiomecanico({ modoPro: true, janelaMedia: 6, intervaloStatusMs: 950, duracaoPicoMs: 2500 });
    setErroVideo(null); setPausado(false); setStatusIA('Carregando MediaPipe...');

    (async () => {
      try {
        const landmarker = await initializeAI();
        if (!ativo) return;
        setStatusIA('IA Ativa — Rastreamento Real');

        if (videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.playbackRate = velocidadeVideoRef.current;
          videoRef.current.play().catch(() => {});
        }

        const processarFrame = () => {
          if (!ativo) return;
          const video = videoRef.current, canvas = canvasRef.current;
          if (video && canvas && video.readyState >= 2 && video.videoWidth > 0 && !video.paused && !video.ended) {
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth; canvas.height = video.videoHeight;
            }
            if (video.currentTime !== lastVideoTime) {
              lastVideoTime = video.currentTime;
              const now = Math.max(performance.now(), lastDetectTs + 1);
              lastDetectTs = now;
              try {
                const results = landmarker.detectForVideo(video, now);
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                if (results.landmarks?.length > 0) {
                  drawPose(ctx, results.landmarks);
                  const bruta = analisarBiomecanica(results.landmarks, {
                    golpe: 'forehand', maoDominante: 'Direita',
                    ultimoPunho, ultimoTimestamp: ultimoTsVideo,
                    timestampAtual: video.currentTime * 1000, modoPro: true,
                  });
                  ultimoPunho = bruta.punhoAtual;
                  ultimoTsVideo = bruta.timestampAtual;

                  const suave = suavizador.processar(bruta, now);
                  if (suave.detectado && video.currentTime - ultimaAmostra >= 0.08) {
                    ultimaAmostra = video.currentTime;
                    historicoRef.current.push({ t: video.currentTime, cotovelo: suave.anguloCotovelo, vel: bruta.velocidadeKmh, tronco: suave.rotacaoTronco });
                  }
                  if (suave.rotacaoTronco >= 25) troncoIdealAte = now + 1800;

                  if (now - ultimaUI >= 200) {
                    ultimaUI = now;
                    setMetricas({
                      detectado: suave.detectado, anguloCotovelo: suave.anguloCotovelo,
                      statusCotovelo: suave.statusCotovelo, velocidadeKmh: suave.velocidadeKmh,
                      statusVelocidade: suave.statusVelocidade, rotacaoTronco: suave.rotacaoTronco,
                      rotacaoPico: suave.rotacaoPico, statusTronco: suave.statusTronco,
                      troncoIdealAtivo: now <= troncoIdealAte, dica: suave.dica,
                    });
                  }
                }
              } catch (err) {
                console.error(err);
                setErroVideo('Não foi possível ler os frames do vídeo. Confirme se o bucket "videos" está Public no Supabase.');
                setStatusIA('Erro de leitura');
                return;
              }
            }
          }
          rafId = requestAnimationFrame(processarFrame);
        };
        rafId = requestAnimationFrame(processarFrame);
      } catch (err) {
        console.error(err);
        if (ativo) { setErroVideo('Erro ao inicializar o motor MediaPipe.'); setStatusIA('Falha na IA'); }
      }
    })();

    return () => { ativo = false; if (rafId) cancelAnimationFrame(rafId); };
  }, [modalProAberto, telaModal, execucaoId]);

  const definirVelocidade = (vel) => {
    velocidadeVideoRef.current = vel; setVelocidadeVideo(vel);
    if (videoRef.current) videoRef.current.playbackRate = vel;
  };
  const alternarPausa = () => {
    const v = videoRef.current; if (!v) return;
    if (v.paused) { v.play(); setPausado(false); } else { v.pause(); setPausado(true); }
  };

  const handleConcluirTreino = async (treino) => {
    const total = parseInt(localStorage.getItem('totalTreinosConcluidos') || '0', 10) + 1;
    localStorage.setItem('totalTreinosConcluidos', String(total));
    const novosIds = concluidos.includes(treino.id) ? concluidos : [...concluidos, treino.id];
    setConcluidos(novosIds);
    localStorage.setItem('treinosConcluidosIds', JSON.stringify(novosIds));
    setToastMsg(`"${treino.titulo}" concluído! Progresso atualizado.`);
    setTimeout(() => setToastMsg(''), 2800);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: perfil } = await supabase.from('perfis').select('treinos_concluidos').eq('id', user.id).single();
        await supabase.from('perfis').update({ treinos_concluidos: (perfil?.treinos_concluidos || 0) + 1 }).eq('id', user.id);
      }
    } catch (err) { console.warn('Sync Supabase ignorado:', err); }
  };

  const treinosFiltrados = categoriaAtiva === 'Todos' ? TREINOS_BIBLIOTECA : TREINOS_BIBLIOTECA.filter((t) => t.categoria === categoriaAtiva);
  const pctCotovelo = Math.min(100, Math.round((metricas.anguloCotovelo / 180) * 100));
  const pctVelocidade = Math.min(100, Math.round((metricas.velocidadeKmh / 90) * 100));
  const pctTronco = Math.min(100, Math.round((metricas.rotacaoTronco / 90) * 100));

  return (
    <div className="bg-[#090A0C] text-[#F5F7FA] min-h-screen p-6 w-full relative selection:bg-[#10B981]/30">
      {toastMsg && (
        <div className="fixed top-6 right-6 z-50 bg-[#10B981] text-[#090A0C] px-5 py-3 rounded-2xl shadow-xl font-bold flex items-center gap-3">
          <CheckCircle size={22} /><span>{toastMsg}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto pt-20 pb-12">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Biblioteca de Treinos</h1>
            <p className="text-[#94A0AE]">Escolha o seu foco de hoje, estude a biomecânica e pratique com a Câmera IA.</p>
          </div>
          <button onClick={() => navigate('/dashboard')} className="text-[#94A0AE] hover:text-[#F5F7FA] flex items-center gap-2 transition-colors self-start sm:self-auto">
            <ArrowLeft size={20} /> Voltar ao Painel
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {CATEGORIAS.map((cat) => (
            <button key={cat} onClick={() => setCategoriaAtiva(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${categoriaAtiva === cat ? 'bg-[#10B981] text-[#090A0C] border-[#10B981]' : 'bg-[#12161B] text-[#94A0AE] border-[#1E232B] hover:border-[#333A45] hover:text-[#F5F7FA]'}`}>
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {treinosFiltrados.map((treino) => {
            const jaConcluido = concluidos.includes(treino.id);
            const aberto = cardAberto === treino.id;
            return (
              <div key={treino.id} className="bg-[#12161B] rounded-2xl p-6 border border-[#1E232B] hover:border-[#333A45] transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A0AE]">{treino.categoria} • {treino.nivel}</span>
                      <h2 className="text-xl font-bold mt-1" style={{ color: treino.cor }}>{treino.titulo}</h2>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {jaConcluido && <span className="text-xs font-bold bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 px-2.5 py-1 rounded-full flex items-center gap-1"><CheckCircle size={12} /> Feito</span>}
                      <span className="text-xs font-bold bg-[#090A0C] border border-[#1E232B] px-3 py-1 rounded-full text-[#94A0AE]">⏱ {treino.duracao}</span>
                    </div>
                  </div>
                  <p className="text-[#94A0AE] text-sm mb-4 leading-relaxed">{treino.descricao}</p>

                  <div className="mb-5 bg-[#090A0C] rounded-xl border border-[#1E232B] overflow-hidden">
                    <button onClick={() => setCardAberto(aberto ? null : treino.id)} className="w-full px-4 py-3 flex justify-between items-center text-xs font-bold uppercase tracking-wider text-[#94A0AE] hover:text-[#F5F7FA]">
                      <span className="flex items-center gap-2"><Target size={14} className="text-[#10B981]" /> Roteiro de Execução</span>
                      {aberto ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    {aberto && (
                      <ul className="px-4 pb-4 space-y-2 text-xs text-[#CBD5E1] border-t border-[#1E232B] pt-3">
                        {treino.passos.map((passo, idx) => (
                          <li key={idx} className="flex items-start gap-2"><span className="text-[#10B981] font-bold">{idx + 1}.</span><span>{passo}</span></li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {treino.temVideoPro && (
                    <button onClick={abrirModalPro} className="w-full bg-[#3B82F6]/10 hover:bg-[#3B82F6]/20 text-[#3B82F6] border border-[#3B82F6]/30 p-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
                      <PlayCircle size={20} /> Ver Análise Pró (Ma Long — IA Real)
                    </button>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button onClick={() => navigate('/analise', { state: { golpe: treino.golpeIA } })} className="w-full bg-[#090A0C] border border-[#1E232B] hover:border-[#10B981] hover:text-[#10B981] text-[#F5F7FA] p-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all">
                      <Camera size={18} /> Câmera IA ({treino.golpeIA === 'backhand' ? 'Backhand' : 'Forehand'})
                    </button>
                    <button onClick={() => handleConcluirTreino(treino)} className="w-full bg-[#10B981] hover:bg-[#059669] text-[#090A0C] p-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all">
                      <CheckCircle size={18} /> {jaConcluido ? 'Registrar Novamente' : 'Marcar Concluído'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {modalProAberto && (
        <div className="fixed inset-0 bg-[#090A0C]/90 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <div className="bg-[#12161B] border border-[#1E232B] rounded-3xl w-full max-w-5xl overflow-hidden shadow-2xl">
            {telaModal === 'video' ? (
              <div className="flex flex-col lg:flex-row">
                <div className="lg:w-3/5 bg-black relative flex items-center justify-center min-h-[380px]">
                  <video ref={videoRef} src={VIDEO_PRO_URL} crossOrigin="anonymous" muted playsInline
                    onLoadedMetadata={(e) => { e.currentTarget.playbackRate = velocidadeVideoRef.current; }}
                    onEnded={finalizarDemonstracao}
                    onError={() => setErroVideo('Erro ao carregar o vídeo do Supabase Storage.')}
                    className="w-full h-full max-h-[540px] object-contain" />
                  <canvas ref={canvasRef} className="absolute inset-0 w-full h-full max-h-[540px] object-contain pointer-events-none" />

                  <div className="absolute top-4 left-4 bg-[#090A0C]/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#1E232B] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                    <span className="text-xs font-medium text-[#F5F7FA]">Ma Long — {statusIA}</span>
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <div className="flex bg-[#090A0C]/85 backdrop-blur-md rounded-lg border border-[#1E232B] p-1 gap-1">
                        {VELOCIDADES_VIDEO.map((vel) => (
                          <button key={vel} onClick={() => definirVelocidade(vel)}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 ${velocidadeVideo === vel ? 'bg-[#10B981] text-[#090A0C]' : 'text-[#94A0AE] hover:text-[#F5F7FA]'}`}>
                            {vel === 0.25 && <Zap size={11} />}{vel}x
                          </button>
                        ))}
                      </div>
                      <button onClick={alternarPausa} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#090A0C]/85 text-[#F5F7FA] border border-[#1E232B] hover:border-[#333A45]">
                        {pausado ? 'Continuar' : 'Pausar Frame'}
                      </button>
                    </div>
                    <button onClick={finalizarDemonstracao} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#3B82F6]/20 text-[#93C5FD] border border-[#3B82F6]/40 hover:bg-[#3B82F6]/30 flex items-center gap-1.5">
                      <BarChart3 size={13} /> Ver Tabela Final
                    </button>
                  </div>
                </div>

                <div className="lg:w-2/5 p-6 flex flex-col justify-between bg-[#12161B]">
                  <div>
                    <div className="flex justify-between items-center mb-5">
                      <div className="flex items-center gap-2">
                        <div className="p-2 bg-[#10B981]/10 rounded-xl border border-[#10B981]/20 text-[#10B981]"><Activity size={20} /></div>
                        <div>
                          <h3 className="text-lg font-bold text-[#F5F7FA]">Telemetria Biomecânica</h3>
                          <p className="text-[11px] text-[#94A0AE]">MediaPipe Pose • Tabela gerada ao final</p>
                        </div>
                      </div>
                      <button onClick={fecharModalPro} className="text-[#94A0AE] hover:text-[#F5F7FA] p-2 rounded-xl bg-[#0B0D10] border border-[#1E232B]"><X size={20} /></button>
                    </div>

                    {erroVideo && (
                      <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
                        <AlertCircle size={16} className="shrink-0 mt-0.5" /><span>{erroVideo}</span>
                      </div>
                    )}

                    <div className="space-y-3 font-mono">
                      <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#1E232B]">
                        <div className="flex justify-between items-center gap-2 mb-2">
                          <div>
                            <p className="text-[#94A0AE] text-[11px]">Ângulo do Cotovelo (2D Real)</p>
                            <p className="text-2xl font-bold text-[#10B981]">{metricas.detectado ? `${metricas.anguloCotovelo}º` : '--'}</p>
                          </div>
                          <span className="text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0">{metricas.statusCotovelo}</span>
                        </div>
                        <div className="h-2 bg-[#161B22] rounded-full relative overflow-hidden">
                          <div className="absolute top-0 bottom-0 bg-[#10B981]/25" style={{ left: '47%', width: '20%' }} />
                          <div className="h-full bg-[#10B981] rounded-full transition-all duration-300" style={{ width: `${pctCotovelo}%` }} />
                        </div>
                      </div>

                      <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#1E232B]">
                        <div className="flex justify-between items-center gap-2 mb-2">
                          <div>
                            <p className="text-[#94A0AE] text-[11px]">Pico do Punho (Est. Cinemática)</p>
                            <p className="text-2xl font-bold text-[#3B82F6]">{metricas.detectado ? metricas.velocidadeKmh : '--'} <span className="text-sm font-normal text-[#94A0AE]">km/h</span></p>
                          </div>
                          <span className="text-xs font-semibold text-[#3B82F6] bg-[#3B82F6]/10 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0">{metricas.statusVelocidade}</span>
                        </div>
                        <div className="h-2 bg-[#161B22] rounded-full overflow-hidden">
                          <div className="h-full bg-[#3B82F6] rounded-full transition-all duration-300" style={{ width: `${pctVelocidade}%` }} />
                        </div>
                      </div>

                      {metricas.troncoIdealAtivo ? (
                        <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#A855F7]/60 shadow-[0_0_20px_rgba(168,85,247,0.12)]">
                          <div className="flex justify-between items-center gap-2 mb-2">
                            <div>
                              <p className="text-[#C084FC] text-[11px]">Rotação do Tronco • Momento Ideal</p>
                              <p className="text-2xl font-bold text-[#A855F7]">{metricas.rotacaoTronco}º</p>
                            </div>
                            <span className="text-xs font-semibold text-[#A855F7] bg-[#A855F7]/15 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0">{metricas.statusTronco}</span>
                          </div>
                          <div className="h-2 bg-[#161B22] rounded-full overflow-hidden">
                            <div className="h-full bg-[#A855F7] rounded-full transition-all duration-300" style={{ width: `${pctTronco}%` }} />
                          </div>
                        </div>
                      ) : (
                        <div className="bg-[#090A0C]/60 px-4 py-3.5 rounded-2xl border border-dashed border-[#1E232B] flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[#64748B] text-[11px]">Rotação do Tronco (Est. 3D)</p>
                            <p className="text-xs text-[#94A0AE] mt-0.5">Aguardando giro ideal do golpe...</p>
                          </div>
                          <span className="text-[11px] font-semibold text-[#64748B] bg-[#12161B] px-2.5 py-1 rounded-lg border border-[#1E232B] whitespace-nowrap">Em espera</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 p-3 bg-[#0B0D10] rounded-xl border border-[#1E232B] text-xs text-[#94A0AE] leading-relaxed">
                      <strong className="text-[#10B981] font-semibold block mb-1">Fase do Movimento:</strong>{metricas.dica}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#1E232B]">
                    <button onClick={() => { fecharModalPro(); navigate('/analise', { state: { golpe: 'forehand' } }); }} className="w-full bg-[#10B981] hover:bg-[#059669] text-[#090A0C] font-bold py-3.5 rounded-xl transition-colors">
                      Praticar na Câmera IA
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-8 bg-[#12161B]">
                <div className="flex justify-between items-start gap-4 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-[#10B981]/10 rounded-xl border border-[#10B981]/20 text-[#10B981]"><BarChart3 size={22} /></div>
                    <div>
                      <h3 className="text-xl font-bold text-[#F5F7FA]">Relatório da Demonstração — Ma Long</h3>
                      <p className="text-xs text-[#94A0AE] mt-0.5">Melhores registros e curvas biomecânicas capturadas pelo MediaPipe Pose (ponto branco indica o pico ideal)</p>
                    </div>
                  </div>
                  <button onClick={fecharModalPro} className="text-[#94A0AE] hover:text-[#F5F7FA] p-2 rounded-xl bg-[#0B0D10] border border-[#1E232B]"><X size={20} /></button>
                </div>

                {resumoFinal ? (
                  <div className="overflow-x-auto rounded-2xl border border-[#1E232B] bg-[#0B0D10]">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#1E232B] text-[11px] uppercase tracking-wider text-[#94A0AE] bg-[#090A0C]">
                          <th className="py-3.5 px-4">Métrica Biomecânica</th>
                          <th className="py-3.5 px-4">Melhor Gráfico (Curva do Golpe)</th>
                          <th className="py-3.5 px-4">Melhor Registro</th>
                          <th className="py-3.5 px-4">Faixa de Referência</th>
                          <th className="py-3.5 px-4">Classificação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E232B] text-sm">
                        <tr className="hover:bg-[#12161B]/60">
                          <td className="py-4 px-4"><p className="font-bold text-[#F5F7FA]">Ângulo do Cotovelo</p><p className="text-[11px] text-[#94A0AE]">Medição angular 2D real • {resumoFinal.cotovelo.tempo}s</p></td>
                          <td className="py-4 px-4"><MiniGraficoLinha dados={resumoFinal.amostras} chave="cotovelo" cor="#10B981" indiceDestaque={resumoFinal.cotovelo.indice} minVal={40} maxVal={160} /></td>
                          <td className="py-4 px-4 font-mono text-xl font-bold text-[#10B981]">{resumoFinal.cotovelo.valor}º</td>
                          <td className="py-4 px-4 font-mono text-xs text-[#94A0AE]">85º – 120º</td>
                          <td className="py-4 px-4"><span className="text-xs font-semibold text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20 px-2.5 py-1 rounded-lg whitespace-nowrap">{resumoFinal.cotovelo.status}</span></td>
                        </tr>
                        <tr className="hover:bg-[#12161B]/60">
                          <td className="py-4 px-4"><p className="font-bold text-[#F5F7FA]">Velocidade do Punho</p><p className="text-[11px] text-[#94A0AE]">Estimativa cinemática • {resumoFinal.velocidade.tempo}s</p></td>
                          <td className="py-4 px-4"><MiniGraficoLinha dados={resumoFinal.amostras} chave="vel" cor="#3B82F6" indiceDestaque={resumoFinal.velocidade.indice} minVal={0} maxVal={90} /></td>
                          <td className="py-4 px-4 font-mono text-xl font-bold text-[#3B82F6]">{resumoFinal.velocidade.valor} <span className="text-xs font-normal text-[#94A0AE]">km/h</span></td>
                          <td className="py-4 px-4 font-mono text-xs text-[#94A0AE]">&gt; 25 km/h (pico)</td>
                          <td className="py-4 px-4"><span className="text-xs font-semibold text-[#3B82F6] bg-[#3B82F6]/10 border border-[#3B82F6]/20 px-2.5 py-1 rounded-lg whitespace-nowrap">{resumoFinal.velocidade.status}</span></td>
                        </tr>
                        <tr className="hover:bg-[#12161B]/60">
                          <td className="py-4 px-4"><p className="font-bold text-[#F5F7FA]">Rotação do Tronco</p><p className="text-[11px] text-[#94A0AE]">Estimativa 3D por profundidade • {resumoFinal.tronco.tempo}s</p></td>
                          <td className="py-4 px-4"><MiniGraficoLinha dados={resumoFinal.amostras} chave="tronco" cor="#A855F7" indiceDestaque={resumoFinal.tronco.indice} minVal={0} maxVal={90} /></td>
                          <td className="py-4 px-4 font-mono text-xl font-bold text-[#A855F7]">{resumoFinal.tronco.valor}º</td>
                          <td className="py-4 px-4 font-mono text-xs text-[#94A0AE]">25º – 65º</td>
                          <td className="py-4 px-4"><span className="text-xs font-semibold text-[#A855F7] bg-[#A855F7]/10 border border-[#A855F7]/20 px-2.5 py-1 rounded-lg whitespace-nowrap">{resumoFinal.tronco.status}</span></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl border border-[#1E232B] bg-[#0B0D10] text-center text-sm text-[#94A0AE]">
                    Deixe a demonstração rodar por alguns segundos para coletar os dados biomecânicos da tabela.
                  </div>
                )}

                <div className="mt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
                  <button onClick={repetirDemonstracao} className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#0B0D10] border border-[#1E232B] hover:border-[#333A45] text-[#F5F7FA] font-bold text-sm flex items-center justify-center gap-2">
                    <RotateCcw size={16} /> Repetir Demonstração
                  </button>
                  <button onClick={() => { fecharModalPro(); navigate('/analise', { state: { golpe: 'forehand' } }); }} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#090A0C] font-bold text-sm flex items-center justify-center gap-2">
                    <Camera size={16} /> Praticar na Câmera IA
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}