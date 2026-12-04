import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

let poseLandmarkerInstance = null;
let initPromise = null;

// Conexões do esqueleto (tronco, braços e pernas)
const POSE_CONNECTIONS = [
  [11, 12], // ombros
  [11, 13], [13, 15], // braço esquerdo
  [12, 14], [14, 16], // braço direito
  [11, 23], [12, 24], // lateral do tronco
  [23, 24], // quadril
  [23, 25], [25, 27], // perna esquerda
  [24, 26], [26, 28], // perna direita
];

export async function initializeAI() {
  if (poseLandmarkerInstance) return poseLandmarkerInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
    );

    const modelAssetPath =
      'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

    try {
      poseLandmarkerInstance = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    } catch {
      poseLandmarkerInstance = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numPoses: 1,
      });
    }

    return poseLandmarkerInstance;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export function drawPose(ctx, landmarksList) {
  if (!ctx || !landmarksList || landmarksList.length === 0) return;

  const pose = landmarksList[0];
  const { width, height } = ctx.canvas;

  ctx.save();
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  for (const [inicio, fim] of POSE_CONNECTIONS) {
    const p1 = pose[inicio];
    const p2 = pose[fim];
    if (!p1 || !p2) continue;
    if ((p1.visibility ?? 1) < 0.3 || (p2.visibility ?? 1) < 0.3) continue;

    ctx.beginPath();
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
    ctx.stroke();
  }

  const pontosChave = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26];
  for (const idx of pontosChave) {
    const p = pose[idx];
    if (!p || (p.visibility ?? 1) < 0.3) continue;

    ctx.beginPath();
    ctx.arc(p.x * width, p.y * height, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#F5F7FA';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#10B981';
    ctx.stroke();
  }

  ctx.restore();
}

function calcularAngulo(a, b, c) {
  const rad =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angulo = Math.abs((rad * 180) / Math.PI);
  if (angulo > 180) angulo = 360 - angulo;
  return Math.round(angulo);
}

function classificarVelocidade(velocidadeKmh) {
  if (velocidadeKmh >= 45) return 'Explosivo';
  if (velocidadeKmh >= 20) return 'Médio';
  if (velocidadeKmh >= 6) return 'Controle';
  return 'Parado';
}

function classificarGolpe({
  golpe,
  anguloCotovelo,
  rotacaoTronco,
  rotacaoReferencia,
  velocidadeKmh,
  modoPro = false,
}) {
  const statusVelocidade = classificarVelocidade(velocidadeKmh);

  if (modoPro) {
    let statusCotovelo = 'Zona de Impacto';
    let dica =
      'Zona de impacto (85°–120°): máxima alavanca e aceleração limpa do antebraço no contato.';

    if (anguloCotovelo > 120) {
      statusCotovelo = 'Preparação';
      dica =
        'Fase de preparação: braço mais aberto carregando energia junto ao quadril antes da batida.';
    } else if (anguloCotovelo < 85) {
      statusCotovelo = 'Finalização';
      dica =
        'Fase de finalização: fechamento rápido do antebraço na direção da testa para concluir o spin.';
    }

    let statusTronco = 'Base Neutra';
    if (rotacaoReferencia >= 38) {
      statusTronco = 'Giro Explosivo';
    } else if (rotacaoReferencia >= 20) {
      statusTronco = 'Rotação Ativa';
    }

    return { statusCotovelo, statusTronco, statusVelocidade, dica };
  }

  let statusCotovelo = 'Ideal';
  let statusTronco = 'Estável';
  let dica =
    'Boa mecânica! Mantenha o ritmo e a recuperação rápida para a base.';

  if (golpe === 'backhand') {
    if (anguloCotovelo < 75) {
      statusCotovelo = 'Muito Fechado';
      dica =
        'Abra um pouco o cotovelo (75°–115°) para ganhar alcance à frente do abdômen.';
    } else if (anguloCotovelo > 115) {
      statusCotovelo = 'Muito Aberto';
      dica =
        'Feche levemente o cotovelo e mantenha a raquete compacta na frente do corpo.';
    }

    if (rotacaoTronco <= 35) {
      statusTronco = 'Alinhado';
    } else {
      statusTronco = 'Girando Muito';
      if (statusCotovelo === 'Ideal') {
        dica =
          'No Backhand, mantenha os ombros mais paralelos à mesa e acelere o antebraço.';
      }
    }
  } else {
    if (anguloCotovelo < 85) {
      statusCotovelo = 'Muito Fechado';
      dica =
        'Evite colar o braço no corpo; mantenha o cotovelo entre 85° e 125° no impacto.';
    } else if (anguloCotovelo > 125) {
      statusCotovelo = 'Muito Aberto';
      dica =
        'Flexione um pouco mais o cotovelo para acelerar o antebraço na hora do contato.';
    }

    if (rotacaoReferencia < 20) {
      statusTronco = 'Pouca Rotação';
      if (statusCotovelo === 'Ideal') {
        dica =
          'Use mais rotação de quadril e tronco no Forehand para gerar potência sem forçar o ombro.';
      }
    } else if (rotacaoTronco > 65) {
      statusTronco = 'Excesso de Giro';
      if (statusCotovelo === 'Ideal') {
        dica =
          'Controle o giro final do tronco para recuperar a base mais rápido.';
      }
    } else {
      statusTronco = 'Rotação Ideal';
    }
  }

  return { statusCotovelo, statusTronco, statusVelocidade, dica };
}

