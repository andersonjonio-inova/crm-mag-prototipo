/*
 * Meu dia e Agenda.
 * Agenda: Prova de Bolsas, visitas, diagnósticos e aulas experimentais do PAS,
 * com vagas, lembrete na véspera e a IA que oferece e reserva horário na conversa.
 * No DeskcommCRM, a agenda com tipos de agendamento e a IA que marca horário já existem
 * (docs/agenda-configuracao.md). A fila "Meu dia" é desenvolvimento nosso, com dados que o sistema já guarda.
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const { D, DIA, HORA, esc, fmt, frente, unidade, perfil, unidadeAtiva, contato, primeiroNome } = CRM;
  CRM.telas = CRM.telas || {};
  const ic = (nome, tam) => CRM.icone(nome, tam);

  /* ---------- Datas ---------- */

  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const inicioDoDia = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
  // Soma dias pelo calendário, não por 24 horas.
  const somarDias = (ms, k) => { const d = new Date(ms); d.setDate(d.getDate() + k); return d.getTime(); };
  const hora = (ms) => { const d = new Date(ms); return d.getHours() + 'h' + (d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : ''); };
  const ddmm = (ms) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  function nomeDoDia(ms) {
    const hoje = inicioDoDia(Date.now());
    const dia = inicioDoDia(ms);
    if (dia === hoje) return 'hoje';
    if (dia === somarDias(hoje, 1)) return 'amanhã';
    if (dia === somarDias(hoje, -1)) return 'ontem';
    return DIAS[new Date(ms).getDay()];
  }
  // "sábado (12/12) às 9h"
  const quandoTexto = (ms) => `${nomeDoDia(ms)} (${ddmm(ms)}) às ${hora(ms)}`;
  const listaTexto = (vs) => vs.map((v) => quandoTexto(v.inicio)).join(' ou ');
  // Semana de segunda a sábado; no domingo, já mostra a semana que começa amanhã.
  function inicioDaSemana(ms) {
    const d = inicioDoDia(ms);
    const dow = new Date(d).getDay();
    return somarDias(d, dow === 0 ? 1 : 1 - dow);
  }
  function hash(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  /* ---------- Tipos de agendamento ----------
   * Horários e vagas de exemplo. Cada tipo só aparece na unidade que oferece a frente
   * (a visita é do Colégio, em Águas Claras; o diagnóstico é do Curso Seleção, na Asa Norte).
   * Os horários reais vêm da agenda de cada unidade.
   * horarios: [dia da semana (0 = domingo), hora], ou um objeto por unidade.
   */
  const TIPOS = {
    // Prova de Bolsas do Prep. Colégios Militares (Método Turbo). Pelo site, cada família agenda a sua:
    // na Asa Norte de segunda a sábado (sábado pela manhã); em Águas Claras de segunda a sexta.
    prova: {
      nome: 'Prova de Bolsas', proprio: true, frente: 'prepcm', etapa: 1, vagas: 8,
      horarios: {
        an: [[1, 14], [2, 9], [3, 14], [4, 9], [5, 14], [6, 8]],
        ac: [[1, 9], [2, 14], [3, 9], [4, 14], [5, 9]],
      },
      frase: (doA) => `a Prova de Bolsas ${doA}`, convite: (doA) => `Vamos agendar a Prova de Bolsas ${doA}! A inscrição custa R$ 50.`,
    },
    visita: {
      nome: 'Visita à unidade', frente: 'colegio', etapa: 1, horarios: [[2, 16], [4, 15], [6, 10]], vagas: 4,
      frase: () => 'a visita de vocês à unidade', convite: () => 'Vai ser um prazer receber vocês!',
    },
    diagnostico: {
      nome: 'Diagnóstico', masculino: true, frente: 'carreiras', etapa: 1, horarios: [[1, 14], [2, 14], [3, 14], [4, 14], [5, 14]], vagas: 3,
      frase: (doA) => `o diagnóstico ${doA}`, convite: () => 'Vamos marcar o diagnóstico!',
    },
    aulapas: {
      nome: 'Aula experimental do PAS', frente: 'pas', etapa: 1, horarios: [[3, 16], [6, 10]], vagas: 8,
      frase: (doA) => `a aula experimental do PAS ${doA}`, convite: (doA) => `Vamos marcar a aula experimental ${doA}!`,
    },
  };
  // No meio da frase: "tem visita à unidade", mas "tem Prova de Bolsas" (nome próprio).
  const nomeNaFrase = (k) => (TIPOS[k].proprio ? TIPOS[k].nome : TIPOS[k].nome.charAt(0).toLowerCase() + TIPOS[k].nome.slice(1));
  const tipoDaFrente = (fid) => Object.keys(TIPOS).find((k) => TIPOS[k].frente === fid) || null;

  const horariosDe = (T, u) => (Array.isArray(T.horarios) ? T.horarios : T.horarios[u] || []);
  function horariosEntre(T, ini, fim, u) {
    const lista = [];
    for (let dia = inicioDoDia(ini); dia < fim; dia = somarDias(dia, 1)) {
      const dow = new Date(dia).getDay();
      for (const [d, h] of horariosDe(T, u)) {
        if (d !== dow) continue;
        const t = new Date(dia);
        t.setHours(h, 0, 0, 0);
        if (t.getTime() >= ini && t.getTime() < fim) lista.push(t.getTime());
      }
    }
    return lista.sort((a, b) => a - b);
  }
  const lembreteEm = (inicio) => somarDias(inicioDoDia(inicio), -1) + 18 * HORA;

  /* ---------- Reservas ---------- */

  // Na primeira vez, cria as reservas de quem já está numa etapa agendada. Os casos com conversa escrita
  // à mão seguem o que a conversa combinou (Prova de Bolsas: Patrícia no sábado às 8h, Roberto na quarta às 14h,
  // Eduardo na sexta às 9h; diagnóstico da Sandra amanhã às 14h).
  function garantir() {
    const S = CRM.S;
    if (Array.isArray(S.agenda)) return S.agenda;
    const agora = Date.now();
    const lista = (S.agenda = []);
    const ocupadas = {};
    const chave = (u, k, ms) => `${u}|${k}|${ms}`;
    const proximoDia = (dow, h) => {
      for (let k = 0; k < 8; k++) {
        const d = new Date(somarDias(inicioDoDia(agora), k));
        d.setHours(h, 0, 0, 0);
        if (d.getDay() === dow && d.getTime() > agora + 3 * HORA) return d.getTime();
      }
      return null;
    };
    const FIXOS = {
      'd-patricia': () => proximoDia(6, 8),
      'd-roberto': () => proximoDia(3, 14),
      'd-eduardo': () => proximoDia(5, 9),
      'd-sandra': () => { const d = new Date(somarDias(inicioDoDia(agora), 1)); d.setHours(14, 0, 0, 0); return d.getTime(); },
    };
    const abertos = S.negocios.filter((n) => {
      const k = tipoDaFrente(n.frente);
      return k && n.status === 'aberto' && n.etapa === TIPOS[k].etapa;
    }).sort((a, b) => a.etapaDesde - b.etapaDesde);
    for (const n of abertos) {
      const k = tipoDaFrente(n.frente);
      const T = TIPOS[k];
      let inicio = FIXOS[n.id] ? FIXOS[n.id]() : null;
      if (!inicio) {
        const livres = horariosEntre(T, agora + 3 * HORA, somarDias(agora, 10), n.unidade).filter((ms) => (ocupadas[chave(n.unidade, k, ms)] || 0) < T.vagas);
        if (!livres.length) continue;
        inicio = livres[hash(n.id) % Math.min(livres.length, 4)];
      }
      ocupadas[chave(n.unidade, k, inicio)] = (ocupadas[chave(n.unidade, k, inicio)] || 0) + 1;
      lista.push({ id: 'ag-' + n.id, negocioId: n.id, unidade: n.unidade, tipo: k, inicio, criadoEm: Math.min(n.etapaDesde, agora - HORA), porIA: false });
      ajustarProximo(n, inicio);
    }
    CRM.salvar();
    return lista;
  }
  // O próximo passo acompanha a reserva: "Confirmar..." na véspera; nos demais, no próprio horário.
  function ajustarProximo(n, inicio) {
    const texto = frente(n.frente).etapas[n.etapa].proximo;
    const em = /^Confirmar/.test(texto) ? lembreteEm(inicio) : inicio;
    n.proximo = { texto, em: Math.max(Date.now() + HORA, em) };
    if (n.followup) n.followup.em = Math.max(Date.now() + 2 * HORA, lembreteEm(inicio));
  }

  // Reservas que valem: do negócio que a pessoa pode ver, ainda na etapa agendada (as passadas ficam).
  function reservas(u) {
    const visiveis = new Map(CRM.negociosDaUnidade(perfil(), u).map((n) => [n.id, n]));
    const agora = Date.now();
    return garantir().filter((a) => {
      const n = visiveis.get(a.negocioId);
      if (!n || a.unidade !== u) return false;
      if (a.inicio < agora) return true;
      const T = TIPOS[a.tipo];
      return n.status === 'aberto' && n.frente === T.frente && n.etapa === T.etapa;
    }).map((a) => Object.assign({ n: visiveis.get(a.negocioId) }, a));
  }
  const reservaFutura = (id) => garantir().find((a) => a.negocioId === id && a.inicio > Date.now()
    && (() => { const n = CRM.S.negocios.find((x) => x.id === id); const T = TIPOS[a.tipo]; return n && n.status === 'aberto' && n.etapa === T.etapa && n.frente === T.frente; })()) || null;

  // Vagas livres de um tipo, com filtros de dia da semana e período ("sábado de manhã").
  function vagas(u, k, filtro) {
    const f = filtro || {};
    const T = TIPOS[k];
    const ocupadas = {};
    garantir().forEach((a) => { if (a.unidade === u && a.tipo === k) ocupadas[a.inicio] = (ocupadas[a.inicio] || 0) + 1; });
    return horariosEntre(T, Date.now() + 12 * HORA, somarDias(Date.now(), 15), u)
      .filter((ms) => {
        const d = new Date(ms);
        if (f.dia != null && d.getDay() !== f.dia) return false;
        if (f.periodo === 'manha' && d.getHours() >= 12) return false;
        if (f.periodo === 'tarde' && (d.getHours() < 12 || d.getHours() >= 18)) return false;
        if (f.periodo === 'noite' && d.getHours() < 18) return false;
        return (ocupadas[ms] || 0) < T.vagas;
      })
      .slice(0, f.qtd || 2)
      .map((ms) => ({ inicio: ms, livres: T.vagas - (ocupadas[ms] || 0) }));
  }
  // "Pode ser no sábado de manhã?" vira { dia: 6, periodo: 'manha' }.
  function lerPedido(t) {
    const nomes = [['domingo', 0], ['segunda', 1], ['terca', 2], ['quarta', 3], ['quinta', 4], ['sexta', 5], ['sabado', 6]];
    let dia = null;
    for (const [nome, d] of nomes) if (t.includes(nome)) { dia = d; break; }
    if (dia == null && /amanha/.test(t)) dia = new Date(somarDias(Date.now(), 1)).getDay();
    const periodo = /manha/.test(t) ? 'manha' : /tarde/.test(t) ? 'tarde' : /noite/.test(t) ? 'noite' : null;
    return { dia, periodo };
  }
  // A frente tem horário para marcar e a família ainda não tem reserva válida?
  function tipoParaAgendar(n) {
    const k = tipoDaFrente(n.frente);
    if (!k || (n.status && n.status !== 'aberto')) return null;
    const T = TIPOS[k];
    if (n.etapa < T.etapa) return k;
    if (n.etapa === T.etapa && !reservaFutura(n.id)) return k;
    return null;
  }
  // Reserva feita pela sugestão da IA: entra na agenda, o card vai para a etapa agendada e o lembrete fica programado.
  function reservar(n, pedido) {
    const T = TIPOS[pedido.tipo];
    const f = frente(n.frente);
    garantir();
    // A mudança de etapa e a reserva entram na linha do tempo com o selo da IA.
    if (n.etapa !== T.etapa && CRM.mover(n, T.etapa)) n.historico[n.historico.length - 1].ia = true;
    CRM.S.agenda.push({ id: 'ag-' + n.id + '-' + Date.now().toString(36), negocioId: n.id, unidade: n.unidade, tipo: pedido.tipo, inicio: pedido.inicio, criadoEm: Date.now(), porIA: true });
    ajustarProximo(n, pedido.inicio);
    CRM.mensagensDe(n).push({ em: Date.now() + 10, de: 'sistema', texto: `${T.nome}: ${quandoTexto(pedido.inicio)}. Lembrete automático na véspera, às 18h.` });
    CRM.evento(n, `${T.nome} ${T.masculino ? 'reservado' : 'reservada'} pela sugestão da IA para ${quandoTexto(pedido.inicio)}.`, { origem: 'ia' });
    CRM.salvar();
    return f.etapas[T.etapa].nome;
  }

  // Atendimentos que já aconteceram nesta semana, a partir do histórico (a família passou para a etapa seguinte).
  function realizadas(u, ini, fim) {
    const out = [];
    const agora = Date.now();
    for (const n of CRM.negociosDaUnidade(perfil(), u)) {
      const k = tipoDaFrente(n.frente);
      if (!k) continue;
      const T = TIPOS[k];
      for (const h of n.historico) {
        if (h.etapa !== T.etapa + 1 || h.em < ini || h.em >= fim || h.em > agora) continue;
        const doDia = horariosEntre(T, inicioDoDia(h.em), somarDias(inicioDoDia(h.em), 1), u);
        const antes = doDia.filter((ms) => ms <= h.em);
        const inicio = antes.length ? antes[antes.length - 1] : doDia[0];
        if (inicio == null) continue;
        out.push({ id: 'r-' + n.id, negocioId: n.id, unidade: u, tipo: k, inicio, n, realizada: true });
      }
    }
    return out;
  }

  CRM.agenda = { TIPOS, nomeNaFrase, garantir, vagas, lerPedido, tipoParaAgendar, reservar, reservaFutura, quandoTexto, listaTexto, reservas, inicioDoDia, somarDias, hora, ddmm, lembreteEm };

  /* =================== Tela Agenda =================== */

  function textoLembrete(a) {
    if (a.realizada || a.inicio < Date.now()) return '';
    const em = lembreteEm(a.inicio);
    if (a.criadoEm > em) return 'Confirmação enviada na reserva';
    return em <= Date.now() ? `Lembrete enviado ${nomeDoDia(em)}, 18h` : `Lembrete automático ${nomeDoDia(em)}, 18h`;
  }

  CRM.telas.agenda = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const ui = CRM.S.ui;
    const agora = Date.now();
    const ini = somarDias(inicioDaSemana(agora), 7 * (ui.agendaSemana || 0));
    const fim = somarDias(ini, 6);
    const todas = [...reservas(u), ...realizadas(u, ini, fim)].filter((a) => a.inicio >= ini && a.inicio < fim);
    const minhas = (a) => !ui.agendaSoMeus || a.n.dono === p.nome;

    const dias = [];
    for (let k = 0; k < 6; k++) {
      const dia = somarDias(ini, k);
      const fimDia = somarDias(dia, 1);
      // Horários do dia (com as vagas) e as reservas de cada um.
      const mapa = new Map();
      for (const [kt, T] of Object.entries(TIPOS).filter(([, x]) => D.ofereceFrente(u, x.frente))) {
        horariosEntre(T, dia, fimDia, u).forEach((ms) => mapa.set(`${kt}|${ms}`, { tipo: kt, inicio: ms, itens: [] }));
      }
      todas.filter((a) => a.inicio >= dia && a.inicio < fimDia).forEach((a) => {
        const ch = `${a.tipo}|${a.inicio}`;
        if (!mapa.has(ch)) mapa.set(ch, { tipo: a.tipo, inicio: a.inicio, itens: [] });
        mapa.get(ch).itens.push(a);
      });
      let horarios = [...mapa.values()].sort((a, b) => a.inicio - b.inicio || a.tipo.localeCompare(b.tipo));
      if (ui.agendaSoMeus) horarios = horarios.filter((h) => h.itens.some(minhas));
      dias.push({ dia, horarios, hoje: dia === inicioDoDia(agora), passado: fimDia <= agora });
    }
    // Prova de Bolsas da semana: provas marcadas e vagas livres nos horários que ainda vêm.
    const TP = TIPOS.prova;
    const ofereceProva = D.ofereceFrente(u, TP.frente);
    const provasSemana = todas.filter((a) => a.tipo === 'prova').length;
    const futuros = horariosEntre(TP, Math.max(ini, agora), fim, u);
    const ocupadasProva = {};
    todas.filter((a) => a.tipo === 'prova' && !a.realizada).forEach((a) => { ocupadasProva[a.inicio] = (ocupadasProva[a.inicio] || 0) + 1; });
    const capacidade = futuros.length * TP.vagas;
    const livresProva = futuros.reduce((s, ms) => s + Math.max(0, TP.vagas - (ocupadasProva[ms] || 0)), 0);
    const preenchidas = capacidade ? Math.round(((capacidade - livresProva) / capacidade) * 100) : 0;
    const diasProva = u === 'an' ? 'de segunda a sábado, com sábado pela manhã' : 'de segunda a sexta';

    const htmlHorario = (h) => {
      const T = TIPOS[h.tipo];
      const passado = h.inicio < agora;
      const ocupadas = h.itens.length;
      const livres = Math.max(0, T.vagas - ocupadas);
      const itens = h.itens.filter(minhas);
      return `<li class="agenda-horario ${passado ? 'agenda-horario-passado' : ''}" data-tipo="${h.tipo}">
        <p class="agenda-horario-cab"><span class="agenda-hora">${esc(hora(h.inicio))}</span><span class="agenda-tipo">${esc(T.nome)}</span>
          <span class="agenda-vagas">${passado ? (ocupadas ? (ocupadas === 1 ? '1 atendimento' : ocupadas + ' atendimentos') : 'sem reservas') : livres ? `${livres} ${livres === 1 ? 'vaga livre' : 'vagas livres'}` : 'lotado'}</span></p>
        ${itens.length ? `<ul class="agenda-reservas">${itens.map((a) => {
          const c = contato(a.n.contatoId);
          const lemb = textoLembrete(a);
          return `<li class="agenda-reserva">
            <button type="button" class="link" data-acao="abrir-negocio" data-id="${a.n.id}">${esc(c.responsavel)}</button>
            <span class="meta">${esc(CRM.alunoSerie(c))}. ${esc(a.n.dono || 'Aguarda distribuição')}${a.porIA ? '. Reservada pela IA' : ''}</span>
            ${a.realizada ? '<span class="agenda-lembrete">Realizada</span>' : lemb ? `<span class="agenda-lembrete">${ic('sino', 14)}${esc(lemb)}</span>` : ''}
          </li>`;
        }).join('')}</ul>` : ''}
      </li>`;
    };

    const html = `
      ${ofereceProva ? `<section class="agenda-prova" aria-labelledby="prova-t">
        <div>
          <p class="agenda-prova-rotulo">Prova de Bolsas 2027 · Prep. Colégios Militares (Método Turbo)</p>
          <h2 id="prova-t">${provasSemana === 1 ? '1 prova' : `${fmt(provasSemana)} provas`} ${ui.agendaSemana ? 'na próxima semana' : 'nesta semana'}, no ${esc(unidade(u).nome)}</h2>
          <p>Cada família agenda a sua, ${diasProva}. Na véspera, às 18h, recebe as orientações do dia. O resultado sai em até 2 dias úteis e é entregue presencialmente.</p>
        </div>
        ${capacidade ? `<div class="agenda-prova-medidor"><span class="medidor-largo" role="img" aria-label="${preenchidas}% das vagas preenchidas nos horários que ainda vêm"><span style="width:${Math.min(100, preenchidas)}%"></span></span>
          <span class="meta">${fmt(livresProva)} ${livresProva === 1 ? 'vaga livre' : 'vagas livres'} até sábado</span></div>` : ''}
      </section>` : ''}
      <div class="agenda-barra">
        <div class="filtro-conversas" role="group" aria-label="Semana">
          ${[[0, 'Esta semana'], [1, 'Próxima semana']].map(([v, r]) => `<button type="button" class="filtro-pilula" data-acao="agenda-semana" data-semana="${v}" aria-pressed="${(ui.agendaSemana || 0) === v}">${r}</button>`).join('')}
        </div>
        <p class="agenda-periodo">${esc(ddmm(ini))} a ${esc(ddmm(somarDias(fim, -1)))}</p>
        <label class="opcao"><input type="checkbox" data-change="agenda-so-meus" ${ui.agendaSoMeus ? 'checked' : ''}> Só os meus</label>
      </div>
      <p class="dica-funil">Horários e vagas de exemplo. Na conversa, quando a família pede um dia, a IA oferece uma vaga desta agenda e reserva ao enviar.</p>
      <div class="agenda-semana">${dias.map((d, i) => `<section class="agenda-dia ${d.hoje ? 'agenda-hoje' : ''} ${d.passado ? 'agenda-dia-passado' : ''}" aria-labelledby="ag-dia-${i}">
        <header class="agenda-dia-cab"><h2 id="ag-dia-${i}">${esc(DIAS[new Date(d.dia).getDay()][0].toUpperCase() + DIAS[new Date(d.dia).getDay()].slice(1))}</h2>
          <p>${esc(ddmm(d.dia))}${d.hoje ? ' <span class="selo selo-resposta">Hoje</span>' : ''}</p></header>
        ${d.horarios.length ? `<ol class="agenda-horarios">${d.horarios.map(htmlHorario).join('')}</ol>` : `<p class="coluna-vazia">${ui.agendaSoMeus ? 'Nada seu neste dia.' : 'Sem horários neste dia.'}</p>`}
      </section>`).join('')}</div>`;
    return { html };
  };

  /* =================== Meu dia =================== */

  const expandido = {};
  const LIMITE = 5;
  const juntar = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}` : xs.join(''));
  const ROTULO_CHANCE = { alta: 'Chance alta', media: 'Chance média', baixa: 'Chance baixa' };

  // O que pesa na chance de matrícula, em palavras: a IA explica, a pessoa decide.
  function porQue(n) {
    const f = frente(n.frente);
    const msgs = CRM.mensagensDe(n);
    const daFamilia = [...msgs].reverse().find((m) => m.de === 'familia');
    const favor = [];
    const contra = [];
    const ultimaAberta = f.etapas.length - 2;
    if (n.etapa > 0 && n.etapa >= ultimaAberta - 1) favor.push(`já está em “${f.etapas[n.etapa].nome}”`);
    const r = reservaFutura(n.id);
    if (r) favor.push(`tem ${nomeNaFrase(r.tipo)} ${quandoTexto(r.inicio)}`);
    if (daFamilia && Date.now() - daFamilia.em < 48 * HORA) favor.push(`a família escreveu ${CRM.rel(daFamilia.em)}`);
    if (n.origem === 'Indicação') favor.push('veio por indicação');
    if (n.origem === 'Formulário Prova de Bolsas' && n.etapa <= 1) favor.push('se inscreveu pelo formulário');
    if (CRM.esfriando(n)) {
      const dias = Math.max(1, Math.round(CRM.horasParado(n) / 24));
      contra.push(`sem conversa há ${dias} ${dias === 1 ? 'dia' : 'dias'}`);
    } else if (!daFamilia) contra.push('a família ainda não respondeu');
    if (n.aguardandoAprovacao) contra.push('espera decisão da gerência');
    const partes = [];
    if (favor.length) partes.push('a favor, ' + juntar(favor.slice(0, 2)));
    if (contra.length) partes.push('contra, ' + juntar(contra.slice(0, 2)));
    return partes.length ? `${ROTULO_CHANCE[n.chance]}: ${partes.join('; ')}.` : `${ROTULO_CHANCE[n.chance]}.`;
  }
  CRM.porQue = porQue;

  function saudacao() {
    const h = new Date().getHours();
    return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  }

  CRM.telas.meudia = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const equipe = p.papel !== 'agent';
    const agora = Date.now();
    const fimDoDia = somarDias(inicioDoDia(agora), 1);
    const abertos = CRM.negociosDaUnidade(p, u).filter((n) => n.status === 'aberto' && (equipe || n.dono === p.nome));
    abertos.forEach((n) => CRM.mensagensDe(n));
    const usados = new Set();
    const pega = (lista) => lista.filter((x) => !usados.has(x.n.id)).map((x) => { usados.add(x.n.id); return x; });

    const ultimaDaFamilia = (n) => CRM.ultimaMsg(CRM.mensagensDe(n));
    const trecho = (s) => (s.length > 70 ? s.slice(0, 68).trim() + '…' : s);

    const secoes = [];
    if (equipe) {
      secoes.push({
        id: 'aprovacoes', titulo: 'Aprovações pendentes', vazio: 'Nenhum pedido esperando você.',
        itens: pega(abertos.filter((n) => n.aguardandoAprovacao).map((n) => ({ n, motivo: `Pede aprovação: ${n.aguardandoAprovacao}. A IA não oferece nada até a sua decisão.`, acao: ['ir-aprovacoes', 'Decidir'] }))),
      });
    }
    // Notas internas que chamam a pessoa com @ e ainda não tiveram resposta dela.
    if (CRM.comp) {
      secoes.push({
        id: 'mencoes', titulo: 'Menções para você', vazio: 'Ninguém chamou você em nota interna.',
        itens: pega(CRM.comp.mencoesPara(p, u).map(({ n, m }) => ({
          n, quando: CRM.rel(m.em),
          motivo: `${primeiroNome(m.por)} ${m.via === 'WhatsApp' ? 'respondeu pelo WhatsApp' : 'chamou você'} ${CRM.rel(m.em)}: “${trecho(m.texto)}”`,
          acao: ['abrir-conversa', 'Ver conversa'],
        }))),
      });
    }
    secoes.push({
      id: 'responder', titulo: 'Responder agora', vazio: 'Ninguém esperando resposta. Bom trabalho.',
      itens: pega(abertos.filter((n) => CRM.aguardandoEquipe(n)).sort((a, b) => ultimaDaFamilia(a).em - ultimaDaFamilia(b).em)
        .map((n) => { const m = ultimaDaFamilia(n); return { n, quando: CRM.rel(m.em), prazo: CRM.atendimento ? CRM.atendimento.prazo(n) : null, motivo: `${m.audio ? 'Mandou um áudio' : 'Escreveu'} ${CRM.rel(m.em)}: “${trecho(m.texto)}”`, acao: ['abrir-conversa', 'Responder'] }; })),
    });
    const hoje = reservas(u).filter((a) => a.inicio >= inicioDoDia(agora) && a.inicio < fimDoDia && a.inicio > agora - 2 * HORA && (equipe || a.n.dono === p.nome)).sort((a, b) => a.inicio - b.inicio);
    secoes.push({
      id: 'agenda', titulo: 'Agenda de hoje', vazio: (() => {
        const amanha = reservas(u).filter((a) => a.inicio >= fimDoDia && a.inicio < somarDias(fimDoDia, 1) && (equipe || a.n.dono === p.nome)).length;
        return amanha ? `Nada mais hoje. Amanhã: ${amanha} ${amanha === 1 ? 'agendamento' : 'agendamentos'}.` : 'Nada marcado para hoje.';
      })(),
      itens: pega(hoje.map((a) => ({ n: a.n, quando: hora(a.inicio), motivo: `${TIPOS[a.tipo].nome} às ${hora(a.inicio)}. ${textoLembrete(a) || ''}`.trim(), acao: ['abrir-negocio', 'Abrir card'] }))),
    });
    secoes.push({
      id: 'passos', titulo: 'Próximos passos para hoje', vazio: 'Nenhum passo vencendo hoje.',
      itens: pega(abertos.filter((n) => n.proximo && n.proximo.em < fimDoDia && !CRM.esfriando(n)).sort((a, b) => a.proximo.em - b.proximo.em)
        .map((n) => {
          const atrasado = n.proximo.em < agora;
          return { n, quando: atrasado ? 'atrasado' : 'até ' + hora(n.proximo.em), atrasado, motivo: `${n.proximo.texto}, ${atrasado ? 'atrasado desde ' + CRM.quando(n.proximo.em) : 'até ' + hora(n.proximo.em)}.`, acao: ['abrir-negocio', 'Abrir card'] };
        })),
    });
    const ordemChance = { alta: 0, media: 1, baixa: 2 };
    secoes.push({
      id: 'esfriando', titulo: 'Esfriando', vazio: 'Nenhuma família esfriando.',
      itens: pega(abertos.filter((n) => CRM.esfriando(n)).sort((a, b) => ordemChance[a.chance] - ordemChance[b.chance] || CRM.horasParado(b) - CRM.horasParado(a))
        .map((n) => {
          const f = frente(n.frente);
          const dias = Math.max(1, Math.round(CRM.horasParado(n) / 24));
          return { n, quando: `${dias} dias`, motivo: `Parado há ${dias} dias em “${f.etapas[n.etapa].nome}”, que esfria após ${f.etapas[n.etapa].janelaH / 24} dias. A IA sugere: “${CRM.followupTexto(n)}”`, acao: ['abrir-conversa', 'Retomar'] };
        })),
    });

    const meta = CRM.metas ? (equipe ? CRM.metas.daUnidade(u) : CRM.metas.daPessoa(p.nome, u)) : null;
    const dataBruta = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    const dataHoje = dataBruta.charAt(0).toUpperCase() + dataBruta.slice(1);
    const contagem = (s) => s.itens.length;

    const htmlItem = (x, secao) => {
      const c = contato(x.n.contatoId);
      const f = frente(x.n.frente);
      return `<li class="tarefa ${x.prazo ? 'tarefa-sla-' + x.prazo.nivel : ''}">
        <div class="tarefa-principal">
          <p class="tarefa-linha"><button type="button" class="tarefa-nome" data-acao="abrir-negocio" data-id="${x.n.id}">${esc(c.responsavel)}</button>
            <span class="selo selo-chance-${x.n.chance}">${ROTULO_CHANCE[x.n.chance]}</span>${x.prazo ? CRM.atendimento.seloPrazoHTML(x.prazo) : ''}</p>
          <p class="tarefa-sub">${esc(CRM.alunoSerie(c))}. ${esc(f.curto)}: ${esc(f.etapas[x.n.etapa].nome)}${equipe ? `. ${esc(x.n.dono || 'Aguarda distribuição')}` : ''}</p>
          <p class="tarefa-agora ${x.atrasado ? 'tarefa-atrasada' : ''}"><span class="visualmente-oculto">Por que agora: </span>${esc(x.motivo)}</p>
          <p class="tarefa-motivo">${ic('ia', 14)}<span>${esc(porQue(x.n))}</span></p>
        </div>
        <button type="button" class="btn tarefa-acao" data-acao="${x.acao[0]}" data-id="${x.n.id}">${esc(x.acao[1])}</button>
      </li>`;
    };

    const html = `
      <div class="meudia-topo">
        <div class="meudia-resumo">
          <p class="meudia-data">${esc(dataHoje)}</p>
          <h2>${saudacao()}, ${esc(primeiroNome(p.nome))}.</h2>
          <p>${equipe ? `Este é o dia da equipe do ${esc(unidade(u).nome)}.` : 'Comece por quem está esperando.'} A IA explica por que cada família está aqui; quem decide é você.</p>
          <ul class="meudia-contas">${secoes.map((s) => `<li><a href="#secao-${s.id}"><strong>${contagem(s)}</strong> ${esc(s.titulo.toLowerCase())}</a></li>`).join('')}</ul>
        </div>
        ${meta ? `<div class="meudia-meta">${CRM.metas.htmlCartao(meta, equipe ? `Meta do ${unidade(u).nome} em ${CRM.metas.nomeMes()}` : `Sua meta de ${CRM.metas.nomeMes()}`)}</div>` : ''}
      </div>
      <div class="meudia-secoes">${secoes.map((s) => {
        const todos = expandido[s.id];
        const mostra = todos ? s.itens : s.itens.slice(0, LIMITE);
        return `<section class="meudia-secao" id="secao-${s.id}" aria-labelledby="secao-${s.id}-t">
          <h2 id="secao-${s.id}-t">${esc(s.titulo)} <span class="coluna-qtd">${contagem(s)}</span></h2>
          ${s.itens.length ? `<ol class="tarefas">${mostra.map((x) => htmlItem(x, s)).join('')}</ol>` : `<p class="vazio-curto">${esc(s.vazio)}</p>`}
          ${s.itens.length > LIMITE ? `<button type="button" class="btn-texto" data-acao="meudia-mais" data-secao="${s.id}">${todos ? 'Mostrar menos' : `Mostrar todos (${s.itens.length})`}</button>` : ''}
        </section>`;
      }).join('')}</div>`;
    return { html };
  };

  /* ---------- Ações destas telas (o telas.js junta com as dele) ---------- */

  CRM.extras = CRM.extras || { acoes: {}, mudancas: {}, entradas: {}, formularios: {} };
  Object.assign(CRM.extras.acoes, {
    'agenda-semana': (el) => { CRM.S.ui.agendaSemana = +el.dataset.semana; CRM.salvar(); CRM.render(); },
    'meudia-mais': (el) => {
      expandido[el.dataset.secao] = !expandido[el.dataset.secao];
      CRM.render();
      const s = document.getElementById('secao-' + el.dataset.secao);
      if (s) s.querySelector('[data-acao="meudia-mais"]').focus();
    },
  });
  Object.assign(CRM.extras.mudancas, {
    'agenda-so-meus': (el) => { CRM.S.ui.agendaSoMeus = el.checked; CRM.salvar(); CRM.render(); },
  });
})();
