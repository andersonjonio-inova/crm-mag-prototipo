/*
 * Segunda onda: complementos rápidos que deixam o atendimento mais claro.
 * Resumo da conversa, origem dos dados da IA, aprovação pelo WhatsApp da gerente,
 * visões do funil, documentos da matrícula, satisfação, notas internas com menção,
 * áudio transcrito, linha do tempo com selos, nota fixada e respostas rápidas com arquivo.
 * As telas (telas.js) chamam CRM.comp; as ações entram em CRM.extras.
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const { D, DIA, esc, norm, frente, unidade, perfil, contato, primeiroNome, hash, unidadeAtiva } = CRM;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const ic = (nome, tam) => (CRM.icone ? CRM.icone(nome, tam) : '');
  const podeEditar = (p) => p.papel !== 'viewer';
  const ehGestao = (p) => p.papel === 'manager' || p.papel === 'admin';
  const juntar = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}` : xs.join(''));
  const brl = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const minusc = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
  const trecho = (s, max) => (s.length > max ? s.slice(0, max - 1).trim() + '…' : s);
  const ROTULO_CHANCE = { alta: 'Chance alta', media: 'Chance média', baixa: 'Chance baixa' };
  // "07/12, 14h" ou "07/12, 14h32", como no requisito: "lido na mensagem de 12/11, 14h".
  function diaHora(ms) {
    const d = new Date(ms);
    const m = d.getMinutes();
    return `${CRM.dataCurta(ms)}, ${d.getHours()}h${m ? String(m).padStart(2, '0') : ''}`;
  }
  const horaMinuto = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  /* =================== 8. De onde veio cada dado do perfil =================== */

  const PARADAS = new Set(['para', 'como', 'mais', 'entrada', 'esta', 'pela', 'pelo', 'sobre', 'quer', 'muito', 'colegio']);
  // Palavras que identificam o valor: nomes, séries, números e siglas (CMB, AFA).
  function chaves(v) {
    return String(v).split(/[^\p{L}\p{N}ºª%]+/u)
      .filter((w) => w && (/\d/.test(w) || w.length >= 4 || (w.length >= 3 && w === w.toUpperCase() && /\p{Lu}/u.test(w))))
      .map(norm).filter((w) => !PARADAS.has(w));
  }
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const contem = (texto, chave) => new RegExp('(^|[^a-z0-9])' + escRe(chave) + '($|[^a-z0-9])').test(texto);

  const CAMPOS_AGENDA = ['Visita', 'Diagnóstico', 'Aula experimental', 'Prova de Bolsas'];
  function fonteDoCampo(n, k, v, daFamilia) {
    const ks = chaves(v);
    if (ks.length && !['Chegou por', 'Origem', 'Situação'].includes(k)) {
      const precisa = Math.max(1, Math.ceil(ks.length * 0.6));
      let melhor = null;
      for (const m of daFamilia) {
        const t = norm(m.texto);
        const achou = ks.filter((x) => contem(t, x));
        if (achou.length >= precisa && (!melhor || achou.length > melhor.achou.length)) melhor = { m, achou };
      }
      if (melhor) {
        const m = melhor.m;
        return {
          tipo: 'ia',
          texto: m.audio ? `ouvido no áudio de ${diaHora(m.em)}, pela transcrição` : `lido na mensagem de ${diaHora(m.em)}`,
          trecho: trecho(m.texto, 90),
        };
      }
    }
    if (k === 'Chegou por' || k === 'Origem') return { tipo: 'ia', texto: 'registrado na entrada do contato' };
    if (k === 'Situação') return { tipo: 'ia', texto: 'calculado pelo CRM a partir do histórico' };
    if (CAMPOS_AGENDA.includes(k)) return { tipo: 'ia', texto: 'da agenda da unidade' };
    if (n.origem === 'Formulário Prova de Bolsas') return { tipo: 'ia', texto: 'do formulário de inscrição' };
    if (k === 'Interesse') return { tipo: 'ia', texto: 'da frente do funil' };
    if (['Aluno', 'Aluna', 'Candidato'].includes(k)) return { tipo: 'ia', texto: 'do cadastro do contato' };
    return { tipo: 'ia', texto: 'resumido da conversa' };
  }
  // Campo corrigido por uma pessoa vence a IA para sempre: a IA não troca o que alguém digitou.
  function perfilComFontes(n) {
    const daFamilia = CRM.mensagensDe(n).filter((m) => m.de === 'familia');
    const ed = n.perfilEditado || {};
    return CRM.perfilIA(n).map(([k, v]) => (ed[k]
      ? { k, v: ed[k].v, original: v, fonte: { tipo: 'pessoa', texto: `digitado por ${ed[k].por}, ${CRM.quando(ed[k].em)}` } }
      : { k, v, fonte: fonteDoCampo(n, k, v, daFamilia) }));
  }
  function perfilHTML(n) {
    const pode = podeEditar(perfil()) && n.status === 'aberto';
    return `<dl class="perfil-ia perfil-fontes">${perfilComFontes(n).map((x) => `<div>
      <dt>${esc(x.k)}</dt>
      <dd><span class="perfil-valor">${esc(x.v)}</span>
        <span class="perfil-fonte fonte-${x.fonte.tipo}" ${x.fonte.trecho ? `title="${esc('“' + x.fonte.trecho + '”')}"` : ''}>${x.fonte.tipo === 'ia'
          ? `<span class="estrela-ia" aria-hidden="true">✦</span><span class="visualmente-oculto">Preenchido pela IA, </span>${esc(x.fonte.texto)}${x.fonte.trecho ? `<span class="visualmente-oculto">: “${esc(x.fonte.trecho)}”</span>` : ''}`
          : `${ic('pessoa', 13)}${esc(x.fonte.texto)}`}</span>
        ${pode ? `<button type="button" class="btn-texto btn-mini" data-acao="corrigir-campo" data-id="${n.id}" data-campo="${esc(x.k)}">Corrigir<span class="visualmente-oculto"> ${esc(x.k)}</span></button>` : ''}
      </dd></div>`).join('')}</dl>
      <p class="nota"><span aria-hidden="true">✦</span> Preenchido pela IA, com a origem de cada dado. Passe o mouse para ver o trecho. Campo corrigido pela equipe fica com o nome de quem digitou, e a IA não o altera mais.</p>`;
  }
  function abrirCorrecao(id, k) {
    const n = CRM.abrirNegocio(id);
    if (!n) return;
    const linha = perfilComFontes(n).find((x) => x.k === k);
    if (!linha) return;
    CRM.dialogo({
      titulo: `Corrigir “${k}”`,
      aviso: 'Depois de corrigido, o campo fica com o seu nome e a IA não o altera mais, mesmo que a conversa traga outra informação.',
      corpo: `<label class="campo">${esc(k)}<input name="valor" value="${esc(linha.v)}" autocomplete="off" required></label>
        ${linha.fonte.tipo === 'ia' ? `<p class="nota">A IA tinha preenchido: “${esc(linha.v)}”, ${esc(linha.fonte.texto)}.</p>` : ''}`,
      confirmar: 'Salvar correção',
      aoConfirmar: (fd) => {
        const v = (fd.get('valor') || '').trim();
        if (!v) return 'Escreva o valor do campo.';
        n.perfilEditado = n.perfilEditado || {};
        n.perfilEditado[k] = { v, por: perfil().nome, em: Date.now() };
        CRM.salvar();
        CRM.ui.atualizarGaveta(n);
        CRM.avisar(`“${k}” corrigido. A IA não altera mais este campo.`);
        return null;
      },
    });
  }

  /* =================== 7. Resumo da conversa e passagem com contexto =================== */

  function resumir(n) {
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    const msgs = CRM.mensagensDe(n);
    const campos = perfilComFontes(n);
    const campo = (...ks) => { const x = campos.find((l) => ks.includes(l.k)); return x ? x.v : null; };
    const itens = [];

    const pel = c.generoAluno === 'f' ? 'pela' : 'pelo';
    const papelAluno = f.lead === 'Candidato' ? (c.generoAluno === 'f' ? 'candidata ' : 'candidato ') : '';
    const quem = c.aluno ? `${c.responsavel}, responsável ${pel} ${papelAluno}${c.aluno}${c.serie ? ` (${c.serie})` : ''}` : `${c.responsavel}, aluno ainda sem nome no cadastro`;
    itens.push({ rotulo: 'Quem é', texto: `${quem}. Chegou por ${n.origem}, ${CRM.rel(n.criadoEm)}. Atendimento: ${n.dono || 'aguarda distribuição'}.` });

    const quer = [campo('Interesse') || f.nome];
    const obj = campo('Objetivo');
    if (obj) quer.push(`objetivo: ${obj}`);
    const motivo = campo('Motivo da troca', 'Motivo');
    if (motivo) quer.push(minusc(motivo));
    const turmas = CRM.trilha ? CRM.trilha.resumoTurmas(n) : '';
    if (turmas) quer.push(turmas);
    itens.push({ rotulo: 'O que procura', texto: quer.join('; ') + '.' });

    const atencao = [];
    ['Atenção', 'Objeção'].forEach((k) => { const v = campo(k); if (v) atencao.push(v); });
    n.notas.filter((x) => x.fixada).forEach((x) => atencao.push(x.texto.replace(/\.$/, '')));
    if (n.aguardandoAprovacao) atencao.push(`espera decisão da gerência sobre ${n.aguardandoAprovacao}`);
    if (n.decisao) atencao.push(`${n.decisao.por} ${n.decisao.aprovado ? 'aprovou' : 'recusou'} ${n.decisao.assunto}: ${n.decisao.texto.replace(/\.$/, '')}`);
    const interna = [...msgs].reverse().find((m) => m.de === 'interna' && !m.decisao);
    if (interna) atencao.push(`nota interna de ${primeiroNome(interna.por)}: “${trecho(interna.texto, 100).replace(/[.!]$/, '')}”`);
    if (atencao.length) itens.push({ rotulo: 'Atenção', texto: cap(atencao.map(minusc).join('; ')) + '.' });

    if (n.status === 'aberto') {
      const dias = Math.floor((Date.now() - n.etapaDesde) / DIA);
      const partes = [`em “${f.etapas[n.etapa].nome}” ${dias < 1 ? 'desde hoje' : `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`}`, ROTULO_CHANCE[n.chance].toLowerCase()];
      const r = CRM.agenda && CRM.agenda.reservaFutura(n.id);
      if (r) partes.push(`${CRM.agenda.nomeNaFrase(r.tipo)} ${CRM.agenda.quandoTexto(r.inicio)}`);
      if (CRM.esfriando(n)) partes.push('esfriando');
      itens.push({ rotulo: 'Onde está', texto: cap(partes.join(', ')) + '.' });
    } else {
      itens.push({ rotulo: 'Onde está', texto: n.status === 'ganho' ? `Matrícula registrada ${CRM.rel(n.ganhoEm)}.` : `Perdido: ${n.motivoPerda}.` });
    }

    const fala = CRM.ultimaMsg(msgs);
    const daFamilia = msgs.filter((m) => m.de === 'familia');
    if (fala && fala.de === 'familia') itens.push({ rotulo: 'Pendente', texto: `A família espera resposta desde ${CRM.quando(fala.em)}: “${trecho(CRM.textoMsg(fala), 120)}”` });
    else if (daFamilia.length) itens.push({ rotulo: 'Conversa', texto: `A família escreveu pela última vez ${CRM.rel(daFamilia[daFamilia.length - 1].em)}, e a equipe já respondeu.` });
    else itens.push({ rotulo: 'Conversa', texto: 'A família ainda não escreveu.' });

    if (n.proximo) itens.push({ rotulo: 'Próximo passo', texto: `${n.proximo.texto}, ${n.proximo.em < Date.now() ? 'atrasado desde ' + CRM.quando(n.proximo.em) : 'até ' + CRM.quando(n.proximo.em)}.` });
    return { itens, base: msgs.filter((m) => m.de === 'familia' || m.de === 'equipe').length };
  }
  const textoResumo = (r) => r.itens.map((i) => `${i.rotulo}: ${i.texto}`).join('\n');
  const resumoHTML = (n) => `<dl class="resumo-ia">${resumir(n).itens.map((i) => `<div><dt>${esc(i.rotulo)}</dt><dd>${esc(i.texto)}</dd></div>`).join('')}</dl>`;

  function abrirResumo(id) {
    const n = CRM.abrirNegocio(id);
    if (!n) return;
    const c = contato(n.contatoId);
    const r = resumir(n);
    CRM.dialogo({
      titulo: `Resumo: ${c.responsavel}`,
      aviso: `${ic('ia', 16)} Escrito pela IA a partir de ${r.base} mensagens, do perfil e das anotações. Confira antes de repassar.`,
      corpo: `${resumoHTML(n)}<p class="nota">No protótipo, o resumo segue regras fixas. No produto, a IA da unidade escreve a partir da conversa inteira. Útil para quem assume o atendimento ou para a gerência entender o caso em 10 segundos.</p>`,
      confirmar: 'Salvar nas anotações',
      aoConfirmar: () => {
        CRM.anotar(n, 'Resumo da IA\n' + textoResumo(resumir(n)), { ia: true });
        CRM.ui.atualizarGaveta(n);
        CRM.avisar('Resumo salvo nas anotações do card.');
        return null;
      },
    });
  }
  // Na transferência, o resumo vai junto: quem recebe não precisa ler a conversa inteira.
  function salvarPassagem(n, destino) {
    CRM.anotar(n, `Resumo da passagem para o ${unidade(destino).nome}\n` + textoResumo(resumir(n)), { ia: true, fixada: true });
    CRM.evento(n, 'Resumo da IA enviado junto com a transferência e fixado no topo do card.', { origem: 'ia' });
  }
  const passagemHTML = (n) => `<div class="passagem">
      <p class="passagem-titulo">${ic('ia', 16)} Vai junto para a equipe da unidade de destino</p>
      ${resumoHTML(n)}
      <p class="nota">A equipe que recebe encontra este resumo fixado no topo do card.</p>
    </div>`;

  /* =================== 9. Aprovação pelo WhatsApp da gerente =================== */

  function textoPedido(n) {
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    const pedido = n.pedidoAprovacao || { assunto: n.aguardandoAprovacao, por: n.dono || perfil().nome };
    const daFamilia = [...CRM.mensagensDe(n)].reverse().find((m) => m.de === 'familia' && m.em <= (pedido.em || Date.now()));
    return `*Pedido de aprovação*, ${unidade(n.unidade).nome}\n*${pedido.por}* pede: *${pedido.assunto}*\n\n${c.responsavel}, ${CRM.alunoSerie(c)}\n${f.nome}: ${f.etapas[Math.min(n.etapa, f.etapas.length - 1)].nome}`
      + (daFamilia ? `\n\nA família escreveu:\n_“${CRM.textoMsg(daFamilia)}”_` : '')
      + '\n\nResponda *1* para aprovar ou *2* para recusar.';
  }
  const formatarWhats = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>').replace(/_([^_\n]+)_/g, '<em>$1</em>').replace(/\n/g, '<br>');

  function abrirCelularAprovacao(n) {
    const dlg = $('#dialogo');
    const gerente = D.GERENTE[n.unidade];
    const g = primeiroNome(gerente);
    const desenhar = () => {
      const dec = !n.aguardandoAprovacao && n.decisao && n.pedidoAprovacao && n.decisao.em >= n.pedidoAprovacao.em ? n.decisao : null;
      const pedidoEm = n.pedidoAprovacao ? n.pedidoAprovacao.em : Date.now();
      dlg.innerHTML = `<div class="dialogo-form aprovacao-whats">
        <h2 id="dialogo-titulo">${dec ? `${esc(g)} ${dec.aprovado ? 'aprovou' : 'recusou'} pelo WhatsApp` : `Pedido enviado para ${esc(gerente)}`}</h2>
        <p class="dialogo-aviso">${dec
          ? 'A resposta voltou para a conversa como nota interna: a equipe vê, a família não. A IA passa a usar a decisão na próxima sugestão.'
          : `${esc(g)} recebe o pedido no WhatsApp e responde de lá, sem abrir o CRM. A resposta volta para a conversa como nota interna.`}</p>
        <div class="celular" aria-label="WhatsApp de ${esc(gerente)} (simulação)">
          <p class="celular-topo">${ic('celular', 16)} CRMAG <span>aprovações</span></p>
          <div class="celular-tela celular-conversa">
            <div class="bolha bolha-familia celular-bolha">${formatarWhats(textoPedido(n))}<span class="celular-hora">${horaMinuto(pedidoEm)}</span></div>
            ${dec ? `<div class="bolha bolha-equipe celular-bolha celular-resposta">${dec.aprovado ? '1' : '2'}. ${esc(dec.texto)}<span class="celular-hora">${horaMinuto(dec.em)}</span></div>
              <div class="bolha bolha-familia celular-bolha">${ic(dec.aprovado ? 'ok' : 'falha', 14)} Registrado no CRM. ${esc(primeiroNome(n.pedidoAprovacao ? n.pedidoAprovacao.por : n.dono || ''))} já vê a sua resposta na conversa.<span class="celular-hora">${horaMinuto(dec.em + 6e4)}</span></div>` : ''}
          </div>
        </div>
        <p class="nota">Simulação: nada sai do navegador. O pedido de aprovação existe no DeskcommCRM; o envio pelo WhatsApp da gerente precisa ser configurado.</p>
        <div class="dialogo-acoes">
          ${dec ? '<button type="button" class="btn-primario" data-fechar>Voltar para a conversa</button>' : `<button type="button" class="btn" data-fechar>Fechar</button>
          <button type="button" class="btn" data-decidir="recusar">Simular: ${esc(g)} recusa</button>
          <button type="button" class="btn-primario" data-decidir="aprovar">Simular: ${esc(g)} aprova</button>`}
        </div>
      </div>`;
      dlg.setAttribute('aria-labelledby', 'dialogo-titulo');
      $('[data-fechar]', dlg).addEventListener('click', () => { dlg.close(); aoTerminar(); });
      $$('[data-decidir]', dlg).forEach((b) => b.addEventListener('click', () => {
        if (!n.aguardandoAprovacao) return;
        const aprovado = b.dataset.decidir === 'aprovar';
        CRM.decidirAprovacao(n, aprovado, { via: 'WhatsApp', por: gerente });
        decidiuAgora = true;
        desenhar();
        CRM.render();
        const fechar = $('[data-fechar]', dlg);
        if (fechar) fechar.focus();
      }));
    };
    let decidiuAgora = false;
    let terminou = false;
    // Ao voltar para a conversa depois da decisão, a IA refaz a sugestão já com a condição aprovada (ou recusada).
    // Roda no clique (sem esperar a animação de saída) ou quando o diálogo fecha por Esc.
    function aoTerminar() {
      if (terminou) return;
      terminou = true;
      dlg.removeEventListener('close', aoTerminar);
      if (decidiuAgora && CRM.S.ui.tela === 'conversas' && CRM.S.ui.conversa === n.id && n.status === 'aberto') {
        CRM.ui.sugerir();
        CRM.avisar(`${g} ${n.decisao.aprovado ? 'aprovou' : 'recusou'} pelo WhatsApp. A nova sugestão já usa a decisão.`);
      }
    }
    desenhar();
    dlg.addEventListener('close', aoTerminar);
    if (!dlg.open) dlg.showModal();
    const foco = $('[data-decidir="aprovar"]', dlg) || $('[data-fechar]', dlg);
    if (foco) foco.focus();
  }

  /* =================== 10. Visões salvas, campos do card e totais na coluna =================== */

  const CAMPOS_CARD = [
    { id: 'aluno', nome: 'Aluno e série', padrao: true },
    { id: 'dono', nome: 'Quem atende (iniciais)', padrao: true },
    { id: 'chance', nome: 'Chance de matrícula', padrao: true },
    { id: 'alertas', nome: 'Alertas: esfriando, aprovação, família aguardando', padrao: true },
    { id: 'fixada', nome: 'Anotação fixada', padrao: true },
    { id: 'documentos', nome: 'Documentos da matrícula, na etapa final', padrao: true },
    { id: 'turmas', nome: 'Turmas complementares (Fênix, Aceleração, Reforço)', padrao: true },
    { id: 'proximo', nome: 'Próximo passo', padrao: true },
    { id: 'origem', nome: 'Origem do contato', padrao: false },
    { id: 'dias', nome: 'Dias na etapa', padrao: false },
    { id: 'valor', nome: 'Mensalidade de referência', padrao: false },
  ];
  const NO_COMPACTO = ['dono', 'chance', 'alertas'];
  function prefs() {
    const s = (CRM.S.preferencias = CRM.S.preferencias || {});
    const id = CRM.S.ui.perfilId;
    if (!s[id]) s[id] = { campos: CAMPOS_CARD.filter((c) => c.padrao).map((c) => c.id), compacto: false };
    return s[id];
  }
  const compacto = () => prefs().compacto;
  const mostra = (campo) => (prefs().compacto ? NO_COMPACTO.includes(campo) : prefs().campos.includes(campo));

  // Mensalidades de referência, valores de exemplo para a soma das colunas. A MAG ainda vai confirmar os valores.
  // No Prep. Colégios Militares, o valor segue a turma do Método Turbo: 3º e 4º Turbo; 5º e 9º Turbo.
  const MENSALIDADE = { carreiras: 790, pas: 520 };
  function mensalidade(n) {
    const s = contato(n.contatoId).serie || '';
    const ano = parseInt(s, 10);
    if (n.frente === 'prepcm') return /ano/.test(s) && ano <= 4 ? 480 : 690;
    if (n.frente !== 'colegio') return MENSALIDADE[n.frente] || 0;
    if (/série/.test(s)) return 1690;
    return ano && ano <= 5 ? 1250 : 1450;
  }
  function somaColunaHTML(lista, ganho) {
    if (!lista.length) return '';
    const total = lista.reduce((s, n) => s + mensalidade(n), 0);
    return `<p class="coluna-soma" title="Soma das mensalidades de referência dos cards desta coluna (valores de exemplo)">${brl(total)}/mês ${ganho ? 'em matrículas' : 'em potencial'}</p>`;
  }

  // Visões da equipe, criadas pela gerência. As pessoais ficam em CRM.S.visoes.
  const VISOES_EQUIPE = [
    { id: 'eq-fechar', nome: 'Perto de fechar', filtros: { chance: true } },
    { id: 'eq-responder', nome: 'Responder primeiro', filtros: { aguardando: true } },
    { id: 'eq-esfriando', nome: 'Resgatar quem esfriou', filtros: { esfriando: true } },
    { id: 'eq-turmas', nome: 'Oferecer turma complementar', filtros: { turmas: true } },
  ];
  const FILTROS = [['chance', 'Chance alta'], ['esfriando', 'Esfriando'], ['aguardando', 'Família aguardando'], ['turmas', 'Turma complementar']];
  // O filtro de turmas só existe nas frentes que têm a caixa (Colégio MAG e Prep. Colégios Militares).
  const filtroValeAqui = (k) => k !== 'turmas' || !CRM.trilha || CRM.trilha.temCaixa(CRM.S.ui.frente);
  function visoesVisiveis(p, u) {
    const salvas = (CRM.S.visoes || []).filter((v) => v.unidade === u && (v.equipe || v.dono === p.id));
    return {
      equipe: [...VISOES_EQUIPE.map((v) => Object.assign({ equipe: true, donoNome: D.GERENTE[u] }, v)), ...salvas.filter((v) => v.equipe)],
      minhas: salvas.filter((v) => !v.equipe),
    };
  }
  const filtrosUI = () => (CRM.S.ui.funilFiltros = CRM.S.ui.funilFiltros || { chance: false, esfriando: false, aguardando: false, turmas: false });
  const mesmaVisao = (v) => FILTROS.every(([k]) => !!(v.filtros || {})[k] === !!filtrosUI()[k]) && !!v.soMeus === !!CRM.S.ui.soMeus;
  function visaoAtual(p, u) {
    const temFiltro = FILTROS.some(([k]) => filtrosUI()[k]) || CRM.S.ui.soMeus;
    if (!temFiltro) return 'todos';
    const vs = visoesVisiveis(p, u);
    const achou = [...vs.minhas, ...vs.equipe].find(mesmaVisao);
    return achou ? achou.id : '';
  }
  function filtrarFunil(n) {
    const fl = filtrosUI();
    if (fl.chance && n.chance !== 'alta') return false;
    if (fl.esfriando && !CRM.esfriando(n)) return false;
    if (fl.aguardando && !(CRM.S.mensagens[n.id] && CRM.aguardandoEquipe(n))) return false;
    if (fl.turmas && filtroValeAqui('turmas') && !CRM.trilha.temTurmaEmAberto(n)) return false;
    return true;
  }
  function descreverFiltros() {
    const partes = FILTROS.filter(([k]) => filtrosUI()[k]).map(([, v]) => v.toLowerCase());
    if (CRM.S.ui.soMeus) partes.push('só os meus cards');
    return juntar(partes);
  }
  function barraVisoesHTML(info) {
    const p = perfil();
    const u = unidadeAtiva();
    const fl = filtrosUI();
    const vs = visoesVisiveis(p, u);
    const atual = visaoAtual(p, u);
    const opt = (v) => `<option value="${v.id}" ${atual === v.id ? 'selected' : ''}>${esc(v.nome)}</option>`;
    const propria = vs.minhas.concat(vs.equipe).find((v) => v.id === atual && v.dono === p.id);
    return `<div class="funil-visoes">
      <label class="visao-sel">Visão
        <select data-change="visao">
          <option value="todos" ${atual === 'todos' ? 'selected' : ''}>Todos os cards</option>
          <optgroup label="Da equipe, criadas pela gerência">${vs.equipe.map(opt).join('')}</optgroup>
          ${vs.minhas.length ? `<optgroup label="Minhas visões">${vs.minhas.map(opt).join('')}</optgroup>` : ''}
          ${atual === '' ? '<option value="" selected>Filtros sem visão salva</option>' : ''}
        </select>
      </label>
      <div class="filtros-funil" role="group" aria-label="Filtros rápidos">
        ${FILTROS.filter(([k]) => filtroValeAqui(k)).map(([k, v]) => `<button type="button" class="filtro-pilula" data-acao="filtro-funil" data-filtro="${k}" aria-pressed="${!!fl[k]}">${v}</button>`).join('')}
      </div>
      ${atual === '' ? '<button type="button" class="btn-texto" data-acao="salvar-visao">Salvar visão</button>' : ''}
      ${propria ? `<button type="button" class="btn-texto" data-acao="excluir-visao" data-id="${propria.id}">Excluir esta visão</button>` : ''}
      <button type="button" class="btn btn-campos" data-acao="campos-card">${ic('config', 16)}<span>Campos do card</span></button>
      ${info.mostrando !== info.total ? `<p class="visao-contagem" role="status">Mostrando ${info.mostrando} de ${info.total} cards em aberto.</p>` : ''}
    </div>`;
  }
  function aplicarVisao(id) {
    const ui = CRM.S.ui;
    const fl = filtrosUI();
    if (id === 'todos') { FILTROS.forEach(([k]) => { fl[k] = false; }); ui.soMeus = false; return; }
    const vs = visoesVisiveis(perfil(), unidadeAtiva());
    const v = vs.minhas.concat(vs.equipe).find((x) => x.id === id);
    if (!v) return;
    FILTROS.forEach(([k]) => { fl[k] = !!(v.filtros || {})[k]; });
    ui.soMeus = !!v.soMeus;
  }
  function abrirCamposCard() {
    const pr = prefs();
    CRM.dialogo({
      titulo: 'Campos do card',
      aviso: 'Vale só para você: cada pessoa monta o próprio card. Nada some do sistema, tudo continua no card aberto.',
      corpo: `<fieldset class="campo"><legend>Mostrar no card</legend>
          ${CAMPOS_CARD.map((x) => `<label class="opcao"><input type="checkbox" name="campos" value="${x.id}" ${pr.campos.includes(x.id) ? 'checked' : ''}> ${esc(x.nome)}</label>`).join('')}
        </fieldset>
        <label class="opcao opcao-destaque"><input type="checkbox" name="compacto" ${pr.compacto ? 'checked' : ''}> Modo compacto: só o nome, quem atende, a chance e os alertas</label>`,
      confirmar: 'Aplicar',
      aoConfirmar: (fd) => {
        pr.campos = fd.getAll('campos');
        pr.compacto = !!fd.get('compacto');
        CRM.salvar();
        CRM.render();
        CRM.avisar(pr.compacto ? 'Modo compacto ligado. A escolha fica salva para você.' : 'Card atualizado. A escolha fica salva para você.');
        return null;
      },
    });
  }
  function abrirSalvarVisao() {
    const p = perfil();
    const u = unidadeAtiva();
    CRM.dialogo({
      titulo: 'Salvar visão',
      aviso: `Guarda os filtros de agora: ${esc(descreverFiltros())}. A visão vale para todas as frentes.`,
      corpo: `<label class="campo">Nome da visão<input name="nome" required autocomplete="off" placeholder="Ex.: Minhas famílias quentes"></label>
        ${ehGestao(p) ? `<fieldset class="campo"><legend>Quem vê</legend>
          <label class="opcao"><input type="radio" name="quem" value="eu" checked> Só eu</label>
          <label class="opcao"><input type="radio" name="quem" value="equipe"> Toda a equipe do ${esc(unidade(u).nome)}</label></fieldset>`
          : '<p class="nota">Fica só para você. As visões da equipe são criadas pela gerência.</p>'}`,
      confirmar: 'Salvar visão',
      aoConfirmar: (fd) => {
        const nome = (fd.get('nome') || '').trim();
        if (nome.length < 3) return 'Dê um nome à visão, com pelo menos 3 letras.';
        const v = { id: 'v' + Date.now().toString(36), nome, unidade: u, dono: p.id, donoNome: p.nome, equipe: fd.get('quem') === 'equipe', filtros: Object.assign({}, filtrosUI()), soMeus: !!CRM.S.ui.soMeus };
        (CRM.S.visoes = CRM.S.visoes || []).push(v);
        if (v.equipe) CRM.auditar(`Criou a visão da equipe “${nome}”`, 'Funil', u);
        CRM.salvar();
        CRM.render();
        CRM.avisar(`Visão “${nome}” salva${v.equipe ? ' para a equipe' : ''}.`);
        return null;
      },
    });
  }

  // Partes opcionais do card, conforme a escolha de cada pessoa.
  function fixadaDo(n) {
    const fixadas = (n.notas || []).filter((x) => x.fixada);
    return fixadas.length ? fixadas[fixadas.length - 1] : null;
  }
  function fixadaCardHTML(n) {
    const x = fixadaDo(n);
    if (!x || !mostra('fixada')) return '';
    const texto = x.texto.split('\n')[0];
    return `<p class="cartao-fixada">${ic('pino', 13)}<span><span class="visualmente-oculto">Anotação fixada: </span>${esc(trecho(texto, 70))}</span></p>`;
  }
  function extrasCardHTML(n) {
    const linhas = [];
    if (mostra('origem')) linhas.push(`${ic('seta', 12)}${esc(n.origem)}`);
    if (mostra('dias')) {
      const d = Math.floor((Date.now() - n.etapaDesde) / DIA);
      linhas.push(d < 1 ? 'Nesta etapa desde hoje' : `Há ${d} ${d === 1 ? 'dia' : 'dias'} nesta etapa`);
    }
    if (mostra('valor')) linhas.push(`${brl(mensalidade(n))}/mês, referência`);
    return linhas.length ? `<ul class="cartao-extras">${linhas.map((l) => `<li>${l}</li>`).join('')}</ul>` : '';
  }

  /* =================== 12. Documentos da matrícula =================== */

  const DOCUMENTOS = ['Certidão de nascimento do aluno', 'RG e CPF do responsável', 'Comprovante de residência', 'Histórico escolar', 'Contrato assinado'];
  const naEtapaFinal = (n) => n.status === 'aberto' && n.etapa === frente(n.frente).etapas.length - 2;
  function documentosDe(n) {
    if (n.documentos) return n.documentos;
    // Exemplo estável: cada card da etapa final já tem parte dos documentos (o contrato vem por último).
    const q = Math.floor(hash(n.id + ':docs') * 5);
    return DOCUMENTOS.map((_, i) => i < q);
  }
  const acompanhaDocs = (n) => naEtapaFinal(n) || (n.status === 'ganho' && !!n.documentos);
  function seloDocumentosHTML(n) {
    if (!mostra('documentos') || !acompanhaDocs(n)) return '';
    const d = documentosDe(n);
    const q = d.filter(Boolean).length;
    return q === d.length
      ? `<span class="selo selo-docs selo-docs-ok">${ic('ok', 14)}Documentos completos</span>`
      : `<span class="selo selo-docs">${ic('documento', 14)}Documentos ${q}/${d.length}</span>`;
  }
  function documentosHTML(n) {
    if (!acompanhaDocs(n)) return '';
    const docs = documentosDe(n);
    const q = docs.filter(Boolean).length;
    const pode = podeEditar(perfil()) && n.status === 'aberto';
    return `<section aria-labelledby="g-docs">
      <h3 id="g-docs">${ic('documento', 18)} Documentos da matrícula <span class="coluna-qtd">${q} de ${docs.length}</span></h3>
      <ul class="docs">${DOCUMENTOS.map((d, i) => `<li><label class="opcao"><input type="checkbox" data-change="documento" data-id="${n.id}" data-i="${i}" ${docs[i] ? 'checked' : ''} ${pode ? '' : 'disabled'}> ${esc(d)}</label></li>`).join('')}</ul>
      <p class="nota">${q === docs.length ? 'Tudo recebido. A matrícula pode ser registrada sem pendência.' : `Faltam ${docs.length - q}. Marque cada documento quando a secretaria receber.`}</p>
    </section>`;
  }
  function avisoDocumentos(n) {
    if (!naEtapaFinal(n)) return null;
    const docs = documentosDe(n);
    const faltam = DOCUMENTOS.filter((_, i) => !docs[i]);
    if (!faltam.length) return null;
    return `Faltam ${faltam.length === 1 ? '1 documento' : faltam.length + ' documentos'}: ${esc(juntar(faltam.map(minusc)))}. Dá para registrar a matrícula; a pendência continua no card.`;
  }

  /* =================== 13. Pesquisa de satisfação =================== */

  const estrelas = (nota) => `<span class="estrelas" aria-hidden="true">${'★'.repeat(nota)}${'☆'.repeat(5 - nota)}</span>`;
  function pesquisaHTML(n) {
    const ps = CRM.pesquisaDe(n);
    if (!ps) return '';
    return `<section aria-labelledby="g-pesq">
      <h3 id="g-pesq">Pesquisa de satisfação</h3>
      ${ps.nota ? `<p class="pesquisa-nota">${estrelas(ps.nota)} <strong>Nota ${ps.nota} de 5</strong>, respondida ${esc(CRM.quando(ps.respondidaEm))}.</p>`
        : `<p>Enviada pelo WhatsApp ${esc(CRM.quando(ps.enviadaEm))}. Ainda sem resposta.</p>`}
      <p class="nota">A família recebe “De 1 a 5, como foi o nosso atendimento?” depois da matrícula. A média aparece no painel.</p>
    </section>`;
  }

  /* =================== 17. Anotações, com nota fixada no topo =================== */

  function fixadaTopoHTML(n) {
    const fixadas = (n.notas || []).filter((x) => x.fixada);
    if (!fixadas.length) return '';
    return fixadas.map((x) => `<div class="nota-topo" role="note">${ic('pino', 18)}<div>
        <p class="nota-topo-rotulo">Fixada por ${esc(x.por)}</p>
        <p class="nota-texto">${x.ia ? '<span aria-hidden="true">✦ </span>' : ''}${esc(x.texto)}</p>
      </div></div>`).join('');
  }
  function notasHTML(n) {
    const pode = podeEditar(perfil());
    return `${n.notas.length ? `<ul class="notas">${n.notas.map((x, i) => `<li class="${x.fixada ? 'nota-fixada' : ''} ${x.ia ? 'nota-ia' : ''}">
        <p class="nota-texto">${x.ia ? '<span aria-hidden="true">✦ </span>' : ''}${esc(x.texto)}</p>
        <p class="meta">${x.fixada ? `${ic('pino', 12)} Fixada. ` : ''}${x.ia ? 'Escrito pela IA, salvo por ' : ''}${esc(x.por)}, ${esc(CRM.quando(x.em))}
          ${pode ? `<button type="button" class="btn-texto btn-mini" data-acao="fixar-nota" data-id="${n.id}" data-i="${i}">${x.fixada ? 'Desafixar' : 'Fixar no topo'}</button>` : ''}</p>
      </li>`).join('')}</ul>` : '<p class="vazio-curto">Sem anotações.</p>'}
      ${pode ? `<form class="form-nota" data-form="nota" data-id="${n.id}">
        <label class="visualmente-oculto" for="nota-${n.id}">Nova anotação</label>
        <textarea id="nota-${n.id}" name="texto" rows="2" placeholder="Escreva uma anotação para a equipe"></textarea>
        <button type="submit" class="btn">Salvar anotação</button>
      </form>` : ''}`;
  }

  /* =================== 16. Linha do tempo: pessoa, IA ou automático =================== */

  let filtroTempo = 'todos';
  function itensTempo(n) {
    const f = frente(n.frente);
    const itens = [{ em: n.criadoEm, texto: `Entrou por ${n.origem}.`, por: null, origem: 'sistema' }];
    n.historico.slice(1).forEach((h) => itens.push({ em: h.em, texto: `Etapa: ${f.etapas[h.etapa] ? f.etapas[h.etapa].nome : 'etapa anterior'}.`, por: h.por || n.dono, origem: h.ia ? 'ia' : 'pessoa' }));
    n.eventos.forEach((e) => itens.push(Object.assign({ origem: 'pessoa' }, e)));
    n.notas.forEach((x) => itens.push({ em: x.em, texto: x.ia ? 'Resumo da IA salvo nas anotações.' : 'Anotação adicionada.', por: x.por, origem: x.ia ? 'ia' : 'pessoa' }));
    Object.entries(n.perfilEditado || {}).forEach(([k, x]) => itens.push({ em: x.em, texto: `Corrigiu “${k}” no perfil. A IA não altera mais este campo.`, por: x.por, origem: 'pessoa' }));
    const msgs = CRM.S.mensagens[n.id] || [];
    const coberto = (m) => n.eventos.some((e) => Math.abs(e.em - m.em) < 3000);
    const primeiraFam = msgs.find((m) => m.de === 'familia');
    if (primeiraFam) itens.push({ em: primeiraFam.em + 5 * 6e4, texto: `Perfil preenchido a partir da conversa (${CRM.perfilIA(n).length} campos).`, por: null, origem: 'ia' });
    else if (n.origem === 'Formulário Prova de Bolsas') itens.push({ em: n.criadoEm + 6e4, texto: `Perfil preenchido a partir do formulário (${CRM.perfilIA(n).length} campos).`, por: null, origem: 'ia' });
    msgs.forEach((m) => {
      if (m.de === 'equipe' && m.ia && !coberto(m)) itens.push({ em: m.em, texto: 'Mensagem enviada a partir da sugestão da IA.', por: m.por, origem: 'ia' });
      if (m.audio) itens.push({ em: m.em + 3e4, texto: `Áudio de ${m.audio.duracao} transcrito automaticamente.`, por: null, origem: 'ia' });
      if (m.de === 'interna' && !coberto(m) && !m.decisao) itens.push({ em: m.em, texto: m.mencoes && m.mencoes.length ? `Nota interna para ${m.mencoes.map(primeiroNome).join(' e ')}.` : 'Nota interna na conversa.', por: m.por, origem: 'pessoa' });
      if (m.de === 'sistema' && /^Pesquisa/.test(m.texto) && !coberto(m)) itens.push({ em: m.em, texto: /enviada/.test(m.texto) ? 'Pesquisa de satisfação enviada pelo WhatsApp.' : m.texto, por: null, origem: 'sistema' });
    });
    if (n.status === 'perdido' && !n.eventos.some((e) => /perdido/.test(e.texto))) itens.push({ em: n.perdidoEm, texto: `Marcado como perdido: ${n.motivoPerda}.`, por: n.dono, origem: 'pessoa' });
    if (n.status === 'ganho' && !n.eventos.some((e) => /Matrícula/.test(e.texto))) itens.push({ em: n.ganhoEm, texto: 'Matrícula registrada.', por: n.dono, origem: 'pessoa' });
    return itens.filter((x) => x.em <= Date.now() + 6e4).sort((a, b) => b.em - a.em);
  }
  function seloOrigem(e) {
    if (e.origem === 'ia') return `<span class="selo-origem selo-origem-ia">${ic('ia', 12)}IA</span>${e.por ? ` com ${esc(e.por)}` : ''}`;
    if (e.origem === 'sistema') return `<span class="selo-origem selo-origem-sistema">${ic('relogio', 12)}Automático</span>`;
    return `<span class="selo-origem selo-origem-pessoa">${ic('pessoa', 12)}${esc(e.por || 'Equipe')}</span>`;
  }
  function linhaDoTempoHTML(n) {
    const itens = itensTempo(n);
    const conta = (o) => itens.filter((x) => x.origem === o).length;
    const oculto = (e) => filtroTempo !== 'todos' && e.origem !== filtroTempo;
    return `<div class="filtro-tempo" role="group" aria-label="Mostrar na linha do tempo">
        ${[['todos', 'Tudo'], ['pessoa', 'Pessoas'], ['ia', 'IA'], ['sistema', 'Automático']].map(([k, v]) => `<button type="button" class="filtro-pilula" data-acao="filtro-tempo" data-filtro="${k}" aria-pressed="${filtroTempo === k}">${v}${k === 'todos' ? '' : ` <span class="filtro-qtd">${conta(k)}</span>`}</button>`).join('')}
      </div>
      <ol class="linha-tempo">${itens.map((e) => `<li class="tempo-${e.origem}" data-origem="${e.origem}" ${oculto(e) ? 'hidden' : ''}>
        <p>${esc(e.texto)}</p>
        <p class="meta">${seloOrigem(e)} <span>${esc(CRM.quando(e.em))}</span></p>
      </li>`).join('')}</ol>`;
  }

  /* =================== 14 e 18. Compositor: resposta, nota interna e respostas rápidas =================== */

  const estado = { conversa: null, modo: 'responder', anexo: null };
  const RAPIDAS = [
    { id: 'edital', titulo: 'Edital da Prova de Bolsas', texto: 'Segue o edital da Prova de Bolsas 2027, com as regras e os cursos participantes.', anexo: { tipo: 'pdf', nome: 'Edital-Prova-de-Bolsas-2027.pdf', tamanho: '1,2 MB' } },
    { id: 'video', titulo: 'Vídeo da unidade', texto: 'Fizemos um vídeo curto mostrando a unidade. Dá uma olhada!', anexo: { tipo: 'video', nome: 'Conheca-o-{unidade}.mp4', tamanho: '1:30' } },
    { id: 'folder', titulo: 'Folder do Método Turbo', texto: 'Aqui está o folder do Método Turbo, com as séries e os horários.', anexo: { tipo: 'pdf', nome: 'Folder-Metodo-Turbo.pdf', tamanho: '850 KB' } },
    { id: 'visita', titulo: 'Convite para visita', texto: 'Posso agendar uma visita para você conhecer a unidade?' },
    { id: 'obrigado', titulo: 'Agradecimento', texto: 'Obrigada pelo retorno! Qualquer dúvida, é só chamar por aqui.' },
  ];
  const ROTULO_ANEXO = { pdf: 'PDF', video: 'Vídeo' };
  function anexoDe(r) {
    if (!r.anexo) return null;
    const nomeUnidade = unidade(unidadeAtiva()).nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-');
    return Object.assign({}, r.anexo, { nome: r.anexo.nome.replace('{unidade}', nomeUnidade) });
  }
  function rapidasHTML() {
    const item = (r) => `<li><button type="button" class="rapida" data-acao="resposta-rapida" data-rapida="${r.id}">
        ${r.anexo ? ic(r.anexo.tipo === 'video' ? 'play' : 'documento', 18) : ic('conversas', 18)}
        <span><strong>${esc(r.titulo)}</strong><span>${r.anexo ? `${ROTULO_ANEXO[r.anexo.tipo]}, ${esc(r.anexo.tamanho)}` : esc(trecho(r.texto, 48))}</span></span>
      </button></li>`;
    return `<details class="rapidas">
      <summary>Respostas rápidas</summary>
      <div class="rapidas-painel">
        <p class="rapidas-grupo">Com arquivo</p>
        <ul>${RAPIDAS.filter((r) => r.anexo).map(item).join('')}</ul>
        <p class="rapidas-grupo">Só texto</p>
        <ul>${RAPIDAS.filter((r) => !r.anexo).map(item).join('')}</ul>
        <p class="nota">Textos e arquivos aprovados pela coordenação. No protótipo, os arquivos são de exemplo.</p>
      </div>
    </details>`;
  }
  const anexoChipHTML = (a) => (a ? `<div class="anexo-chip">${ic(a.tipo === 'video' ? 'play' : 'clipe', 16)}<span><strong>${esc(a.nome)}</strong> ${ROTULO_ANEXO[a.tipo]}, ${esc(a.tamanho)}</span>
      <button type="button" class="btn-texto btn-mini" data-acao="remover-anexo">Remover<span class="visualmente-oculto"> o arquivo</span></button></div>` : '');

  function candidatosMencao(u) {
    const p = perfil();
    return [...D.EQUIPE[u], D.GERENTE[u], 'Helena Prado'].filter((x, i, a) => x !== p.nome && a.indexOf(x) === i);
  }
  function compositorHTML(n, c, gerando) {
    if (estado.conversa !== n.id) { estado.conversa = n.id; estado.anexo = null; estado.modo = 'responder'; }
    const interna = estado.modo === 'interna';
    return `<form class="compositor ${interna ? 'compositor-interna' : ''}" data-form="mensagem">
      <div class="compositor-modos" role="group" aria-label="Tipo de mensagem">
        <button type="button" class="modo" data-acao="modo-compositor" data-modo="responder" aria-pressed="${!interna}">${ic('conversas', 15)}Responder à família</button>
        <button type="button" class="modo" data-acao="modo-compositor" data-modo="interna" aria-pressed="${interna}">${ic('cadeado', 15)}Nota interna</button>
      </div>
      ${interna ? `<div class="mencoes-chips"><span>Só a equipe vê. Chamar alguém:</span> ${candidatosMencao(n.unidade).map((x) => `<button type="button" class="filtro-pilula" data-acao="mencionar" data-nome="${esc(x)}">@${esc(primeiroNome(x))}</button>`).join('')}</div>` : anexoChipHTML(estado.anexo)}
      <label class="visualmente-oculto" for="texto-msg">${interna ? 'Nota interna sobre ' + esc(c.responsavel) : 'Mensagem para ' + esc(c.responsavel)}</label>
      <textarea id="texto-msg" name="texto" rows="2" placeholder="${interna ? 'Nota para a equipe. Use @ para chamar alguém.' : 'Escreva uma mensagem'}"></textarea>
      <div class="compositor-acoes">
        ${interna ? '' : `<button type="button" class="btn" data-acao="sugerir" ${gerando ? 'disabled' : ''}>${ic('ia', 16)}Sugerir resposta</button>${rapidasHTML()}`}
        <button type="submit" class="btn-primario">${interna ? 'Salvar nota interna' : 'Enviar'}</button>
      </div>
    </form>`;
  }
  // Devolve o aviso a mostrar, ou null se não havia nada para enviar.
  function enviarDoCompositor(n, texto) {
    if (estado.modo === 'interna') {
      if (!texto) return null;
      const t = norm(texto);
      const mencoes = candidatosMencao(n.unidade).filter((x) => t.includes('@' + norm(primeiroNome(x))));
      CRM.notaInterna(n, texto, mencoes);
      return { aviso: mencoes.length ? `Nota salva. ${juntar(mencoes.map(primeiroNome))} vê a menção no Meu dia. A família não vê.` : 'Nota interna salva. A família não vê.' };
    }
    const anexo = estado.anexo;
    if (!texto && !anexo) return null;
    CRM.enviarMensagens(n, [texto || ''], anexo ? { anexo } : null);
    estado.anexo = null;
    return { aviso: anexo ? `Enviado com ${anexo.nome} (simulação).` : null };
  }

  // Conteúdo das bolhas: áudio com transcrição e arquivos.
  function ondaAudio(m) {
    let s = '';
    for (let i = 0; i < 32; i++) s += `<span style="height:${Math.round(20 + hash(i + ':onda:' + m.em) * 80)}%"></span>`;
    return s;
  }
  function conteudoBolha(m) {
    if (m.audio) {
      return `<div class="audio"><span class="audio-play" aria-hidden="true">${ic('play', 16)}</span><span class="audio-onda" aria-hidden="true">${ondaAudio(m)}</span><span class="audio-duracao">${esc(m.audio.duracao)}</span></div>
        <span class="visualmente-oculto">Áudio de ${esc(m.audio.duracao)}, sem som no protótipo. </span>
        <span class="audio-rotulo"><span aria-hidden="true">✦</span> Transcrição automática</span>
        <span class="audio-texto">${esc(m.texto)}</span>`;
    }
    if (m.anexo) {
      const a = m.anexo;
      const bloco = a.tipo === 'video'
        ? `<span class="anexo anexo-video"><span class="anexo-capa" aria-hidden="true">${ic('play', 26)}<span class="anexo-duracao">${esc(a.tamanho)}</span></span><span class="anexo-nome"><strong>${esc(a.nome)}</strong><span>Vídeo, ${esc(a.tamanho)}</span></span></span>`
        : `<span class="anexo anexo-pdf">${ic('documento', 26)}<span class="anexo-nome"><strong>${esc(a.nome)}</strong><span>${ROTULO_ANEXO[a.tipo] || 'Arquivo'}, ${esc(a.tamanho)}</span></span></span>`;
      return bloco + (m.texto ? `<span class="anexo-legenda">${esc(m.texto)}</span>` : '');
    }
    return esc(m.texto);
  }
  const destacarMencoes = (html) => html.replace(/@([\p{L}]+)/gu, '<strong class="mencao">@$1</strong>');
  function notaInternaHTML(m) {
    const dec = m.decisao ? `${ic(m.decisao === 'aprovado' ? 'ok' : 'falha', 14)}` : '';
    return `<li class="msg msg-interna">
      <div class="bolha bolha-interna">
        <p class="interna-rotulo">${ic('cadeado', 13)} Nota interna${m.via === 'WhatsApp' ? ', resposta pelo WhatsApp' : ''} <span>a família não vê</span></p>
        <p class="interna-texto">${dec}${destacarMencoes(esc(m.texto))}</p>
      </div>
      <p class="meta">${esc(m.por || '')}, ${esc(CRM.quando(m.em))}</p>
    </li>`;
  }

  // Menções ainda sem resposta da pessoa, para a seção do Meu dia.
  function mencoesPara(p, u) {
    const out = [];
    const desde = Date.now() - 7 * DIA;
    for (const n of CRM.negociosDaUnidade(p, u)) {
      if (n.status !== 'aberto') continue;
      const msgs = CRM.S.mensagens[n.id];
      if (!msgs) continue;
      let pendente = null;
      msgs.forEach((m) => {
        if ((m.de === 'interna' || m.de === 'equipe') && m.por === p.nome) pendente = null;
        else if (m.de === 'interna' && (m.mencoes || []).includes(p.nome) && m.em > desde) pendente = m;
      });
      if (pendente) out.push({ n, m: pendente });
    }
    return out.sort((a, b) => a.m.em - b.m.em);
  }

  CRM.comp = {
    perfilHTML, resumir, resumoHTML, abrirResumo, salvarPassagem, passagemHTML, abrirCelularAprovacao,
    mostra, compacto, filtrarFunil, barraVisoesHTML, somaColunaHTML, fixadaCardHTML, extrasCardHTML,
    seloDocumentosHTML, documentosHTML, avisoDocumentos, pesquisaHTML, fixadaTopoHTML, notasHTML, linhaDoTempoHTML,
    compositorHTML, enviarDoCompositor, conteudoBolha, notaInternaHTML, mencoesPara, mensalidade, estrelas,
    get modo() { return estado.modo; },
  };

  /* =================== Ações (o telas.js junta com as dele) =================== */

  CRM.extras = CRM.extras || { acoes: {}, mudancas: {}, entradas: {}, formularios: {} };
  Object.assign(CRM.extras.acoes, {
    resumir: (el) => abrirResumo(el.dataset.id),
    'corrigir-campo': (el) => abrirCorrecao(el.dataset.id, el.dataset.campo),
    'ver-whats-aprovacao': (el) => { const n = CRM.abrirNegocio(el.dataset.id); if (n) abrirCelularAprovacao(n); },
    'filtro-funil': (el) => {
      const fl = filtrosUI();
      fl[el.dataset.filtro] = !fl[el.dataset.filtro];
      CRM.salvar();
      CRM.render();
      const b = $(`[data-acao="filtro-funil"][data-filtro="${el.dataset.filtro}"]`);
      if (b) b.focus();
    },
    'campos-card': () => abrirCamposCard(),
    'salvar-visao': () => abrirSalvarVisao(),
    'excluir-visao': (el) => {
      const v = (CRM.S.visoes || []).find((x) => x.id === el.dataset.id);
      if (!v || v.dono !== perfil().id) return;
      CRM.S.visoes = CRM.S.visoes.filter((x) => x !== v);
      CRM.salvar();
      CRM.render();
      CRM.avisar(`Visão “${v.nome}” excluída. Os filtros continuam aplicados.`);
    },
    'fixar-nota': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      const x = n && n.notas[+el.dataset.i];
      if (!x) return;
      x.fixada = !x.fixada;
      CRM.evento(n, x.fixada ? 'Fixou uma anotação no topo do card.' : 'Desafixou uma anotação.');
      CRM.salvar();
      CRM.ui.atualizarGaveta(n);
      CRM.render();
      CRM.avisar(x.fixada ? 'Anotação fixada no topo do card e no funil.' : 'Anotação desafixada.');
      const b = $(`#gaveta [data-acao="fixar-nota"][data-i="${el.dataset.i}"]`);
      if (b) b.focus();
    },
    'filtro-tempo': (el) => {
      filtroTempo = el.dataset.filtro;
      const caixa = el.closest('section') || document;
      $$('[data-acao="filtro-tempo"]', caixa).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtroTempo)));
      $$('.linha-tempo li', caixa).forEach((li) => { li.hidden = filtroTempo !== 'todos' && li.dataset.origem !== filtroTempo; });
    },
    'modo-compositor': (el) => {
      const t = $('#texto-msg');
      const texto = t ? t.value : '';
      estado.modo = el.dataset.modo;
      CRM.render();
      const novo = $('#texto-msg');
      if (novo) { novo.value = texto; novo.focus(); }
    },
    mencionar: (el) => {
      const t = $('#texto-msg');
      if (!t) return;
      const ins = '@' + primeiroNome(el.dataset.nome) + ' ';
      const ini = t.selectionStart == null ? t.value.length : t.selectionStart;
      const fim = t.selectionEnd == null ? ini : t.selectionEnd;
      const antes = t.value.slice(0, ini);
      const sep = antes && !/\s$/.test(antes) ? ' ' : '';
      t.value = antes + sep + ins + t.value.slice(fim);
      const pos = (antes + sep + ins).length;
      t.focus();
      t.setSelectionRange(pos, pos);
    },
    'resposta-rapida': (el) => {
      const r = RAPIDAS.find((x) => x.id === el.dataset.rapida);
      const t = $('#texto-msg');
      if (!r || !t) return;
      t.value = r.texto;
      estado.anexo = anexoDe(r);
      const det = el.closest('details');
      if (det) det.open = false;
      const form = t.closest('form');
      const velho = $('.anexo-chip', form);
      if (velho) velho.remove();
      if (estado.anexo) t.insertAdjacentHTML('beforebegin', anexoChipHTML(estado.anexo));
      t.focus();
    },
    'remover-anexo': (el) => {
      estado.anexo = null;
      const chip = el.closest('.anexo-chip');
      if (chip) chip.remove();
      const t = $('#texto-msg');
      if (t) t.focus();
    },
  });
  Object.assign(CRM.extras.mudancas, {
    visao: (el) => {
      if (el.value === '') return;
      aplicarVisao(el.value);
      CRM.salvar();
      CRM.render();
      const s = $('[data-change="visao"]');
      if (s) s.focus();
    },
    documento: (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      if (!n) return;
      const i = +el.dataset.i;
      n.documentos = documentosDe(n).slice();
      n.documentos[i] = el.checked;
      CRM.evento(n, `${el.checked ? 'Recebeu' : 'Desmarcou'}: ${DOCUMENTOS[i]}.`);
      CRM.salvar();
      CRM.render();
      CRM.ui.atualizarGaveta(n);
      const b = $(`#gaveta [data-change="documento"][data-i="${i}"]`);
      if (b) b.focus();
    },
  });
})();
