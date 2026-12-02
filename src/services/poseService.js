import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

let poseLandmarkerInstance = null;
let initPromise = null;

// Conexões do esqueleto (tronco, braços e pernas)
const POSE_CONNECTIONS = [
  [11, 12], // ombros
  [11, 13],
  [13, 15], // braço esquerdo
  [12, 14],
  [14, 16], // braço direito
  [11, 23],
  [12, 24], // lateral do tronco
  [23, 24], // quadril
  [23, 25],
  [25, 27], // perna esquerda
  [24, 26],
  [26, 28], // perna direita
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
      // Fallback para CPU caso o dispositivo não libere aceleração GPU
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

  // Pontos das articulações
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

export function analisarBiomecanica(landmarksList, opcoes = {}) {
  const {
    golpe = 'forehand',
    maoDominante = 'Direita',
    ultimoPunho = null,
    ultimoTimestamp = null,
    timestampAtual = performance.now(),
  } = opcoes;

  if (!landmarksList || landmarksList.length === 0) {
    return {
      detectado: false,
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

  // 1. Ângulo do cotovelo (ombro -> cotovelo -> punho)
  const anguloCotovelo = calcularAngulo(ombro, cotovelo, punho);

  // 2. Rotação estimada do tronco pela profundidade (z) e largura (x) dos ombros
  let rotacaoTronco = 0;
  if (ombroEsq && ombroDir) {
    const dx = Math.abs(ombroDir.x - ombroEsq.x);
    const dz = Math.abs((ombroDir.z ?? 0) - (ombroEsq.z ?? 0));
    rotacaoTronco = Math.min(
      90,
      Math.round((Math.atan2(dz, Math.max(dx, 0.01)) * 180) / Math.PI)
    );
  }

  // 3. Velocidade estimada do punho em km/h (usando o tronco como escala de ~0,50 m)
  let velocidadeKmh = 0;
  if (ultimoPunho && ultimoTimestamp) {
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

  // 4. Classificação técnica por golpe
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
    // Forehand
    if (anguloCotovelo < 85) {
      statusCotovelo = 'Muito Fechado';
      dica =
        'Evite colar o braço no corpo; mantenha o cotovelo entre 85° e 125°.';
    } else if (anguloCotovelo > 125) {
      statusCotovelo = 'Muito Aberto';
      dica =
        'Flexione um pouco mais o cotovelo para acelerar o antebraço no impacto.';
    }

    if (rotacaoTronco < 20) {
      statusTronco = 'Pouca Rotação';
      if (statusCotovelo === 'Ideal') {
        dica =
          'Use mais rotação de quadril e tronco no Forehand para gerar potência sem forçar o ombro.';
      }
    } else if (rotacaoTronco > 65) {
      statusTronco = 'Excesso de Giro';
      if (statusCotovelo === 'Ideal') {
        dica =
          'Controle o giro final do tronco para recuperar a posição mais rápido.';
      }
    }
  }

  let statusVelocidade = 'Parado';
  if (velocidadeKmh >= 45) {
    statusVelocidade = 'Alto';
  } else if (velocidadeKmh >= 20) {
    statusVelocidade = 'Médio';
  } else if (velocidadeKmh >= 6) {
    statusVelocidade = 'Controle';
  }

  return {
    detectado: true,
    anguloCotovelo,
    statusCotovelo,
    velocidadeKmh,
    statusVelocidade,
    rotacaoTronco,
    statusTronco,
    dica,
    punhoAtual: { x: punho.x, y: punho.y },
    timestampAtual,
  };
}
