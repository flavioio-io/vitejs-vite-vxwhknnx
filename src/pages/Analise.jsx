import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Activity, Camera, AlertTriangle, BarChart3, RotateCcw, Hand,
} from 'lucide-react';
import {
  initializeAI, drawPose, analisarBiomecanica, criarSuavizadorBiomecanico,
} from '../services/poseService';

function MiniGraficoLinha({ dados, chave, cor, indiceDestaque = 0, minVal = 0, maxVal = 180 }) {
  const w = 180, h = 48, pad = 6;
  if (!dados || dados.length < 2) {
    return (
      <div className="w-[180px] h-[48px] rounded-lg bg-[#090A0C] border border-[#1E232B] flex items-center justify-center text-[10px] text-[#64748B]">
        Faça 2–3 golpes...
      </div>
    );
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

function gerarResumoSessao(amostras, golpe) {
  if (!amostras || amostras.length === 0) return null;
  const alvoCot = golpe === 'backhand' ? 95 : 102;
  const minCot = golpe === 'backhand' ? 75 : 85;
  const maxCot = golpe === 'backhand' ? 115 : 125;

  let idxCot = 0, menorDif = Infinity, idxVel = 0, idxTro = 0;
  const emMov = amostras.some((a) => a.vel >= 8);

  amostras.forEach((a, i) => {
    if (!emMov || a.vel >= 8) {
      const dif = Math.abs(a.cotovelo - alvoCot);
      if (dif < menorDif) { menorDif = dif; idxCot = i; }
    }
    if (a.vel > amostras[idxVel].vel) idxVel = i;
    if (a.tronco > amostras[idxTro].tronco) idxTro = i;
  });

  const c = amostras[idxCot], v = amostras[idxVel], t = amostras[idxTro];
  return {
    amostras,
    faixaCotovelo: `${minCot}º – ${maxCot}º`,
    cotovelo: {
      valor: c.cotovelo,
      tempo: c.t.toFixed(1),
      indice: idxCot,
      status: c.cotovelo >= minCot && c.cotovelo <= maxCot ? 'Ideal' : 'Ajustável',
    },
    velocidade: {
      valor: v.vel,
      tempo: v.t.toFixed(1),
      indice: idxVel,
      status: v.vel >= 45 ? 'Explosivo' : v.vel >= 20 ? 'Médio / Forte' : 'Controle',
    },
    tronco: {
      valor: t.tronco,
      tempo: t.t.toFixed(1),
      indice: idxTro,
      status: golpe === 'backhand'
        ? (t.tronco <= 35 ? 'Alinhado' : 'Girando Muito')
        : (t.tronco >= 25 ? 'Rotação Ideal' : 'Pouca Rotação'),
    },
  };
}

export default function Analise() {
  const navigate = useNavigate();
  const location = useLocation();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const [golpe, setGolpe] = useState(location.state?.golpe === 'backhand' ? 'backhand' : 'forehand');
  const [maoDominante, setMaoDominante] = useState(() => {
    const salva = localStorage.getItem('maoDominante') || 'Direita';
    return salva === 'Esquerda' ? 'Esquerda' : 'Direita';
  });

  const [aiState, setAiState] = useState('Inicializando IA...');
  const [cameraPronta, setCameraPronta] = useState(false);
  const [error, setError] = useState(null);

  const [relatorioAberto, setRelatorioAberto] = useState(false);
  const [resumoSessao, setResumoSessao] = useState(null);

  const [metricas, setMetricas] = useState({
    detectado: false,
    anguloCotovelo: 0,
    statusCotovelo: 'Aguardando',
    velocidadeKmh: 0,
    statusVelocidade: 'Parado',
    rotacaoTronco: 0,
    rotacaoPico: 0,
    statusTronco: 'Aguardando',
    troncoIdealAtivo: false,
    dica: 'Posicione o tronco e o braço da raquete visíveis na câmera.',
  });

  const golpeRef = useRef(golpe);
  const maoRef = useRef(maoDominante);
  const suavizadorRef = useRef(null);
  const historicoRef = useRef([]);
  const inicioSessaoRef = useRef(performance.now());
  const relatorioAbertoRef = useRef(false);

  useEffect(() => {
    golpeRef.current = golpe;
    suavizadorRef.current?.reset();
    historicoRef.current = [];
    inicioSessaoRef.current = performance.now();
  }, [golpe]);

  useEffect(() => {
    maoRef.current = maoDominante;
    localStorage.setItem('maoDominante', maoDominante);
    suavizadorRef.current?.reset();
  }, [maoDominante]);

  useEffect(() => {
    relatorioAbertoRef.current = relatorioAberto;
  }, [relatorioAberto]);

  useEffect(() => {
    let ativo = true;
    let stream = null;
    let rafId = null;
    let lastVideoTime = -1;
    let lastDetectTs = 0;
    let ultimoPunho = null;
    let ultimoTs = null;
    let ultimaUI = 0;
    let ultimaAmostra = 0;
    let troncoIdealAte = 0;

    suavizadorRef.current = criarSuavizadorBiomecanico({
      modoPro: false,
      janelaMedia: 6,
      intervaloStatusMs: 950,
      duracaoPicoMs: 2500,
    });
    historicoRef.current = [];
    inicioSessaoRef.current = performance.now();

    const startSystem = async () => {
      try {
        setAiState('Carregando MediaPipe...');
        const poseLandmarker = await initializeAI();
        if (!ativo) return;

        setAiState('Solicitando câmera...');
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }

        if (!ativo) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;

        const predict = () => {
          if (!ativo) return;
          const vid = videoRef.current;
          const canvas = canvasRef.current;

          if (
            vid && canvas && vid.readyState >= 2 && vid.videoWidth > 0 &&
            vid.currentTime !== lastVideoTime && !relatorioAbertoRef.current
          ) {
            lastVideoTime = vid.currentTime;
            if (canvas.width !== vid.videoWidth || canvas.height !== vid.videoHeight) {
              canvas.width = vid.videoWidth;
              canvas.height = vid.videoHeight;
            }

            const now = Math.max(performance.now(), lastDetectTs + 1);
            lastDetectTs = now;

            const results = poseLandmarker.detectForVideo(vid, now);
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (results.landmarks?.length > 0) {
              drawPose(ctx, results.landmarks);

              const bruta = analisarBiomecanica(results.landmarks, {
                golpe: golpeRef.current,
                maoDominante: maoRef.current,
                ultimoPunho,
                ultimoTimestamp: ultimoTs,
                timestampAtual: now,
                modoPro: false,
              });

              ultimoPunho = bruta.punhoAtual;
              ultimoTs = bruta.timestampAtual;

              const suave = suavizadorRef.current.processar(bruta, now);

              if (suave.detectado && now - ultimaAmostra >= 100) {
                ultimaAmostra = now;
                historicoRef.current.push({
                  t: (now - inicioSessaoRef.current) / 1000,
                  cotovelo: suave.anguloCotovelo,
                  vel: bruta.velocidadeKmh,
                  tronco: suave.rotacaoTronco,
                });
                if (historicoRef.current.length > 250) historicoRef.current.shift();
              }

              if (suave.rotacaoTronco >= 25) troncoIdealAte = now + 1800;

              if (now - ultimaUI >= 200) {
                ultimaUI = now;
                setAiState('Atleta detectado');
                setMetricas({
                  detectado: suave.detectado,
                  anguloCotovelo: suave.anguloCotovelo,
                  statusCotovelo: suave.statusCotovelo,
                  velocidadeKmh: suave.velocidadeKmh,
                  statusVelocidade: suave.statusVelocidade,
                  rotacaoTronco: suave.rotacaoTronco,
                  rotacaoPico: suave.rotacaoPico,
                  statusTronco: suave.statusTronco,
                  troncoIdealAtivo: now <= troncoIdealAte,
                  dica: suave.dica,
                });
              }
            } else if (now - ultimaUI >= 350) {
              ultimaUI = now;
              ultimoPunho = null;
              ultimoTs = null;
              setAiState('Aguardando atleta...');
              setMetricas((prev) => ({ ...prev, detectado: false }));
            }
          }

          rafId = requestAnimationFrame(predict);
        };

        video.onloadedmetadata = () => {
          if (!ativo) return;
          setCameraPronta(true);
          setAiState('IA pronta — posicione-se');
          video.play().catch(() => {});
          rafId = requestAnimationFrame(predict);
        };
      } catch (err) {
        console.error('Erro no motor:', err);
        if (ativo) {
          setError('Permissão de câmera negada ou webcam indisponível. Verifique o cadeado na barra do navegador.');
          setAiState('Câmera indisponível');
        }
      }
    };

    startSystem();

    return () => {
      ativo = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const abrirRelatorio = () => {
    setResumoSessao(gerarResumoSessao(historicoRef.current, golpe));
    setRelatorioAberto(true);
  };

  const reiniciarSessao = () => {
    historicoRef.current = [];
    inicioSessaoRef.current = performance.now();
    suavizadorRef.current?.reset();
    setResumoSessao(null);
    setRelatorioAberto(false);
  };

  const pctCotovelo = Math.min(100, Math.round((metricas.anguloCotovelo / 180) * 100));
  const pctVelocidade = Math.min(100, Math.round((metricas.velocidadeKmh / 90) * 100));
  const pctTronco = Math.min(100, Math.round((metricas.rotacaoTronco / 90) * 100));
  const zonaEsquerda = golpe === 'backhand' ? '41%' : '47%';
  const zonaLargura = golpe === 'backhand' ? '22%' : '22%';

  return (
    <div className="bg-[#090A0C] text-[#F5F7FA] min-h-screen p-6 w-full selection:bg-[#10B981]/30">
      <div className="max-w-7xl mx-auto pt-6">
        {/* Barra Superior */}
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-[#94A0AE] hover:text-[#F5F7FA] flex items-center gap-2 transition-colors font-medium"
          >
            <ArrowLeft size={20} /> Voltar ao Painel
          </button>

          {/* Controles de Golpe e Mão Dominante */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-[#12161B] border border-[#1E232B] rounded-xl p-1 gap-1">
              {['forehand', 'backhand'].map((g) => (
                <button
                  key={g}
                  onClick={() => setGolpe(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    golpe === g ? 'bg-[#10B981] text-[#090A0C]' : 'text-[#94A0AE] hover:text-[#F5F7FA]'
                  }`}
                >
                  {g === 'forehand' ? 'Forehand' : 'Backhand'}
                </button>
              ))}
            </div>

            <button
              onClick={() => setMaoDominante((m) => (m === 'Direita' ? 'Esquerda' : 'Direita'))}
              className="px-3 py-2 bg-[#12161B] border border-[#1E232B] hover:border-[#333A45] rounded-xl text-xs font-bold text-[#F5F7FA] flex items-center gap-1.5 transition-colors"
              title="Alterar braço rastreado pela IA"
            >
              <Hand size={14} className="text-[#3B82F6]" />
              {maoDominante === 'Direita' ? 'Destro' : 'Canhoto'}
            </button>

            <div className="flex items-center gap-2 px-3.5 py-2 bg-[#12161B] border border-[#1E232B] rounded-xl text-xs">
              <span className={`w-2 h-2 rounded-full ${aiState === 'Atleta detectado' ? 'bg-[#10B981] animate-pulse' : 'bg-[#3B82F6]'}`} />
              <span className="font-mono text-[#94A0AE]">
                <strong className="text-[#F5F7FA]">{aiState}</strong>
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-300 p-4 rounded-2xl mb-6 flex items-center gap-3 text-sm">
            <AlertTriangle size={20} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* VIEWPORT DA CÂMERA + ESQUELETO MEDIAPIPE */}
          <div className="lg:col-span-2 bg-[#12161B] rounded-3xl border border-[#1E232B] overflow-hidden relative min-h-[500px] flex items-center justify-center shadow-2xl">
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
              playsInline
              muted
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1] z-10 pointer-events-none"
            />

            <div className="absolute top-4 left-4 z-20 bg-[#090A0C]/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-[#1E232B] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              <span className="text-xs font-medium text-[#F5F7FA]">
                Câmera IA Real • {golpe === 'forehand' ? 'Forehand' : 'Backhand'} ({maoDominante === 'Direita' ? 'Braço Dir.' : 'Braço Esq.'})
              </span>
            </div>

            {!cameraPronta && !error && (
              <div className="flex flex-col items-center text-[#94A0AE] z-20 p-6 text-center">
                <Camera size={48} className="mb-4 opacity-60 animate-pulse text-[#10B981]" />
                <p className="font-mono text-sm">Carregando Motor Biomecânico...</p>
                <p className="text-xs text-[#64748B] mt-1">Autorize o acesso à câmera quando o navegador solicitar.</p>
              </div>
            )}
          </div>

          {/* PAINEL DE TELEMETRIA REAL SUAVIZADA */}
          <div className="bg-[#12161B] rounded-3xl border border-[#1E232B] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="p-2 bg-[#10B981]/10 rounded-xl border border-[#10B981]/20 text-[#10B981]">
                  <Activity size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#F5F7FA]">Telemetria ao Vivo</h3>
                  <p className="text-[11px] text-[#94A0AE]">MediaPipe Pose • Dados reais suavizados</p>
                </div>
              </div>

              <div className="space-y-3 font-mono w-full">
                {/* Cotovelo */}
                <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#1E232B]">
                  <div className="flex justify-between items-center gap-2 mb-2">
                    <div>
                      <p className="text-[#94A0AE] text-[11px]">Ângulo do Cotovelo (2D Real)</p>
                      <p className="text-2xl font-bold text-[#10B981]">
                        {metricas.detectado ? `${metricas.anguloCotovelo}º` : '--'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#10B981] bg-[#10B981]/10 px-2.5 py-1 rounded-lg whitespace-nowrap">
                      {metricas.statusCotovelo}
                    </span>
                  </div>
                  <div className="h-2 bg-[#161B22] rounded-full relative overflow-hidden">
                    <div className="absolute top-0 bottom-0 bg-[#10B981]/25" style={{ left: zonaEsquerda, width: zonaLargura }} />
                    <div className="h-full bg-[#10B981] rounded-full transition-all duration-300" style={{ width: `${pctCotovelo}%` }} />
                  </div>
                </div>

                {/* Velocidade do Punho */}
                <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#1E232B]">
                  <div className="flex justify-between items-center gap-2 mb-2">
                    <div>
                      <p className="text-[#94A0AE] text-[11px]">Pico do Punho (Est. Cinemática)</p>
                      <p className="text-2xl font-bold text-[#3B82F6]">
                        {metricas.detectado ? metricas.velocidadeKmh : '--'}{' '}
                        <span className="text-sm font-normal text-[#94A0AE]">km/h</span>
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#3B82F6] bg-[#3B82F6]/10 px-2.5 py-1 rounded-lg whitespace-nowrap">
                      {metricas.statusVelocidade}
                    </span>
                  </div>
                  <div className="h-2 bg-[#161B22] rounded-full overflow-hidden">
                    <div className="h-full bg-[#3B82F6] rounded-full transition-all duration-300" style={{ width: `${pctVelocidade}%` }} />
                  </div>
                </div>

                {/* Rotação do Tronco (acende no momento ideal no Forehand, ou mostra alinhamento no Backhand) */}
                {golpe === 'backhand' || metricas.troncoIdealAtivo ? (
                  <div className="bg-[#090A0C] p-4 rounded-2xl border border-[#A855F7]/60 shadow-[0_0_20px_rgba(168,85,247,0.12)]">
                    <div className="flex justify-between items-center gap-2 mb-2">
                      <div>
                        <p className="text-[#C084FC] text-[11px]">
                          {golpe === 'backhand' ? 'Alinhamento do Tronco (Est. 3D)' : 'Rotação do Tronco • Momento Ideal'}
                        </p>
                        <p className="text-2xl font-bold text-[#A855F7]">
                          {metricas.detectado ? `${metricas.rotacaoTronco}º` : '--'}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#A855F7] bg-[#A855F7]/15 px-2.5 py-1 rounded-lg whitespace-nowrap">
                        {metricas.statusTronco}
                      </span>
                    </div>
                    <div className="h-2 bg-[#161B22] rounded-full overflow-hidden">
                      <div className="h-full bg-[#A855F7] rounded-full transition-all duration-300" style={{ width: `${pctTronco}%` }} />
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#090A0C]/60 px-4 py-3.5 rounded-2xl border border-dashed border-[#1E232B] flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[#64748B] text-[11px]">Rotação do Tronco (Est. 3D)</p>
                      <p className="text-xs text-[#94A0AE] mt-0.5">Execute o giro do golpe (≥ 25º)...</p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#64748B] bg-[#12161B] px-2.5 py-1 rounded-lg border border-[#1E232B] whitespace-nowrap">
                      Em espera
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 p-3.5 bg-[#0B0D10] rounded-xl border border-[#1E232B] text-xs text-[#94A0AE] leading-relaxed">
                <strong className="text-[#10B981] font-semibold block mb-1">Leitura da IA em Tempo Real:</strong>
                {metricas.dica}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#1E232B]">
              <button
                onClick={abrirRelatorio}
                className="w-full bg-[#10B981] hover:bg-[#059669] text-[#090A0C] font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <BarChart3 size={18} /> Ver Relatório da Sessão
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL RELATÓRIO FINAL DA SESSÃO AO VIVO */}
      {relatorioAberto && (
        <div className="fixed inset-0 bg-[#090A0C]/90 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <div className="bg-[#12161B] border border-[#1E232B] rounded-3xl w-full max-w-5xl p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-[#10B981]/10 rounded-xl border border-[#10B981]/20 text-[#10B981]">
                <BarChart3 size={22} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#F5F7FA]">
                  Relatório da Sessão ao Vivo — {golpe === 'forehand' ? 'Forehand' : 'Backhand'}
                </h3>
                <p className="text-xs text-[#94A0AE] mt-0.5">
                  Melhores registros e curvas biomecânicas capturadas na sua webcam (ponto branco indica o pico ideal)
                </p>
              </div>
            </div>

            {resumoSessao ? (
              <div className="overflow-x-auto rounded-2xl border border-[#1E232B] bg-[#0B0D10]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E232B] text-[11px] uppercase tracking-wider text-[#94A0AE] bg-[#090A0C]">
                      <th className="py-3.5 px-4">Métrica Biomecânica</th>
                      <th className="py-3.5 px-4">Curva Capturada</th>
                      <th className="py-3.5 px-4">Melhor Registro</th>
                      <th className="py-3.5 px-4">Faixa de Referência</th>
                      <th className="py-3.5 px-4">Classificação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E232B] text-sm">
                    <tr>
                      <td className="py-4 px-4">
                        <p className="font-bold text-[#F5F7FA]">Ângulo do Cotovelo</p>
                        <p className="text-[11px] text-[#94A0AE]">Medição angular 2D real • {resumoSessao.cotovelo.tempo}s</p>
                      </td>
                      <td className="py-4 px-4">
                        <MiniGraficoLinha dados={resumoSessao.amostras} chave="cotovelo" cor="#10B981" indiceDestaque={resumoSessao.cotovelo.indice} minVal={40} maxVal={160} />
                      </td>
                      <td className="py-4 px-4 font-mono text-xl font-bold text-[#10B981]">{resumoSessao.cotovelo.valor}º</td>
                      <td className="py-4 px-4 font-mono text-xs text-[#94A0AE]">{resumoSessao.faixaCotovelo}</td>
                      <td className="py-4 px-4">
                        <span className="text-xs font-semibold text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20 px-2.5 py-1 rounded-lg whitespace-nowrap">
                          {resumoSessao.cotovelo.status}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-4 px-4">
                        <p className="font-bold text-[#F5F7FA]">Velocidade do Punho</p>
                        <p className="text-[11px] text-[#94A0AE]">Estimativa cinemática • {resumoSessao.velocidade.tempo}s</p>
                      </td>
                      <td className="py-4 px-4">
                        <MiniGraficoLinha dados={resumoSessao.amostras} chave="vel" cor="#3B82F6" indiceDestaque={resumoSessao.velocidade.indice} minVal={0} maxVal={90} />
                      </td>
                      <td className="py-4 px-4 font-mono text-xl font-bold text-[#3B82F6]">
                        {resumoSessao.velocidade.valor} <span className="text-xs font-normal text-[#94A0AE]">km/h</span>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[#94A0AE]">&gt; 25 km/h (pico)</td>
                      <td className="py-4 px-4">
                        <span className="text-xs font-semibold text-[#3B82F6] bg-[#3B82F6]/10 border border-[#3B82F6]/20 px-2.5 py-1 rounded-lg whitespace-nowrap">
                          {resumoSessao.velocidade.status}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-4 px-4">
                        <p className="font-bold text-[#F5F7FA]">Rotação do Tronco</p>
                        <p className="text-[11px] text-[#94A0AE]">Estimativa 3D por profundidade • {resumoSessao.tronco.tempo}s</p>
                      </td>
                      <td className="py-4 px-4">
                        <MiniGraficoLinha dados={resumoSessao.amostras} chave="tronco" cor="#A855F7" indiceDestaque={resumoSessao.tronco.indice} minVal={0} maxVal={90} />
                      </td>
                      <td className="py-4 px-4 font-mono text-xl font-bold text-[#A855F7]">{resumoSessao.tronco.valor}º</td>
                      <td className="py-4 px-4 font-mono text-xs text-[#94A0AE]">{golpe === 'backhand' ? '≤ 35º' : '25º – 65º'}</td>
                      <td className="py-4 px-4">
                        <span className="text-xs font-semibold text-[#A855F7] bg-[#A855F7]/10 border border-[#A855F7]/20 px-2.5 py-1 rounded-lg whitespace-nowrap">
                          {resumoSessao.tronco.status}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 rounded-2xl border border-[#1E232B] bg-[#0B0D10] text-center text-sm text-[#94A0AE]">
                Execute alguns movimentos na frente da câmera antes de gerar o relatório.
              </div>
            )}

            <div className="mt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
              <button
                onClick={reiniciarSessao}
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#0B0D10] border border-[#1E232B] hover:border-[#333A45] text-[#F5F7FA] font-bold text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw size={16} /> Nova Sessão na Câmera
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#090A0C] font-bold text-sm"
              >
                Finalizar e Voltar ao Painel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}