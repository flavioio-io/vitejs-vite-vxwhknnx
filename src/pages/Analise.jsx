import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, Camera, AlertTriangle } from 'lucide-react';
import { initializeAI, drawPose } from '../services/poseService';

export default function Analise() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  // Estados Reais do Motor Biomecânico
  const [aiState, setAiState] = useState("Inicializando IA..."); 
  const [error, setError] = useState(null);

  // Estados Simulados (Mantidos provisoriamente para o UI)
  const [metricasSimuladas, setMetricasSimuladas] = useState({ angulo: 112, vel: 76, rotacao: 48 });

  useEffect(() => {
    let stream = null;
    let animationFrameId;
    let poseLandmarker = null;
    let lastVideoTime = -1;

    const startSystem = async () => {
      try {
        // 1. Inicia o Modelo de IA
        setAiState("Inicializando IA...");
        poseLandmarker = await initializeAI();
        setAiState("IA pronta");

        // 2. Inicia a Câmera (resolução 720p para balancear performance/precisão)
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 1280, height: 720, facingMode: "user" } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // 3. Loop Constante de Análise (Roda a cada frame gerado pela câmera)
        const predict = () => {
          if (videoRef.current && videoRef.current.currentTime !== lastVideoTime && poseLandmarker) {
            lastVideoTime = videoRef.current.currentTime;
            
            // Injeta o frame de vídeo na IA
            const results = poseLandmarker.detectForVideo(videoRef.current, performance.now());
            
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext("2d");
            
            if (canvas && ctx) {
              ctx.save();
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              
              // Se detectou marcos corporais
              if (results.landmarks && results.landmarks.length > 0) {
                setAiState("Pessoa detectada");
                drawPose(ctx, results.landmarks);
              } else {
                setAiState("Aguardando pessoa...");
              }
              
              ctx.restore();
            }
          }
          animationFrameId = requestAnimationFrame(predict);
        };

        // Só começa o loop depois que o vídeo carregar as dimensões
        videoRef.current.onloadedmetadata = () => {
          if (canvasRef.current && videoRef.current) {
             canvasRef.current.width = videoRef.current.videoWidth;
             canvasRef.current.height = videoRef.current.videoHeight;
          }
          videoRef.current.play();
          animationFrameId = requestAnimationFrame(predict);
        };

      } catch (err) {
        console.error("Erro no motor:", err);
        setError("Permissão de câmera negada ou erro na IA.");
      }
    };

    startSystem();

    // Loop estocástico falso (apenas para manter o painel UI vivo por enquanto)
    const mockInterval = setInterval(() => {
      setMetricasSimuladas({
        angulo: Math.floor(Math.random() * (116 - 110 + 1)) + 110,
        vel: Math.floor(Math.random() * (81 - 74 + 1)) + 74,
        rotacao: Math.floor(Math.random() * (52 - 45 + 1)) + 45
      });
    }, 500);

    // CLEANUP: Desliga a câmera e o motor ao sair da página
    return () => {
      clearInterval(mockInterval);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return (
    <div className="bg-[#0B0D10] text-[#F5F7FA] min-h-screen p-6 w-full">
      <div className="max-w-7xl mx-auto pt-6">
        
        <div className="flex justify-between items-center mb-6">
          {/* Botão corrigido: agora leva para o Dashboard (Painel) em vez de Treinos */}
          <button onClick={() => navigate('/dashboard')} className="text-[#94A0AE] hover:text-[#F5F7FA] flex items-center gap-2">
            <ArrowLeft size={20} /> Encerrar Sessão
          </button>
          
          {/* Status Real da IA */}
          <div className="flex items-center gap-2 px-4 py-2 bg-[#12161B] border border-[#181D23] rounded-full text-sm">
            <span className={`w-2.5 h-2.5 rounded-full ${aiState === "Pessoa detectada" ? 'bg-[#10B981] animate-pulse' : 'bg-[#3B82F6]'}`}></span>
            <span className="font-mono text-[#94A0AE]">Status: <strong className="text-[#F5F7FA]">{aiState}</strong></span>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-4 rounded-xl mb-6 flex items-center gap-2">
            <AlertTriangle size={20} /> {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* VIEWPORT DA IA (2/3 da tela) */}
          <div className="lg:col-span-2 bg-[#12161B] rounded-3xl border border-[#181D23] overflow-hidden relative min-h-[500px] flex items-center justify-center shadow-2xl">
            {/* O scale-x-[-1] faz o efeito de "espelho" obrigatório para uso de webcam */}
            <video 
              ref={videoRef} 
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
              playsInline
              muted
            />
            <canvas 
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover scale-x-[-1] z-10"
            />
            
            {!videoRef.current?.srcObject && !error && (
              <div className="flex flex-col items-center text-[#94A0AE] z-20">
                <Camera size={48} className="mb-4 opacity-50 animate-pulse" />
                <p className="font-mono">Carregando Motor Biomecânico...</p>
              </div>
            )}
          </div>

          {/* PAINEL DE MÉTRICAS (1/3 da tela) */}
          <div className="bg-[#12161B] rounded-3xl border border-[#181D23] p-6 flex flex-col justify-start">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-[#3B82F6]/10 rounded-xl text-[#3B82F6]">
                <Activity size={24} />
              </div>
              <h3 className="text-xl font-bold">Telemetria</h3>
            </div>
            
            <p className="text-xs font-bold text-[#10B981] mb-4 bg-[#10B981]/10 px-3 py-1.5 rounded-lg border border-[#10B981]/20 inline-block w-max">
              DADOS SIMULADOS (POC)
            </p>

            <div className="space-y-4 font-mono w-full">
              <div className="bg-[#181D23] p-5 rounded-2xl flex justify-between items-center">
                <div>
                  <p className="text-[#94A0AE] text-sm mb-1">Ângulo do Cotovelo</p>
                  <p className="text-3xl font-bold text-[#F5F7FA]">{metricasSimuladas.angulo}º</p>
                </div>
              </div>

              <div className="bg-[#181D23] p-5 rounded-2xl flex justify-between items-center">
                <div>
                  <p className="text-[#94A0AE] text-sm mb-1">Velocidade Estimada</p>
                  <p className="text-3xl font-bold text-[#F5F7FA]">{metricasSimuladas.vel} km/h</p>
                </div>
              </div>

              <div className="bg-[#181D23] p-5 rounded-2xl flex justify-between items-center">
                <div>
                  <p className="text-[#94A0AE] text-sm mb-1">Rotação do Tronco</p>
                  <p className="text-3xl font-bold text-[#F5F7FA]">{metricasSimuladas.rotacao}º</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}