export function analisarBiomecanica(landmarksList, opcoes = {}) {
  const {
    golpe = 'forehand',
    maoDominante = 'Direita',
    ultimoPunho = null,
    ultimoTimestamp = null,
    timestampAtual = performance.now(),
    modoPro = false,
  } = opcoes;

  if (!landmarksList || landmarksList.length === 0) {
    return {
      detectado: false,
      golpe,
      anguloCotovelo: 0,
      statusCotovelo: 'Aguardando',
      velocidadeKmh: 0,
      statusVelocidade: 'Parado',
      rotacaoTronco: 0,
      statusTronco: 'Aguardando',
      dica: 'Posicione o tronco e o braço da raquete visíveis no enquadramento.',
      punhoAtual: null,
      timestampAtual,
    };
  }

  const pose = landmarksList[0];
  const canhoto = maoDominante === 'Esquerda';

  const ombroEsq = pose[11];
  const ombroDir = pose[12];
  const quadrilEsq = pose[23];
  const quadrilDir = pose[24];

  const ombro = canhoto ? pose[11] : pose[12];
  const cotovelo = canhoto ? pose[13] : pose[14];
  const punho = canhoto ? pose[15] : pose[16];

  if (!ombro || !cotovelo || !punho) {
    return {
      detectado: false,
      golpe,
      anguloCotovelo: 0,
      statusCotovelo: 'Aguardando',
      velocidadeKmh: 0,
      statusVelocidade: 'Parado',
      rotacaoTronco: 0,
      statusTronco: 'Aguardando',
      dica: 'Mantenha ombro, cotovelo e punho visíveis para a leitura biomecânica.',
      punhoAtual: null,
      timestampAtual,
    };
  }

  const anguloCotovelo = calcularAngulo(ombro, cotovelo, punho);

  let rotacaoTronco = 0;
  if (ombroEsq && ombroDir) {
    const dx = Math.abs(ombroDir.x - ombroEsq.x);
    const dz = Math.abs((ombroDir.z ?? 0) - (ombroEsq.z ?? 0));
    rotacaoTronco = Math.min(
      90,
      Math.round((Math.atan2(dz, Math.max(dx, 0.01)) * 180) / Math.PI)
    );
  }

  let velocidadeKmh = 0;
  if (ultimoPunho && ultimoTimestamp !== null) {
    const dtSeg = (timestampAtual - ultimoTimestamp) / 1000;
    if (dtSeg > 0.005 && dtSeg < 0.5) {
      const distNorm = Math.hypot(
        punho.x - ultimoPunho.x,
        punho.y - ultimoPunho.y
      );

      let alturaTronco = 0.3;
      if (ombroEsq && ombroDir && quadrilEsq && quadrilDir) {
        const yOmbros = (ombroEsq.y + ombroDir.y) / 2;
        const yQuadril = (quadrilEsq.y + quadrilDir.y) / 2;
        const h = Math.abs(yQuadril - yOmbros);
        if (h > 0.1) alturaTronco = h;
      }

      const metros = distNorm * (0.5 / alturaTronco);
      const kmh = (metros / dtSeg) * 3.6;
      velocidadeKmh = kmh < 4 ? 0 : Math.min(130, Math.round(kmh));
    }
  }

  const classificacao = classificarGolpe({
    golpe,
    anguloCotovelo,
    rotacaoTronco,
    rotacaoReferencia: rotacaoTronco,
    velocidadeKmh,
    modoPro,
  });

  return {
    detectado: true,
    golpe,
    anguloCotovelo,
    velocidadeKmh,
    rotacaoTronco,
    ...classificacao,
    punhoAtual: { x: punho.x, y: punho.y },
    timestampAtual,
  };
}

