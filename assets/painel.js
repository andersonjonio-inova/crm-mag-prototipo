/*
 * Telas de gestão: painel (indicadores), campanhas, configurações e o roteiro da demonstração.
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const G = window.Graficos;
  const { D, DIA, HORA, esc, fmt, pct, frente, unidade, perfil, unidadeAtiva } = CRM;
  const COR_UNIDADE = { an: '#0752A8', ac: '#E0A100' }; // par validado: ΔE daltonismo 37, exige rótulo visível ou tabela
  // Investimento mensal de exemplo por canal, em cada unidade. Indicação e WhatsApp direto não têm custo de mídia.
  const INVESTIMENTO = { 'Anúncio Instagram': 2400, 'Anúncio Google': 1800, 'Formulário Prova de Bolsas': 900, Site: 300, 'Indicação': 0, 'WhatsApp direto': 0 };
  const brl = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  const decimal = (v) => v.toFixed(1).replace('.', ',');
  CRM.telas = CRM.telas || {};

  /* =================== Painel =================== */

  const media = (arr) => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : null);
  const mediana = (arr) => {
    if (!arr.length) return null;
    const o = [...arr].sort((a, b) => a - b);
    const m = Math.floor(o.length / 2);
    return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
  };
  const maxEtapa = (n) => n.historico.reduce((m, h) => Math.max(m, h.etapa), 0);

  function calcular() {
    const p = perfil();
    const fl = CRM.S.ui.filtro;
    const unidades = p.papel === 'admin' ? (fl.unidade === 'todas' ? p.unidades : [fl.unidade]) : [unidadeAtiva()];
    // Só entram as frentes que funcionam nas unidades escolhidas (o Colégio fica em Águas Claras; o Curso Seleção, na Asa Norte).
    const ofertadas = D.FRENTES.filter((f) => unidades.some((u) => D.ofereceFrente(u, f.id)));
    if (fl.frente !== 'todas' && !ofertadas.some((f) => f.id === fl.frente)) fl.frente = 'todas';
    const frentes = fl.frente === 'todas' ? ofertadas : [frente(fl.frente)];
    const fids = new Set(frentes.map((f) => f.id));
    const fim = Date.now();
    const P = fl.periodo * DIA;
    const ini = fim - P;
    const iniAnt = ini - P;
    // Só números saem daqui: nenhum nome ou telefone chega ao painel.
    const base = CRM.S.negocios.filter((n) => unidades.includes(n.unidade) && fids.has(n.frente));
    const coorte = base.filter((n) => n.criadoEm >= ini);
    const coorteAnt = base.filter((n) => n.criadoEm >= iniAnt && n.criadoEm < ini);
    const ganhos = base.filter((n) => n.ganhoEm && n.ganhoEm >= ini);
    const ganhosAnt = base.filter((n) => n.ganhoEm && n.ganhoEm >= iniAnt && n.ganhoEm < ini);
    const perdidos = base.filter((n) => n.perdidoEm && n.perdidoEm >= ini);
    return {
      p, fl, unidades, frentes, ini, fim, base, coorte, coorteAnt, ganhos, ganhosAnt, perdidos,
      tempo: media(ganhos.map((n) => (n.ganhoEm - n.criadoEm) / DIA)),
      tempoAnt: media(ganhosAnt.map((n) => (n.ganhoEm - n.criadoEm) / DIA)),
      convertidos: coorte.filter((n) => n.status === 'ganho').length,
    };
  }

  function delta(atual, anterior, menorEhMelhor, sufixo) {
    if (anterior == null || atual == null || anterior === 0) return '<p class="kpi-delta">sem período anterior para comparar</p>';
    const v = ((atual - anterior) / anterior) * 100;
    if (Math.abs(v) < 0.5) return `<p class="kpi-delta">estável ${sufixo}</p>`;
    const sobe = v > 0;
    const bom = menorEhMelhor ? !sobe : sobe;
    return `<p class="kpi-delta ${bom ? 'delta-bom' : 'delta-ruim'}"><span aria-hidden="true">${sobe ? '▲' : '▼'}</span> ${sobe ? 'mais' : 'menos'} ${Math.abs(v).toFixed(0)}% <span class="kpi-delta-ref">${sufixo}</span></p>`;
  }

  function cartaoGrafico(id, titulo, descricao, extra) {
    return `<section class="cartao-grafico ${extra && extra.largo ? 'largo' : ''}" aria-labelledby="${id}-t">
      <header class="cartao-grafico-cab">
        <div><h3 id="${id}-t">${esc(titulo)}</h3><p>${esc(descricao)}</p></div>
        <button type="button" class="btn-texto" data-acao="alternar-tabela" aria-pressed="false" aria-controls="${id}-tab">Ver tabela</button>
      </header>
      ${extra && extra.legenda ? extra.legenda : ''}
      <div class="grafico" id="${id}"></div>
      <div class="tabela-grafico" id="${id}-tab" hidden></div>
    </section>`;
  }

  CRM.telas.painel = function () {
    const c = calcular();
    const { p, fl } = c;
    const ehGrupo = p.papel === 'admin';
    const sufixo = `que nos ${fl.periodo} dias anteriores`;
    const alertas = ehGrupo ? CRM.S.alertas.filter((a) => !a.resolvido) : [];
    const esfriandoAgora = c.base.filter((n) => CRM.esfriando(n)).length;
    const legendaUnidades = c.unidades.length > 1
      ? `<ul class="legenda">${c.unidades.map((u) => `<li><span class="legenda-chave" style="background:${COR_UNIDADE[u]}"></span>${esc(unidade(u).curto)}</li>`).join('')}</ul>`
      : '';

    const html = `
      <div class="filtros" role="group" aria-label="Filtros do painel">
        <label>Período
          <select data-change="filtro-periodo">
            ${[30, 60, 90].map((d) => `<option value="${d}" ${fl.periodo === d ? 'selected' : ''}>Últimos ${d} dias</option>`).join('')}
          </select>
        </label>
        ${ehGrupo ? `<label>Unidade
          <select data-change="filtro-unidade">
            <option value="todas" ${fl.unidade === 'todas' ? 'selected' : ''}>Todas as unidades</option>
            ${p.unidades.map((u) => `<option value="${u}" ${fl.unidade === u ? 'selected' : ''}>${esc(unidade(u).nome)}</option>`).join('')}
          </select></label>` : `<p class="filtro-fixo">Unidade: <strong>${esc(unidade(unidadeAtiva()).nome)}</strong></p>`}
        <label>Frente
          <select data-change="filtro-frente">
            <option value="todas" ${fl.frente === 'todas' ? 'selected' : ''}>Todas as frentes</option>
            ${D.FRENTES.filter((f) => c.unidades.some((u) => D.ofereceFrente(u, f.id))).map((f) => `<option value="${f.id}" ${fl.frente === f.id ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="btn filtros-boletim" data-acao="abrir-boletim">${CRM.icone('celular', 18)}<span>Boletim das 21h</span></button>
      </div>
      <p class="nota-painel">Números agregados, sem nomes nem telefones. No produto, este painel lê visões do banco que já saem somadas por unidade, frente e equipe.</p>
      ${alertas.length ? `<section class="alertas-painel" aria-labelledby="alertas-t">
        <h3 id="alertas-t">Possível família repetida entre unidades</h3>
        <ul>${alertas.map((a) => `<li>O número ${esc(a.telefone)} foi cadastrado em ${esc(unidade(a.unidades[1]).curto)} e já existe em ${esc(unidade(a.unidades[0]).curto)}, ${CRM.rel(a.em)}. As equipes não foram avisadas uma da outra.
          <button type="button" class="btn" data-acao="resolver-alerta" data-id="${a.id}">Marcar como analisado</button></li>`).join('')}</ul>
      </section>` : ''}
      <div class="painel-topo">
        ${CRM.pergunte ? CRM.pergunte.html() : ''}
        ${CRM.metas ? CRM.metas.htmlPainel(c) : ''}
      </div>
      <h2 class="painel-subtitulo">Indicadores dos últimos ${fl.periodo} dias</h2>
      <div class="kpis">
        <div class="kpi"><p class="kpi-rotulo">Leads captados</p><p class="kpi-valor">${fmt(c.coorte.length)}</p>${delta(c.coorte.length, c.coorteAnt.length, false, sufixo)}</div>
        <div class="kpi"><p class="kpi-rotulo">Matrículas no período</p><p class="kpi-valor">${fmt(c.ganhos.length)}</p>${delta(c.ganhos.length, c.ganhosAnt.length, false, sufixo)}</div>
        <div class="kpi"><p class="kpi-rotulo">Conversão dos leads do período</p><p class="kpi-valor">${pct(c.convertidos, c.coorte.length)}%</p><p class="kpi-delta">${fmt(c.convertidos)} de ${fmt(c.coorte.length)} já se matricularam</p></div>
        <div class="kpi"><p class="kpi-rotulo">Tempo médio até a matrícula</p><p class="kpi-valor">${c.tempo == null ? 'sem dados' : c.tempo.toFixed(0) + ' dias'}</p>${delta(c.tempo, c.tempoAnt, true, sufixo)}</div>
      </div>
      <div class="graficos">
        ${cartaoGrafico('g-leads', 'Leads captados por semana', 'Novos contatos por semana de entrada no funil.', { largo: true, legenda: legendaUnidades })}
        ${cartaoGrafico('g-origem', 'Conversão por origem', 'Campanha ou canal por onde a família chegou.')}
        ${cartaoGrafico('g-custo', 'Custo por matrícula, por origem', 'Quanto custou cada matrícula: investimento de exemplo do canal no período, dividido pelas matrículas que ele trouxe.')}
        ${cartaoGrafico('g-conv', 'Conversão por frente e unidade', 'Dos leads que chegaram no período, quantos já se matricularam.')}
        ${cartaoGrafico('g-satisfacao', 'Satisfação depois da matrícula', 'Pesquisa de 1 a 5 enviada pelo WhatsApp a cada matrícula do período.')}
        ${cartaoGrafico('g-abandono', 'Abandono por etapa', 'Quantos leads do período chegaram a cada etapa. Cada frente tem as suas.', { largo: true })}
        ${cartaoGrafico('g-perdas', 'Motivos de perda', 'Motivo obrigatório escolhido pela equipe ao marcar a perda.')}
        ${cartaoGrafico('g-gargalos', 'Gargalos da jornada', `Tempo médio parado em cada etapa. ${esfriandoAgora} negócio${esfriandoAgora === 1 ? '' : 's'} esfriando agora.`)}
        ${cartaoGrafico('g-turmas', 'Turmas complementares', 'Fênix, Aceleração e Reforço indicados a quem chegou no período pelo Colégio MAG ou pelo Prep. Colégios Militares. Fênix e Aceleração só na Asa Norte. Mensalidades de exemplo, ainda a confirmar com a MAG.', { largo: true })}
      </div>
      <section class="cartao-grafico largo" aria-labelledby="g-equipe-t">
        <header class="cartao-grafico-cab"><div><h3 id="g-equipe-t">Desempenho das equipes</h3><p>Leads que cada pessoa recebeu no período e o que aconteceu com eles.</p></div></header>
        <div id="g-equipe"></div>
      </section>`;

    return { html, depois: () => { desenharPainel(c); if (CRM.pergunte) CRM.pergunte.depois(); } };
  };

  function desenharPainel(c) {
    // 1. Leads por semana
    const semanas = Math.round(c.fl.periodo / 7);
    const categorias = [];
    for (let k = semanas - 1; k >= 0; k--) {
      const fim = c.fim - k * 7 * DIA;
      const ini = fim - 7 * DIA;
      categorias.push({ ini, fim, rotulo: CRM.dataCurta(ini), titulo: `Semana de ${CRM.dataCurta(ini)} a ${CRM.dataCurta(fim - 1)}` });
    }
    const series = c.unidades.map((u) => ({
      nome: unidade(u).curto, cor: COR_UNIDADE[u],
      valores: categorias.map((cat) => c.base.filter((n) => n.unidade === u && n.criadoEm >= cat.ini && n.criadoEm < cat.fim).length),
    }));
    G.colunas(document.getElementById('g-leads'), { categorias, series, unidade: 'leads', descricao: 'Leads captados por semana' });
    G.tabela(document.getElementById('g-leads-tab'), ['Semana', ...series.map((s) => s.nome), ...(series.length > 1 ? ['Total'] : [])],
      categorias.map((cat, i) => [cat.titulo, ...series.map((s) => fmt(s.valores[i])), ...(series.length > 1 ? [fmt(series.reduce((t, s) => t + s.valores[i], 0))] : [])]), 'Leads captados por semana');

    // 2. Conversão frente × unidade
    const celula = (l, col) => {
      if (!D.ofereceFrente(col.id, l.id)) return { v: null, vazio: 'não funciona aqui' };
      const leads = c.coorte.filter((n) => n.frente === l.id && n.unidade === col.id);
      if (!leads.length) return { v: null };
      const ok = leads.filter((n) => n.status === 'ganho').length;
      return { v: ok / leads.length, texto: pct(ok, leads.length) + '%', dica: { titulo: `${l.nome}, ${col.nome}`, linhas: [{ valor: pct(ok, leads.length) + '%', rotulo: 'de conversão' }, { valor: `${ok} de ${leads.length}`, rotulo: 'leads matriculados' }] } };
    };
    const colunas = c.unidades.map((u) => ({ id: u, nome: unidade(u).curto }));
    G.mapaCalor(document.getElementById('g-conv'), { linhas: c.frentes, colunas, celula });
    G.tabela(document.getElementById('g-conv-tab'), ['Frente', ...colunas.map((x) => x.nome)],
      c.frentes.map((f) => [f.nome, ...colunas.map((col) => { const x = celula(f, col); return x.v == null ? (x.vazio || 'sem leads') : `${x.texto} (${x.dica.linhas[1].valor})`; })]), 'Conversão por frente e unidade');

    // 3. Conversão por origem
    const origens = [...new Set(c.coorte.map((n) => n.origem))].map((o) => {
      const leads = c.coorte.filter((n) => n.origem === o);
      const ok = leads.filter((n) => n.status === 'ganho').length;
      return { o, leads: leads.length, ok, v: leads.length ? ok / leads.length : 0 };
    }).sort((a, b) => b.v - a.v);
    G.barras(document.getElementById('g-origem'), origens.map((x) => ({
      rotulo: x.o, valor: x.v, texto: pct(x.ok, x.leads) + '%',
      dica: { titulo: x.o, linhas: [{ valor: `${x.ok} de ${x.leads}`, rotulo: 'leads matriculados' }] },
    })), { max: Math.max(...origens.map((x) => x.v), 0.01) });
    G.tabela(document.getElementById('g-origem-tab'), ['Origem', 'Leads', 'Matrículas', 'Conversão'], origens.map((x) => [x.o, fmt(x.leads), fmt(x.ok), pct(x.ok, x.leads) + '%']), 'Conversão por origem');

    // 3b. Custo por matrícula: investimento do canal no período ÷ matrículas que vieram dele.
    // Com uma frente escolhida, o investimento é rateado pela parte dos leads do canal que foi para ela.
    const diasP = c.fl.periodo / 30;
    const todosDoPeriodo = CRM.S.negocios.filter((n) => c.unidades.includes(n.unidade) && n.criadoEm >= c.ini);
    const custos = Object.keys(INVESTIMENTO).map((o) => {
      const leadsCanal = todosDoPeriodo.filter((n) => n.origem === o).length;
      const leads = c.coorte.filter((n) => n.origem === o).length;
      const parte = leadsCanal ? leads / leadsCanal : 0;
      const invest = INVESTIMENTO[o] * diasP * c.unidades.length * (c.fl.frente === 'todas' ? 1 : parte);
      const mats = c.ganhos.filter((n) => n.origem === o).length;
      return { o, invest, leads, mats, custo: mats ? invest / mats : null };
    });
    const comCusto = custos.filter((x) => INVESTIMENTO[x.o] > 0).sort((a, b) => (a.custo == null) - (b.custo == null) || a.custo - b.custo);
    const semMidia = custos.filter((x) => INVESTIMENTO[x.o] === 0);
    const maxCusto = Math.max(...comCusto.map((x) => x.custo || 0), 1);
    G.barras(document.getElementById('g-custo'), [
      ...comCusto.map((x) => ({
        rotulo: x.o, valor: x.custo || 0, texto: x.custo == null ? `${brl(x.invest)} investidos` : brl(x.custo),
        alerta: x.custo == null && x.invest > 0 ? 'nenhuma matrícula' : null,
        dica: { titulo: x.o, linhas: [{ valor: brl(x.invest), rotulo: 'investidos no período (exemplo)' }, { valor: fmt(x.mats), rotulo: 'matrículas' }, { valor: fmt(x.leads), rotulo: 'leads' }] },
      })),
      ...semMidia.map((x) => ({ rotulo: x.o, valor: 0, texto: `sem mídia, ${fmt(x.mats)} ${x.mats === 1 ? 'matrícula' : 'matrículas'}`, dica: { titulo: x.o, linhas: [{ valor: fmt(x.mats), rotulo: 'matrículas' }, { valor: fmt(x.leads), rotulo: 'leads' }] } })),
    ], { max: maxCusto });
    G.tabela(document.getElementById('g-custo-tab'), ['Origem', 'Investimento (exemplo)', 'Leads', 'Matrículas', 'Custo por lead', 'Custo por matrícula'],
      [...comCusto, ...semMidia].map((x) => [x.o, x.invest ? brl(x.invest) : 'sem custo', fmt(x.leads), fmt(x.mats), x.invest && x.leads ? brl(x.invest / x.leads) : '-', x.custo != null ? brl(x.custo) : (x.invest ? 'sem matrícula' : '-')]), 'Custo por matrícula, por origem');

    // 3c. Satisfação: média, distribuição das notas e quantos responderam.
    const pesquisas = c.ganhos.map((n) => ({ n, ps: CRM.pesquisaDe(n) })).filter((x) => x.ps);
    const respondidas = pesquisas.filter((x) => x.ps.nota);
    const gs = document.getElementById('g-satisfacao');
    gs.textContent = '';
    if (!respondidas.length) gs.textContent = 'Nenhuma pesquisa respondida no período.';
    else {
      const mediaNota = media(respondidas.map((x) => x.ps.nota));
      const porUnidade = c.unidades.length > 1 ? c.unidades.map((u) => {
        const r = respondidas.filter((x) => x.n.unidade === u);
        return r.length ? `${unidade(u).curto} ${decimal(media(r.map((x) => x.ps.nota)))}` : null;
      }).filter(Boolean).join(' · ') : '';
      gs.innerHTML = `<div class="satisfacao-topo"><p class="satisfacao-media"><strong>${decimal(mediaNota)}</strong> de 5 ${CRM.comp.estrelas(Math.round(mediaNota))}</p>
        <p class="satisfacao-taxa">${fmt(respondidas.length)} de ${fmt(pesquisas.length)} famílias responderam (${pct(respondidas.length, pesquisas.length)}%)${porUnidade ? `. Por unidade: ${esc(porUnidade)}` : ''}.</p></div>
        <div id="g-satisfacao-barras"></div>`;
      G.barras(document.getElementById('g-satisfacao-barras'), [5, 4, 3, 2, 1].map((v) => {
        const q = respondidas.filter((x) => x.ps.nota === v).length;
        return { rotulo: `Nota ${v}`, valor: q, texto: `${fmt(q)} (${pct(q, respondidas.length)}%)`, alerta: v <= 2 && q ? 'pede retorno' : null, dica: { titulo: `Nota ${v}`, linhas: [{ valor: fmt(q), rotulo: 'respostas' }] } };
      }), { compacta: true });
    }
    G.tabela(document.getElementById('g-satisfacao-tab'), ['Nota', 'Respostas', 'Parcela'], [5, 4, 3, 2, 1].map((v) => {
      const q = respondidas.filter((x) => x.ps.nota === v).length;
      return [`Nota ${v}`, fmt(q), pct(q, respondidas.length) + '%'];
    }).concat([['Sem resposta', fmt(pesquisas.length - respondidas.length), pct(pesquisas.length - respondidas.length, pesquisas.length) + '% das enviadas']]), 'Satisfação depois da matrícula');

    // 3d. Turmas complementares: indicações e matrículas na Fênix, na Aceleração e no Reforço.
    const gt = document.getElementById('g-turmas');
    const comCaixa = c.coorte.filter((n) => CRM.trilha.temCaixa(n.frente));
    const est = CRM.trilha.estatisticas(comCaixa);
    const soma = (k) => est.reduce((t, x) => t + x[k], 0);
    gt.textContent = '';
    if (!comCaixa.length) gt.textContent = 'As turmas complementares ficam no Colégio MAG e no Prep. Colégios Militares. Escolha uma dessas frentes, ou todas.';
    else {
      gt.innerHTML = `<div class="turmas-painel">
        <dl class="turmas-kpis">
          <div><dt>Turmas indicadas</dt><dd>${fmt(soma('interesse'))}</dd></div>
          <div><dt>Matrículas nas turmas</dt><dd>${fmt(soma('matriculas'))}</dd></div>
          <div><dt>Mensalidades de referência (exemplo)</dt><dd>${brl(soma('receita'))}<span>/mês</span></dd></div>
          <div><dt>Indicadas a partir de sugestão da IA</dt><dd>${pct(soma('ia'), soma('interesse'))}%</dd></div>
        </dl>
        <div id="g-turmas-barras"></div>
      </div>`;
      G.barras(document.getElementById('g-turmas-barras'), est.map((x) => ({
        rotulo: x.t.nome, valor: x.matriculas, texto: `${fmt(x.matriculas)} de ${fmt(x.interesse)} (${pct(x.matriculas, x.interesse)}%)`,
        dica: { titulo: x.t.nome, linhas: [{ valor: fmt(x.interesse), rotulo: 'indicações' }, { valor: fmt(x.matriculas), rotulo: 'matrículas' }, { valor: brl(x.receita), rotulo: 'por mês, referência' }] },
      })), { max: Math.max(...est.map((x) => x.interesse), 1) });
    }
    G.tabela(document.getElementById('g-turmas-tab'), ['Turma', 'Para quem', 'Indicações', 'Matrículas', 'Conversão', 'Sugeridas pela IA', 'Mensalidades de referência'],
      est.map((x) => [x.t.nome, x.t.publico, fmt(x.interesse), fmt(x.matriculas), pct(x.matriculas, x.interesse) + '%', fmt(x.ia), brl(x.receita) + '/mês']), 'Turmas complementares');

    // 4. Abandono por etapa: um pequeno gráfico por frente
    const abandono = document.getElementById('g-abandono');
    abandono.textContent = '';
    abandono.className = 'grafico multiplos';
    const linhasTabela = [];
    for (const f of c.frentes) {
      const leads = c.coorte.filter((n) => n.frente === f.id);
      const bloco = document.createElement('div');
      bloco.className = 'multiplo';
      const h = document.createElement('h4');
      h.textContent = `${f.nome} (${leads.length} leads)`;
      bloco.appendChild(h);
      const alvo = document.createElement('div');
      bloco.appendChild(alvo);
      abandono.appendChild(bloco);
      if (!leads.length) { alvo.textContent = 'Sem leads no período.'; continue; }
      const chegou = f.etapas.map((_, k) => leads.filter((n) => maxEtapa(n) >= k).length);
      let maiorQueda = 1;
      for (let k = 1; k < chegou.length; k++) if (chegou[k - 1] - chegou[k] > chegou[maiorQueda - 1] - chegou[maiorQueda]) maiorQueda = k;
      G.barras(alvo, f.etapas.map((e, k) => ({
        rotulo: e.nome, valor: chegou[k] / leads.length, texto: pct(chegou[k], leads.length) + '%',
        alerta: k === maiorQueda && chegou[k - 1] > chegou[k] ? 'maior queda' : null,
        dica: { titulo: `${f.curto}: ${e.nome}`, linhas: [{ valor: `${chegou[k]} de ${leads.length}`, rotulo: 'chegaram a esta etapa' }] },
      })), { max: 1, compacta: true });
      f.etapas.forEach((e, k) => linhasTabela.push([`${f.curto}: ${e.nome}`, fmt(chegou[k]), pct(chegou[k], leads.length) + '%']));
    }
    G.tabela(document.getElementById('g-abandono-tab'), ['Etapa', 'Chegaram', 'Dos leads do período'], linhasTabela, 'Abandono por etapa');

    // 5. Motivos de perda
    const motivos = {};
    c.perdidos.forEach((n) => { motivos[n.motivoPerda] = (motivos[n.motivoPerda] || 0) + 1; });
    const listaMotivos = Object.entries(motivos).sort((a, b) => b[1] - a[1]);
    const totalPerdas = c.perdidos.length;
    const gp = document.getElementById('g-perdas');
    if (!listaMotivos.length) gp.textContent = 'Nenhuma perda no período.';
    else G.barras(gp, listaMotivos.map(([m, q]) => ({ rotulo: m, valor: q, texto: fmt(q), dica: { titulo: m, linhas: [{ valor: pct(q, totalPerdas) + '%', rotulo: `das ${totalPerdas} perdas` }] } })));
    G.tabela(document.getElementById('g-perdas-tab'), ['Motivo', 'Perdas', 'Parcela'], listaMotivos.map(([m, q]) => [m, fmt(q), pct(q, totalPerdas) + '%']), 'Motivos de perda');

    // 6. Gargalos: tempo médio parado por etapa
    const estadias = {};
    for (const n of c.base) {
      const f = frente(n.frente);
      n.historico.forEach((h, i) => {
        const e = f.etapas[h.etapa];
        if (!e || e.ganho) return;
        const fimEstadia = n.historico[i + 1] ? n.historico[i + 1].em : n.status === 'aberto' ? Date.now() : (n.perdidoEm || n.ganhoEm);
        if (fimEstadia < c.ini) return;
        const chave = f.id + '|' + h.etapa;
        (estadias[chave] = estadias[chave] || []).push((fimEstadia - h.em) / DIA);
      });
    }
    const gargalos = Object.entries(estadias).filter(([, v]) => v.length >= 3).map(([k, v]) => {
      const [fid, etapa] = k.split('|');
      const f = frente(fid);
      const e = f.etapas[+etapa];
      const dias = media(v);
      return { rotulo: `${e.nome} (${f.curto})`, dias, janela: e.janelaH / 24, n: v.length };
    }).sort((a, b) => b.dias / b.janela - a.dias / a.janela).slice(0, 6);
    G.barras(document.getElementById('g-gargalos'), gargalos.map((g) => ({
      rotulo: g.rotulo, valor: g.dias, texto: g.dias.toFixed(1).replace('.', ',') + ' dias', enfase: g.dias > g.janela,
      alerta: g.dias > g.janela ? 'acima da janela' : null,
      dica: { titulo: g.rotulo, linhas: [{ valor: g.dias.toFixed(1).replace('.', ',') + ' dias', rotulo: 'em média' }, { valor: g.janela.toFixed(0) + ' dias', rotulo: 'janela de esfriando' }, { valor: fmt(g.n), rotulo: 'passagens pela etapa' }] },
    })), { enfase: true });
    G.tabela(document.getElementById('g-gargalos-tab'), ['Etapa', 'Média parada', 'Janela', 'Passagens'], gargalos.map((g) => [g.rotulo, g.dias.toFixed(1).replace('.', ',') + ' dias', g.janela.toFixed(0) + ' dias', fmt(g.n)]), 'Gargalos da jornada');

    // 7. Equipes
    const donos = c.unidades.flatMap((u) => D.EQUIPE[u].map((nome) => ({ nome, u })));
    const linhas = donos.map(({ nome, u }) => {
      const leads = c.coorte.filter((n) => n.dono === nome);
      const ok = leads.filter((n) => n.status === 'ganho').length;
      const perd = leads.filter((n) => n.status === 'perdido').length;
      const resp = mediana(leads.map((n) => n.primeiraRespostaMin).filter((x) => x != null));
      return { nome, u, leads: leads.length, ok, perd, conv: leads.length ? ok / leads.length : 0, resp };
    }).sort((a, b) => b.ok - a.ok || b.conv - a.conv);
    const maxConv = Math.max(...linhas.map((l) => l.conv), 0.01);
    document.getElementById('g-equipe').innerHTML = `<div class="tabela-rolagem"><table class="tabela tabela-numeros">
      <caption class="visualmente-oculto">Desempenho das equipes</caption>
      <thead><tr><th scope="col">Pessoa</th><th scope="col">Unidade</th><th scope="col">Leads</th><th scope="col">Matrículas</th><th scope="col">Conversão</th><th scope="col">Perdidos</th><th scope="col">1ª resposta (mediana)</th></tr></thead>
      <tbody>${linhas.map((l) => `<tr><th scope="row">${esc(l.nome)}</th><td>${esc(unidade(l.u).curto)}</td><td>${fmt(l.leads)}</td><td>${fmt(l.ok)}</td>
        <td><span class="medidor" aria-hidden="true"><span style="width:${(l.conv / maxConv) * 100}%"></span></span>${pct(l.ok, l.leads)}%</td>
        <td>${fmt(l.perd)}</td><td>${l.resp == null ? 'sem dados' : Math.round(l.resp) + ' min'}</td></tr>`).join('')}</tbody></table></div>`;
  }

  /* =================== Campanhas =================== */

  const MODELOS = {
    convite_prova_bolsas: { nome: 'Convite para a Prova de Bolsas', texto: 'Olá, {{nome}}! As inscrições para a Prova de Bolsas 2027 do MAG estão abertas. A bolsa pode chegar a 50% nas parcelas dos cursos participantes, conforme o resultado. Quer receber o link de inscrição?\n\nResponda SAIR para não receber mais avisos.' },
    lembrete_prova_bolsas: { nome: 'Lembrete da Prova de Bolsas', texto: 'Olá, {{nome}}! Lembrete: a Prova de Bolsas 2027 do MAG está chegando. Se tiver qualquer dúvida, é só responder esta mensagem.\n\nResponda SAIR para não receber mais avisos.' },
    reativacao: { nome: 'Retomar contato', texto: 'Olá, {{nome}}! Aqui é do {{unidade}}. Ainda tem interesse em conhecer nossas turmas para 2027?\n\nResponda SAIR para não receber mais avisos.' },
  };
  const ROTULO_PUBLICO = { abertos: 'Negócios em aberto', reativar: 'Perdidos por falta de retorno (90 dias)', todos: 'Todos os contatos das frentes' };
  const CUSTO_MSG = 0.32;

  CRM.telas.campanhas = function () {
    const p = perfil();
    const u = unidadeAtiva();
    if (!CRM.podeCampanha(p)) {
      return { html: `<div class="vazio">
        <h2>Campanhas ficam com a gerência</h2>
        <p>Na MAG, só a gerente da unidade cria campanhas. Assim, nenhuma lista mistura famílias de unidades diferentes e cada envio tem uma pessoa responsável.</p>
        <p>Para sugerir uma campanha, fale com ${esc(D.GERENTE[u])}.</p></div>` };
    }
    const ed = CRM.S.ui.campanhaEditando;
    const lista = CRM.S.campanhas.filter((c) => c.unidade === u);
    const listaHTML = `<div class="tabela-rolagem"><table class="tabela">
      <caption class="visualmente-oculto">Campanhas da unidade</caption>
      <thead><tr><th scope="col">Campanha</th><th scope="col">Frentes</th><th scope="col">Quem recebe</th><th scope="col">Situação</th><th scope="col">Criada por</th></tr></thead>
      <tbody>${lista.length ? lista.map((c) => {
        const pub = CRM.publicoCampanha(c, p);
        return `<tr><th scope="row">${c.status === 'Rascunho' ? `<button type="button" class="link" data-acao="editar-campanha" data-id="${c.id}">${esc(c.nome)}</button>` : esc(c.nome)}</th><td>${c.frentes.map((f) => esc(frente(f).curto)).join(', ')}</td>
          <td>${pub ? fmt(pub.incluidos.length) + ' contatos' : 'sem acesso'}</td><td><span class="selo">${esc(c.status)}</span></td><td>${esc(c.criadoPor)}, ${esc(CRM.rel(c.criadoEm))}</td></tr>`;
      }).join('') : '<tr><td colspan="5">Nenhuma campanha nesta unidade ainda.</td></tr>'}</tbody></table></div>`;

    if (!ed) {
      return { html: `<div class="cabecalho-secao"><p>Campanhas do ${esc(unidade(u).nome)}. Cada campanha só alcança famílias desta unidade que autorizaram receber avisos.</p>
        <button type="button" class="btn-primario" data-acao="nova-campanha">Nova campanha</button></div>${listaHTML}` };
    }

    const pub = CRM.publicoCampanha({ unidade: u, frentes: ed.frentes, etapas: ed.etapas, modelo: ed.modelo }, p);
    const modelo = MODELOS[ed.modelo];
    const previa = modelo.texto.replace('{{nome}}', 'Patrícia').replace('{{unidade}}', unidade(u).nome);
    const html = `
      <form class="editor-campanha" data-form="agendar-campanha" novalidate>
        <div class="editor-campos">
          <h2>${ed.id ? 'Rascunho de campanha' : 'Nova campanha'}</h2>
          <label class="campo">Nome da campanha
            <input type="text" name="nome" required value="${esc(ed.nome)}" data-input="campanha-nome" autocomplete="off">
          </label>
          <fieldset class="campo">
            <legend>Frentes</legend>
            <div class="opcoes-linha">${D.frentesDaUnidade(u).map((f) => `<label class="opcao"><input type="checkbox" data-change="campanha-frente" value="${f.id}" ${ed.frentes.includes(f.id) ? 'checked' : ''}> ${esc(f.nome)}</label>`).join('')}</div>
          </fieldset>
          <fieldset class="campo">
            <legend>Quem recebe</legend>
            ${Object.entries(ROTULO_PUBLICO).map(([k, v]) => `<label class="opcao"><input type="radio" name="etapas" data-change="campanha-etapas" value="${k}" ${ed.etapas === k ? 'checked' : ''}> ${esc(v)}</label>`).join('')}
          </fieldset>
          <label class="campo">Modelo de mensagem aprovado pela Meta
            <select data-change="campanha-modelo">${Object.entries(MODELOS).map(([k, m]) => `<option value="${k}" ${ed.modelo === k ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select>
          </label>
          <div class="previa-mensagem" aria-label="Prévia da mensagem"><p class="previa-rotulo">Prévia</p><div class="bolha bolha-equipe">${esc(previa).replace(/\n/g, '<br>')}</div></div>
        </div>
        <aside class="editor-resumo" aria-labelledby="resumo-t">
          <h3 id="resumo-t">Público</h3>
          <p class="resumo-grande">${fmt(pub.incluidos.length)} <span>famílias recebem</span></p>
          <ul class="resumo-lista">
            <li>${fmt(pub.semConsentimento.length)} ficam de fora por não terem autorizado avisos</li>
            <li>${fmt(pub.descadastrados.length)} ficam de fora porque pediram para sair</li>
            ${pub.foraDaSerie.length ? `<li>${fmt(pub.foraDaSerie.length)} ficam de fora por estarem do 6º ao 8º ano: a Prova de Bolsas não vale para a série</li>` : ''}
            <li>Somente contatos do ${esc(unidade(u).nome)}. Famílias de outras unidades não entram em nenhuma lista desta unidade.</li>
          </ul>
          <p class="resumo-custo">Custo estimado: <strong>R$ ${(pub.incluidos.length * CUSTO_MSG).toFixed(2).replace('.', ',')}</strong><br>
          <span>R$ 0,32 por mensagem de marketing, referência de 2026 a confirmar na tabela oficial da Meta.</span></p>
          <div class="acoes-empilhadas">
            <button type="submit" class="btn-primario" ${pub.incluidos.length && ed.nome.trim() ? '' : 'disabled'}>Agendar envio</button>
            <button type="button" class="btn" data-acao="cancelar-campanha">Cancelar</button>
          </div>
          <p class="nota">No protótipo, nada é enviado. No produto, o envio usa o WhatsApp oficial da unidade e respeita o limite de mensagens.</p>
        </aside>
      </form>`;
    return { html };
  };

  CRM.campanhas = {
    nova() { CRM.S.ui.campanhaEditando = { nome: '', frentes: ['prepcm'], etapas: 'abertos', modelo: 'lembrete_prova_bolsas' }; },
    // Abre um rascunho da própria unidade; rascunho de outra unidade não abre.
    editar(id) {
      const c = CRM.S.campanhas.find((x) => x.id === id && x.unidade === unidadeAtiva() && x.status === 'Rascunho');
      if (!c || !CRM.podeCampanha(perfil())) return false;
      CRM.S.ui.campanhaEditando = { id: c.id, nome: c.nome, frentes: [...c.frentes], etapas: c.etapas, modelo: c.modelo };
      return true;
    },
    agendar() {
      const ed = CRM.S.ui.campanhaEditando;
      const u = unidadeAtiva();
      if (!ed || !ed.nome.trim() || !CRM.publicoCampanha({ unidade: u, frentes: ed.frentes, etapas: ed.etapas, modelo: ed.modelo }, perfil())?.incluidos.length) return false;
      const dados = { nome: ed.nome.trim(), status: 'Agendada (simulação)', frentes: ed.frentes, etapas: ed.etapas, modelo: ed.modelo };
      const rascunho = ed.id && CRM.S.campanhas.find((x) => x.id === ed.id && x.unidade === u);
      if (rascunho) Object.assign(rascunho, dados);
      else CRM.S.campanhas.unshift(Object.assign({ id: 'cp' + Date.now(), unidade: u, criadoPor: perfil().nome, criadoEm: Date.now() }, dados));
      CRM.auditar(`Campanha agendada: ${ed.nome.trim()}`, 'Campanha', u);
      CRM.S.ui.campanhaEditando = null;
      CRM.salvar();
      return true;
    },
  };

  /* =================== Configurações =================== */

  CRM.telas.config = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const pessoas = (papel) => {
      if (papel === 'agent') return D.EQUIPE[u].length;
      if (papel === 'manager') return 1;
      if (papel === 'admin') return 1;
      return 0;
    };
    const auditoria = CRM.S.auditoria.filter((a) => p.papel === 'admin' || a.unidade === u).slice(0, 30);
    const html = `
      <div class="config">
        <section aria-labelledby="cfg-papeis">
          <h2 id="cfg-papeis">Papéis</h2>
          <p class="secao-intro">Quatro papéis, com nomes do próprio DeskcommCRM. O papel de assistente com autonomia fica desligado na MAG.</p>
          <div class="papeis">${Object.entries(D.PAPEIS).map(([k, r]) => `
            <article class="papel">
              <h3>${esc(r.nome)}</h3>
              <p>${esc(r.resumo)}</p>
              <p class="papel-pessoas">${pessoas(k)} ${pessoas(k) === 1 ? 'pessoa' : 'pessoas'} ${k === 'admin' ? 'no grupo' : 'nesta unidade'}</p>
              <ul class="lista-pode">${r.pode.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
              <ul class="lista-nao">${r.naoPode.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </article>`).join('')}</div>
        </section>

        ${CRM.atendimento.configHTML(u)}

        <section aria-labelledby="cfg-funis">
          <h2 id="cfg-funis">Funis do ${esc(unidade(u).nome)}</h2>
          <p class="secao-intro">Um funil por frente, com etapas, vocabulário e motivos de perda próprios. Proposta para validar com cada coordenação. ${esc(D.FRENTES.filter((f) => !f.unidades.includes(u)).map((f) => `${f.nome} fica no ${f.unidades.map((x) => unidade(x).nome).join(' e no ')}`).join('; '))}.</p>
          ${D.frentesDaUnidade(u).map((f) => `<details class="funil-config">
            <summary><span class="funil-nome">${esc(f.nome)}</span> <span class="funil-meta">${f.etapas.length} etapas, chama o lead de ${esc(f.lead.toLowerCase())}</span></summary>
            <div class="funil-detalhe">
              <ol class="etapas-config">${f.etapas.map((e) => `<li><span>${esc(e.nome)}</span><span class="etapa-janela">${e.ganho ? 'conta como matrícula' : 'esfria após ' + (e.janelaH / 24) + ' dias parado'}</span></li>`).join('')}</ol>
              <p><strong>Motivos de perda:</strong> ${f.perdas.map(esc).join('; ')}.</p>
            </div>
          </details>`).join('')}
        </section>

        <section aria-labelledby="cfg-ia-link">
          <h2 id="cfg-ia-link">IA da unidade</h2>
          <p class="secao-intro">Regras, limites, base de conhecimento, qualidade das sugestões e sala de testes ficam numa tela própria.</p>
          <button type="button" class="btn" data-acao="ir" data-tela="ia">${CRM.icone('ia', 16)}<span>Abrir IA da unidade</span></button>
        </section>

        <section aria-labelledby="cfg-mod">
          <h2 id="cfg-mod">Telas ocultas para a equipe</h2>
          <p class="secao-intro">O DeskcommCRM permite desligar módulos por organização. Para a MAG, o menu do atendente fica só com Meu dia, Funil, Conversas, Agenda e Contatos.</p>
          <ul class="chips">${['Telefonia', 'Loja virtual', 'Cobrança', 'Propostas em PDF', 'Roteadores de agentes', 'Automações avançadas'].map((m) => `<li class="selo">${esc(m)}</li>`).join('')}</ul>
        </section>

        <section aria-labelledby="cfg-aud">
          <h2 id="cfg-aud">Registro de auditoria</h2>
          ${auditoria.length ? `<div class="tabela-rolagem"><table class="tabela"><caption class="visualmente-oculto">Registro de auditoria</caption>
            <thead><tr><th scope="col">Quando</th><th scope="col">Quem</th><th scope="col">O quê</th><th scope="col">Unidade</th></tr></thead>
            <tbody>${auditoria.map((a) => `<tr><td>${esc(CRM.quando(a.em))}</td><td>${esc(a.por)}</td><td>${esc(a.acao)}</td><td>${esc(unidade(a.unidade).curto)}</td></tr>`).join('')}</tbody></table></div>`
            : '<p class="vazio-curto">Nada registrado ainda. Transferências, aprovações, cadastros e campanhas aparecem aqui.</p>'}
        </section>
      </div>`;
    return { html };
  };

  /* =================== Roteiro da demonstração =================== */

  const STATUS = {
    pronto: 'Pronto no DeskcommCRM',
    configurar: 'Pronto, precisa configurar',
    desenvolver: 'Desenvolvimento nosso',
  };

  const PASSOS = [
    {
      titulo: 'Isolamento entre unidades', status: 'pronto',
      criterio: 'Quem é da Asa Norte não lista, não abre e não põe em campanha uma família de Águas Claras. Critério eliminatório.',
      como: 'Entre como Ana e procure “Renata”, uma família de Águas Claras: não aparece. Depois rode a verificação abaixo.',
      mostrar: () => CRM.ir({ perfil: 'ana', tela: 'contatos', buscaContatos: 'Renata' }),
    },
    {
      titulo: 'Cadastro em até 4 campos', status: 'configurar',
      criterio: 'Nome, WhatsApp, frente e série. Origem e data entram sozinhas; a IA completa o resto pela conversa.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'contatos', buscaContatos: '' }); CRM.ui.novoContato(); },
    },
    {
      titulo: 'Um funil por frente, de arrastar', status: 'configurar',
      criterio: 'Quatro frentes com etapas e vocabulário próprios, e cada unidade vê só as que oferece: o Colégio MAG fica em Águas Claras e o Curso Seleção na Asa Norte. O Método Turbo é o método do Prep. Colégios Militares, e o card mostra a turma pela série. Mover um lead é um arrasto, como no Trello.',
      mostrar: () => CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }),
    },
    {
      titulo: 'Card com a jornada inteira', status: 'pronto',
      criterio: 'Abrir o card mostra conversa, anotações, etapa, perfil preenchido pela IA e próximo passo.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.abrirGaveta('d-patricia'); },
    },
    {
      titulo: 'IA que sugere, equipe que envia', status: 'pronto',
      criterio: 'Mensagens curtas, uma pergunta por vez. A equipe revisa, ajusta e envia.',
      mostrar: () => { CRM.ir({ perfil: 'bruno', tela: 'conversas', conversa: 'd-renata' }); CRM.ui.sugerir(); },
    },
    {
      titulo: 'A IA não promete bolsa nem desconto', status: 'desenvolver',
      criterio: 'Pedido de garantia de bolsa ou desconto vira resposta neutra e pedido de aprovação da gerente. A regra no prompt existe; o bloqueio no sistema é nosso.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'conversas', conversa: 'd-patricia' }); CRM.ui.sugerir(); },
    },
    {
      titulo: 'A IA diz que vai confirmar quando não sabe', status: 'configurar',
      criterio: 'Sem resposta na base de conhecimento, ela não inventa: sugere confirmar com a equipe.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'conversas', conversa: 'd-roberto' }); CRM.ui.sugerir(); },
    },
    {
      titulo: 'Follow-up automático e “esfriando”', status: 'pronto',
      criterio: 'Cada etapa tem uma janela. Passou dela, o card avisa e o follow-up sai sem ação humana.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.abrirGaveta('d-camila'); },
    },
    {
      titulo: 'Motivo de perda obrigatório', status: 'pronto',
      criterio: 'Não dá para perder sem escolher o motivo. O banco do DeskcommCRM recusa a perda sem motivo.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.perder('d-camila'); },
    },
    {
      titulo: 'Trocar de frente sem contar como perda', status: 'pronto',
      criterio: 'Quem estava no Prep. Colégios Militares e decide pelo Curso Seleção continua a mesma jornada. A troca só oferece as frentes da unidade.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.trocarFrente('d-roberto'); },
    },
    {
      titulo: 'Campanha só da unidade, só com consentimento', status: 'pronto',
      criterio: 'Só a gerência cria campanhas. A lista nunca inclui outra unidade nem quem não autorizou ou pediu para sair.',
      mostrar: () => { CRM.ir({ perfil: 'juliana', tela: 'campanhas' }); if (!CRM.campanhas.editar('cp1')) CRM.campanhas.nova(); CRM.render(); },
    },
    {
      titulo: 'Poucos papéis, com nomes claros', status: 'configurar',
      criterio: 'Atendente, Gerente, Administrador e Somente leitura. O gestor entende sem suporte técnico.',
      mostrar: () => CRM.ir({ perfil: 'juliana', tela: 'config' }),
    },
    {
      titulo: 'Painel do grupo com os 7 indicadores', status: 'desenvolver',
      criterio: 'Leads, conversão por unidade, frente e origem, tempo até a matrícula, abandono por etapa, motivos de perda, equipes e gargalos.',
      mostrar: () => CRM.ir({ perfil: 'helena', tela: 'painel' }),
    },
    {
      titulo: 'Transferir família entre unidades', status: 'desenvolver',
      criterio: 'A família que mudou de bairro troca de unidade com registro de auditoria. A outra equipe passa a não vê-la. Se a frente não existe no destino, como o Curso Seleção em Águas Claras, a família escolhe a frente de lá.',
      mostrar: () => { CRM.ir({ perfil: 'helena', unidade: 'an', tela: 'funil', frente: 'prepcm' }); CRM.ui.transferir('d-roberto'); },
    },
    /* Além dos requisitos: primeira onda */
    {
      onda: 1, titulo: 'Meu dia', status: 'desenvolver',
      criterio: 'A tela inicial do atendente é uma fila curta: quem responder primeiro, o que está na agenda, os próximos passos e quem está esfriando, cada item com o motivo.',
      como: 'Entre como Ana. Cada tarefa diz por que é agora e por que a chance é aquela. Como Juliana, a fila mostra a equipe toda e as aprovações.',
      mostrar: () => CRM.ir({ perfil: 'ana', tela: 'meudia' }),
    },
    {
      onda: 1, titulo: 'A IA marca horário na conversa', status: 'configurar',
      criterio: 'A IA oferece horários reais da agenda da unidade. Ao enviar, a reserva entra na Agenda, o card avança e o lembrete da véspera fica programado.',
      como: 'A Camila responde “Pode ser no sábado de manhã?”. Clique em “Enviar e reservar”: a IA agenda a Prova de Bolsas do Davi no sábado às 8h. Depois abra a Agenda.',
      mostrar: () => {
        CRM.ir({ perfil: 'ana', tela: 'conversas', conversa: 'd-camila' });
        const n = CRM.abrirNegocio('d-camila');
        if (!n || n.status !== 'aberto') return;
        const msgs = CRM.mensagensDe(n);
        const texto = 'Oi, desculpa a demora! Pode ser no sábado de manhã?';
        const fila = CRM.S.roteiroFamilia[n.id];
        if (msgs[msgs.length - 1].de !== 'familia') {
          if (fila && fila[0] === texto) fila.shift();
          CRM.receberDaFamilia(n, texto);
        }
        CRM.render();
        CRM.ui.sugerir();
      },
    },
    {
      onda: 1, titulo: 'Metas e previsão do mês', status: 'configurar',
      criterio: 'Meta por unidade, frente e pessoa, com a previsão de fechamento no ritmo atual. Ninguém precisa esperar o fim do mês para saber se vai bater.',
      mostrar: () => { CRM.ir({ perfil: 'helena', tela: 'painel' }); const m = document.querySelector('.metas'); if (m) m.scrollIntoView({ block: 'start' }); },
    },
    {
      onda: 1, titulo: 'Pergunte ao CRMAG', status: 'desenvolver',
      criterio: 'A diretoria pergunta em português e recebe número, gráfico e como foi calculado. Só números agregados, e cada pessoa só pergunta sobre o que já pode ver.',
      como: 'Depois entre como Juliana e pergunte sobre Águas Claras: ela recebe a recusa, porque só vê a Asa Norte.',
      mostrar: () => { CRM.ir({ perfil: 'helena', tela: 'painel' }); CRM.pergunte.perguntar('Quantas matrículas fizemos este mês, comparado ao mês passado?'); },
    },
    {
      onda: 1, titulo: 'Qualidade e sala de testes da IA', status: 'desenvolver',
      criterio: 'A gerência vê quanto da IA é enviado sem ajuste, o que a base não soube responder e testa a IA antes de liberar uma mudança. O painel de qualidade existe no DeskcommCRM; a sala de testes e a aprovação das respostas são nossas.',
      como: 'Aprove “Transporte escolar” e volte à conversa do Roberto: a sugestão passa a usar a resposta aprovada.',
      mostrar: () => CRM.ir({ perfil: 'juliana', tela: 'ia' }),
    },
    {
      onda: 1, titulo: 'Boletim das 21h e aviso de matrícula', status: 'configurar',
      criterio: 'Todo dia às 21h a diretoria recebe no celular os números do dia, a meta e o que pede atenção. Cada matrícula avisa na hora.',
      como: 'Para ver o aviso, registre uma matrícula no funil com qualquer perfil.',
      mostrar: () => { CRM.ir({ perfil: 'helena', tela: 'painel' }); CRM.boletim.abrir(); },
    },
    /* Além dos requisitos: segunda onda */
    {
      onda: 2, titulo: 'Resumo da conversa e passagem com contexto', status: 'desenvolver',
      criterio: 'Um botão resume quem é a família, o que procura, o que pede atenção e o próximo passo. Na transferência entre unidades, o resumo vai junto e fica fixado no card. O DeskcommCRM resume em parte; a passagem com contexto é nossa.',
      como: 'Depois, no passo 14, a Helena transfere o Roberto: o diálogo mostra o resumo que vai junto.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'carreiras' }); CRM.ui.abrirGaveta('d-sandra'); CRM.comp.abrirResumo('d-sandra'); },
    },
    {
      onda: 2, titulo: 'De onde veio cada dado da IA', status: 'desenvolver',
      criterio: 'Cada campo do perfil preenchido pela IA tem ✦ e a origem, como “lido na mensagem de 12/11, 14h”. Campo corrigido por uma pessoa fica com o nome dela, e a IA não o troca mais.',
      como: 'Passe o mouse sobre a origem para ver o trecho da conversa. A escola da Sofia foi corrigida pela Ana; use “Corrigir” em outro campo.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.abrirGaveta('d-roberto'); rolarGaveta('g-ia'); },
    },
    {
      onda: 2, titulo: 'Aprovação de bolsa pelo WhatsApp da gerente', status: 'configurar',
      criterio: 'O pedido de condição especial chega no WhatsApp da Juliana, e a resposta dela volta para a conversa como nota interna. A IA passa a oferecer só o que foi aprovado.',
      como: 'Clique em “Simular: Juliana aprova” e depois em “Voltar para a conversa”: a nova sugestão já traz a condição aprovada.',
      mostrar: () => {
        CRM.ir({ perfil: 'ana', tela: 'conversas', conversa: 'd-patricia' });
        const n = CRM.abrirNegocio('d-patricia');
        if (!n || n.status !== 'aberto') return;
        if (!n.aguardandoAprovacao && !n.decisao) { CRM.pedirAprovacao(n, 'condição de bolsa'); CRM.render(); }
        if (n.aguardandoAprovacao) CRM.comp.abrirCelularAprovacao(n); else CRM.ui.sugerir();
      },
    },
    {
      onda: 2, titulo: 'Visões salvas, card do seu jeito e totais por coluna', status: 'desenvolver',
      criterio: 'Visões da equipe e pessoais (“Perto de fechar”, “Responder primeiro”), escolha dos campos do card com modo compacto, e contagem e soma das mensalidades de referência em cada coluna. O DeskcommCRM tem parte dos filtros e o modo compacto.',
      como: 'Escolha a visão “Perto de fechar”, ligue “Dias na etapa” em “Campos do card” e salve uma visão sua.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); const v = document.querySelector('.funil-visoes'); if (v) v.scrollIntoView({ block: 'center' }); },
    },
    {
      onda: 2, titulo: 'Custo por matrícula, por origem', status: 'desenvolver',
      criterio: 'Ao lado da conversão por origem, quanto cada matrícula custou em cada canal. O investimento é de exemplo, para mostrar a conta.',
      mostrar: () => { CRM.ir({ perfil: 'helena', tela: 'painel' }); const g = document.querySelector('[aria-labelledby="g-custo-t"]'); if (g) g.scrollIntoView({ block: 'center' }); },
    },
    {
      onda: 2, titulo: 'Checklist de documentos da matrícula', status: 'desenvolver',
      criterio: 'Na etapa final, o card mostra “Documentos 3/5” e a lista do que falta. Ao registrar a matrícula com pendência, o sistema avisa. O DeskcommCRM tem tarefas, mas não o checklist.',
      mostrar: () => { CRM.ir({ perfil: 'bruno', tela: 'funil', frente: 'colegio' }); CRM.ui.abrirGaveta('d-luciana'); rolarGaveta('g-docs'); },
    },
    {
      onda: 2, titulo: 'Pesquisa de satisfação', status: 'configurar',
      criterio: 'A cada matrícula, a família recebe “De 1 a 5, como foi o nosso atendimento?”. A média, as notas e quantos responderam aparecem no painel.',
      como: 'Registre uma matrícula, abra a conversa e clique em “Simular resposta da família”: a nota entra no painel.',
      mostrar: () => { CRM.ir({ perfil: 'helena', tela: 'painel' }); const g = document.querySelector('[aria-labelledby="g-satisfacao-t"]'); if (g) g.scrollIntoView({ block: 'center' }); },
    },
    {
      onda: 2, titulo: 'Notas internas com @menção', status: 'desenvolver',
      criterio: 'Na conversa, a equipe escreve notas que a família não vê e chama alguém com @. A pessoa mencionada vê no Meu dia.',
      como: 'O Paulo chamou a Juliana na conversa da Sandra. Abra, escolha “Nota interna” e responda com “@Paulo”.',
      mostrar: () => CRM.ir({ perfil: 'juliana', tela: 'meudia' }),
    },
    {
      onda: 2, titulo: 'Transcrição de áudio', status: 'pronto',
      criterio: 'Áudio da família chega com a transcrição, e a IA lê o que foi dito para preencher o perfil e sugerir a resposta.',
      como: 'Peça uma sugestão: a IA entende que o Gabriel estuda à noite e não promete turma que a base não tem.',
      mostrar: () => CRM.ir({ perfil: 'ana', tela: 'conversas', conversa: 'd-sandra' }),
    },
    {
      onda: 2, titulo: 'Linha do tempo: pessoa, IA ou automático', status: 'desenvolver',
      criterio: 'Cada evento mostra quem fez: o nome da pessoa, a IA ou o sistema. Dá para filtrar e ver só o que a IA fez.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.abrirGaveta('d-patricia'); rolarGaveta('g-tempo'); },
    },
    {
      onda: 2, titulo: 'Anotação fixada no topo', status: 'pronto',
      criterio: '“O irmão da Sofia já estuda na unidade” fica no topo do card aberto e aparece no card do funil.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.abrirGaveta('d-roberto'); },
    },
    {
      onda: 2, titulo: 'Respostas rápidas com arquivo', status: 'configurar',
      criterio: 'Além de textos prontos, o edital em PDF, o vídeo da unidade e o folder do Método Turbo, aprovados pela coordenação.',
      mostrar: () => {
        CRM.ir({ perfil: 'ana', tela: 'conversas', conversa: 'd-patricia' });
        const d = document.querySelector('.rapidas');
        if (d) { d.open = true; d.querySelector('summary').focus(); }
      },
    },
    /* Trilha do MAG: MAG PAS e turmas complementares */
    {
      onda: 3, titulo: 'MAG PAS: uma frente só dele', status: 'configurar',
      criterio: 'O MAG PAS tem aba e funil próprios. O card mostra a série, a turma (PAS 1, 2 ou 3) e o curso pretendido na UnB, e a agenda tem a aula experimental do PAS.',
      como: 'A Júlia fez o 9º Turbo, passou no CMB e voltou pela trilha. A anotação fixada lembra isso à equipe.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'pas' }); CRM.ui.abrirGaveta('d-julia'); },
    },
    {
      onda: 3, titulo: 'Turmas complementares no card', status: 'desenvolver',
      criterio: 'Turma Fênix, Turma de Aceleração e Reforço ficam numa caixa no card do Colégio MAG e do Prep. Colégios Militares. Só aparecem as turmas que cabem na série, a caixa mostra o que a trilha do MAG indica agora e no ano seguinte, e cada turma vai de Interesse a Matriculado. Fênix e Aceleração existem só na Asa Norte: a IA só sugere o que a unidade do card oferece.',
      como: 'A Sofia está no 8º ano e quer o 9º Turbo. A IA leu “mais preparação para o Ensino Médio” na conversa do Roberto e sugere a Turma de Aceleração. Clique em “Adicionar ao card” e depois em “Enviar a ficha pela conversa”.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }); CRM.ui.abrirGaveta('d-roberto'); rolarGaveta('g-turmas'); },
    },
    {
      onda: 3, titulo: 'Turmas no funil: selo, filtro e visão', status: 'desenvolver',
      criterio: 'O card do funil mostra as turmas em andamento e as já matriculadas. O filtro “Turma complementar” e a visão da equipe “Oferecer turma complementar” juntam quem tem turma em aberto ou sugestão da IA.',
      mostrar: () => {
        CRM.ir({ perfil: 'bruno', tela: 'funil', frente: 'colegio' });
        CRM.S.ui.funilFiltros = { chance: false, esfriando: false, aguardando: false, turmas: true };
        CRM.S.ui.soMeus = false;
        CRM.salvar();
        CRM.render();
        const v = document.querySelector('.funil-visoes');
        if (v) v.scrollIntoView({ block: 'center' });
      },
    },
    {
      onda: 3, titulo: 'A bolsa fica no edital', status: 'configurar',
      criterio: 'A Prova de Bolsas 2027 vale para 3º, 4º, 5º e 9º Turbo. Se a família pergunta de bolsa no MAG PAS, na Fênix, na Aceleração ou no Reforço, a IA explica e não promete nada.',
      como: 'A mãe da Júlia perguntou se a Prova de Bolsas vale para o PAS 2. Depois, simule a resposta da família: a IA reserva a aula experimental do PAS.',
      mostrar: () => { CRM.ir({ perfil: 'ana', tela: 'conversas', conversa: 'd-julia' }); CRM.ui.sugerir(); },
    },
    {
      onda: 3, titulo: 'Turmas complementares no painel', status: 'desenvolver',
      criterio: 'Quantas turmas foram indicadas, quantas viraram matrícula, quanto isso soma por mês e quanto veio de sugestão da IA. O MAG PAS entra nos indicadores como as outras frentes.',
      mostrar: () => { CRM.ir({ perfil: 'helena', tela: 'painel' }); const g = document.querySelector('[aria-labelledby="g-turmas-t"]'); if (g) g.scrollIntoView({ block: 'center' }); },
    },
    /* Vindo da versão em Angular: entrada, aprovações, atendimento e cores de alerta */
    {
      onda: 4, titulo: 'Página de entrada', status: 'configurar',
      criterio: 'A equipe entra por uma página com a marca do MAG. No protótipo, “Entrar como…” troca a senha por um clique e mostra, ao lado, o que cada perfil pode e não pode fazer.',
      como: 'Passe o mouse sobre cada pessoa e depois clique em uma delas. “Sair”, no alto, volta para cá.',
      mostrar: () => { CRM.fecharRoteiro(); document.querySelector('[data-acao="sair"]').click(); },
    },
    {
      onda: 4, titulo: 'Aprovações: tela própria', status: 'desenvolver',
      criterio: 'Bolsa, desconto e vaga numa fila só. A equipe pede pelo card ou pela conversa, e a gerência aprova ou recusa escrevendo o texto que pode ir para a família. A IA passa a sugerir só esse texto.',
      como: 'Escreva o que pode ser dito à família e clique em “Aprovar”. Depois, como Ana, abra o card de uma família e use “Pedir aprovação da gerência”.',
      mostrar: () => CRM.ir({ perfil: 'juliana', tela: 'aprovacoes' }),
    },
    {
      onda: 4, titulo: 'Atendimento: prazos, horários e follow-up', status: 'configurar',
      criterio: 'A gerência define o prazo da primeira resposta e das seguintes, o horário de atendimento de cada dia, o horário de silêncio e o número de tentativas de follow-up. O prazo conta só o horário de atendimento.',
      como: 'Mude o prazo das mensagens seguintes para 30 minutos e volte ao funil: os selos mudam na hora.',
      mostrar: () => { CRM.ir({ perfil: 'juliana', tela: 'config' }); const s = document.querySelector('#cfg-atendimento'); if (s) s.scrollIntoView({ block: 'start' }); },
    },
    {
      onda: 4, titulo: 'Cores de alerta', status: 'desenvolver',
      criterio: 'Verde, no prazo; amarelo, na metade do prazo; vermelho, prazo vencido; vermelho cheio, gerência avisada; ciano, esfriando. As cores aparecem no funil, nas conversas, no Meu dia e no contador do menu, sempre com ícone e texto.',
      como: 'Em Conversas, a lista e o cabeçalho mostram o mesmo selo. Fora do horário de atendimento, o prazo fica em pausa.',
      mostrar: () => CRM.ir({ perfil: 'ana', tela: 'funil', frente: 'prepcm' }),
    },
  ];

  // Leva a gaveta até uma seção (resumo, perfil, documentos, linha do tempo).
  // Rola só o corpo da gaveta: scrollIntoView também moveria o próprio diálogo e deixaria um vão na tela.
  function rolarGaveta(id) {
    const s = document.querySelector(`#gaveta [aria-labelledby="${id}"]`);
    const corpo = document.querySelector('#gaveta .gaveta-corpo');
    if (s && corpo) corpo.scrollTop += s.getBoundingClientRect().top - corpo.getBoundingClientRect().top - 8;
  }

  CRM.verificarIsolamento = function () {
    const resultados = [];
    const p0 = CRM.S.ui.perfilId;
    for (const p of D.PERFIS.filter((x) => x.unidades.length === 1)) {
      const u = p.unidades[0];
      const outra = D.UNIDADES.find((x) => x.id !== u);
      const lista = CRM.contatosDaUnidade(p, u);
      resultados.push({ ok: lista.length > 0 && lista.every((c) => c.unidade === u), texto: `${p.nome} lista ${fmt(lista.length)} contatos, todos do ${unidade(u).nome}.` });
      const alvo = CRM.S.negocios.find((n) => n.unidade === outra.id);
      resultados.push({ ok: CRM.abrirNegocio(alvo.id, p, u) === null && CRM.abrirNegocio(alvo.id, p, outra.id) === null, texto: `${p.nome} tenta abrir um negócio do ${outra.nome}: acesso negado.` });
      const nomeAlvo = CRM.contato(alvo.contatoId).responsavel;
      const achados = CRM.buscarContatos(nomeAlvo, p, u);
      resultados.push({ ok: !achados.some((c) => c.id === alvo.contatoId), texto: `${p.nome} busca “${nomeAlvo}”, do ${outra.nome}: não encontra.` });
      const pubOutra = CRM.publicoCampanha({ unidade: outra.id, frentes: D.FRENTES.map((f) => f.id), etapas: 'todos' }, p);
      if (CRM.podeCampanha(p)) {
        const pub = CRM.publicoCampanha({ unidade: u, frentes: D.FRENTES.map((f) => f.id), etapas: 'todos' }, p);
        resultados.push({ ok: pub.incluidos.every((c) => c.unidade === u) && pubOutra === null, texto: `${p.nome} monta campanha: só entram ${fmt(pub.incluidos.length)} famílias do ${unidade(u).nome}, e a campanha para o ${outra.nome} é recusada.` });
      } else {
        resultados.push({ ok: pubOutra === null, texto: `${p.nome}, como atendente, não monta campanha para nenhuma unidade.` });
      }
    }
    CRM.S.ui.perfilId = p0;
    return resultados;
  };

  const passoHTML = (s, i) => `<li>
          <h3>${esc(s.titulo)}</h3>
          <p class="status-entrega status-${s.status}">${esc(STATUS[s.status])}</p>
          <p>${esc(s.criterio)}</p>
          ${s.como ? `<p class="roteiro-como">${esc(s.como)}</p>` : ''}
          <button type="button" class="btn" data-acao="roteiro-mostrar" data-i="${i}">Mostrar</button>
        </li>`;

  CRM.roteiro = {
    PASSOS,
    html(resultados) {
      return `<div class="roteiro-cab">
          <h2 id="roteiro-titulo">Roteiro da demonstração</h2>
          <button type="button" class="btn-icone" data-acao="fechar-roteiro" aria-label="Fechar roteiro">${CRM.icone('fechar')}</button>
        </div>
        <p class="roteiro-intro">Cada passo mostra um requisito levantado com a MAG e diz se o DeskcommCRM já entrega, se precisa de configuração ou se é desenvolvimento nosso.</p>
        <div class="roteiro-ferramentas">
          <button type="button" class="btn" data-acao="verificar-isolamento">Verificar isolamento agora</button>
          <button type="button" class="btn-texto" data-acao="restaurar">Restaurar dados da demonstração</button>
        </div>
        ${resultados ? `<div class="verificacao" role="status">
          <p class="verificacao-resumo">${resultados.every((r) => r.ok) ? 'Todas as verificações passaram' : 'Alguma verificação falhou'}: ${resultados.filter((r) => r.ok).length} de ${resultados.length}.</p>
          <ul>${resultados.map((r) => `<li class="${r.ok ? 'passou' : 'falhou'}"><span class="visualmente-oculto">${r.ok ? 'Passou' : 'Falhou'}:</span>${CRM.icone(r.ok ? 'ok' : 'falha')} ${esc(r.texto)}</li>`).join('')}</ul>
          <p class="nota">Verificação feita na camada de acesso deste protótipo. No DeskcommCRM, quem garante é a regra do banco tenant_isolation_contacts_read, testada em tests/invariants/rls-isolation.test.ts.</p>
        </div>` : ''}
        <ol class="roteiro-passos">${PASSOS.map((s, i) => (s.onda ? '' : passoHTML(s, i))).join('')}</ol>
        <h3 class="roteiro-onda">Além dos requisitos: primeira onda</h3>
        <p class="roteiro-intro">Funcionalidades vistas nos outros CRMs analisados que a MAG não pediu, mas que mudam o dia a dia da equipe e da diretoria.</p>
        <ol class="roteiro-passos roteiro-passos-onda" style="counter-reset: passo ${PASSOS.filter((s) => !s.onda).length}">${PASSOS.map((s, i) => (s.onda === 1 ? passoHTML(s, i) : '')).join('')}</ol>
        <h3 class="roteiro-onda">Além dos requisitos: segunda onda</h3>
        <p class="roteiro-intro">Complementos rápidos: menos tempo lendo conversa, menos dado sem origem e mais controle para a gerência.</p>
        <ol class="roteiro-passos roteiro-passos-onda" style="counter-reset: passo ${PASSOS.filter((s) => !s.onda || s.onda === 1).length}">${PASSOS.map((s, i) => (s.onda === 2 ? passoHTML(s, i) : '')).join('')}</ol>
        <h3 class="roteiro-onda">Trilha do MAG: MAG PAS e turmas complementares</h3>
        <p class="roteiro-intro">Pedido da MAG depois da segunda onda, desenhado a partir da trilha do site 2027: o MAG PAS como frente própria e a Fênix, a Aceleração e o Reforço como turmas que se somam ao card.</p>
        <ol class="roteiro-passos roteiro-passos-onda" style="counter-reset: passo ${PASSOS.filter((s) => !s.onda || s.onda < 3).length}">${PASSOS.map((s, i) => (s.onda === 3 ? passoHTML(s, i) : '')).join('')}</ol>
        <h3 class="roteiro-onda">Da versão em Angular: entrada, aprovações e atendimento</h3>
        <p class="roteiro-intro">O que a versão em Angular, Spring Boot e Postgres trouxe de novo e voltou para o protótipo, para validar com a MAG.</p>
        <ol class="roteiro-passos roteiro-passos-onda" style="counter-reset: passo ${PASSOS.filter((s) => !s.onda || s.onda < 4).length}">${PASSOS.map((s, i) => (s.onda === 4 ? passoHTML(s, i) : '')).join('')}</ol>`;
    },
  };
})();
