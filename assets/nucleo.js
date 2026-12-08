/*
 * Núcleo do protótipo: estado, camada de acesso por unidade, mudanças no funil
 * e a sugestão de resposta simulada.
 */
(function () {
  'use strict';

  const D = window.MAG_DADOS;
  const { DIA, HORA } = D;
  const CHAVE = 'mag-crm-prototipo-v1';
  const CRM = (window.CRM = {});

  /* ---------- Estado ---------- */

  const uiPadrao = () => ({
    perfilId: 'ana', unidade: 'an', tela: 'meudia', frente: 'prepcm', busca: '', soMeus: false,
    conversa: 'd-patricia', filtroConversas: 'todas', buscaContatos: '', limiteContatos: 40,
    filtro: { periodo: 30, unidade: 'todas', frente: 'todas' }, campanhaEditando: null,
    agendaSemana: 0, agendaSoMeus: false,
  });
  function estadoNovo() {
    const s = D.gerar(Date.now());
    s.ui = uiPadrao();
    return s;
  }
  function carregar() {
    try {
      const bruto = localStorage.getItem(CHAVE);
      if (bruto) {
        const s = JSON.parse(bruto);
        // Estado salvo antes das telas novas: completa o que faltar, sem perder o que a pessoa já fez.
        if (s && s.versao === 1 && s.ui) { s.ui = Object.assign(uiPadrao(), s.ui); return s; }
      }
    } catch (e) { /* armazenamento indisponível: segue em memória */ }
    return estadoNovo();
  }
  CRM.S = carregar();
  CRM.salvar = function () {
    try { localStorage.setItem(CHAVE, JSON.stringify(CRM.S)); } catch (e) { /* modo privado */ }
  };
  CRM.restaurar = function () {
    CRM.S = estadoNovo();
    CRM.salvar();
  };

  /* ---------- Utilidades ---------- */

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const primeiroNome = (n) => String(n || '').split(' ')[0];
  const iniciais = (n) => String(n || '?').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  const fmt = (n) => Number(n || 0).toLocaleString('pt-BR');
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const GENERO_EQUIPE = { 'Ana Ribeiro': 'f', 'Paulo Henrique': 'm', 'Carla Souza': 'f', 'Bruno Lima': 'm', 'Fernanda Alves': 'f', 'Diego Martins': 'm', 'Juliana Mota': 'f', 'Marta Lopes': 'f', 'Helena Prado': 'f' };
  const artigo = (g) => (g === 'f' ? 'a' : 'o');

  function rel(ms) {
    const diff = ms - Date.now();
    const abs = Math.abs(diff);
    if (abs < HORA - 30e3) {
      const m = Math.max(1, Math.round(abs / 6e4));
      if (diff < 0) return m <= 1 ? 'agora' : `há ${m} min`;
      return `em ${m} min`;
    }
    if (abs < DIA - 30 * 6e4) {
      const h = Math.max(1, Math.round(abs / HORA));
      return diff < 0 ? `há ${h} h` : `em ${h} h`;
    }
    const d = Math.round(abs / DIA);
    if (diff < 0) return d === 1 ? 'ontem' : `há ${d} dias`;
    return d === 1 ? 'amanhã' : `em ${d} dias`;
  }
  function quando(ms) {
    const d = new Date(ms);
    const hoje = new Date();
    const ontem = new Date(Date.now() - DIA);
    const amanha = new Date(Date.now() + DIA);
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const mesmo = (a, b) => a.toDateString() === b.toDateString();
    if (mesmo(d, hoje)) return `hoje, ${hora}`;
    if (mesmo(d, ontem)) return `ontem, ${hora}`;
    if (mesmo(d, amanha)) return `amanhã, ${hora}`;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) + `, ${hora}`;
  }
  const dataCurta = (ms) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

  Object.assign(CRM, { D, DIA, HORA, esc, norm, primeiroNome, iniciais, fmt, pct, rel, quando, dataCurta, artigo, GENERO_EQUIPE });

  /* ---------- Consultas básicas ---------- */

  const frente = (id) => D.FRENTES.find((f) => f.id === id);
  const unidade = (id) => D.UNIDADES.find((u) => u.id === id);
  const perfil = () => D.PERFIS.find((p) => p.id === CRM.S.ui.perfilId);
  const contato = (id) => CRM.S.contatos.find((c) => c.id === id);
  const etapaGanho = (f) => f.etapas.length - 1;
  // "Lucas, 5º ano"; no cadastro rápido a série pode ficar para depois.
  const alunoSerie = (c) => (c.aluno || 'Aluno a confirmar') + (c.serie ? `, ${c.serie}` : '');
  // Para frases dirigidas à família: "o Lucas", ou "seu filho" se o nome ainda não veio.
  const oAluno = (c) => (c.aluno ? `${artigo(c.generoAluno)} ${c.aluno}` : (c.generoAluno === 'f' ? 'sua filha' : 'seu filho'));
  Object.assign(CRM, { frente, unidade, perfil, contato, etapaGanho, alunoSerie, oAluno });

  /* ---------- Camada de acesso: o isolamento por unidade ----------
   * Toda leitura de contatos, negócios e públicos de campanha passa por aqui.
   * No DeskcommCRM, a mesma garantia vem do banco: cada unidade é uma organização
   * e a regra tenant_isolation_contacts_read só libera contatos da organização
   * do usuário (coberta por tests/invariants/rls-isolation.test.ts).
   */
  const podeVer = (p, u) => p.unidades.includes(u);
  function unidadeAtiva() {
    const p = perfil();
    return p.unidades.includes(CRM.S.ui.unidade) ? CRM.S.ui.unidade : p.unidades[0];
  }
  function negociosDaUnidade(p = perfil(), u = unidadeAtiva()) {
    if (!podeVer(p, u)) return [];
    return CRM.S.negocios.filter((n) => n.unidade === u);
  }
  function contatosDaUnidade(p = perfil(), u = unidadeAtiva()) {
    if (!podeVer(p, u)) return [];
    return CRM.S.contatos.filter((c) => c.unidade === u);
  }
  function abrirNegocio(id, p = perfil(), u = unidadeAtiva()) {
    const n = CRM.S.negocios.find((x) => x.id === id);
    return n && podeVer(p, n.unidade) && n.unidade === u ? n : null;
  }
  function buscarContatos(termo, p = perfil(), u = unidadeAtiva()) {
    const t = norm(termo).trim();
    const digitos = String(termo || '').replace(/\D/g, '');
    const lista = contatosDaUnidade(p, u);
    if (!t) return lista;
    return lista.filter((c) => norm(c.responsavel).includes(t) || norm(c.aluno).includes(t) || (digitos.length >= 4 && c.telefone.replace(/\D/g, '').includes(digitos)));
  }
  const podeCampanha = (p) => p.papel === 'manager' || p.papel === 'admin';
  // Público de campanha: só contatos da unidade da campanha, com consentimento.
  function publicoCampanha(cfg, p = perfil()) {
    if (!podeCampanha(p) || !podeVer(p, cfg.unidade)) return null;
    const negocios = negociosDaUnidade(p, cfg.unidade).filter((n) => cfg.frentes.includes(n.frente));
    let alvo;
    if (cfg.etapas === 'abertos') alvo = negocios.filter((n) => n.status === 'aberto');
    else if (cfg.etapas === 'reativar') alvo = negocios.filter((n) => n.status === 'perdido' && n.motivoPerda === 'Sem retorno' && n.perdidoEm > Date.now() - 90 * DIA);
    else alvo = negocios;
    const ids = new Set(alvo.map((n) => n.contatoId));
    const contatos = contatosDaUnidade(p, cfg.unidade).filter((c) => ids.has(c.id));
    return {
      incluidos: contatos.filter((c) => c.consentimento === 'sim'),
      semConsentimento: contatos.filter((c) => c.consentimento === 'nao'),
      descadastrados: contatos.filter((c) => c.consentimento === 'descadastrado'),
    };
  }
  Object.assign(CRM, { podeVer, unidadeAtiva, negociosDaUnidade, contatosDaUnidade, abrirNegocio, buscarContatos, podeCampanha, publicoCampanha });

  /* ---------- Estados derivados ---------- */

  function ultimaAtividade(n) {
    const msgs = CRM.S.mensagens[n.id];
    const ultima = msgs && msgs.length ? msgs[msgs.length - 1].em : 0;
    return Math.max(n.etapaDesde, ultima);
  }
  function horasParado(n) {
    return (Date.now() - ultimaAtividade(n)) / HORA;
  }
  function esfriando(n) {
    if (n.status !== 'aberto') return false;
    const janela = frente(n.frente).etapas[n.etapa].janelaH;
    return horasParado(n) > janela;
  }
  function aguardandoEquipe(n) {
    const msgs = CRM.S.mensagens[n.id];
    return !!(msgs && msgs.length && msgs[msgs.length - 1].de === 'familia');
  }
  Object.assign(CRM, { ultimaAtividade, horasParado, esfriando, aguardandoEquipe });

  /* ---------- Conversas geradas para os casos sem roteiro ---------- */

  function conversaGerada(n) {
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    const u = unidade(n.unidade);
    const a = artigo(c.generoAluno);
    const nomeResp = primeiroNome(c.responsavel);
    const dono = n.dono || D.EQUIPE[n.unidade][0];
    const apresentacao = `Aqui é ${artigo(GENERO_EQUIPE[dono])} ${primeiroNome(dono)}, do ${u.nome}.`;
    const t0 = n.criadoEm;
    const t1 = t0 + (n.primeiraRespostaMin || 10) * 6e4;
    const msgs = [];
    const filhoOuFilha = a === 'o' ? 'meu filho' : 'minha filha';
    const aberturas = {
      'WhatsApp direto': `Boa tarde! Gostaria de informações sobre o ${f.nome} para ${filhoOuFilha}, que está no ${c.serie}.`,
      'Anúncio Instagram': `Vi o anúncio de vocês no Instagram. Como funciona o ${f.nome}?`,
      'Anúncio Google': `Olá, encontrei vocês no Google. Vocês têm turma de ${f.curto} para o ${c.serie}?`,
      'Indicação': `Oi! Uma família amiga indicou o MAG. Queria saber mais sobre o ${f.nome}.`,
      'Site': 'Olá, preenchi o contato no site. Pode me responder por aqui?',
      'Cadastro manual': null,
    };
    if (n.origem === 'Formulário Prova de Bolsas') {
      msgs.push({ em: t0, de: 'sistema', texto: 'Inscrição recebida pelo formulário da Prova de Bolsas 2027.' });
      msgs.push({ em: t1, de: 'equipe', por: dono, texto: `Oi, ${nomeResp}! ${apresentacao} Recebemos a inscrição d${a} ${c.aluno} na Prova de Bolsas.` });
    } else if (aberturas[n.origem]) {
      msgs.push({ em: t0, de: 'familia', texto: aberturas[n.origem] });
      msgs.push({ em: t1, de: 'equipe', por: dono, texto: `Oi, ${nomeResp}! ${apresentacao} ${a === 'o' ? 'O' : 'A'} ${c.aluno} está em qual escola hoje?` });
      if (n.historico.length > 1 || n.status !== 'aberto') msgs.push({ em: t1 + 2 * HORA, de: 'familia', texto: 'Numa escola particular perto de casa.' });
    } else {
      msgs.push({ em: t0, de: 'sistema', texto: 'Contato cadastrado pela equipe.' });
    }
    n.historico.slice(1).forEach((h) => msgs.push({ em: h.em, de: 'sistema', texto: `Etapa: ${f.etapas[h.etapa].nome}.` }));
    if (n.status === 'perdido') msgs.push({ em: n.perdidoEm, de: 'sistema', texto: `Marcado como perdido: ${n.motivoPerda}.` });
    if (n.status === 'ganho') msgs.push({ em: n.ganhoEm, de: 'sistema', texto: 'Matrícula registrada.' });
    return msgs.filter((m) => m.em <= Date.now()).sort((x, y) => x.em - y.em);
  }
  function mensagensDe(n) {
    if (!CRM.S.mensagens[n.id]) CRM.S.mensagens[n.id] = conversaGerada(n);
    return CRM.S.mensagens[n.id];
  }
  function perfilIA(n) {
    if (n.perfilIA) return n.perfilIA;
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    const linhas = [[c.generoAluno === 'f' ? 'Aluna' : 'Aluno', alunoSerie(c)], ['Interesse', f.nome]];
    if (n.objetivo && n.objetivo !== 'Ensino regular') linhas.push(['Objetivo', n.objetivo]);
    linhas.push(['Chegou por', n.origem]);
    return linhas;
  }
  Object.assign(CRM, { mensagensDe, perfilIA });

  /* ---------- Mudanças (cada uma registra evento) ---------- */

  let desfazer = null;
  function guardarDesfazer(n, rotulo) {
    desfazer = { id: n.id, copia: JSON.stringify(n), rotulo };
  }
  CRM.desfazer = function () {
    if (!desfazer) return null;
    const i = CRM.S.negocios.findIndex((x) => x.id === desfazer.id);
    if (i >= 0) CRM.S.negocios[i] = JSON.parse(desfazer.copia);
    const r = desfazer.rotulo;
    desfazer = null;
    CRM.salvar();
    return r;
  };

  function evento(n, texto, extra) {
    n.eventos.push(Object.assign({ em: Date.now(), por: perfil().nome, texto }, extra || {}));
  }
  function auditar(acao, alvo, unidadeId) {
    CRM.S.auditoria.unshift({ em: Date.now(), por: perfil().nome, acao, alvo, unidade: unidadeId });
  }
  CRM.evento = evento;
  CRM.auditar = auditar;

  CRM.mover = function (n, etapa) {
    const f = frente(n.frente);
    if (etapa === n.etapa) return false;
    guardarDesfazer(n, 'mudança de etapa');
    n.etapa = etapa;
    n.etapaDesde = Date.now();
    n.historico.push({ etapa, em: Date.now(), por: perfil().nome });
    const e = f.etapas[etapa];
    n.proximo = { texto: e.proximo, em: Date.now() + e.janelaH * HORA };
    if (n.followup) n.followup.em = Date.now() + e.janelaH * HORA;
    CRM.salvar();
    return true;
  };
  CRM.ganhar = function (n, motivo) {
    const f = frente(n.frente);
    guardarDesfazer(n, 'matrícula');
    n.status = 'ganho';
    n.etapa = etapaGanho(f);
    n.ganhoEm = Date.now();
    n.motivoGanho = motivo || null;
    n.historico.push({ etapa: n.etapa, em: Date.now(), por: perfil().nome });
    n.proximo = null;
    n.followup = null;
    evento(n, `Matrícula registrada${motivo ? ' (' + motivo + ')' : ''}.`);
    CRM.salvar();
  };
  CRM.perder = function (n, motivo, nota) {
    if (!motivo) throw new Error('motivo obrigatório');
    guardarDesfazer(n, 'perda');
    n.status = 'perdido';
    n.perdidoEm = Date.now();
    n.motivoPerda = motivo;
    n.proximo = null;
    n.followup = null;
    evento(n, `Marcado como perdido: ${motivo}.${nota ? ' ' + nota : ''}`);
    CRM.salvar();
  };
  CRM.trocarFrente = function (n, novaFrente) {
    const de = frente(n.frente);
    const para = frente(novaFrente);
    guardarDesfazer(n, 'troca de frente');
    n.frente = novaFrente;
    n.etapa = 0;
    n.etapaDesde = Date.now();
    n.historico = [{ etapa: 0, em: Date.now(), por: perfil().nome }];
    n.proximo = { texto: para.etapas[0].proximo, em: Date.now() + para.etapas[0].janelaH * HORA };
    evento(n, `Passou de ${de.nome} para ${para.nome}. Não conta como perda.`);
    CRM.salvar();
  };
  CRM.transferirUnidade = function (n, destino, motivo) {
    const origem = n.unidade;
    n.unidade = destino;
    n.dono = null;
    n.etapaDesde = Date.now();
    const c = contato(n.contatoId);
    c.unidade = destino;
    evento(n, `Transferido de ${unidade(origem).nome} para ${unidade(destino).nome}: ${motivo}. Aguarda distribuição pela gerência.`);
    auditar(`Transferência para ${unidade(destino).nome} (${motivo})`, `Negócio ${n.id}`, origem);
    CRM.salvar();
  };
  CRM.anotar = function (n, texto) {
    n.notas.push({ texto, por: perfil().nome, em: Date.now() });
    CRM.salvar();
  };
  CRM.enviarMensagens = function (n, textos, info) {
    const msgs = mensagensDe(n);
    const agora = Date.now();
    textos.forEach((t, i) => msgs.push({ em: agora + i, de: 'equipe', por: perfil().nome, texto: t, ia: !!(info && info.ia), editada: !!(info && info.editada) }));
    if (info && info.ia) evento(n, info.editada ? 'Enviou a sugestão da IA com ajustes.' : 'Enviou a sugestão da IA sem ajustes.');
    if (n.followup) n.followup.em = agora + frente(n.frente).etapas[n.etapa].janelaH * HORA;
    CRM.salvar();
  };
  CRM.receberDaFamilia = function (n, texto) {
    mensagensDe(n).push({ em: Date.now(), de: 'familia', texto });
    CRM.salvar();
  };
  // Uso da IA nesta sessão, por unidade: alimenta a tela de qualidade da IA.
  CRM.contarIA = function (u, campo) {
    const s = (CRM.S.iaUso = CRM.S.iaUso || {});
    const x = (s[u] = s[u] || {});
    x[campo] = (x[campo] || 0) + 1;
    CRM.salvar();
  };
  CRM.pedirAprovacao = function (n, assunto) {
    n.aguardandoAprovacao = assunto;
    evento(n, `Pediu aprovação da gerência: ${assunto}.`);
    auditar(`Pedido de aprovação: ${assunto}`, `Negócio ${n.id}`, n.unidade);
    CRM.salvar();
  };
  CRM.decidirAprovacao = function (n, aprovado) {
    const assunto = n.aguardandoAprovacao;
    n.aguardandoAprovacao = false;
    evento(n, `${aprovado ? 'Aprovou' : 'Recusou'}: ${assunto}.`);
    auditar(`${aprovado ? 'Aprovação' : 'Recusa'}: ${assunto}`, `Negócio ${n.id}`, n.unidade);
    CRM.salvar();
  };
  CRM.novoContato = function (dados) {
    const p = perfil();
    const u = unidadeAtiva();
    // Normaliza: tira o 55 do país e assume DDD 61 quando faltar.
    let digitos = dados.telefone.replace(/\D/g, '');
    if (digitos.length >= 12 && digitos.startsWith('55')) digitos = digitos.slice(2);
    if (digitos.length <= 9) digitos = '61' + digitos;
    const telefone = digitos.length === 11
      ? `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
      : digitos.length === 10
        ? `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
        : dados.telefone;
    const mesmoNumero = (c) => c.telefone.replace(/\D/g, '') === digitos;
    const naUnidade = contatosDaUnidade(p, u).find(mesmoNumero);
    if (naUnidade) return { erro: 'duplicado', contato: naUnidade };
    // Verificação feita pelo servidor, sem expor nada à equipe da unidade.
    const emOutra = CRM.S.contatos.find((c) => c.unidade !== u && mesmoNumero(c));
    const id = 'n' + Date.now().toString(36);
    const f = frente(dados.frente);
    CRM.S.contatos.push({
      id: 'ct-' + id, unidade: u, responsavel: dados.nome, generoResp: 'f', telefone, aluno: dados.aluno || '',
      generoAluno: 'm', serie: dados.serie || '', consentimento: 'nao', origem: 'Cadastro manual', criadoEm: Date.now(),
    });
    const n = {
      id, unidade: u, frente: f.id, etapa: 0, status: 'aberto', criadoEm: Date.now(), etapaDesde: Date.now(),
      historico: [{ etapa: 0, em: Date.now(), por: p.nome }], ganhoEm: null, perdidoEm: null, motivoPerda: null, motivoGanho: null,
      dono: p.papel === 'agent' ? p.nome : D.EQUIPE[u][0], origem: 'Cadastro manual', contatoId: 'ct-' + id, chance: 'media',
      objetivo: f.objetivos[0], primeiraRespostaMin: null,
      proximo: { texto: f.etapas[0].proximo, em: Date.now() + f.etapas[0].janelaH * HORA },
      followup: { em: Date.now() + f.etapas[0].janelaH * HORA, pausado: false },
      aguardandoAprovacao: false, perfilIA: null, notas: [], eventos: [],
    };
    n.eventos.push({ em: Date.now(), por: p.nome, texto: 'Cadastrado pela equipe.' });
    CRM.S.negocios.push(n);
    if (emOutra) {
      CRM.S.alertas.unshift({
        id: 'al' + Date.now(), em: Date.now(), tipo: 'duplicidade', unidades: [emOutra.unidade, u],
        telefone: '(61) 9••••-' + digitos.slice(-4), resolvido: false,
      });
    }
    auditar('Cadastro de contato', `Negócio ${n.id}`, u);
    CRM.salvar();
    return { negocio: n };
  };

  /* ---------- Sugestão de resposta (simulada) ----------
   * No DeskcommCRM, o botão "Sugerir resposta" gera um rascunho pelo agente
   * publicado da frente, sem enviar. Aqui as regras abaixo imitam o comportamento
   * desejado para a MAG: mensagens curtas, uma pergunta por vez, nada de promessa
   * de bolsa, desconto ou vaga, e "vou confirmar" quando a base não sabe.
   */
  const PERGUNTA_POR_ETAPA = {
    prepcm: ['Posso te enviar o link de inscrição da Prova de Bolsas?', 'Quer receber as orientações para o dia da prova?', 'Posso reservar um horário para conversarmos sobre o resultado?', 'Conseguiram conversar sobre a proposta de bolsa?'],
    colegio: ['Quer agendar uma visita para conhecer a unidade?', 'Posso confirmar a visita?', 'Posso te enviar a proposta?', 'Conseguiram conversar sobre a proposta?'],
    turbo: ['Posso reservar uma aula experimental para {aluno}?', 'Posso confirmar a aula experimental?', 'Como foi a aula para {aluno}?', 'Conseguiram conversar sobre a proposta?'],
    carreiras: ['Posso agendar o diagnóstico?', 'Posso confirmar o diagnóstico?', 'Quer agendar a aula experimental?', 'Conseguiram conversar sobre a proposta?'],
    selecao: ['Posso agendar uma conversa com a coordenação?', 'Posso te enviar a proposta?', 'Conseguiram conversar sobre a proposta?'],
  };

  CRM.followupTexto = function (n) {
    const c = contato(n.contatoId);
    const pergunta = (PERGUNTA_POR_ETAPA[n.frente][n.etapa] || 'Posso te ajudar com mais alguma informação?').replace('{aluno}', oAluno(c));
    return `Oi, ${primeiroNome(c.responsavel)}! Tudo bem? ${pergunta}`;
  };

  // opcoes.contato e opcoes.mensagens permitem simular uma conversa sem gravar nada (sala de testes da IA).
  CRM.sugerir = function (n, opcoes) {
    const o = opcoes || {};
    const c = o.contato || contato(n.contatoId);
    const f = frente(n.frente);
    const msgs = o.mensagens || mensagensDe(n);
    const ultima = msgs[msgs.length - 1];
    const daFamilia = [...msgs].reverse().find((m) => m.de === 'familia');
    const t = norm(daFamilia ? daFamilia.texto : '');
    const nome = primeiroNome(c.responsavel);
    const a = artigo(c.generoAluno);
    const oA = oAluno(c);
    const doA = c.aluno ? 'd' + oA : (c.generoAluno === 'f' ? 'da sua filha' : 'do seu filho');
    const gerente = D.GERENTE[n.unidade];
    const r = (bolhas, extra) => Object.assign({ bolhas, alerta: null, fonte: null }, extra || {});
    // Agenda: se a frente tem horário para marcar (visita, aula experimental...), a IA oferece vagas reais.
    const ag = CRM.agenda;
    const tipoAg = ag ? ag.tipoParaAgendar(n) : null;
    const T = tipoAg ? ag.TIPOS[tipoAg] : null;

    // Família quieta (ou última mensagem dela já antiga): a sugestão é um follow-up curto.
    if (!ultima || ultima.de !== 'familia' || Date.now() - ultima.em > 24 * HORA) {
      const pergunta = (PERGUNTA_POR_ETAPA[f.id][n.etapa] || 'Posso te ajudar com mais alguma informação?').replace('{aluno}', oAluno(c));
      return r([`Oi, ${nome}! Tudo bem?`, pergunta], { fonte: 'Etapa do funil' });
    }
    if (/falar com (alguem|uma pessoa|o responsavel|a coordenacao)|atendente|reclama|insatisf|cancelar|humano/.test(t)) {
      return r([`Entendi, ${nome}. Vou chamar ${artigo(GENERO_EQUIPE[gerente])} ${primeiroNome(gerente)}, da coordenação, para falar com você agora.`], {
        alerta: { tipo: 'humano', titulo: 'Pedido de atendimento humano', texto: 'A conversa vai para a fila da gerência, com o resumo do caso.' }, fonte: 'Regra de passagem para humano',
      });
    }
    if (/bolsa|desconto|50 ?%|metade|garantid|preco|valor|mensalidade|quanto custa|irmao/.test(t)) {
      if (/bolsa|50 ?%|garantid/.test(t)) {
        return r([`${nome}, ótima pergunta! O percentual da bolsa depende do resultado ${doA} na prova, então ninguém consegue garantir um valor antes.`, 'Posso te mandar o edital com as regras e os cursos participantes?'], {
          alerta: { tipo: 'limite', titulo: 'Pedido de garantia de bolsa', texto: 'A IA não promete bolsa, desconto ou vaga. Se a família insistir numa condição, peça aprovação da gerente.' },
          assunto: 'condição de bolsa', fonte: 'Prova de Bolsas 2027',
        });
      }
      return r([`${nome}, entendo. Condições de valor são definidas pela coordenação da unidade.`, `Posso pedir para ${artigo(GENERO_EQUIPE[gerente])} ${primeiroNome(gerente)} te retornar ainda hoje?`], {
        alerta: { tipo: 'limite', titulo: 'Pedido de desconto', texto: 'A IA não negocia valores. Peça aprovação da gerente antes de oferecer qualquer condição.' },
        assunto: 'pedido de desconto', fonte: 'O que a IA não decide',
      });
    }
    // Respostas que a gerência aprovou para a base (tela IA da unidade) valem a partir da aprovação.
    const daBase = CRM.respostaDaBase ? CRM.respostaDaBase(n.unidade, t) : null;
    if (daBase) return r(daBase.bolhas(nome), { fonte: daBase.tema });
    if (/resultado/.test(t)) {
      return r([`Oi, ${nome}! O resultado sai pela coordenação, e eu te aviso por aqui assim que estiver disponível.`, 'Quer que eu já reserve um horário para conversarmos sobre ele?'], { fonte: 'Prova de Bolsas 2027' });
    }
    if (/edital|inscri/.test(t) && /pode mandar|manda|envia|pode enviar/.test(t)) {
      return r([`Combinado, ${nome}! Te mando o edital e o link de inscrição agora mesmo.`], { fonte: 'Prova de Bolsas 2027' });
    }
    if (/edital|inscri|prova/.test(t)) {
      return r(['A inscrição da Prova de Bolsas custa R$ 50, e as regras estão no edital.', 'Te mando o link por aqui?'], { fonte: 'Prova de Bolsas 2027' });
    }
    if (/transporte|\bvan\b|mais cedo|levar|documento|material|apostila|uniforme|estacionamento|lanche/.test(t)) {
      return r([`Boa pergunta, ${nome}. Vou confirmar com a secretaria e te respondo ainda hoje.`], {
        alerta: { tipo: 'sem-base', titulo: 'A base de conhecimento não responde isso', texto: 'A IA não inventa. Sugere confirmar com a equipe e registra a dúvida para a base.' }, fonte: null,
      });
    }
    if (/obrigad|combinado|perfeito|aguardo|\bok\b|\bcerto\b|otimo/.test(t)) {
      return r([`Eu que agradeço, ${nome}! Qualquer dúvida, é só chamar por aqui.`], { fonte: null });
    }
    if (/sabado|domingo|segunda|terca|quarta|quinta|sexta|pode ser|amanha/.test(t)) {
      if (T) {
        const pedido = ag.lerPedido(t);
        const vaga = ag.vagas(n.unidade, tipoAg, { dia: pedido.dia, periodo: pedido.periodo, qtd: 1 })[0];
        if (vaga) {
          return r([`Combinado, ${nome}! Reservei ${ag.quandoTexto(vaga.inicio)} para ${T.frase(doA)}.`, 'Na véspera, te mando um lembrete por aqui.'], {
            fonte: 'Agenda da unidade', reserva: { tipo: tipoAg, inicio: vaga.inicio, livres: vaga.livres },
          });
        }
        const outras = ag.vagas(n.unidade, tipoAg, { qtd: 2 });
        if (outras.length) return r([`${nome}, nesse dia não temos horário para ${T.frase(doA)}.`, `Tenho ${ag.listaTexto(outras)}. Qual fica melhor?`], { fonte: 'Agenda da unidade' });
      }
      return r([`Combinado, ${nome}! Vou reservar e te mando a confirmação por aqui.`], { fonte: 'Agenda da unidade' });
    }
    if (T && /visita|conhecer|agendar|marcar|aula experimental|diagnostico|coordenacao/.test(t)) {
      const opcoesVaga = ag.vagas(n.unidade, tipoAg, { qtd: 2 });
      if (opcoesVaga.length) return r([T.convite(doA), `Tenho ${ag.listaTexto(opcoesVaga)}. Qual fica melhor?`], { fonte: 'Agenda da unidade' });
    }
    if (/horario|turno|manha|tarde|noite|que horas/.test(t)) {
      return r(['Temos turmas de manhã e de tarde, conforme a série.', `Qual turno fica melhor para ${oA}?`], { fonte: 'Turnos' });
    }
    if (/visita|conhecer|endereco|onde fica/.test(t)) {
      return r(['Vai ser um prazer receber vocês! Tenho quinta às 15h ou sábado às 10h.', 'Qual fica melhor?'], { fonte: 'Visitas à unidade' });
    }
    return r([`Obrigada pela mensagem, ${nome}. Vou confirmar essa informação com a equipe e te respondo em seguida.`], {
      alerta: { tipo: 'sem-base', titulo: 'A base de conhecimento não responde isso', texto: 'A IA não inventa. Sugere confirmar com a equipe.' }, fonte: null,
    });
  };

  CRM.proximaDaFamilia = function (n) {
    const fila = CRM.S.roteiroFamilia[n.id];
    if (fila && fila.length) return fila.shift();
    const genericas = ['Obrigada pelo retorno!', 'Pode ser no sábado?', 'Qual é o horário das aulas?'];
    const enviadas = mensagensDe(n).filter((m) => m.de === 'familia').length;
    return genericas[enviadas % genericas.length];
  };
})();