export function criarSuavizadorBiomecanico({
  modoPro = false,
  janelaMedia = 6,
  intervaloStatusMs = 950,
  duracaoPicoMs = 2500,
} = {}) {
  let histCotovelo = [];
  let histTronco = [];
  let histVel = [];

  let picoVel = 0;
  let picoVelTs = 0;

  let picoTronco = 0;
  let picoTroncoTs = 0;

  let ultimoStatusTs = 0;
  let statusTravado = null;

  const media = (arr) =>
    Math.round(arr.reduce((acc, v) => acc + v, 0) / arr.length);

  return {
    reset() {
      histCotovelo = [];
      histTronco = [];
      histVel = [];
      picoVel = 0;
      picoVelTs = 0;
      picoTronco = 0;
      picoTroncoTs = 0;
      ultimoStatusTs = 0;
      statusTravado = null;
    },

    processar(analiseBruta, tempoRealMs = performance.now()) {
      if (!analiseBruta || !analiseBruta.detectado) {
        return {
          ...analiseBruta,
          velocidadeAtualKmh: 0,
          rotacaoPico: 0,
        };
      }

      histCotovelo.push(analiseBruta.anguloCotovelo);
      if (histCotovelo.length > janelaMedia) histCotovelo.shift();

      histTronco.push(analiseBruta.rotacaoTronco);
      if (histTronco.length > janelaMedia) histTronco.shift();

      histVel.push(analiseBruta.velocidadeKmh);
      if (histVel.length > 3) histVel.shift();

      const anguloSuave = media(histCotovelo);
      const troncoSuave = media(histTronco);
      const velSuave = media(histVel);

      if (velSuave >= picoVel || tempoRealMs - picoVelTs >= duracaoPicoMs) {
        picoVel = velSuave;
        picoVelTs = tempoRealMs;
      }

      if (
        troncoSuave >= picoTronco ||
        tempoRealMs - picoTroncoTs >= duracaoPicoMs
      ) {
        picoTronco = troncoSuave;
        picoTroncoTs = tempoRealMs;
      }

      if (
        !statusTravado ||
        tempoRealMs - ultimoStatusTs >= intervaloStatusMs
      ) {
        ultimoStatusTs = tempoRealMs;
        statusTravado = classificarGolpe({
          golpe: analiseBruta.golpe || 'forehand',
          anguloCotovelo: anguloSuave,
          rotacaoTronco: troncoSuave,
          rotacaoReferencia: picoTronco,
          velocidadeKmh: picoVel,
          modoPro,
        });
      }

      return {
        detectado: true,
        anguloCotovelo: anguloSuave,
        velocidadeKmh: picoVel,
        velocidadeAtualKmh: velSuave,
        rotacaoTronco: troncoSuave,
        rotacaoPico: picoTronco,
        statusCotovelo: statusTravado.statusCotovelo,
        statusTronco: statusTravado.statusTronco,
        statusVelocidade: statusTravado.statusVelocidade,
        dica: statusTravado.dica,
        punhoAtual: analiseBruta.punhoAtual,
        timestampAtual: analiseBruta.timestampAtual,
      };
    },
  };
}