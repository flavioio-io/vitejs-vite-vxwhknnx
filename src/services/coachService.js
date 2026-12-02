/**
 * Motor de Diagnóstico do Treinador (Next Spin)
 * Analisa as respostas do Onboarding e gera nível, prioridade, diagnóstico
 * e recomendações semanais personalizadas para o Dashboard e Supabase.
 */
export const analyzeAthleteProfile = async (profile) => {
  // Fallback caso o usuário ainda não tenha respondido ao Onboarding
  if (!profile || Object.keys(profile).length === 0) {
    return {
      nivelDetectado: 'Desconhecido',
      prioridade: 'Mapeamento Inicial do Atleta',
      diagnostico:
        'Ainda não identificamos o seu perfil técnico. Complete o questionário de avaliação para calibrarmos o seu nível e montarmos um plano sob medida.',
      recomendacoes: [
        'Preencha o Onboarding para informar sua mão dominante e tempo de prática.',
        'Faça um teste rápido na Câmera IA para calibrar o seu ângulo de cotovelo.',
        'Explore o treino de fundamentos de Forehand na Biblioteca de Treinos.',
      ],
    };
  }

  // 1. CÁLCULO DO NÍVEL DO ATLETA (Sistema de Pontuação)
  let pontos = 0;

  const pesoTempo = {
    'Estou a começar agora': 0,
    'Menos de 1 mês': 0,
    '1–3 meses': 1,
    '3–6 meses': 2,
    '6–12 meses': 3,
    '1–2 anos': 4,
    '2–5 anos': 5,
    '5+ anos': 6,
  };

  const pesoCompeticao = {
    Nunca: 0,
    'Torneios recreativos': 2,
    'Competições oficiais': 4,
    'Participo regularmente': 5,
  };

  pontos += pesoTempo[profile.tempoPratica] ?? 0;
  pontos += pesoCompeticao[profile.experienciaCompeticao] ?? 0;

  const fundamentosValidos = (profile.fundamentos || []).filter(
    (f) => f !== 'Ainda estou começando' && f !== 'Ainda estou a começar'
  );
  pontos += Math.min(fundamentosValidos.length, 6);

  let nivelDetectado = 'Iniciante';
  if (pontos >= 12) {
    nivelDetectado = 'Avançado';
  } else if (pontos >= 6) {
    nivelDetectado = 'Intermediário';
  }

  // 2. MAPEAMENTO DA DIFICULDADE PRINCIPAL
  const dificuldade = profile.principalDificuldade || 'Técnica';
  const detalhe = (profile.detalheDificuldade || '').trim();
  const detalheLower = detalhe.toLowerCase();
  const mao = profile.maoDominante === 'Esquerda' ? 'canhoto' : 'destro';
  const freq = profile.frequenciaTreino || '2x';

  const mapaDificuldades = {
    Técnica: {
      prioridade: 'Padronização Biomecânica dos Golpes',
      diagnostico: `Como atleta ${nivelDetectado.toLowerCase()} (${mao}), o seu maior ganho agora está em limpar a mecânica de base antes de buscar força. Ajustar o ângulo do cotovelo e a transferência de peso vai eliminar erros gratuitos.`,
      recs: [
        'Faça 3 séries de 5 minutos de shadow play (sombra) de Forehand observando a rotação do quadril na Câmera IA.',
        'Mantenha o cotovelo estável próximo de 90°–115° durante toda a aceleração do antebraço.',
        'Finalize sempre o movimento na altura da testa, evitando "puxar" o braço para o lado.',
      ],
    },
    Saque: {
      prioridade: 'Contato Fino e Variação de Efeito no Saque',
      diagnostico: `Seu foco principal está no saque. Como jogador ${nivelDetectado.toLowerCase()}, dominar o lançamento vertical da bola e o momento exato de raspagem com o punho vai te dar controle do início de cada ponto.`,
      recs: [
        'Pratique 10 minutos por sessão apenas de saque curto (dois quiques na mesa adversária).',
        'Treine o saque pêndulo alternando efeito para baixo (backspin) e lateral (sidespin) com o mesmo movimento inicial.',
        'Mantenha o contato próximo à linha da cintura para a bola passar baixa sobre a rede.',
      ],
    },
    Recepção: {
      prioridade: 'Leitura de Efeito e Devolução Segura',
      diagnostico: `A recepção define quem assume o ataque no ponto. No nível ${nivelDetectado.toLowerCase()}, o segredo é ler o ângulo da raquete adversária no momento do impacto e ajustar a inclinação da sua borracha.`,
      recs: [
        'Observe sempre a raquete do sacador no contato, não apenas a trajetória da bola no ar.',
        'Para bolas curtas com efeito para baixo, entre com a perna dominante sob a mesa e use um Push suave e curto.',
        'Treine o posicionamento neutro de espera com a raquete na altura da rede para reagir rápido.',
      ],
    },
    Movimentação: {
      prioridade: 'Footwork Lateral e Recuperação de Base',
      diagnostico: `Chegar atrasado na bola força o braço a compensar fora de posição. Trabalhar deslocamento curto e centro de gravidade baixo vai deixar os seus golpes muito mais limpos.`,
      recs: [
        'Execute 3 séries de 40 segundos de deslocamento lateral (passo curto sem cruzar as pernas) simulando Forehand em dois pontos.',
        'Mantenha os joelhos semiflexionados e o peso apoiado na ponta dos pés, nunca nos calcanhares.',
        'Após cada golpe, recupere imediatamente para a posição neutra antes de iniciar o próximo movimento.',
      ],
    },
    Consistência: {
      prioridade: 'Regularidade e Margem de Segurança',
      diagnostico: `Para ganhar consistência no nível ${nivelDetectado.toLowerCase()}, o foco é reduzir a potência máxima para cerca de 70% e priorizar ritmo, arco sobre a rede e repetição limpa.`,
      recs: [
        'Estabeleça a meta de trocar 30 bolas seguidas de Forehand e 30 de Backhand em ritmo controlado antes de acelerar.',
        'Use a Câmera IA para checar se o seu tronco está estável e sem oscilar para cima e para baixo.',
        'Direcione a bola com margem de segurança sobre a rede buscando o fundo da mesa.',
      ],
    },
    Potência: {
      prioridade: 'Transferência de Quadril e Aceleração de Antebraço',
      diagnostico: `Potência real no tênis de mesa não vem de forçar o ombro, mas da cadeia cinética: pernas, giro de quadril, rotação de tronco e chicote final do antebraço.`,
      recs: [
        'Carregue o peso na perna de apoio durante a preparação e transfira para a perna da frente no impacto.',
        'Relaxe o braço antes do golpe e acelere o antebraço apenas no momento do contato com a bola.',
        'Monitore na Câmera IA a rotação de tronco acima de 25° no Forehand combinada com pico de velocidade do punho.',
      ],
    },
    Tática: {
      prioridade: 'Construção de Ponto e Terceira Bola',
      diagnostico: `No nível ${nivelDetectado.toLowerCase()}, evoluir taticamente significa jogar com intenção: usar o saque para provocar a devolução que você deseja e atacar no espaço vazio da mesa.`,
      recs: [
        'Treine o padrão clássico de 3ª bola: saque curto com efeito para baixo seguido de ataque de Forehand na devolução longa.',
        'Varie o alvo entre o cotovelo do adversário (zona de indecisão) e as laterais da mesa.',
        'Evite repetir duas vezes seguidas o mesmo ritmo e a mesma direção de bola.',
      ],
    },
    'Ainda não sei': {
      prioridade: 'Construção dos Fundamentos Essenciais',
      diagnostico: `Como você ainda está descobrindo seus pontos de melhoria, vamos construir uma base sólida de postura, controle de Forehand e estabilidade de Backhand para destravar sua evolução.`,
      recs: [
        'Comece pela Biblioteca de Treinos executando os exercícios de sombra de Forehand e Backhand.',
        'Use a Câmera IA por 5 minutos para verificar seu alinhamento de cotovelo e rotação de tronco.',
        'Priorize manter a raquete sempre à frente do corpo e os joelhos levemente flexionados.',
      ],
    },
  };

  const base = mapaDificuldades[dificuldade] || mapaDificuldades['Técnica'];
  let diagnosticoFinal = base.diagnostico;
  const recomendacoesFinais = [...base.recs];

  // 3. ANÁLISE DO TEXTO LIVRE (detalheDificuldade)
  if (detalhe) {
    diagnosticoFinal += ` Sobre o que você relatou ("${detalhe}"), ajustamos sua rotina de ${freq} por semana para atacar diretamente esse ponto.`;

    if (
      detalheLower.includes('efeito') ||
      detalheLower.includes('spin') ||
      detalheLower.includes('lateral')
    ) {
      recomendacoesFinais.unshift(
        'Foco no seu relato (efeito): ajuste o ângulo da raquete compensando a direção do giro e faça contato firme no topo do quique.'
      );
    } else if (
      detalheLower.includes('backhand') ||
      detalheLower.includes('esquerda')
    ) {
      recomendacoesFinais.unshift(
        'Foco no seu relato (Backhand): selecione o modo Backhand na Câmera IA e mantenha o cotovelo compacto (75°–115°) à frente do abdômen.'
      );
    } else if (
      detalheLower.includes('forehand') ||
      detalheLower.includes('direita')
    ) {
      recomendacoesFinais.unshift(
        'Foco no seu relato (Forehand): trabalhe a rotação completa de quadril e tronco antes de acelerar o antebraço na Câmera IA.'
      );
    } else if (detalheLower.includes('rede') || detalheLower.includes('fora')) {
      recomendacoesFinais.unshift(
        'Foco no seu relato (controle de altura): abra levemente a raquete se a bola cai na rede, ou feche o ângulo e raspe para cima se está passando da mesa.'
      );
    }
  } else {
    diagnosticoFinal += ` Sua rotina foi calibrada para uma frequência de treino de ${freq} por semana.`;
  }

  return {
    nivelDetectado,
    prioridade: base.prioridade,
    diagnostico: diagnosticoFinal,
    recomendacoes: recomendacoesFinais.slice(0, 4),
  };
};
