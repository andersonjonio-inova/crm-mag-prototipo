/*
 * Página de entrada, tela de Aprovações e regras de atendimento
 * (prazo de resposta, horário de atendimento, horário de silêncio e tentativas de follow-up).
 * As cores de alerta do prazo de resposta saem daqui e aparecem no funil, nas conversas e no Meu dia.
 * As telas (telas.js) chamam CRM.entrada, CRM.aprov e CRM.atendimento; as ações entram em CRM.extras.
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const { D, HORA, DIA, esc, frente, unidade, perfil, contato, unidadeAtiva, iniciais, primeiroNome } = CRM;
  const $ = (s, r) => (r || document).querySelector(s);
  const ic = (nome, tam) => CRM.icone(nome, tam);
  const ehGestao = (p) => p.papel === 'manager' || p.papel === 'admin';
  CRM.telas = CRM.telas || {};

  /* =================== Marca =================== */

  // Símbolo de exemplo, no verde da marca. Na implantação entra o arquivo oficial do MAG.
  CRM.logoMAG = (tam) => `<svg class="logo-mag" viewBox="0 0 64 64" width="${tam || 32}" height="${tam || 32}" aria-hidden="true" focusable="false">
      <path d="M49 7a30 30 0 0 1 6 36" fill="none" stroke="#1FE03F" stroke-width="4" stroke-linecap="round"/>
      <circle cx="29" cy="29" r="23" fill="#1FE03F"/>
      <path d="M16 40V18h6l7 12 7-12h6v22h-6V29l-7 11-7-11v11z" fill="#062C63"/>
      <path d="M17 60h24M29 53v7" fill="none" stroke="#1FE03F" stroke-width="4" stroke-linecap="round"/>
    </svg>`;

  /* =================== Atendimento: prazos, horários e follow-up =================== */

  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  // Valores de exemplo, para a gerência de cada unidade ajustar. Águas Claras não atende aos sábados.
  function padrao(u) {
    const horario = {};
    for (let d = 0; d < 7; d++) horario[d] = { atende: d >= 1 && d <= 5, abre: '08:00', fecha: '18:00' };
    horario[6] = { atende: u === 'an', abre: '08:00', fecha: '12:00' };
    return { primeiraMin: 15, seguinteMin: 60, horario, silencio: { depois: '20:00', antes: '08:00', domingo: true }, tentativas: 3 };
  }
  function atend(u) {
    const s = (CRM.S.atendimento = CRM.S.atendimento || {});
    if (!s[u]) s[u] = padrao(u);
    return s[u];
  }
  const minutos = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };

  // Minutos entre dois instantes, contando só o horário de atendimento da unidade.
  function minutosUteis(de, ate, cfg) {
    let total = 0;
    const d = new Date(de);
    d.setHours(0, 0, 0, 0);
    for (let i = 0; i < 90 && d.getTime() <= ate; i++) {
      const h = cfg.horario[d.getDay()];
      if (h.atende) {
        const abre = d.getTime() + minutos(h.abre) * 6e4;
        const fecha = d.getTime() + minutos(h.fecha) * 6e4;
        total += Math.max(0, Math.min(ate, fecha) - Math.max(de, abre));
      }
      d.setDate(d.getDate() + 1);
    }
    return total / 6e4;
  }
  function abertoAgora(cfg, ms) {
    const d = new Date(ms || Date.now());
    const h = cfg.horario[d.getDay()];
    const m = d.getHours() * 60 + d.getMinutes();
    return h.atende && m >= minutos(h.abre) && m < minutos(h.fecha);
  }
  const fmtMin = (m) => {
    const v = Math.max(1, Math.round(m));
    if (v < 60) return `${v} min`;
    const h = Math.round(v / 60);
    return h < 10 ? `${h} h` : `${h} h de atendimento`;
  };

  /*
   * Prazo de resposta de um card: há quanto tempo (em horário de atendimento) a família espera
   * e em que faixa isso cai. Na metade do prazo, amarelo; no fim, vermelho e avisa quem atende;
   * no dobro, avisa a gerência.
   */
  const NIVEIS = {
    ok: 'No prazo',
    pausa: 'Prazo em pausa',
    atencao: 'Metade do prazo',
    vencido: 'Prazo vencido',
    gerencia: 'Gerência avisada',
  };
  function prazo(n) {
    const msgs = CRM.S.mensagens[n.id];
    if (n.status !== 'aberto' || !msgs || !CRM.aguardandoEquipe(n)) return null;
    let desde = null;
    let teveEquipe = false;
    for (let i = msgs.length - 1; i >= 0; i--) {
      const m = msgs[i];
      if (m.de === 'equipe') { teveEquipe = true; break; }
      if (m.de === 'familia') desde = m.em;
    }
    if (desde == null) return null;
    const cfg = atend(n.unidade);
    const limite = teveEquipe ? cfg.seguinteMin : cfg.primeiraMin;
    const esperou = minutosUteis(desde, Date.now(), cfg);
    let nivel = esperou >= 2 * limite ? 'gerencia' : esperou >= limite ? 'vencido' : esperou >= limite / 2 ? 'atencao' : 'ok';
    if (nivel === 'ok' && !abertoAgora(cfg)) nivel = 'pausa';
    const texto = {
      ok: `No prazo: ${fmtMin(esperou)} de ${fmtMin(limite)}`,
      pausa: 'Fora do horário: prazo em pausa',
      atencao: `Metade do prazo: ${fmtMin(esperou)} de ${fmtMin(limite)}`,
      vencido: `Prazo vencido há ${fmtMin(esperou - limite)}`,
      gerencia: `Prazo vencido há ${fmtMin(esperou - limite)}`,
    }[nivel];
    return { nivel, texto, esperou, limite, primeira: !teveEquipe };
  }
  const ICONE_NIVEL = { ok: 'ok', pausa: 'relogio', atencao: 'relogio', vencido: 'alerta', gerencia: 'alerta' };
  const seloPrazoHTML = (pz) => (pz ? `<span class="selo selo-sla-${pz.nivel}">${ic(ICONE_NIVEL[pz.nivel], 14)}${esc(pz.texto)}</span>` : '');
  const estourado = (pz) => !!pz && (pz.nivel === 'vencido' || pz.nivel === 'gerencia');

  // Legenda das cores de alerta, para o funil e as configurações.
  const legendaHTML = () => `<ul class="legenda-alertas" aria-label="Cores de alerta">
      <li><span class="selo selo-sla-ok">${ic('ok', 14)}No prazo</span></li>
      <li><span class="selo selo-sla-atencao">${ic('relogio', 14)}Metade do prazo</span></li>
      <li><span class="selo selo-sla-vencido">${ic('alerta', 14)}Prazo vencido</span></li>
      <li><span class="selo selo-sla-gerencia">${ic('alerta', 14)}Gerência avisada</span></li>
      <li><span class="selo selo-frio">${ic('frio', 14)}Esfriando</span></li>
      <li><span class="selo selo-aprovacao">Aguardando aprovação</span></li>
    </ul>`;

  // Empurra um envio automático para fora do horário de silêncio da unidade.
  function ajustarSilencio(ms, u) {
    const s = atend(u).silencio;
    const d = new Date(ms);
    const noInicio = (x) => { x.setHours(0, minutos(s.antes), 0, 0); };
    for (let i = 0; i < 8; i++) {
      const m = d.getHours() * 60 + d.getMinutes();
      if (s.domingo && d.getDay() === 0) { d.setDate(d.getDate() + 1); noInicio(d); continue; }
      if (m >= minutos(s.depois)) { d.setDate(d.getDate() + 1); noInicio(d); continue; }
      if (m < minutos(s.antes)) { noInicio(d); continue; }
      break;
    }
    return d.getTime();
  }

  const PASSOS_FOLLOWUP = [
    'Esfriou: mensagem automática curta, com texto aprovado pela coordenação',
    '+2 dias: retomada sugerida pela IA (quem atende revisa e envia)',
    '+3 dias: tarefa de ligar para a família',
    '+4 dias: nova retomada sugerida pela IA',
    '+5 dias: última mensagem automática',
  ];

  function configHTML(u) {
    const cfg = atend(u);
    const aberto = abertoAgora(cfg);
    const num = (campo, rotulo, ajuda) => `<label class="campo campo-curto">${rotulo}
        <span class="campo-unidade"><input type="number" min="1" max="600" step="1" value="${cfg[campo]}" data-change="atend-num" data-campo="${campo}" data-k="num-${campo}"> minutos</span>
        ${ajuda ? `<span class="campo-ajuda">${ajuda}</span>` : ''}</label>`;
    return `<section aria-labelledby="cfg-atend" id="cfg-atendimento">
        <h2 id="cfg-atend">Atendimento e follow-up</h2>
        <p class="secao-intro">Regras do ${esc(unidade(u).nome)}. Valem na hora, e cada mudança fica no registro de auditoria. Os valores iniciais são exemplos para a gerência ajustar.</p>
        <div class="atend-grade">
          <article class="atend-bloco">
            <h3>Prazo para responder</h3>
            <p class="nota">Conta só o horário de atendimento. Uma mensagem às 22h começa a contar quando a unidade abre.</p>
            <div class="atend-linha">
              ${num('primeiraMin', 'Primeira mensagem de uma família')}
              ${num('seguinteMin', 'Mensagens seguintes')}
            </div>
            <p class="nota">Na metade do prazo o card fica amarelo. No fim, fica vermelho e avisa quem atende. No dobro, avisa a gerência.</p>
            ${legendaHTML()}
          </article>

          <article class="atend-bloco">
            <h3>Horário de atendimento</h3>
            <p class="nota">É a base dos prazos de resposta. Agora a unidade está <strong class="${aberto ? 'txt-ok' : 'txt-pausa'}">${aberto ? 'aberta' : 'fechada'}</strong>.</p>
            <table class="tabela-horario">
              <caption class="visualmente-oculto">Horário de atendimento por dia da semana</caption>
              <thead><tr><th scope="col">Dia</th><th scope="col">Atende</th><th scope="col">Abre às</th><th scope="col">Fecha às</th></tr></thead>
              <tbody>${[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const h = cfg.horario[d];
                return `<tr>
                  <th scope="row">${DIAS[d]}</th>
                  <td><label class="opcao"><input type="checkbox" data-change="atend-dia" data-dia="${d}" data-campo="atende" data-k="dia-${d}-atende" ${h.atende ? 'checked' : ''}><span>${h.atende ? 'Atende' : 'Fechado'}</span></label></td>
                  <td><input type="time" aria-label="${DIAS[d]}, abre às" value="${h.abre}" data-change="atend-dia" data-dia="${d}" data-campo="abre" data-k="dia-${d}-abre" ${h.atende ? '' : 'disabled'}></td>
                  <td><input type="time" aria-label="${DIAS[d]}, fecha às" value="${h.fecha}" data-change="atend-dia" data-dia="${d}" data-campo="fecha" data-k="dia-${d}-fecha" ${h.atende ? '' : 'disabled'}></td>
                </tr>`;
              }).join('')}</tbody>
            </table>
          </article>

          <article class="atend-bloco">
            <h3>Follow-up</h3>
            <p class="nota">Quando uma família para de responder além do prazo da etapa, o sistema retoma o contato. A retomada para sozinha se a família responder, mudar de etapa ou pedir para sair.</p>
            <label class="campo campo-curto">Quantas tentativas por família, no máximo?
              <select data-change="atend-num" data-campo="tentativas" data-k="num-tentativas">${[1, 2, 3, 4, 5].map((t) => `<option value="${t}" ${t === cfg.tentativas ? 'selected' : ''}>${t} ${t === 1 ? 'tentativa' : 'tentativas'}</option>`).join('')}</select></label>
            <p class="atend-como"><strong>Como fica:</strong></p>
            <ol class="atend-passos">${PASSOS_FOLLOWUP.slice(0, cfg.tentativas).map((t) => `<li>${esc(t)}</li>`).join('')}
              <li class="atend-passo-fim">Sem resposta 7 dias depois da última tentativa: o sistema sugere marcar como perdido (“Sem retorno”)</li></ol>
            <p class="nota">Texto escrito pela IA nunca sai sem o clique de quem atende.</p>
          </article>

          <article class="atend-bloco">
            <h3>Horário de silêncio</h3>
            <p class="nota">Nesse período o sistema não envia nada por conta própria: follow-up, lembrete e campanha ficam para o próximo horário permitido. Quem atende continua podendo responder.</p>
            <div class="atend-linha">
              <label class="campo campo-curto">Não enviar depois das<input type="time" value="${cfg.silencio.depois}" data-change="atend-silencio" data-campo="depois" data-k="sil-depois"></label>
              <label class="campo campo-curto">nem antes das<input type="time" value="${cfg.silencio.antes}" data-change="atend-silencio" data-campo="antes" data-k="sil-antes"></label>
            </div>
            <label class="opcao"><input type="checkbox" data-change="atend-silencio" data-campo="domingo" data-k="sil-domingo" ${cfg.silencio.domingo ? 'checked' : ''}> Nada aos domingos</label>
            <p class="nota">Um envio que venceria agora sairia ${esc(CRM.quando(ajustarSilencio(Date.now(), u)))}.</p>
          </article>
        </div>
      </section>`;
  }

  function depoisDeConfigurar(u, oQue, chave) {
    CRM.auditar(`Configuração de atendimento: ${oQue}`, 'Configurações', u);
    CRM.salvar();
    CRM.render();
    const el = chave && $(`[data-k="${chave}"]`);
    if (el) el.focus({ preventScroll: true });
    CRM.avisar(`Salvo: ${oQue}.`);
  }

  CRM.atendimento = { de: atend, prazo, seloPrazoHTML, estourado, legendaHTML, ajustarSilencio, configHTML, NIVEIS };

  /* =================== Aprovações =================== */

  const TIPOS = {
    'condição de bolsa': { rotulo: 'Bolsa', titulo: 'Condição de bolsa' },
    'pedido de desconto': { rotulo: 'Desconto', titulo: 'Pedido de desconto' },
    'reserva de vaga': { rotulo: 'Vaga', titulo: 'Reserva de vaga' },
  };
  const tipoDe = (assunto) => TIPOS[assunto] || { rotulo: 'Pedido', titulo: assunto.charAt(0).toUpperCase() + assunto.slice(1) };

  // Pedidos de exemplo, para a tela não abrir vazia: dois esperando decisão e um já decidido em cada unidade.
  function semear() {
    if (CRM.S.aprovSemeadas) return;
    CRM.S.aprovSemeadas = true;
    const agora = Date.now();
    D.UNIDADES.forEach((u) => {
      const livres = CRM.S.negocios.filter((n) => n.unidade === u.id && n.status === 'aberto' && !n.destaque && n.dono && !n.aguardandoAprovacao && !n.decisao
        && n.etapa === frente(n.frente).etapas.length - 2);
      const pedir = (n, assunto, detalhe, horas) => {
        n.aguardandoAprovacao = assunto;
        n.pedidoAprovacao = { assunto, detalhe, por: n.dono, em: agora - horas * HORA };
        n.eventos.push({ em: agora - horas * HORA, por: n.dono, texto: `Pediu aprovação da gerência: ${assunto}. ${detalhe}`, origem: 'pessoa' });
      };
      const [a, b] = livres;
      const c = livres.slice(2).find((n) => n.frente === 'prepcm');
      if (a) pedir(a, 'pedido de desconto', 'A família tem outro filho no MAG e pergunta se há desconto de irmão.', 5);
      if (b) pedir(b, 'reserva de vaga', 'A família pede para segurar a vaga da tarde até sexta, quando sai o resultado de outra escola.', 26);
      if (c) {
        pedir(c, 'condição de bolsa', 'A família quer saber se existe uma bolsa mínima para quem fizer a prova.', 34);
        const gerente = D.GERENTE[u.id];
        const texto = CRM.CONDICOES['condição de bolsa'].aprova;
        c.aguardandoAprovacao = false;
        c.decisao = { aprovado: true, assunto: 'condição de bolsa', texto, paraFamilia: null, em: agora - 30 * HORA, por: gerente, via: 'CRM' };
        c.eventos.push({ em: agora - 30 * HORA, por: gerente, texto: 'Aprovou: condição de bolsa.', origem: 'pessoa' });
      }
    });
    CRM.salvar();
  }
  semear();
  const restaurarOriginal = CRM.restaurar;
  CRM.restaurar = function () {
    const entrou = CRM.S.ui.entrou;
    restaurarOriginal();
    CRM.S.ui.entrou = entrou;
    semear();
    CRM.salvar();
  };

  function pedidos(p, u) {
    let lista = CRM.negociosDaUnidade(p, u).filter((n) => n.aguardandoAprovacao || (n.decisao && n.pedidoAprovacao));
    if (!ehGestao(p)) lista = lista.filter((n) => n.dono === p.nome || (n.pedidoAprovacao && n.pedidoAprovacao.por === p.nome));
    const quandoPediu = (n) => (n.pedidoAprovacao ? n.pedidoAprovacao.em : 0);
    return {
      pendentes: lista.filter((n) => n.aguardandoAprovacao).sort((x, y) => quandoPediu(x) - quandoPediu(y)),
      decididos: lista.filter((n) => !n.aguardandoAprovacao).sort((x, y) => y.decisao.em - x.decisao.em),
    };
  }
  const pendentesDaUnidade = (p, u) => (ehGestao(p) ? pedidos(p, u).pendentes.length : 0);

  // Há quanto tempo o pedido espera: até 4 h neutro, até 24 h amarelo, depois vermelho (faixas de exemplo).
  function esperaHTML(n) {
    const em = n.pedidoAprovacao ? n.pedidoAprovacao.em : Date.now();
    const horas = (Date.now() - em) / HORA;
    const nivel = horas >= 24 ? 'vencido' : horas >= 4 ? 'atencao' : 'ok';
    return `<span class="selo selo-sla-${nivel}">${ic(nivel === 'ok' ? 'relogio' : ICONE_NIVEL[nivel], 14)}Esperando decisão ${esc(CRM.rel(em))}</span>`;
  }

  function pedidoHTML(n, p) {
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    const pendente = !!n.aguardandoAprovacao;
    const assunto = pendente ? n.aguardandoAprovacao : n.decisao.assunto;
    const tipo = tipoDe(assunto);
    const ped = n.pedidoAprovacao || { por: n.dono, em: null, detalhe: '' };
    const cond = CRM.CONDICOES[assunto];
    const falas = CRM.mensagensDe(n).filter((m) => m.de === 'familia' || m.de === 'equipe').slice(-4);
    const dec = n.decisao;
    const gerente = D.GERENTE[n.unidade];
    return `<li><article class="pedido pedido-${pendente ? 'pendente' : dec.aprovado ? 'ok' : 'nao'}" aria-labelledby="ped-${n.id}">
        <header class="pedido-cab">
          <h2 id="ped-${n.id}">${esc(tipo.titulo)}</h2>
          <span class="selo selo-tipo">${esc(tipo.rotulo)}</span>
          ${pendente ? esperaHTML(n) : `<span class="selo ${dec.aprovado ? 'selo-sla-ok' : 'selo-sla-vencido'}">${ic(dec.aprovado ? 'ok' : 'falha', 14)}${dec.aprovado ? 'Aprovado' : 'Recusado'}</span>`}
        </header>
        <p class="pedido-meta"><button type="button" class="link" data-acao="abrir-negocio" data-id="${n.id}">${esc(c.responsavel)}</button> · ${esc(CRM.alunoSerie(c))} · ${esc(f.nome)}: ${esc(f.etapas[n.etapa].nome)} · pedido por ${esc(ped.por || 'equipe')}${ped.em ? ', ' + esc(CRM.rel(ped.em)) : ''}</p>
        ${ped.detalhe ? `<p class="pedido-detalhe">${esc(ped.detalhe)}</p>` : ''}
        ${falas.length ? `<details class="pedido-conversa"><summary>Ver o trecho da conversa</summary>
          <ol class="mini-conversa">${falas.map((m) => `<li class="mini-${m.de}"><span class="meta">${m.de === 'familia' ? esc(primeiroNome(c.responsavel)) : esc(primeiroNome(m.por || 'Equipe'))}, ${esc(CRM.quando(m.em))}</span> ${esc(CRM.textoMsg(m))}</li>`).join('')}</ol></details>` : ''}
        ${pendente && ehGestao(p) ? `<div class="pedido-decisao">
            <label class="campo" for="ped-texto-${n.id}">O que posso dizer à família?
              <textarea id="ped-texto-${n.id}" rows="2" placeholder="${esc(cond ? cond.aprova : 'Ex.: pode segurar a vaga até sexta, às 18h.')}"></textarea>
              <span class="campo-ajuda">Quem atende recebe este texto junto com a sua decisão, e a IA passa a sugerir só ele. Em branco, vai a orientação padrão.</span></label>
            <div class="acoes-linha">
              <button type="button" class="btn-primario" data-acao="decidir-pedido" data-id="${n.id}" data-ok="1">${ic('ok', 16)}Aprovar</button>
              <button type="button" class="btn btn-recusar" data-acao="decidir-pedido" data-id="${n.id}" data-ok="0">${ic('falha', 16)}Recusar</button>
              <button type="button" class="btn-texto" data-acao="abrir-conversa" data-id="${n.id}">Abrir a conversa</button>
            </div>
          </div>` : ''}
        ${pendente && !ehGestao(p) ? `<p class="nota">${esc(gerente)} recebeu o pedido. A IA não oferece nada à família até a decisão.</p>` : ''}
        ${!pendente ? `<div class="decisao decisao-${dec.aprovado ? 'ok' : 'nao'}">${ic(dec.aprovado ? 'ok' : 'falha', 16)}<span><strong>${dec.aprovado ? 'Aprovado' : 'Recusado'} por ${esc(dec.por)}${dec.via === 'WhatsApp' ? ' pelo WhatsApp' : ''}</strong>, ${esc(CRM.quando(dec.em))}.
            ${dec.paraFamilia ? `<span class="decisao-texto">Texto para a família: “${esc(dec.paraFamilia)}”</span>` : `<span class="decisao-texto">Orientação: ${esc(dec.texto)}</span>`}</span></div>
          <div class="acoes-linha"><button type="button" class="btn" data-acao="abrir-conversa" data-id="${n.id}">${ic('conversas', 16)}Responder à família</button></div>` : ''}
      </article></li>`;
  }

  CRM.telas.aprovacoes = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const gestao = ehGestao(p);
    const { pendentes, decididos } = pedidos(p, u);
    const filtro = CRM.S.ui.filtroAprovacoes === 'todos' ? 'todos' : 'pendentes';
    const lista = filtro === 'todos' ? [...pendentes, ...decididos] : pendentes;
    const html = `<div class="aprovacoes">
        <div class="cabecalho-secao">
          <p>Bolsa, desconto e vaga: a IA não decide. ${gestao ? 'A equipe pede, e você responde com o texto que pode ir para a família.' : 'Você pede pelo card ou pela conversa, e a gerência responde com o texto que pode ir para a família.'}</p>
          <div class="filtro-conversas" role="group" aria-label="Filtrar pedidos">
            <button type="button" class="filtro-pilula" data-acao="filtro-aprovacoes" data-filtro="pendentes" aria-pressed="${filtro === 'pendentes'}">Esperando decisão (${pendentes.length})</button>
            <button type="button" class="filtro-pilula" data-acao="filtro-aprovacoes" data-filtro="todos" aria-pressed="${filtro === 'todos'}">Todos (${pendentes.length + decididos.length})</button>
          </div>
        </div>
        ${lista.length ? `<ol class="pedidos">${lista.map((n) => pedidoHTML(n, p)).join('')}</ol>` : `<div class="vazio">
          <h2>${gestao ? 'Nenhum pedido esperando você' : 'Nenhum pedido seu em aberto'}</h2>
          <p>${gestao ? 'Quando alguém da equipe pedir bolsa, desconto ou vaga, o pedido aparece aqui, com o trecho da conversa.' : 'Para pedir, abra o card da família e use “Pedir aprovação da gerência”.'}</p>
          ${decididos.length ? '<button type="button" class="btn" data-acao="filtro-aprovacoes" data-filtro="todos">Ver os já decididos</button>' : ''}
        </div>`}
        <p class="nota">Cada pedido e cada decisão ficam no registro de auditoria e na linha do tempo do card.</p>
      </div>`;
    return { html };
  };

  function pedirPeloCard(id) {
    const n = CRM.abrirNegocio(id);
    if (!n || n.status !== 'aberto' || n.aguardandoAprovacao) return;
    const c = contato(n.contatoId);
    const gerente = D.GERENTE[n.unidade];
    CRM.dialogo({
      titulo: `Pedir aprovação para ${c.responsavel}`,
      aviso: `${esc(gerente)} decide em Aprovações e devolve o texto que pode ir para a família. Até lá, a IA não oferece nada.`,
      corpo: `<fieldset class="campo"><legend>O que a família pediu?</legend>
          ${Object.entries(TIPOS).map(([k, t]) => `<label class="opcao"><input type="radio" name="assunto" value="${esc(k)}"> ${esc(t.rotulo)}</label>`).join('')}
        </fieldset>
        <label class="campo">Conte o pedido em uma frase<textarea name="detalhe" rows="2" placeholder="Ex.: tem irmão no 8º ano e pergunta se há desconto."></textarea></label>`,
      confirmar: 'Enviar pedido',
      aoConfirmar: (fd) => {
        const assunto = fd.get('assunto');
        const detalhe = (fd.get('detalhe') || '').trim();
        if (!assunto) return 'Escolha se o pedido é de bolsa, desconto ou vaga.';
        if (detalhe.length < 8) return 'Conte o pedido em uma frase, para a gerência decidir sem abrir a conversa.';
        CRM.pedirAprovacao(n, assunto, detalhe);
        CRM.ui.atualizarGaveta(n);
        CRM.render();
        CRM.avisar(`Pedido enviado para ${gerente}. Acompanhe em Aprovações.`);
        return null;
      },
    });
  }

  CRM.aprov = { pendentesDaUnidade, TIPOS, tipoDe };

  /* =================== Página de entrada =================== */

  const GRUPOS = [['agent', 'Consultoria'], ['manager', 'Gerência'], ['admin', 'Diretoria'], ['viewer', 'Somente leitura']];
  const COMECE = {
    agent: 'Meu dia: quem está esperando você, por ordem de urgência.',
    manager: 'Meu dia da equipe; depois Aprovações.',
    admin: 'Painel do grupo; depois Configurações (papéis e regras de atendimento).',
    viewer: 'Funil da unidade.',
  };
  const telaInicial = (p) => (p.papel === 'admin' ? 'painel' : p.papel === 'viewer' ? 'funil' : 'meudia');
  const ondeAtua = (p) => (p.unidades.length > 1 ? 'Todas as unidades' : unidade(p.unidades[0]).curto);
  let emFoco = null;

  // Cada visita começa pela página de entrada. Recarregar a mesma aba mantém a pessoa dentro.
  const SESSAO = 'crmag-entrou';
  const naSessao = () => { try { return sessionStorage.getItem(SESSAO) === '1'; } catch (e) { return false; } };
  const marcarSessao = (sim) => { try { if (sim) sessionStorage.setItem(SESSAO, '1'); else sessionStorage.removeItem(SESSAO); } catch (e) { /* navegação privada */ } };
  if (!naSessao()) CRM.S.ui.entrou = false;

  function detalheHTML(p) {
    const r = D.PAPEIS[p.papel];
    return `<p class="entrada-rotulo">O que ${esc(primeiroNome(p.nome))} vê e faz</p>
      <h3>${esc(p.cargo || r.nome)}</h3>
      <p class="entrada-onde">${esc(p.unidades.map((u) => unidade(u).curto).join(' e '))}</p>
      <p>${esc(r.resumo)}</p>
      <p class="entrada-comece"><strong>Comece por:</strong> ${esc(COMECE[p.papel])}</p>
      <p class="entrada-pode">${ic('ok', 16)}Pode</p>
      <ul class="entrada-lista">${r.pode.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="entrada-naopode">${ic('falha', 16)}Não pode</p>
      <ul class="entrada-lista">${r.naoPode.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }

  function entradaHTML() {
    const foco = D.PERFIS.find((p) => p.id === emFoco) || D.PERFIS.find((p) => p.id === CRM.S.ui.perfilId) || D.PERFIS[0];
    emFoco = foco.id;
    return `<div class="entrada-marca">
        <div class="entrada-logo">${CRM.logoMAG(62)}<span><span class="entrada-logo-nome">Mag</span><span class="entrada-logo-sub">Educacional</span></span></div>
        <div class="entrada-chamada">
          <p class="entrada-produto"><span class="marca-cr">CR</span>MAG</p>
          <h1>Nenhuma família <span class="entrada-verde">sem resposta.</span></h1>
          <p>O Meu dia mostra quem atender agora, o follow-up não deixa ninguém esfriar e a IA só responde o que a escola validou.</p>
          <ul class="entrada-unidades">${D.UNIDADES.map((u) => `<li>${esc(u.curto)}</li>`).join('')}</ul>
        </div>
      </div>
      <main class="entrada-conteudo" id="entrada-principal">
        <header class="entrada-cab">
          <div><p class="entrada-rotulo"><span class="cr-verde">CR</span>MAG · CRM de atendimento e matrículas</p><h2>Entrar</h2></div>
          <button type="button" class="btn-primario" data-acao="entrar-conta">${ic('seta', 18)}Entrar com minha conta</button>
        </header>
        <section class="entrada-atalho" aria-labelledby="entrada-como">
          <p class="entrada-selo">${ic('alerta', 14)}Só no protótipo</p>
          <h2 id="entrada-como">Entrar como…</h2>
          <p>Clique em uma pessoa para entrar com o perfil dela, sem senha. Passe o mouse para ver o que o perfil pode fazer. Este atalho não existe no sistema de verdade, e todos os dados aqui são fictícios.</p>
          <div class="entrada-grade">
            <div class="entrada-pessoas">${GRUPOS.map(([papel, nome]) => {
              const gente = D.PERFIS.filter((p) => p.papel === papel);
              if (!gente.length) return '';
              return `<h3 class="entrada-grupo">${esc(nome)}</h3>
                <ul>${gente.map((p) => `<li><button type="button" class="entrada-pessoa" data-acao="entrar-como" data-perfil="${p.id}" ${p.id === foco.id ? 'data-foco="1"' : ''}>
                  <span class="avatar ${papel === 'agent' ? '' : 'avatar-' + papel}" aria-hidden="true">${esc(iniciais(p.nome))}</span>
                  <span class="entrada-pessoa-texto"><span class="entrada-pessoa-nome">${esc(p.nome)}</span><span class="entrada-pessoa-cargo">${esc(p.cargo || D.PAPEIS[papel].nome)}</span></span>
                  <span class="selo">${esc(ondeAtua(p))}</span>
                </button></li>`).join('')}</ul>`;
            }).join('')}</div>
            <aside class="entrada-detalhe" id="entrada-detalhe" aria-live="polite">${detalheHTML(foco)}</aside>
          </div>
        </section>
        <p class="entrada-pe">MAG Educacional · acesso restrito à equipe · protótipo com dados fictícios</p>
      </main>`;
  }

  // Passar o mouse ou focar uma pessoa mostra, ao lado, o que o perfil dela pode fazer.
  const caixa = $('#entrada');
  function focar(e) {
    const b = e.target.closest && e.target.closest('.entrada-pessoa');
    if (!b || b.dataset.perfil === emFoco) return;
    emFoco = b.dataset.perfil;
    caixa.querySelectorAll('.entrada-pessoa').forEach((x) => { if (x === b) x.dataset.foco = '1'; else delete x.dataset.foco; });
    $('#entrada-detalhe').innerHTML = detalheHTML(D.PERFIS.find((p) => p.id === emFoco));
  }
  if (caixa) {
    caixa.addEventListener('mouseover', focar);
    caixa.addEventListener('focusin', focar);
  }

  CRM.entrada = { html: entradaHTML, marcarSessao };

  /* =================== Ações =================== */

  CRM.extras = CRM.extras || { acoes: {}, mudancas: {}, entradas: {}, formularios: {} };
  Object.assign(CRM.extras.acoes, {
    'entrar-como': (el) => {
      const p = D.PERFIS.find((x) => x.id === el.dataset.perfil);
      if (!p) return;
      CRM.S.ui.entrou = true;
      CRM.ir({ perfil: p.id, tela: telaInicial(p) });
      window.scrollTo(0, 0);
      if (CRM.guia && CRM.guia.primeiraVisita) CRM.guia.primeiraVisita();
    },
    'entrar-conta': () => CRM.avisar('No protótipo não há senha: escolha uma pessoa em “Entrar como…”. No sistema, este botão abre o login da equipe.'),
    sair: () => {
      CRM.S.ui.entrou = false;
      marcarSessao(false);
      emFoco = CRM.S.ui.perfilId;
      if (CRM.fecharRoteiro) CRM.fecharRoteiro();
      ['#gaveta', '#dialogo', '#guia'].forEach((s) => { const d = $(s); if (d && d.open) d.close(); });
      CRM.salvar();
      CRM.render();
      window.scrollTo(0, 0);
      const b = $('.entrada-pessoa[data-foco]');
      if (b) b.focus();
    },
    'filtro-aprovacoes': (el) => { CRM.S.ui.filtroAprovacoes = el.dataset.filtro; CRM.salvar(); CRM.render(); },
    'decidir-pedido': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      if (!n || !n.aguardandoAprovacao) return;
      const c = contato(n.contatoId);
      const aprovado = el.dataset.ok === '1';
      const campo = el.closest('.pedido').querySelector('textarea');
      const texto = campo ? campo.value.trim() : '';
      CRM.decidirAprovacao(n, aprovado, texto ? { texto, paraFamilia: texto } : null);
      CRM.render();
      CRM.avisar(`${aprovado ? 'Aprovado' : 'Recusado'}. ${n.dono ? primeiroNome(n.dono) + ' recebeu' : 'Quem atende recebe'} a decisão na conversa de ${c.responsavel}.`);
    },
    'pedir-aprovacao-card': (el) => pedirPeloCard(el.dataset.id),
    'ir-aprovacoes': () => CRM.ir({ tela: 'aprovacoes' }),
    'ir-atendimento': () => {
      CRM.ir({ tela: 'config' });
      const s = $('#cfg-atendimento');
      if (s) s.scrollIntoView({ block: 'start' });
    },
  });

  Object.assign(CRM.extras.mudancas, {
    'atend-num': (el) => {
      const u = unidadeAtiva();
      const cfg = atend(u);
      const campo = el.dataset.campo;
      const max = campo === 'tentativas' ? 5 : 600;
      const v = Math.round(Number(el.value));
      if (!Number.isFinite(v) || v < 1 || v > max) {
        el.value = cfg[campo];
        return CRM.avisar(campo === 'tentativas' ? 'Escolha de 1 a 5 tentativas.' : 'Informe um prazo de 1 a 600 minutos.');
      }
      if (v === cfg[campo]) return;
      cfg[campo] = v;
      const nome = { primeiraMin: `primeira resposta em até ${v} min`, seguinteMin: `respostas seguintes em até ${v} min`, tentativas: `até ${v} ${v === 1 ? 'tentativa' : 'tentativas'} de follow-up` }[campo];
      depoisDeConfigurar(u, nome, el.dataset.k);
    },
    'atend-dia': (el) => {
      const u = unidadeAtiva();
      const h = atend(u).horario[+el.dataset.dia];
      const campo = el.dataset.campo;
      const dia = DIAS[+el.dataset.dia].toLowerCase();
      if (campo === 'atende') {
        h.atende = el.checked;
        return depoisDeConfigurar(u, `${dia} ${h.atende ? `atende das ${h.abre} às ${h.fecha}` : 'sem atendimento'}`, el.dataset.k);
      }
      const novo = Object.assign({}, h, { [campo]: el.value });
      if (!el.value || minutos(novo.abre) >= minutos(novo.fecha)) {
        el.value = h[campo];
        return CRM.avisar('O horário de abrir precisa ser antes do de fechar.');
      }
      h[campo] = el.value;
      depoisDeConfigurar(u, `${dia} das ${h.abre} às ${h.fecha}`, el.dataset.k);
    },
    'atend-silencio': (el) => {
      const u = unidadeAtiva();
      const s = atend(u).silencio;
      const campo = el.dataset.campo;
      if (campo === 'domingo') {
        s.domingo = el.checked;
        return depoisDeConfigurar(u, s.domingo ? 'nada aos domingos' : 'envios liberados aos domingos', el.dataset.k);
      }
      const novo = Object.assign({}, s, { [campo]: el.value });
      if (!el.value || minutos(novo.antes) >= minutos(novo.depois)) {
        el.value = s[campo];
        return CRM.avisar('O silêncio começa à noite e termina de manhã: a hora de “antes das” precisa ser menor que a de “depois das”.');
      }
      s[campo] = el.value;
      depoisDeConfigurar(u, `silêncio depois das ${s.depois} e antes das ${s.antes}`, el.dataset.k);
    },
  });
})();
