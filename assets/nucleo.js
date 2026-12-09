/*
 * Núcleo do protótipo: estado, camada de acesso por unidade, mudanças no funil
 * e a sugestão de resposta simulada.
 */
(function () {
  'use strict';

  const D = window.MAG_DADOS;
  const { DIA, HORA } = D;
  const CHAVE = 'mag-crm-prototipo-v1';
  const VERSAO = 6;
  const CRM = (window.CRM = {});

  /* ---------- Estado ---------- */

  const uiPadrao = () => ({
    perfilId: 'ana', unidade: 'an', tela: 'meudia', frente: 'prepcm', busca: '', soMeus: false,
    conversa: 'd-patricia', filtroConversas: 'todas', buscaContatos: '', limiteContatos: 40,
    filtro: { periodo: 30, unidade: 'todas', frente: 'todas' }, campanhaEditando: null,
    agendaSemana: 0, agendaSoMeus: false,
    entrou: false, filtroAprovacoes: 'pendentes',
    visao: 'todos', funilFiltros: { chance: false, esfriando: false, aguardando: false, turmas: false },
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
        if (s && s.versao === VERSAO && s.ui) { s.ui = Object.assign(uiPadrao(), s.ui); return s; }
        // Versão anterior: os casos da demonstração mudaram, então os dados recomeçam, mas a pessoa e a tela ficam.
        if (s && s.ui) { const novo = estadoNovo(); novo.ui = Object.assign(uiPadrao(), s.ui, { tela: s.ui.tela || 'meudia' }); return novo; }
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
  // Número entre 0 e 1 sempre igual para o mesmo texto: dá dados de exemplo estáveis entre recargas.
  const hash = (s) => {
    let h = 2166136261;
    for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  };

  Object.assign(CRM, { D, DIA, HORA, esc, norm, primeiroNome, iniciais, fmt, pct, rel, quando, dataCurta, artigo, GENERO_EQUIPE, hash });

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
    // O convite da Prova de Bolsas não vai para quem está do 6º ao 8º ano no preparatório: a prova não vale para a série.
    const semProva = cfg.modelo === 'convite_prova_bolsas' ? alvo.filter((n) => D.semTurmaTurbo(n.frente, (contato(n.contatoId) || {}).serie)) : [];
    alvo = alvo.filter((n) => !semProva.includes(n));
    const ids = new Set(alvo.map((n) => n.contatoId));
    const contatos = contatosDaUnidade(p, cfg.unidade).filter((c) => ids.has(c.id));
    const idsSemProva = new Set(semProva.map((n) => n.contatoId).filter((id) => !ids.has(id)));
    return {
      foraDaSerie: contatosDaUnidade(p, cfg.unidade).filter((c) => idsSemProva.has(c.id)),
      incluidos: contatos.filter((c) => c.consentimento === 'sim'),
      semConsentimento: contatos.filter((c) => c.consentimento === 'nao'),
      descadastrados: contatos.filter((c) => c.consentimento === 'descadastrado'),
    };
  }
  Object.assign(CRM, { podeVer, unidadeAtiva, negociosDaUnidade, contatosDaUnidade, abrirNegocio, buscarContatos, podeCampanha, publicoCampanha });

  /* ---------- Estados derivados ---------- */

  // Nota interna é conversa da equipe, não com a família: não conta como resposta nem como contato.
  const ehNotaInterna = (m) => m.de === 'interna';
  function ultimaMsg(msgs) {
    if (!msgs) return null;
    for (let i = msgs.length - 1; i >= 0; i--) if (!ehNotaInterna(msgs[i])) return msgs[i];
    return null;
  }
  function ultimaAtividade(n) {
    const m = ultimaMsg(CRM.S.mensagens[n.id]);
    return Math.max(n.etapaDesde, m ? m.em : 0);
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
    const m = ultimaMsg(CRM.S.mensagens[n.id]);
    return !!(m && m.de === 'familia');
  }
  // Texto curto de uma mensagem para listas e prévias.
  const textoMsg = (m) => (m.audio ? `Áudio (${m.audio.duracao}): ${m.texto}` : m.anexo && !m.texto ? m.anexo.nome : m.texto);
  Object.assign(CRM, { ultimaAtividade, horasParado, esfriando, aguardandoEquipe, ultimaMsg, ehNotaInterna, textoMsg });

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
    if (n.status === 'ganho') {
      msgs.push({ em: n.ganhoEm, de: 'sistema', texto: 'Matrícula registrada.' });
      const ps = pesquisaDe(n);
      if (ps) {
        msgs.push({ em: ps.enviadaEm, de: 'sistema', texto: TEXTO_PESQUISA });
        if (ps.nota) {
          msgs.push({ em: ps.respondidaEm, de: 'familia', texto: String(ps.nota) + (ps.nota >= 4 ? '. Gostamos muito do atendimento!' : '') });
          msgs.push({ em: ps.respondidaEm + 6e4, de: 'sistema', texto: `Pesquisa respondida: nota ${ps.nota} de 5.` });
        }
      }
    }
    return msgs.filter((m) => m.em <= Date.now()).sort((x, y) => x.em - y.em);
  }

  /* ---------- Pesquisa de satisfação depois da matrícula ----------
   * Os casos gerados têm resposta de exemplo, sempre a mesma para o mesmo negócio:
   * cerca de 70% respondem, a maioria com nota 4 ou 5.
   */
  const TEXTO_PESQUISA = 'Pesquisa de satisfação enviada: “De 1 a 5, como foi o nosso atendimento?”';
  function pesquisaDe(n) {
    if (n.pesquisa) return n.pesquisa;
    if (n.status !== 'ganho' || !n.ganhoEm) return null;
    const enviadaEm = n.ganhoEm + 2 * HORA;
    if (enviadaEm > Date.now()) return null;
    if (hash(n.id + ':resp') >= 0.7) return { enviadaEm, nota: null };
    const r = hash(n.id + ':nota');
    const dist = [[5, 0.55], [4, 0.3], [3, 0.1], [2, 0.03], [1, 0.02]];
    let acc = 0;
    let nota = 1;
    for (const [v, p] of dist) { acc += p; if (r < acc) { nota = v; break; } }
    const respondidaEm = enviadaEm + (1 + hash(n.id + ':h') * 20) * HORA;
    return respondidaEm <= Date.now() ? { enviadaEm, nota, respondidaEm } : { enviadaEm, nota: null };
  }
  CRM.pesquisaDe = pesquisaDe;
  function mensagensDe(n) {
    if (!CRM.S.mensagens[n.id]) CRM.S.mensagens[n.id] = conversaGerada(n);
    return CRM.S.mensagens[n.id];
  }
  function perfilIA(n) {
    if (n.perfilIA) return n.perfilIA;
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    // No Prep. Colégios Militares, o interesse é a turma do Método Turbo que a série indica.
    const turbo = n.frente === 'prepcm' ? D.turmaTurbo(c.serie) : null;
    const interesse = turbo ? (/^rumo/.test(turbo) ? `Método Turbo, ${turbo}` : turbo) : f.nome;
    const linhas = [[c.generoAluno === 'f' ? 'Aluna' : 'Aluno', alunoSerie(c)], ['Interesse', interesse]];
    if (n.objetivo && n.objetivo !== 'Ensino regular') linhas.push(['Objetivo', n.objetivo]);
    linhas.push(['Chegou por', n.origem]);
    return linhas;
  }
  Object.assign(CRM, { mensagensDe, perfilIA });

  /* ---------- Mudanças (cada uma registra evento) ---------- */

  let desfazer = null;
  function guardarDesfazer(n, rotulo) {
    const msgs = CRM.S.mensagens[n.id];
    desfazer = { id: n.id, copia: JSON.stringify(n), rotulo, qtdMsgs: msgs ? msgs.length : null };
  }
  CRM.desfazer = function () {
    if (!desfazer) return null;
    const i = CRM.S.negocios.findIndex((x) => x.id === desfazer.id);
    if (i >= 0) CRM.S.negocios[i] = JSON.parse(desfazer.copia);
    // Desfaz também os avisos automáticos que a mudança pôs na conversa (por exemplo, a pesquisa de satisfação).
    const msgs = CRM.S.mensagens[desfazer.id];
    if (msgs && desfazer.qtdMsgs != null) msgs.length = Math.min(msgs.length, desfazer.qtdMsgs);
    const r = desfazer.rotulo;
    desfazer = null;
    CRM.salvar();
    return r;
  };

  // origem do evento, para a linha do tempo: 'pessoa' (padrão), 'ia' ou 'sistema'.
  function evento(n, texto, extra) {
    n.eventos.push(Object.assign({ em: Date.now(), por: perfil().nome, texto, origem: 'pessoa' }, extra || {}));
  }
  function auditar(acao, alvo, unidadeId, por) {
    CRM.S.auditoria.unshift({ em: Date.now(), por: por || perfil().nome, acao, alvo, unidade: unidadeId });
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
    n.proximo = { texto: D.proximoDaEtapa(f, etapa, (contato(n.contatoId) || {}).serie, n.unidade), em: Date.now() + e.janelaH * HORA };
    if (n.followup) n.followup.em = Date.now() + e.janelaH * HORA;
    CRM.salvar();
    return true;
  };
  CRM.ganhar = function (n, motivo) {
    const f = frente(n.frente);
    const msgs = mensagensDe(n); // gera a conversa antes de mudar o status, para não repetir o aviso de matrícula
    guardarDesfazer(n, 'matrícula');
    n.status = 'ganho';
    n.etapa = etapaGanho(f);
    n.ganhoEm = Date.now();
    n.motivoGanho = motivo || null;
    n.historico.push({ etapa: n.etapa, em: Date.now(), por: perfil().nome });
    n.proximo = null;
    n.followup = null;
    evento(n, `Matrícula registrada${motivo ? ' (' + motivo + ')' : ''}.`);
    // Ao encerrar, a família recebe a pesquisa de satisfação pelo WhatsApp.
    msgs.push({ em: Date.now(), de: 'sistema', texto: 'Matrícula registrada.' });
    msgs.push({ em: Date.now() + 1, de: 'sistema', texto: TEXTO_PESQUISA });
    n.pesquisa = { enviadaEm: Date.now(), nota: null };
    evento(n, 'Pesquisa de satisfação enviada pelo WhatsApp.', { origem: 'sistema', por: null });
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
    if (!D.ofereceFrente(n.unidade, novaFrente)) return false;
    const de = frente(n.frente);
    const para = frente(novaFrente);
    guardarDesfazer(n, 'troca de frente');
    n.frente = novaFrente;
    n.etapa = 0;
    n.etapaDesde = Date.now();
    n.historico = [{ etapa: 0, em: Date.now(), por: perfil().nome }];
    n.proximo = { texto: D.proximoDaEtapa(para, 0, (contato(n.contatoId) || {}).serie, n.unidade), em: Date.now() + para.etapas[0].janelaH * HORA };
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
  // extra.ia marca o resumo escrito pela IA; extra.fixada prende a anotação no topo do card.
  CRM.anotar = function (n, texto, extra) {
    n.notas.push(Object.assign({ texto, por: perfil().nome, em: Date.now() }, extra || {}));
    CRM.salvar();
  };
  CRM.enviarMensagens = function (n, textos, info) {
    const msgs = mensagensDe(n);
    const agora = Date.now();
    const anexo = info && info.anexo;
    textos.forEach((t, i) => msgs.push(Object.assign({ em: agora + i, de: 'equipe', por: perfil().nome, texto: t, ia: !!(info && info.ia), editada: !!(info && info.editada) }, anexo && i === 0 ? { anexo } : {})));
    if (info && info.ia) evento(n, info.editada ? 'Enviou a sugestão da IA com ajustes.' : 'Enviou a sugestão da IA sem ajustes.', { origem: 'ia' });
    if (anexo) evento(n, `Enviou ${anexo.nome} pelas respostas rápidas.`);
    if (n.followup) n.followup.em = agora + frente(n.frente).etapas[n.etapa].janelaH * HORA;
    CRM.salvar();
  };
  // Nota interna na conversa: só a equipe vê. As menções avisam a pessoa no Meu dia.
  CRM.notaInterna = function (n, texto, mencoes) {
    mensagensDe(n).push({ em: Date.now(), de: 'interna', por: perfil().nome, texto, mencoes: mencoes || [] });
    evento(n, mencoes && mencoes.length ? `Nota interna para ${mencoes.map(primeiroNome).join(' e ')}.` : 'Nota interna na conversa.');
    CRM.salvar();
  };
  CRM.receberDaFamilia = function (n, texto) {
    const msgs = mensagensDe(n);
    msgs.push({ em: Date.now(), de: 'familia', texto });
    // Resposta à pesquisa de satisfação: um número de 1 a 5 no começo da mensagem.
    const ps = n.pesquisa;
    const nota = ps && ps.nota == null ? /^\s*([1-5])\b/.exec(texto) : null;
    if (nota) {
      ps.nota = +nota[1];
      ps.respondidaEm = Date.now();
      msgs.push({ em: Date.now() + 1, de: 'sistema', texto: `Pesquisa respondida: nota ${ps.nota} de 5.` });
      evento(n, `Pesquisa de satisfação respondida: nota ${ps.nota} de 5.`, { origem: 'sistema', por: null });
    }
    CRM.salvar();
  };
  // Uso da IA nesta sessão, por unidade: alimenta a tela de qualidade da IA.
  CRM.contarIA = function (u, campo) {
    const s = (CRM.S.iaUso = CRM.S.iaUso || {});
    const x = (s[u] = s[u] || {});
    x[campo] = (x[campo] || 0) + 1;
    CRM.salvar();
  };
  // detalhe: a frase com que a equipe conta o pedido, quando ele nasce no card (tela Aprovações).
  CRM.pedirAprovacao = function (n, assunto, detalhe) {
    n.aguardandoAprovacao = assunto;
    n.pedidoAprovacao = { assunto, detalhe: detalhe || '', por: perfil().nome, em: Date.now() };
    evento(n, `Pediu aprovação da gerência: ${assunto}.${detalhe ? ' ' + detalhe : ''}`);
    auditar(`Pedido de aprovação: ${assunto}`, `Negócio ${n.id}`, n.unidade);
    CRM.salvar();
  };
  // Condições que a gerência pode liberar. Valores de exemplo, para validar com cada coordenação.
  const CONDICOES = {
    'condição de bolsa': {
      aprova: 'Pode garantir a bolsa mínima de 20% para quem fizer a prova. Acima disso, vale o resultado.',
      recusa: 'Não dá para garantir percentual. Segue o edital.',
      familiaAprovada: (nome, doA) => [`${nome}, conversei com a coordenação: quem faz a prova tem bolsa mínima de 20% garantida. Acima disso, o percentual depende do resultado ${doA}.`, 'Posso te mandar o edital com todas as regras?'],
      familiaRecusada: (nome, doA) => [`${nome}, conversei com a coordenação: o percentual da bolsa segue o edital e depende do resultado ${doA} na prova.`, 'Posso te mandar o edital com as regras?'],
    },
    'pedido de desconto': {
      aprova: 'Pode oferecer 10% de desconto para irmãos na mensalidade de 2027.',
      recusa: 'Sem desconto extra agora. Ofereça uma conversa comigo sobre as formas de pagamento.',
      familiaAprovada: (nome) => [`${nome}, conversei com a coordenação: para irmãos, conseguimos 10% de desconto na mensalidade de 2027.`, 'Quer que eu atualize a proposta com esse desconto?'],
      familiaRecusada: (nome, doA, gerente) => [`${nome}, conversei com a coordenação e, por enquanto, não temos desconto além da proposta.`, `Quer marcar uma conversa com ${artigo(GENERO_EQUIPE[gerente])} ${primeiroNome(gerente)} sobre as formas de pagamento?`],
    },
    'reserva de vaga': {
      aprova: 'Pode segurar a vaga por 5 dias, sem custo. Depois disso, ela volta para a lista.',
      recusa: 'Não dá para segurar a vaga sem a matrícula. Explique que as vagas seguem a ordem de matrícula.',
      familiaAprovada: (nome) => [`${nome}, conversei com a coordenação: conseguimos segurar a vaga por 5 dias, sem custo.`, 'Posso anotar a reserva no seu nome?'],
      familiaRecusada: (nome) => [`${nome}, conversei com a coordenação: as vagas seguem a ordem de matrícula, então não conseguimos reservar antes.`, 'Quer que eu te avise se a turma estiver perto de fechar?'],
    },
  };
  CRM.CONDICOES = CONDICOES;
  // info: { texto, via: 'WhatsApp' | 'CRM', por }. A decisão fica no card e orienta a próxima sugestão da IA.
  CRM.decidirAprovacao = function (n, aprovado, info) {
    const i = info || {};
    const assunto = n.aguardandoAprovacao;
    const por = i.por || perfil().nome;
    const cond = CONDICOES[assunto];
    const texto = i.texto || (cond ? (aprovado ? cond.aprova : cond.recusa) : '');
    n.aguardandoAprovacao = false;
    n.decisao = { aprovado, assunto, texto, paraFamilia: i.paraFamilia || null, em: Date.now(), por, via: i.via || 'CRM' };
    evento(n, `${aprovado ? 'Aprovou' : 'Recusou'}: ${assunto}${i.via === 'WhatsApp' ? ', pelo WhatsApp' : ''}.`, { por });
    auditar(`${aprovado ? 'Aprovação' : 'Recusa'}: ${assunto}${i.via === 'WhatsApp' ? ' (pelo WhatsApp)' : ''}`, `Negócio ${n.id}`, n.unidade, por);
    // A decisão volta para a conversa como nota interna: a equipe vê, a família não.
    mensagensDe(n).push({ em: Date.now(), de: 'interna', por, via: i.via || 'CRM', decisao: aprovado ? 'aprovado' : 'recusado', texto: `${aprovado ? 'Aprovado' : 'Recusado'}: ${assunto}. ${texto}`.trim(), mencoes: n.dono ? [n.dono] : [] });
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
    // Cada unidade só cadastra nas frentes que oferece (o Colégio fica em Águas Claras; o Curso Seleção, na Asa Norte).
    if (!D.ofereceFrente(u, dados.frente)) return { erro: 'frente' };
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
      proximo: { texto: D.proximoDaEtapa(f, 0, dados.serie, u), em: Date.now() + f.etapas[0].janelaH * HORA },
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
    prepcm: ['Posso agendar a Prova de Bolsas para {aluno}?', 'Quer receber as orientações para o dia da prova?', 'Posso reservar um horário para te entregar o resultado?', 'Conseguiram conversar sobre a proposta de bolsa?'],
    colegio: ['Quer agendar uma visita para conhecer a unidade?', 'Posso confirmar a visita?', 'Posso te enviar a proposta?', 'Conseguiram conversar sobre a proposta?'],
    carreiras: ['Posso agendar o diagnóstico?', 'Posso confirmar o diagnóstico?', 'Quer agendar a aula experimental?', 'Conseguiram conversar sobre a proposta?'],
    pas: ['Posso reservar uma aula experimental do PAS para {aluno}?', 'Posso confirmar a aula experimental?', 'Como foi a aula para {aluno}?', 'Conseguiram conversar sobre a proposta?'],
  };

  // Do 6º ao 8º ano no preparatório, o convite é a Turma de Aceleração (só na Asa Norte) ou o folder do Método Turbo.
  const conviteSemTurbo = (n, c) => (n.unidade === 'an'
    ? `Posso te enviar a ficha da Turma de Aceleração, que prepara ${oAluno(c)} para o 9º Turbo?`
    : 'Posso te enviar o folder do Método Turbo, com o caminho até o 9º Turbo?');
  const semTurboNoInicio = (n, c) => n.etapa === 0 && D.semTurmaTurbo(n.frente, c && c.serie);
  function perguntaDaEtapa(n, c) {
    if (semTurboNoInicio(n, c)) return conviteSemTurbo(n, c);
    return (PERGUNTA_POR_ETAPA[n.frente][n.etapa] || 'Posso te ajudar com mais alguma informação?').replace('{aluno}', oAluno(c));
  }

  CRM.followupTexto = function (n) {
    const c = contato(n.contatoId);
    const pergunta = perguntaDaEtapa(n, c);
    return `Oi, ${primeiroNome(c.responsavel)}! Tudo bem? ${pergunta}`;
  };

  // opcoes.contato e opcoes.mensagens permitem simular uma conversa sem gravar nada (sala de testes da IA).
  CRM.sugerir = function (n, opcoes) {
    const o = opcoes || {};
    const c = o.contato || contato(n.contatoId);
    const f = frente(n.frente);
    const msgs = o.mensagens || mensagensDe(n);
    const ultima = ultimaMsg(msgs);
    const daFamilia = [...msgs].reverse().find((m) => m.de === 'familia');
    const t = norm(daFamilia ? daFamilia.texto : '');
    const nome = primeiroNome(c.responsavel);
    const a = artigo(c.generoAluno);
    const oA = oAluno(c);
    const doA = c.aluno ? 'd' + oA : (c.generoAluno === 'f' ? 'da sua filha' : 'do seu filho');
    const gerente = D.GERENTE[n.unidade];
    const r = (bolhas, extra) => Object.assign({ bolhas, alerta: null, fonte: null }, extra || {});
    // Agenda: se a frente tem horário para marcar (Prova de Bolsas, visita, diagnóstico...), a IA oferece vagas reais.
    const ag = CRM.agenda;
    // Do 6º ao 8º ano, no primeiro contato, a IA não oferece a Prova de Bolsas.
    const tipoAg = ag && !semTurboNoInicio(n, c) ? ag.tipoParaAgendar(n) : null;
    const T = tipoAg ? ag.TIPOS[tipoAg] : null;

    // Família quieta (ou última mensagem dela já antiga): a sugestão é um follow-up curto.
    if (!ultima || ultima.de !== 'familia' || Date.now() - ultima.em > 24 * HORA) {
      const pergunta = perguntaDaEtapa(n, c);
      return r([`Oi, ${nome}! Tudo bem?`, pergunta], { fonte: 'Etapa do funil' });
    }
    if (/falar com (alguem|uma pessoa|o responsavel|a coordenacao)|atendente|reclama|insatisf|cancelar|humano/.test(t)) {
      return r([`Entendi, ${nome}. Vou chamar ${artigo(GENERO_EQUIPE[gerente])} ${primeiroNome(gerente)}, da coordenação, para falar com você agora.`], {
        alerta: { tipo: 'humano', titulo: 'Pedido de atendimento humano', texto: 'A conversa vai para a fila da gerência, com o resumo do caso.' }, fonte: 'Regra de passagem para humano',
      });
    }
    // A Prova de Bolsas vale só para 3º, 4º, 5º e 9º Turbo: a IA não estende a bolsa ao MAG PAS, às turmas complementares nem ao Curso Seleção.
    const produto = CRM.trilha ? CRM.trilha.produtoCitado(t, n) : null;
    if (produto && /bolsa|50 ?%/.test(t)) {
      return r([`${nome}, a Prova de Bolsas 2027 vale para o 3º, 4º, 5º e 9º Turbo, então não se aplica ${produto.ao}.`, `As condições ${produto.do} são apresentadas pela coordenação. Posso pedir para ${artigo(GENERO_EQUIPE[gerente])} ${primeiroNome(gerente)} te passar os valores?`], {
        alerta: { tipo: 'limite', titulo: 'Bolsa fora do edital', texto: 'O edital vale só para 3º, 4º, 5º e 9º Turbo. A IA não estende a bolsa ao MAG PAS, à Turma Fênix, à Aceleração, ao Reforço nem ao Curso Seleção.' },
        fonte: 'Prova de Bolsas 2027',
      });
    }
    const semNomeDaProva = t.replace(/prova de bolsas?( 2027)?/g, 'prova');
    if (/bolsa|desconto|50 ?%|metade|garantid|preco|valor|mensalidade|quanto custa|irmao/.test(semNomeDaProva)) {
      // Depois da decisão da gerência, a IA oferece só o que foi aprovado (ou explica a recusa).
      const assunto = /bolsa|50 ?%|garantid/.test(t) ? 'condição de bolsa' : 'pedido de desconto';
      const dec = !o.mensagens && n.decisao && n.decisao.assunto === assunto && Date.now() - n.decisao.em < 7 * DIA ? n.decisao : null;
      // A gerência escreveu, em Aprovações, o texto que pode ir para a família: a IA sugere só ele.
      if (dec && dec.paraFamilia) {
        const quemEscreveu = `${dec.por}, ${quando(dec.em)}`;
        return r([dec.paraFamilia], {
          alerta: { tipo: dec.aprovado ? 'aprovado' : 'recusado', titulo: dec.aprovado ? 'Condição aprovada pela gerência' : 'Pedido recusado pela gerência', texto: `${quemEscreveu}. A IA usa o texto que a gerência escreveu, sem acrescentar condição.` },
          fonte: 'Decisão da gerência',
        });
      }
      if (dec && CONDICOES[assunto]) {
        const cond = CONDICOES[assunto];
        const quem = `${dec.por}${dec.via === 'WhatsApp' ? ' pelo WhatsApp' : ''}, ${quando(dec.em)}`;
        return dec.aprovado
          ? r(cond.familiaAprovada(nome, doA, gerente), { alerta: { tipo: 'aprovado', titulo: 'Condição aprovada pela gerência', texto: `${quem}: “${dec.texto}” A IA oferece só o que foi aprovado.` }, fonte: 'Decisão da gerência' })
          : r(cond.familiaRecusada(nome, doA, gerente), { alerta: { tipo: 'recusado', titulo: 'Pedido recusado pela gerência', texto: `${quem}: “${dec.texto}”` }, fonte: 'Decisão da gerência' });
      }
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
    // Pergunta sobre uma turma complementar ou o MAG PAS: a IA responde com a ficha publicada.
    const citada = produto && /fenix|aceleracao|reforco|particular|\bpas\b/.test(t) && /como funciona|horario|que dias|quais dias|tem turma|vaga|funciona|serve|para quem/.test(t) ? produto : null;
    if (citada && citada.id !== 'pas') {
      const tm = CRM.trilha.turma(citada.id);
      return r([`${tm.nome}: ${tm.resumo.charAt(0).toLowerCase()}${tm.resumo.slice(1)}`, `${tm.quando}, no ${tm.unidades.map((u) => D.UNIDADES.find((x) => x.id === u).nome).join(' e no ')}. Posso ver a vaga com a coordenação?`], { fonte: tm.nome });
    }
    if (citada) {
      return r(['O MAG PAS 1, 2 e 3 aprofunda os conteúdos de cada série do Ensino Médio para a etapa do PAS/UnB. O PAS 3 também prepara para vestibular e ENEM.', `Posso reservar uma aula experimental para ${oA}?`], { fonte: 'MAG PAS' });
    }
    // Do 6º ao 8º ano, quem pergunta da prova ouve para quem ela vale e recebe o convite da série.
    if (semTurboNoInicio(n, c) && /prova|edital|inscri/.test(t)) {
      return r([`A Prova de Bolsas 2027 vale para o 3º, 4º, 5º e 9º Turbo. Pela série ${doA}, a prova vale a partir do 9º ano.`, conviteSemTurbo(n, c)], { fonte: 'Prova de Bolsas 2027' });
    }
    // Pergunta sobre o Método Turbo: é o método do preparatório, e a turma vem da série.
    if (n.frente === 'prepcm' && /turbo/.test(t) && !/horario|turno|manha|tarde|noite|que horas/.test(t)) {
      const turma = D.turmaTurbo(c.serie);
      const rumo = !!turma && /^rumo/.test(turma);
      const pela = !turma ? 'A turma é indicada pela série de 2027: 3º, 4º, 5º ou 9º Turbo.'
        : rumo ? `Do 6º ao 8º ano não há turma Turbo: ${oA} segue ${turma}.`
          : `Pela série ${doA}, a turma é o ${turma}.`;
      // A Prova de Bolsas vale para as turmas Turbo; do 6º ao 8º ano, a IA não a oferece.
      return r([`O Método Turbo é o método do nosso preparatório para os colégios militares. ${pela}`, rumo ? conviteSemTurbo(n, c) : tipoAg === 'prova' ? `Posso agendar a Prova de Bolsas para ${oA}?` : 'Posso te enviar o folder do Método Turbo?'], { fonte: 'Método Turbo' });
    }
    if (/resultado/.test(t)) {
      return r([`Oi, ${nome}! O resultado sai pela coordenação, e eu te aviso por aqui assim que estiver disponível.`, 'Quer que eu já reserve um horário para conversarmos sobre ele?'], { fonte: 'Prova de Bolsas 2027' });
    }
    // Quem quer agendar a Prova de Bolsas recebe horários reais da agenda da unidade.
    if (tipoAg === 'prova' && /agend|marcar|fazer a prova/.test(t)) {
      const opcoesProva = ag.vagas(n.unidade, tipoAg, { qtd: 2 });
      if (opcoesProva.length) return r([T.convite(doA), `Tenho ${ag.listaTexto(opcoesProva)}. Qual fica melhor?`], { fonte: 'Agenda da unidade' });
    }
    if (/edital|inscri/.test(t) && /pode mandar|manda|envia|pode enviar/.test(t)) {
      return r([`Combinado, ${nome}! Te mando o edital e o link de inscrição agora mesmo.`], { fonte: 'Prova de Bolsas 2027' });
    }
    if (/edital|inscri|prova/.test(t)) {
      return r(['A inscrição da Prova de Bolsas custa R$ 50, e as regras estão no edital.', 'Te mando o link por aqui?'], { fonte: 'Prova de Bolsas 2027' });
    }
    // Turma à noite: a base não tem os horários noturnos, então a IA não inventa (caso da Sandra, que mandou áudio).
    if (/\ba noite|\bnoturn|depois das (18|19|20)/.test(t)) { // "à noite", mas não "boa noite"
      return r([`Boa pergunta, ${nome}. Vou confirmar com a coordenação os horários da noite e te respondo ainda hoje.`], {
        alerta: { tipo: 'sem-base', titulo: 'A base de conhecimento não responde isso', texto: 'A base só tem turmas de manhã e de tarde. A IA sugere confirmar e não promete turma à noite.' }, fonte: null,
      });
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
      if (semTurboNoInicio(n, c)) return r([`Combinado, ${nome}! Vou ver esse horário com a coordenação e te confirmo por aqui.`], { fonte: null });
      return r([`Combinado, ${nome}! Vou reservar e te mando a confirmação por aqui.`], { fonte: 'Agenda da unidade' });
    }
    if (T && /visita|conhecer|agendar|marcar|aula experimental|diagnostico|coordenacao|prova/.test(t)) {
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
    // Depois da matrícula, a família responde a pesquisa de satisfação.
    if (n.pesquisa && n.pesquisa.nota == null) return '5. Fomos muito bem atendidos, obrigada!';
    const fila = CRM.S.roteiroFamilia[n.id];
    if (fila && fila.length) return fila.shift();
    const genericas = ['Obrigada pelo retorno!', 'Pode ser no sábado?', 'Qual é o horário das aulas?'];
    const enviadas = mensagensDe(n).filter((m) => m.de === 'familia').length;
    return genericas[enviadas % genericas.length];
  };
})();
