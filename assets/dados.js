/*
 * Protótipo CRM MAG: dados fictícios.
 * Tudo aqui é inventado e gerado de forma determinística (mesma semente, mesmos números).
 * Nenhum nome, telefone ou conversa pertence a pessoa real.
 */
(function () {
  'use strict';

  const DIA = 864e5;
  const HORA = 36e5;

  function semente(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const escolher = (r, lista) => lista[Math.floor(r() * lista.length)];
  function escolherPeso(r, pares) {
    const total = pares.reduce((s, p) => s + p[1], 0);
    let x = r() * total;
    for (const [item, peso] of pares) {
      x -= peso;
      if (x <= 0) return item;
    }
    return pares[pares.length - 1][0];
  }
  function poisson(r, lambda) {
    const limite = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= r();
    } while (p > limite);
    return k - 1;
  }
  const exponencial = (r, media) => -Math.log(1 - r()) * media;

  /* ---------- Estrutura: unidades, papéis, pessoas ---------- */

  const UNIDADES = [
    { id: 'an', nome: 'MAG Asa Norte', curto: 'Asa Norte' },
    { id: 'ac', nome: 'MAG Águas Claras', curto: 'Águas Claras' },
  ];

  // Nomes dos papéis como o DeskcommCRM os exibe (lib/auth/types.ts).
  // "Assistente com autonomia de operação" (ai_operator) fica oculto para a MAG.
  const PAPEIS = {
    agent: {
      nome: 'Atendente',
      resumo: 'Atende as famílias da própria unidade: funil, conversas e contatos.',
      pode: ['Ver e mover negócios da unidade', 'Conversar pelo WhatsApp da unidade', 'Usar a sugestão de resposta da IA', 'Cadastrar contatos'],
      naoPode: ['Criar campanhas', 'Ver outras unidades', 'Mudar funis e permissões'],
    },
    manager: {
      nome: 'Gerente',
      resumo: 'Coordena a equipe da unidade e aprova o que a IA não pode decidir.',
      pode: ['Tudo do atendente', 'Criar campanhas da unidade', 'Aprovar pedidos de bolsa e desconto', 'Ver indicadores da unidade', 'Ajustar funis e respostas rápidas'],
      naoPode: ['Ver contatos de outras unidades'],
    },
    admin: {
      nome: 'Administrador',
      resumo: 'Diretoria do grupo: alterna entre unidades e vê o painel consolidado.',
      pode: ['Tudo do gerente, em cada unidade em que estiver', 'Painel do grupo, só com números agregados', 'Transferir famílias entre unidades', 'Definir papéis e módulos'],
      naoPode: ['Misturar contatos de unidades numa mesma lista ou campanha'],
    },
    viewer: {
      nome: 'Somente leitura',
      resumo: 'Acompanha sem alterar nada, por exemplo um coordenador pedagógico.',
      pode: ['Ver funil e conversas da unidade'],
      naoPode: ['Enviar mensagens', 'Mover negócios', 'Criar campanhas'],
    },
  };

  const PERFIS = [
    { id: 'ana', nome: 'Ana Ribeiro', papel: 'agent', unidades: ['an'], cargo: 'Consultora comercial' },
    { id: 'bruno', nome: 'Bruno Lima', papel: 'agent', unidades: ['ac'], cargo: 'Consultor comercial' },
    { id: 'juliana', nome: 'Juliana Mota', papel: 'manager', unidades: ['an'], cargo: 'Gerente comercial' },
    { id: 'helena', nome: 'Helena Prado', papel: 'admin', unidades: ['an', 'ac'], cargo: 'Diretoria do grupo' },
  ];

  const EQUIPE = {
    an: ['Ana Ribeiro', 'Paulo Henrique', 'Carla Souza'],
    ac: ['Bruno Lima', 'Fernanda Alves', 'Diego Martins'],
  };
  const GERENTE = { an: 'Juliana Mota', ac: 'Marta Lopes' };

  /* ---------- Frentes (um funil por frente) ---------- */
  // Etapas e motivos são proposta para validar na descoberta com cada frente.
  // janelaH = janela de "esfriando" da etapa, em horas (crm_stages.expected_duration_hours).

  const FRENTES = [
    {
      id: 'prepcm', nome: 'Prep. Colégios Militares', curto: 'Colégios Militares',
      lead: 'Candidato', leadPlural: 'Candidatos', ganho: 'Matrícula',
      etapas: [
        { nome: 'Primeiro contato', janelaH: 48, proximo: 'Convidar para a Prova de Bolsas' },
        { nome: 'Inscrito na Prova de Bolsas', janelaH: 168, proximo: 'Enviar orientações para o dia da prova' },
        { nome: 'Fez a prova', janelaH: 72, proximo: 'Apresentar o resultado e a bolsa' },
        { nome: 'Proposta de bolsa', janelaH: 120, proximo: 'Retomar a proposta com a família' },
        { nome: 'Matrícula', ganho: true },
      ],
      perdas: ['Sem retorno', 'Não fez a prova', 'Valor acima do orçamento', 'Escolheu outro preparatório', 'Horário incompatível'],
      medias: [1, 5, 2, 4], avanco: [0.78, 0.7, 0.75, 0.55],
      series: ['4º ano', '5º ano', '5º ano', '9º ano'], objetivos: ['CMB', 'CMT', 'CMDP II'],
    },
    {
      id: 'colegio', nome: 'Colégio MAG', curto: 'Colégio',
      lead: 'Família', leadPlural: 'Famílias', ganho: 'Matrícula',
      etapas: [
        { nome: 'Primeiro contato', janelaH: 48, proximo: 'Entender a série e a escola atual' },
        { nome: 'Visita agendada', janelaH: 96, proximo: 'Confirmar a visita na véspera' },
        { nome: 'Visita realizada', janelaH: 72, proximo: 'Enviar a proposta após a visita' },
        { nome: 'Proposta enviada', janelaH: 96, proximo: 'Retomar a proposta com a família' },
        { nome: 'Matrícula', ganho: true },
      ],
      perdas: ['Sem retorno', 'Mensalidade acima do orçamento', 'Escolheu outra escola', 'Distância ou transporte', 'Mudança de cidade'],
      medias: [1.2, 3, 1.5, 5], avanco: [0.72, 0.7, 0.8, 0.5],
      series: ['2º ano', '4º ano', '6º ano', '7º ano', '8º ano', '9º ano', '1ª série EM'], objetivos: ['Ensino regular'],
    },
    {
      id: 'turbo', nome: 'Método Turbo', curto: 'Turbo',
      lead: 'Família', leadPlural: 'Famílias', ganho: 'Matrícula',
      etapas: [
        { nome: 'Primeiro contato', janelaH: 48, proximo: 'Agendar a aula experimental' },
        { nome: 'Aula experimental agendada', janelaH: 96, proximo: 'Confirmar a aula experimental' },
        { nome: 'Aula experimental feita', janelaH: 72, proximo: 'Conversar sobre a aula com a família' },
        { nome: 'Proposta enviada', janelaH: 96, proximo: 'Retomar a proposta com a família' },
        { nome: 'Matrícula', ganho: true },
      ],
      perdas: ['Sem retorno', 'Valor acima do orçamento', 'Horário incompatível', 'Escolheu outro reforço', 'Aluno sem interesse'],
      medias: [1, 3, 1.5, 4], avanco: [0.8, 0.72, 0.82, 0.6],
      series: ['3º ano', '4º ano', '5º ano', '9º ano'], objetivos: ['3º Turbo', '4º Turbo', '5º Turbo', '9º Turbo'],
    },
    {
      id: 'carreiras', nome: 'Prep. Carreiras Militares', curto: 'Carreiras Militares',
      lead: 'Candidato', leadPlural: 'Candidatos', ganho: 'Matrícula',
      etapas: [
        { nome: 'Primeiro contato', janelaH: 48, proximo: 'Agendar o diagnóstico' },
        { nome: 'Diagnóstico agendado', janelaH: 96, proximo: 'Fazer o diagnóstico' },
        { nome: 'Aula experimental', janelaH: 96, proximo: 'Convidar para a aula experimental' },
        { nome: 'Proposta enviada', janelaH: 96, proximo: 'Retomar a proposta' },
        { nome: 'Matrícula', ganho: true },
      ],
      perdas: ['Sem retorno', 'Valor acima do orçamento', 'Escolheu outro preparatório', 'Horário incompatível', 'Desistiu do concurso'],
      medias: [1.2, 3, 2.5, 5], avanco: [0.7, 0.65, 0.7, 0.45],
      series: ['2ª série EM', '3ª série EM', 'Ensino Médio concluído'], objetivos: ['EsPCEx', 'EEAR', 'EsSA', 'AFA'],
    },
    {
      id: 'selecao', nome: 'Seleção Educacional', curto: 'Seleção',
      lead: 'Família', leadPlural: 'Famílias', ganho: 'Matrícula',
      etapas: [
        { nome: 'Primeiro contato', janelaH: 48, proximo: 'Agendar conversa com a coordenação' },
        { nome: 'Conversa com a coordenação', janelaH: 96, proximo: 'Enviar a proposta' },
        { nome: 'Proposta enviada', janelaH: 96, proximo: 'Retomar a proposta' },
        { nome: 'Matrícula', ganho: true },
      ],
      perdas: ['Sem retorno', 'Valor acima do orçamento', 'Escolheu outro curso', 'Horário incompatível'],
      medias: [1.2, 4, 5], avanco: [0.65, 0.6, 0.5],
      series: ['5º ano', '9º ano', '3ª série EM'], objetivos: ['Programa Seleção'],
    },
  ];

  const ORIGENS = ['Formulário Prova de Bolsas', 'WhatsApp direto', 'Anúncio Instagram', 'Anúncio Google', 'Indicação', 'Site'];
  const PESO_ORIGEM = {
    prepcm: [['Formulário Prova de Bolsas', 6], ['WhatsApp direto', 2], ['Anúncio Instagram', 2], ['Anúncio Google', 1.5], ['Indicação', 1.5], ['Site', 1]],
    colegio: [['Formulário Prova de Bolsas', 0.5], ['WhatsApp direto', 3], ['Anúncio Instagram', 1.5], ['Anúncio Google', 2], ['Indicação', 3], ['Site', 1.5]],
    turbo: [['Formulário Prova de Bolsas', 2], ['WhatsApp direto', 2.5], ['Anúncio Instagram', 3], ['Anúncio Google', 1], ['Indicação', 2], ['Site', 1]],
    carreiras: [['Formulário Prova de Bolsas', 0.5], ['WhatsApp direto', 2], ['Anúncio Instagram', 2.5], ['Anúncio Google', 3], ['Indicação', 1.5], ['Site', 1.5]],
    selecao: [['Formulário Prova de Bolsas', 1], ['WhatsApp direto', 2], ['Anúncio Instagram', 1.5], ['Anúncio Google', 1.5], ['Indicação', 2.5], ['Site', 1]],
  };
  // Algumas origens convertem melhor; o efeito é pequeno e fictício.
  const BONUS_ORIGEM = { 'Indicação': 1.12, 'Formulário Prova de Bolsas': 1.06, 'WhatsApp direto': 1, 'Site': 0.97, 'Anúncio Google': 0.93, 'Anúncio Instagram': 0.88 };
  const CONSENTIMENTO_ORIGEM = { 'Formulário Prova de Bolsas': 0.97, 'Site': 0.95, 'WhatsApp direto': 0.88, 'Indicação': 0.85, 'Anúncio Google': 0.72, 'Anúncio Instagram': 0.7 };

  const MOTIVOS_GANHO = ['Resultado na Prova de Bolsas', 'Visita à unidade', 'Indicação de outra família', 'Método e material', 'Proximidade de casa'];

  const NOMES_RESP = [
    ['Luciana', 'f'], ['André', 'm'], ['Vanessa', 'f'], ['Marcos', 'm'], ['Fabiana', 'f'], ['Ricardo', 'm'], ['Aline', 'f'], ['Thiago', 'm'],
    ['Daniela', 'f'], ['Rodrigo', 'm'], ['Priscila', 'f'], ['Gustavo', 'm'], ['Tatiane', 'f'], ['Leandro', 'm'], ['Cristiane', 'f'], ['Fábio', 'm'],
    ['Simone', 'f'], ['Alexandre', 'm'], ['Mônica', 'f'], ['Rafaela', 'f'], ['Henrique', 'm'], ['Elaine', 'f'], ['Sérgio', 'm'], ['Kátia', 'f'],
    ['Márcio', 'm'], ['Adriana', 'f'], ['Wagner', 'm'], ['Débora', 'f'], ['Cláudio', 'm'], ['Larissa', 'f'], ['Vinícius', 'm'], ['Natália', 'f'],
  ];
  const SOBRENOMES = ['Moreira', 'Barros', 'Cardoso', 'Rocha', 'Almeida', 'Batista', 'Freitas', 'Correia', 'Monteiro', 'Vieira', 'Cavalcanti',
    'Siqueira', 'Matos', 'Rezende', 'Araújo', 'Campos', 'Fonseca', 'Lacerda', 'Quintela', 'Brandão', 'Peixoto', 'Tavares', 'Guimarães', 'Pacheco'];
  const NOMES_ALUNO = [
    ['Miguel', 'm'], ['Helena', 'f'], ['Arthur', 'm'], ['Alice', 'f'], ['Heitor', 'm'], ['Laura', 'f'], ['Bernardo', 'm'], ['Manuela', 'f'],
    ['Théo', 'm'], ['Valentina', 'f'], ['Samuel', 'm'], ['Lívia', 'f'], ['Enzo', 'm'], ['Beatriz', 'f'], ['Rafael', 'm'], ['Isadora', 'f'],
    ['Lorenzo', 'm'], ['Cecília', 'f'], ['Benício', 'm'], ['Marina', 'f'], ['Joaquim', 'm'], ['Lara', 'f'], ['Bento', 'm'], ['Yasmin', 'f'],
  ];

  /* ---------- Base de conhecimento de demonstração ---------- */
  // A base real é montada na descoberta, com a coordenação de cada frente.
  const BASE_CONHECIMENTO = [
    { titulo: 'Prova de Bolsas 2027', texto: 'Bolsa de até 50% nas parcelas dos cursos participantes em 2027, conforme o resultado na prova. Não vale para matrícula e material. Inscrição de R$ 50. Regras completas no edital.' },
    { titulo: 'O que a IA não decide', texto: 'Percentual de bolsa, desconto, vaga garantida e condição de pagamento. Esses pedidos vão para a gerente da unidade.' },
    { titulo: 'Visitas à unidade', texto: 'Exemplo de demonstração: quinta às 15h e sábado às 10h. Os horários reais vêm da agenda da unidade.' },
    { titulo: 'Turnos', texto: 'Exemplo de demonstração: turmas de manhã e de tarde, conforme a frente e a série.' },
  ];

  /* ---------- Gerador ---------- */

  function telefoneFicticio(n) {
    return '(61) 90000-' + String(1000 + (n % 9000)).padStart(4, '0');
  }

  function gerar(agoraMs) {
    const r = semente(20261207);
    const agora = agoraMs;
    const negocios = [];
    const contatos = [];
    let seq = 0;

    const ritmoBase = { an: 2.4, ac: 2.0 };
    const pesoFrente = [['prepcm', 3.2], ['colegio', 2.2], ['turbo', 2.2], ['carreiras', 1.4], ['selecao', 1]];
    const ritmoDono = {};
    Object.values(EQUIPE).flat().forEach((nome, i) => { ritmoDono[nome] = 0.75 + ((i * 37) % 10) / 16; });

    for (let diasAtras = 180; diasAtras >= 0; diasAtras--) {
      const estacao = diasAtras < 45 ? 1.9 : diasAtras < 90 ? 1.2 : 0.9;
      for (const u of UNIDADES) {
        const qtd = poisson(r, ritmoBase[u.id] * estacao);
        for (let i = 0; i < qtd; i++) {
          seq++;
          const criadoEm = agora - diasAtras * DIA - Math.floor(r() * 10 * HORA) - 8 * HORA;
          if (criadoEm > agora - 20 * 60e3) continue;
          const frenteId = escolherPeso(r, pesoFrente);
          const frente = FRENTES.find((f) => f.id === frenteId);
          const origem = escolherPeso(r, PESO_ORIGEM[frente.id]);
          const dono = escolher(r, EQUIPE[u.id]);
          const [nomeResp, generoResp] = escolher(r, NOMES_RESP);
          const [nomeAluno, generoAluno] = escolher(r, NOMES_ALUNO);
          const serie = escolher(r, frente.series);
          const objetivo = escolher(r, frente.objetivos);
          const contatoId = 'ct' + seq;
          const consent = r() < 0.03 ? 'descadastrado' : r() < CONSENTIMENTO_ORIGEM[origem] ? 'sim' : 'nao';
          contatos.push({
            id: contatoId, unidade: u.id, responsavel: nomeResp + ' ' + escolher(r, SOBRENOMES), generoResp,
            telefone: telefoneFicticio(seq * 7 + (u.id === 'an' ? 0 : 4500)), aluno: nomeAluno, generoAluno, serie,
            consentimento: consent, origem, criadoEm,
          });

          // Simula o percurso no funil.
          const historico = [{ etapa: 0, em: criadoEm }];
          let t = criadoEm;
          let status = 'aberto';
          let etapa = 0;
          let fimEm = null;
          let motivoPerda = null;
          const ultimaEtapaAberta = frente.etapas.length - 2;
          for (let k = 0; k <= ultimaEtapaAberta; k++) {
            let media = frente.medias[k];
            let pAvanco = frente.avanco[k] * BONUS_ORIGEM[origem];
            if (u.id === 'ac' && k === ultimaEtapaAberta) { media *= 1.8; pAvanco *= 0.9; }
            if (u.id === 'an' && k === 1) { media *= 0.85; }
            const duracao = exponencial(r, media) * DIA + HORA;
            const limiteParado = (frente.etapas[k].janelaH * 3) * HORA;
            if (t + duracao > agora) {
              etapa = k;
              if (agora - t > limiteParado) {
                status = 'perdido';
                fimEm = t + limiteParado;
                motivoPerda = frente.perdas[0];
              }
              break;
            }
            t += duracao;
            if (r() < Math.min(pAvanco, 0.95)) {
              etapa = k + 1;
              historico.push({ etapa: k + 1, em: t });
              if (k + 1 === frente.etapas.length - 1) { status = 'ganho'; fimEm = t; break; }
            } else {
              etapa = k;
              status = 'perdido';
              fimEm = t;
              const pesos = frente.perdas.map((m, idx) => [m, idx === 0 ? (k === 0 ? 3 : 1.8) : (m === 'Não fez a prova' ? (k === 1 ? 3 : 0.01) : 1.4 - idx * 0.12)]);
              motivoPerda = escolherPeso(r, pesos);
              break;
            }
          }

          const etapaDesde = historico[historico.length - 1].em;
          const parado = (agora - etapaDesde) / HORA;
          const janela = frente.etapas[etapa].janelaH || 999;
          let chance = 'media';
          if (status === 'aberto') {
            const score = etapa / (frente.etapas.length - 1) + (parado > janela ? -0.35 : 0.1) + (r() - 0.5) * 0.4;
            chance = score > 0.55 ? 'alta' : score < 0.15 ? 'baixa' : 'media';
          }
          const primeiraRespostaMin = Math.max(1, Math.round(Math.exp(Math.log(u.id === 'an' ? 6 : 14) + (r() - 0.5) * 1.6) * ritmoDono[dono]));

          negocios.push({
            id: 'ng' + seq, unidade: u.id, frente: frente.id, etapa, status, criadoEm, etapaDesde, historico,
            ganhoEm: status === 'ganho' ? fimEm : null, perdidoEm: status === 'perdido' ? fimEm : null,
            motivoPerda, motivoGanho: status === 'ganho' ? escolher(r, MOTIVOS_GANHO) : null,
            dono, origem, contatoId, chance, objetivo, primeiraRespostaMin,
            proximo: status === 'aberto' ? { texto: frente.etapas[etapa].proximo, em: etapaDesde + janela * HORA } : null,
            followup: status === 'aberto' ? { em: Math.max(agora + 2 * HORA, etapaDesde + janela * HORA), pausado: false } : null,
            aguardandoAprovacao: false, perfilIA: null, notas: [], eventos: [],
          });
        }
      }
    }

    const destaque = destaques(agora);
    destaque.contatos.forEach((c) => contatos.push(c));
    destaque.negocios.forEach((n) => negocios.push(n));

    return {
      versao: 2,
      base: agora,
      negocios,
      contatos,
      mensagens: destaque.mensagens,
      roteiroFamilia: destaque.roteiroFamilia,
      campanhas: [
        {
          id: 'cp1', unidade: 'an', nome: 'Prova de Bolsas 2027: convite', status: 'Rascunho', criadoPor: 'Juliana Mota', criadoEm: agora - 2 * DIA,
          frentes: ['prepcm', 'turbo'], etapas: 'abertos', modelo: 'convite_prova_bolsas',
        },
        {
          id: 'cp2', unidade: 'ac', nome: 'Prova de Bolsas 2027: lembrete', status: 'Enviada', criadoPor: 'Marta Lopes', criadoEm: agora - 12 * DIA,
          frentes: ['prepcm'], etapas: 'abertos', modelo: 'lembrete_prova_bolsas',
        },
      ],
      auditoria: [],
      alertas: [],
    };
  }

  /* ---------- Casos em destaque, com conversa escrita à mão ---------- */

  function destaques(agora) {
    const h = (horas) => agora - horas * HORA;
    const contatos = [];
    const negocios = [];
    const mensagens = {};
    const roteiroFamilia = {};

    function caso(def) {
      const frente = FRENTES.find((f) => f.id === def.frente);
      contatos.push({
        id: 'ct-' + def.id, unidade: def.unidade, responsavel: def.resp, generoResp: def.gResp, telefone: def.tel,
        aluno: def.aluno, generoAluno: def.gAluno, serie: def.serie, consentimento: 'sim', origem: def.origem, criadoEm: h(def.criadoH),
      });
      const historico = [];
      for (let k = 0; k <= def.etapa; k++) historico.push({ etapa: k, em: h(def.criadoH - (def.criadoH - def.etapaH) * (k / Math.max(1, def.etapa))) });
      historico[historico.length - 1].em = h(def.etapaH);
      const janela = frente.etapas[def.etapa].janelaH;
      negocios.push({
        id: def.id, unidade: def.unidade, frente: def.frente, etapa: def.etapa, status: 'aberto',
        criadoEm: h(def.criadoH), etapaDesde: h(def.etapaH), historico, ganhoEm: null, perdidoEm: null, motivoPerda: null, motivoGanho: null,
        dono: def.dono, origem: def.origem, contatoId: 'ct-' + def.id, chance: def.chance, objetivo: def.objetivo, primeiraRespostaMin: def.resposta,
        proximo: { texto: def.proximo, em: def.proximoEm != null ? agora + def.proximoEm * HORA : h(def.etapaH) + janela * HORA },
        followup: { em: def.followupEm != null ? agora + def.followupEm * HORA : h(def.etapaH) + janela * HORA, pausado: false },
        aguardandoAprovacao: false, perfilIA: def.perfilIA, notas: def.notas || [], eventos: [], destaque: true,
        perfilEditado: def.perfilEditado || null, documentos: def.documentos || null,
      });
      mensagens[def.id] = def.conversa.map(([horas, de, texto, extra]) => Object.assign({ em: h(horas), de, texto }, extra || {}));
      roteiroFamilia[def.id] = def.proximasFamilia || [];
    }

    caso({
      id: 'd-patricia', unidade: 'an', frente: 'prepcm', etapa: 1, dono: 'Ana Ribeiro', origem: 'Formulário Prova de Bolsas', chance: 'alta',
      resp: 'Patrícia Gomes', gResp: 'f', tel: '(61) 90000-1101', aluno: 'Lucas', gAluno: 'm', serie: '5º ano', objetivo: 'CMB',
      criadoH: 52, etapaH: 50, resposta: 4, proximo: 'Responder a dúvida sobre a bolsa', proximoEm: 1,
      perfilIA: [['Aluno', 'Lucas, 5º ano'], ['Objetivo', 'CMB, entrada no 6º ano'], ['Escola atual', 'Pública, na Asa Norte'], ['Turno preferido', 'Tarde'], ['Interesse', 'Prova de Bolsas 2027'], ['Atenção', 'Perguntou se a bolsa de 50% é garantida']],
      notas: [{ texto: 'Mãe prefere contato depois das 18h.', por: 'Ana Ribeiro', em: h(49), fixada: true }],
      conversa: [
        [50, 'sistema', 'Inscrição recebida pelo formulário da Prova de Bolsas 2027.'],
        [49.6, 'equipe', 'Oi, Patrícia! Aqui é a Ana, do MAG Asa Norte. Recebemos a inscrição do Lucas na Prova de Bolsas.', { por: 'Ana Ribeiro' }],
        [49.6, 'equipe', 'Quer que eu te envie as orientações para o dia da prova?', { por: 'Ana Ribeiro' }],
        [30, 'familia', 'Quero sim! O Lucas está no 5º ano e anda bem animado para tentar o CMB.'],
        [29.5, 'equipe', 'Que ótimo! Vou te mandar tudo por aqui. O Lucas já fez algum simulado antes?', { por: 'Ana Ribeiro', ia: true }],
        [1.2, 'familia', 'Ainda não. Uma dúvida: se ele for bem na prova, a bolsa de 50% é garantida?'],
      ],
      proximasFamilia: ['Entendi. E as aulas do preparatório são de manhã ou de tarde?', 'Perfeito, pode mandar o edital então. Obrigada!'],
    });

    caso({
      id: 'd-roberto', unidade: 'an', frente: 'colegio', etapa: 1, dono: 'Ana Ribeiro', origem: 'Indicação', chance: 'media',
      resp: 'Roberto Nunes', gResp: 'm', tel: '(61) 90000-1102', aluno: 'Sofia', gAluno: 'f', serie: '8º ano', objetivo: 'Ensino regular',
      criadoH: 98, etapaH: 70, resposta: 7, proximo: 'Confirmar a visita na véspera', proximoEm: 30,
      perfilIA: [['Aluna', 'Sofia, 8º ano'], ['Interesse', 'Colégio MAG em 2027, no 9º ano'], ['Escola atual', 'Particular, em Sobradinho'], ['Motivo da troca', 'Quer mais preparação para o Ensino Médio'], ['Visita', 'Quinta, às 15h']],
      // Corrigido pela Ana depois de uma ligação: a IA não mexe mais neste campo.
      perfilEditado: { 'Escola atual': { v: 'Particular, em Sobradinho (Colégio Ipê)', por: 'Ana Ribeiro', em: h(96) } },
      notas: [{ texto: 'O irmão da Sofia, Tiago, já estuda no 1º ano do Ensino Médio na unidade.', por: 'Ana Ribeiro', em: h(97.5), fixada: true }],
      conversa: [
        [98, 'familia', 'Boa tarde! Uma amiga indicou o Colégio MAG. A Sofia está no 8º ano e queremos mais preparação para o Ensino Médio. Vocês têm vaga para o 9º ano em 2027?'],
        [97.8, 'equipe', 'Boa tarde, Roberto! Que bom que veio por indicação. Temos turmas de 9º ano, sim.', { por: 'Ana Ribeiro' }],
        [97.8, 'equipe', 'Que tal conhecer a unidade? Tenho quinta às 15h ou sábado às 10h.', { por: 'Ana Ribeiro', ia: true }],
        [70.2, 'familia', 'Quinta às 15h fica ótimo.'],
        [70, 'sistema', 'Visita agendada para quinta, às 15h.'],
        [3, 'familia', 'Vocês têm transporte escolar ou alguma parceria com van?'],
      ],
      proximasFamilia: ['Certo, obrigado. Até quinta!'],
    });

    caso({
      id: 'd-camila', unidade: 'an', frente: 'turbo', etapa: 0, dono: 'Ana Ribeiro', origem: 'Anúncio Instagram', chance: 'baixa',
      resp: 'Camila Teixeira', gResp: 'f', tel: '(61) 90000-1103', aluno: 'Davi', gAluno: 'm', serie: '4º ano', objetivo: '4º Turbo',
      criadoH: 79, etapaH: 79, resposta: 9, proximo: 'Agendar a aula experimental', followupEm: 6,
      perfilIA: [['Aluno', 'Davi, 4º ano'], ['Interesse', '4º Turbo'], ['Origem', 'Anúncio no Instagram'], ['Situação', 'Sem resposta há 3 dias']],
      conversa: [
        [79, 'familia', 'Vi o anúncio do Turbo no Instagram. É para o Davi, que está no 4º ano. Como funciona?'],
        [78.8, 'equipe', 'Oi, Camila! O 4º Turbo é a turma do Método Turbo para quem está no 4º ano.', { por: 'Ana Ribeiro' }],
        [78.8, 'equipe', 'Posso reservar uma aula experimental para o Davi conhecer?', { por: 'Ana Ribeiro', ia: true }],
      ],
      proximasFamilia: ['Oi, desculpa a demora! Pode ser no sábado de manhã?'],
    });

    caso({
      id: 'd-sandra', unidade: 'an', frente: 'carreiras', etapa: 1, dono: 'Paulo Henrique', origem: 'Anúncio Google', chance: 'media',
      resp: 'Sandra Duarte', gResp: 'f', tel: '(61) 90000-1104', aluno: 'Gabriel', gAluno: 'm', serie: '3ª série EM', objetivo: 'EsPCEx',
      criadoH: 60, etapaH: 40, resposta: 12, proximo: 'Fazer o diagnóstico', proximoEm: 20,
      perfilIA: [['Candidato', 'Gabriel, 3ª série EM'], ['Objetivo', 'EsPCEx'], ['Diagnóstico', 'Agendado para amanhã'], ['Atenção', 'Estuda à noite']],
      conversa: [
        [60, 'familia', 'Olá, encontrei vocês no Google. Meu filho Gabriel está na 3ª série e quer fazer EsPCEx. Vocês preparam?'],
        [59.8, 'equipe', 'Olá, Sandra! Preparamos, sim. Antes, fazemos um diagnóstico para entender o ponto de partida do Gabriel.', { por: 'Paulo Henrique' }],
        [59.8, 'equipe', 'Posso agendar o diagnóstico para amanhã às 14h?', { por: 'Paulo Henrique' }],
        [40, 'familia', 'Pode sim.'],
        [5, 'familia', 'Oi, Paulo, aqui é a Sandra. O Gabriel vai no diagnóstico, sim. Só uma coisa: ele faz estágio durante o dia e estuda à noite. Vocês têm turma do preparatório depois das 19h?', { audio: { duracao: '0:38' } }],
        [4.6, 'interna', '@Juliana, o Gabriel só pode ter aula à noite. Temos turma do Carreiras depois das 19h?', { por: 'Paulo Henrique', mencoes: ['Juliana Mota'] }],
      ],
      proximasFamilia: ['Ele vai sim. Precisa levar alguma coisa?'],
    });

    caso({
      id: 'd-renata', unidade: 'ac', frente: 'prepcm', etapa: 2, dono: 'Bruno Lima', origem: 'Formulário Prova de Bolsas', chance: 'alta',
      resp: 'Renata Faria', gResp: 'f', tel: '(61) 90000-1201', aluno: 'Pedro', gAluno: 'm', serie: '5º ano', objetivo: 'CMB',
      criadoH: 260, etapaH: 30, resposta: 11, proximo: 'Apresentar o resultado e a bolsa', proximoEm: 18,
      perfilIA: [['Aluno', 'Pedro, 5º ano'], ['Objetivo', 'CMB'], ['Prova de Bolsas', 'Realizada no sábado'], ['Turno preferido', 'Manhã']],
      conversa: [
        [260, 'sistema', 'Inscrição recebida pelo formulário da Prova de Bolsas 2027.'],
        [259, 'equipe', 'Oi, Renata! Aqui é o Bruno, do MAG Águas Claras. A inscrição do Pedro está confirmada.', { por: 'Bruno Lima' }],
        [34, 'familia', 'Ele fez a prova hoje e saiu confiante!'],
        [33, 'equipe', 'Que bom saber! Assim que o resultado sair, eu te aviso por aqui.', { por: 'Bruno Lima', ia: true }],
        [2, 'familia', 'Oi, Bruno! Já saiu o resultado da prova do Pedro?'],
      ],
      proximasFamilia: ['Combinado, fico no aguardo.'],
    });

    caso({
      id: 'd-eduardo', unidade: 'ac', frente: 'turbo', etapa: 1, dono: 'Fernanda Alves', origem: 'WhatsApp direto', chance: 'alta',
      resp: 'Eduardo Pires', gResp: 'm', tel: '(61) 90000-1202', aluno: 'Clara', gAluno: 'f', serie: '9º ano', objetivo: '9º Turbo',
      criadoH: 70, etapaH: 46, resposta: 15, proximo: 'Confirmar a aula experimental', proximoEm: 26,
      perfilIA: [['Aluna', 'Clara, 9º ano'], ['Interesse', '9º Turbo'], ['Aula experimental', 'Sábado, às 9h']],
      conversa: [
        [70, 'familia', 'Bom dia! Queria saber do 9º Turbo para minha filha, a Clara.'],
        [69.7, 'equipe', 'Bom dia, Eduardo! Posso reservar uma aula experimental para a Clara no sábado às 9h?', { por: 'Fernanda Alves', ia: true }],
        [46, 'familia', 'Pode reservar.'],
        [4, 'familia', 'Posso levar a Clara um pouco mais cedo no sábado?'],
      ],
      proximasFamilia: ['Ótimo, obrigado!'],
    });

    caso({
      id: 'd-luciana', unidade: 'ac', frente: 'colegio', etapa: 3, dono: 'Bruno Lima', origem: 'Site', chance: 'media',
      resp: 'Luciana Carvalho', gResp: 'f', tel: '(61) 90000-1203', aluno: 'Miguel', gAluno: 'm', serie: '2º ano', objetivo: 'Ensino regular',
      criadoH: 400, etapaH: 140, resposta: 22, proximo: 'Retomar a proposta com a família', followupEm: 3,
      perfilIA: [['Aluno', 'Miguel, 2º ano'], ['Interesse', 'Colégio MAG em 2027'], ['Objeção', 'Valor da mensalidade'], ['Situação', 'Proposta sem resposta há 5 dias']],
      perfilEditado: { 'Objeção': { v: 'Valor da mensalidade (falou na visita)', por: 'Bruno Lima', em: h(142) } },
      documentos: [true, true, false, true, false],
      conversa: [
        [400, 'familia', 'Olá, preenchi o contato no site. O Miguel está no 2º ano e gostaria de saber sobre o 3º ano em 2027.'],
        [398, 'equipe', 'Olá, Luciana! Vamos marcar uma visita para você conhecer a unidade?', { por: 'Bruno Lima' }],
        [141, 'equipe', 'Luciana, segue a proposta que conversamos na visita. Qualquer dúvida, estou por aqui.', { por: 'Bruno Lima' }],
        [140, 'familia', 'Obrigada, vou ver com meu marido.'],
      ],
      proximasFamilia: ['Oi, Bruno. Achamos o valor um pouco alto. Tem algum desconto para irmãos?'],
    });

    return { contatos, negocios, mensagens, roteiroFamilia };
  }

  window.MAG_DADOS = {
    DIA, HORA, UNIDADES, PAPEIS, PERFIS, EQUIPE, GERENTE, FRENTES, ORIGENS, MOTIVOS_GANHO, BASE_CONHECIMENTO, gerar,
  };
})();
