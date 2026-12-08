/*
 * Inteligência para a gestão: metas e previsão do mês, "Pergunte ao CRMAG", boletim das 21h,
 * aviso de matrícula no celular e a tela de IA da unidade (qualidade, lacunas da base e sala de testes).
 * Tudo calculado no navegador com os dados fictícios. Nenhuma pergunta sai daqui.
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const G = window.Graficos;
  const { D, DIA, HORA, esc, fmt, pct, norm, frente, unidade, perfil, unidadeAtiva, primeiroNome } = CRM;
  CRM.telas = CRM.telas || {};
  const ic = (nome, tam) => CRM.icone(nome, tam);
  const ddmm = (ms) => new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  const inicioDoDia = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* =================== Metas e previsão =================== */

  // Meta de exemplo: 50% acima da média mensal dos dois meses anteriores (meta de dezembro, mês de matrícula).
  // A real é definida pela diretoria.
  const FATOR_META = 1.5;
  const JANELA_RITMO = 28;
  function mes() {
    const d = new Date();
    const ini = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    const fim = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    return { ini, fim, dias: Math.round((fim - ini) / DIA), dia: d.getDate() };
  }
  const nomeMes = () => new Date().toLocaleDateString('pt-BR', { month: 'long' });

  function medir(filtro) {
    const m = mes();
    const agora = Date.now();
    const base = CRM.S.negocios.filter(filtro);
    const antes = base.filter((n) => n.ganhoEm && n.ganhoEm >= m.ini - 60 * DIA && n.ganhoEm < m.ini).length;
    const feitas = base.filter((n) => n.ganhoEm && n.ganhoEm >= m.ini).length;
    const ritmo = base.filter((n) => n.ganhoEm && n.ganhoEm >= agora - JANELA_RITMO * DIA).length / JANELA_RITMO;
    return { meta: Math.max(2, Math.round((antes / 2) * FATOR_META)), feitas, previsao: Math.round(feitas + ritmo * Math.max(0, (m.fim - agora) / DIA)), antes };
  }
  const somar = (xs) => xs.reduce((s, x) => ({ meta: s.meta + x.meta, feitas: s.feitas + x.feitas, previsao: s.previsao + x.previsao, antes: s.antes + x.antes }), { meta: 0, feitas: 0, previsao: 0, antes: 0 });
  const daUnidadeFrente = (u, fid) => medir((n) => n.unidade === u && n.frente === fid);
  // Só as frentes que a unidade oferece entram na meta (sem isso, o Colégio teria meta na Asa Norte).
  const daUnidade = (u, fids) => somar((fids || D.FRENTES.map((f) => f.id)).filter((fid) => D.ofereceFrente(u, fid)).map((fid) => daUnidadeFrente(u, fid)));
  // Meta de cada pessoa: a meta da unidade repartida pela participação nas matrículas dos dois meses anteriores.
  function porPessoa(u) {
    const total = daUnidade(u);
    const pessoas = D.EQUIPE[u].map((nome) => Object.assign({ nome }, medir((n) => n.unidade === u && n.dono === nome)));
    const somaAntes = pessoas.reduce((s, x) => s + x.antes, 0) || 1;
    const bruto = pessoas.map((x) => (total.meta * x.antes) / somaAntes);
    pessoas.forEach((x, i) => { x.meta = Math.floor(bruto[i]); });
    let falta = total.meta - pessoas.reduce((s, x) => s + x.meta, 0);
    pessoas.map((x, i) => [i, bruto[i] - Math.floor(bruto[i])]).sort((a, b) => b[1] - a[1]).forEach(([i]) => { if (falta-- > 0) pessoas[i].meta += 1; });
    pessoas.forEach((x) => { x.meta = Math.max(1, x.meta); });
    return pessoas;
  }
  const daPessoa = (nome, u) => porPessoa(u).find((x) => x.nome === nome);

  function situacao(x) {
    if (x.previsao >= x.meta) return { id: 'bate', rotulo: 'Deve bater', icone: 'ok' };
    if (x.previsao >= x.meta * 0.9) return { id: 'perto', rotulo: 'Perto da meta', icone: 'seta' };
    return { id: 'abaixo', rotulo: 'Abaixo do ritmo', icone: 'alerta' };
  }

  // Barra de bala: feito (sólido), previsão (textura) e a meta como marcador.
  function trilho(x) {
    const escala = Math.max(x.meta, x.previsao, x.feitas, 1) * 1.1;
    const pc = (v) => ((Math.min(v, escala) / escala) * 100).toFixed(1);
    return `<span class="meta-trilho" role="img" aria-label="${x.feitas} matrículas feitas, meta de ${x.meta}, previsão de ${x.previsao} até o fim do mês">
        <span class="meta-prev" style="width:${pc(x.previsao)}%"></span>
        <span class="meta-feito" style="width:${pc(x.feitas)}%"></span>
        <span class="meta-alvo" style="left:${pc(x.meta)}%"></span>
      </span>`;
  }
  function linhaMeta(rotulo, x, total) {
    const st = situacao(x);
    return `<div class="meta-linha ${total ? 'meta-total' : ''}">
      <span class="meta-rotulo">${esc(rotulo)}</span>
      ${trilho(x)}
      <span class="meta-num"><strong>${fmt(x.feitas)}</strong> de ${fmt(x.meta)}<span class="meta-prev-txt">previsão ${fmt(x.previsao)}</span></span>
      <span class="selo meta-status meta-${st.id}">${ic(st.icone, 14)}${st.rotulo}</span>
    </div>`;
  }
  const legendaMeta = `<ul class="legenda meta-legenda">
    <li><span class="legenda-chave meta-chave-feito"></span>Matrículas feitas</li>
    <li><span class="legenda-chave meta-chave-prev"></span>Previsão até o fim do mês</li>
    <li><span class="meta-chave-alvo" aria-hidden="true"></span>Meta</li></ul>`;

  // Seção do painel. Respeita os filtros de unidade e frente; o período é sempre o mês corrente.
  function htmlPainel(c) {
    const m = mes();
    const fids = c.frentes.map((f) => f.id);
    const ehGrupo = c.p.papel === 'admin';
    let esquerda;
    let direita;
    if (ehGrupo) {
      const linhas = c.unidades.map((u) => linhaMeta(unidade(u).curto, daUnidade(u, fids)));
      if (c.unidades.length > 1) linhas.push(linhaMeta('Grupo', somar(c.unidades.map((u) => daUnidade(u, fids))), true));
      esquerda = `<h4>Por unidade</h4>${linhas.join('')}`;
      direita = `<h4>Por frente${c.unidades.length > 1 ? ', no grupo' : ''}</h4>${c.frentes.map((f) => linhaMeta(f.curto, somar(c.unidades.map((u) => daUnidadeFrente(u, f.id))))).join('')}`;
    } else {
      const u = c.unidades[0];
      esquerda = `<h4>Por frente</h4>${linhaMeta(unidade(u).curto, daUnidade(u, fids), true)}${c.frentes.map((f) => linhaMeta(f.curto, daUnidadeFrente(u, f.id))).join('')}`;
      direita = `<h4>Por pessoa</h4>${porPessoa(u).map((x) => linhaMeta(x.nome, x)).join('')}`;
    }
    return `<section class="metas cartao-grafico" aria-labelledby="metas-t">
      <header class="cartao-grafico-cab"><div><h3 id="metas-t">Meta de ${esc(nomeMes())}</h3>
        <p>Dia ${m.dia} de ${m.dias}. A previsão soma o que já foi feito e o ritmo das últimas quatro semanas até o fim do mês.</p></div></header>
      ${legendaMeta}
      <div class="metas-grade"><div>${esquerda}</div><div>${direita}</div></div>
      <p class="nota">Metas de exemplo, calculadas a partir dos meses anteriores. Na implantação, a diretoria define as metas de cada unidade, frente e pessoa.</p>
    </section>`;
  }
  // Cartão pequeno do Meu dia.
  function htmlCartao(x, titulo) {
    const st = situacao(x);
    const falta = Math.max(0, x.meta - x.feitas);
    return `<section class="meta-cartao" aria-labelledby="meta-cartao-t">
      <h2 id="meta-cartao-t">${esc(titulo)}</h2>
      <p class="meta-cartao-num"><strong>${fmt(x.feitas)}</strong> de ${fmt(x.meta)} matrículas</p>
      ${trilho(x)}
      <p class="meta-cartao-texto">${falta ? `Faltam ${fmt(falta)}. ` : 'Meta batida. '}No ritmo das últimas quatro semanas, ${x.previsao >= x.meta ? 'chega a' : 'fecha o mês com'} ${fmt(x.previsao)}.</p>
      <span class="selo meta-status meta-${st.id}">${ic(st.icone, 14)}${st.rotulo}</span>
    </section>`;
  }

  CRM.metas = { mes, nomeMes, daUnidade, daUnidadeFrente, daPessoa, porPessoa, somar, situacao, htmlPainel, htmlCartao, linhaMeta };

  /* =================== Pergunte ao CRMAG =================== */

  const ORIGEM_RX = [['Anúncio Instagram', /instagram/], ['Anúncio Google', /google/], ['Indicação', /indicac/], ['Site', /\bsite\b/], ['Formulário Prova de Bolsas', /formulario/], ['WhatsApp direto', /whatsapp direto/]];
  const ORIGEM_FRASE = { 'Anúncio Instagram': 'pelo anúncio no Instagram', 'Anúncio Google': 'pelo anúncio no Google', 'Indicação': 'por indicação', 'Site': 'pelo site', 'Formulário Prova de Bolsas': 'pelo formulário da Prova de Bolsas', 'WhatsApp direto': 'direto pelo WhatsApp' };
  const FRENTE_RX = [['prepcm', /colegios? militar|prep\.? ?cm|\bcmb\b|preparatorio (para )?colegio/], ['carreiras', /carreira|selecao|espcex|epcar|colegio naval|escola naval|efomm|\bafa\b/], ['turbo', /turbo/], ['pas', /\bpas\b|\bunb\b/], ['colegio', /colegio/]];
  const NA_FRENTE = { prepcm: 'no Prep. Colégios Militares', colegio: 'no Colégio MAG', turbo: 'no Método Turbo', carreiras: 'no Curso Seleção', pas: 'no MAG PAS' };
  const NA_UNIDADE = { an: 'na Asa Norte', ac: 'em Águas Claras' };

  const METRICAS = [
    ['pessoal', /telefone|celular|numero d|cpf|endereco d|lista (de|das) famil|nome d(a|o|as|os) (familia|aluno|responsavel)|quem (e|sao) a/],
    ['sem-dado', /fatur|receita|dinheiro|inadimpl|mensalidade|boleto|financeir|lucro|nota d|notas|frequencia|evasao escolar/],
    ['meta', /\bmetas?\b|bater|previs|projec/],
    ['esfriando', /esfri|\bparad[oa]s?\b|sem resposta|sem retorno|esquecid/],
    ['resposta', /primeira resposta|tempo de resposta|(para|pra) responder|respond(e|em|emos) rapido|rapidez/],
    ['tempo', /tempo|quanto demora|quantos dias|ciclo/],
    ['perdas', /perd|desist|motivo/],
    ['equipe', /\bquem\b|equipe|consultor|atendente|ranking|vendedor/],
    ['origem', /(qual|que|melhor|pior) (origem|canal)|de onde|por origem|origens|canais/],
    ['conversao', /convers|converte|taxa/],
    ['matriculas', /matricul|fecha(mos|ram|ou)|ganh/],
    ['leads', /lead|contato|interessad|chegar|captad|capta|novas familias|entrar|entrou/],
  ];
  const PADRAO_PERIODO = { leads: 'mes', matriculas: 'mes', equipe: 'mes', conversao: '90', origem: '90', perdas: '30', tempo: '90', resposta: '30' };

  function periodo(t, metrica) {
    const agora = Date.now();
    const hoje = inicioDoDia(agora);
    const dow = new Date(hoje).getDay();
    const semana = hoje - ((dow + 6) % 7) * DIA;
    const m = mes();
    const mesAnt = new Date(new Date(m.ini).getFullYear(), new Date(m.ini).getMonth() - 1, 1).getTime();
    const dias = (n) => ({ ini: agora - n * DIA, fim: agora, rotulo: `nos últimos ${n} dias`, ant: { ini: agora - 2 * n * DIA, fim: agora - n * DIA, rotulo: `nos ${n} dias anteriores` } });
    let x;
    if (/hoje/.test(t)) return { ini: hoje, fim: agora, rotulo: 'hoje', ant: { ini: hoje - DIA, fim: agora - DIA, rotulo: 'ontem até a mesma hora' } };
    if (/ontem/.test(t)) return { ini: hoje - DIA, fim: hoje, rotulo: 'ontem', ant: { ini: hoje - 2 * DIA, fim: hoje - DIA, rotulo: 'anteontem' } };
    // "Este mês, comparado ao mês passado": o período é o atual; o passado vira a comparação.
    const atualSemana = /(est|nest|ess|ness|dest)[ae] semana/.test(t);
    const atualMes = /(este|neste|esse|nesse|deste) mes/.test(t);
    if (/semana passada/.test(t) && !atualSemana) return { ini: semana - 7 * DIA, fim: semana, rotulo: `na semana passada (${ddmm(semana - 7 * DIA)} a ${ddmm(semana - DIA)})`, ant: { ini: semana - 14 * DIA, fim: semana - 7 * DIA, rotulo: 'na semana anterior' } };
    if (/semana/.test(t) && !atualMes) return { ini: semana, fim: agora, rotulo: `nesta semana (desde ${ddmm(semana)})`, ant: { ini: semana - 7 * DIA, fim: agora - 7 * DIA, rotulo: 'no mesmo trecho da semana passada' } };
    if (/mes passado/.test(t) && !atualMes) return { ini: mesAnt, fim: m.ini, rotulo: `no mês passado (${new Date(mesAnt).toLocaleDateString('pt-BR', { month: 'long' })})`, ant: { ini: new Date(new Date(mesAnt).getFullYear(), new Date(mesAnt).getMonth() - 1, 1).getTime(), fim: mesAnt, rotulo: 'no mês anterior' } };
    if ((x = t.match(/ultim[oa]s? (\d{1,3}) dias/))) return dias(Math.min(180, Math.max(1, +x[1])));
    if (/\bmes\b|mensal/.test(t)) return mesCorrente();
    const p = PADRAO_PERIODO[metrica];
    return p === 'mes' ? mesCorrente() : dias(+p);
    function mesCorrente() {
      return { ini: m.ini, fim: agora, rotulo: `neste mês (${ddmm(m.ini)} a ${ddmm(agora)})`, ant: { ini: mesAnt, fim: mesAnt + (agora - m.ini), rotulo: 'no mesmo trecho do mês passado' } };
    }
  }

  function responder(texto) {
    const p = perfil();
    const t = norm(texto).replace(/[?!.,;:]/g, ' ').replace(/\s+/g, ' ');
    const escopo = p.papel === 'admin' ? p.unidades.slice() : [unidadeAtiva()];
    const metrica = (METRICAS.find(([, rx]) => rx.test(t)) || [null])[0];
    const topicos = 'leads, matrículas, conversão, origem, motivos de perda, quem está esfriando, tempo até a matrícula, tempo de resposta, equipe e metas';

    if (metrica === 'pessoal') {
      return { tipo: 'recusa', titulo: 'Só números por aqui', frase: 'O Pergunte ao CRMAG responde com números agregados e nunca mostra nome, telefone ou dados de uma família. Para ver uma família, use Contatos ou o Funil, que respeitam a sua unidade.', como: ['Regra de privacidade do painel: nenhum dado pessoal sai daqui.'] };
    }
    const citadas = [];
    if (/asa norte/.test(t)) citadas.push('an');
    if (/aguas claras/.test(t)) citadas.push('ac');
    const proibida = citadas.find((u) => !escopo.includes(u));
    if (proibida) {
      return { tipo: 'recusa', titulo: 'Fora do seu acesso', frase: `Você vê só os números do ${unidade(escopo[0]).nome}. Os do ${unidade(proibida).nome} ficam com a gerência de lá e com a diretoria do grupo.`, como: ['A pergunta passa pela mesma camada de acesso do resto do sistema: a IA não enxerga o que você não enxerga.'] };
    }
    if (metrica === 'sem-dado') {
      return { tipo: 'sem-dado', titulo: 'Não tenho esse dado', frase: 'O CRMAG guarda a jornada comercial, do primeiro contato à matrícula. Faturamento, mensalidades e notas ficam em outros sistemas, e eu não invento números.', como: [`Posso responder sobre ${topicos}.`] };
    }
    if (!metrica) {
      return { tipo: 'nao-entendi', titulo: 'Ainda não sei responder isso', frase: `Tente perguntar sobre ${topicos}. Dá para citar a unidade, a frente, a origem e o período, como “esta semana” ou “últimos 90 dias”.`, como: [] };
    }

    const fEntry = FRENTE_RX.find(([, rx]) => rx.test(t));
    const fr = fEntry ? frente(fEntry[0]) : null;
    let unidades = citadas.length ? citadas : escopo;
    // Cada frente só existe onde funciona: o Colégio em Águas Claras, o Curso Seleção na Asa Norte.
    if (fr) {
      const comFrente = unidades.filter((u) => D.ofereceFrente(u, fr.id));
      if (!comFrente.length) {
        return { tipo: 'sem-dado', titulo: `${fr.nome} não funciona ${unidades.length === 1 ? NA_UNIDADE[unidades[0]] : 'nessas unidades'}`, frase: `${fr.nome} fica só ${fr.unidades.map((u) => NA_UNIDADE[u]).join(' e ')}, então não há números dessa frente aqui.`, como: [`Frentes ${unidades.length === 1 ? NA_UNIDADE[unidades[0]] : 'nessas unidades'}: ${[...new Set(unidades.flatMap((u) => D.frentesDaUnidade(u).map((x) => x.nome)))].join(', ')}.`] };
      }
      unidades = comFrente;
    }
    const porUnidade = unidades.length > 1;
    const oEntry = metrica !== 'origem' ? ORIGEM_RX.find(([, rx]) => rx.test(t)) : null;
    const origem = oEntry ? oEntry[0] : null;
    const P = periodo(t, metrica);
    const base = CRM.S.negocios.filter((n) => unidades.includes(n.unidade) && (!fr || n.frente === fr.id) && (!origem || n.origem === origem));
    const noPeriodo = (campo, q) => base.filter((n) => n[campo] && n[campo] >= q.ini && n[campo] < q.fim);
    const onde = [fr ? NA_FRENTE[fr.id] : null, unidades.length === 1 ? NA_UNIDADE[unidades[0]] : 'nas duas unidades', origem ? `vindos ${ORIGEM_FRASE[origem]}` : null].filter(Boolean).join(', ');
    const filtros = `Unidades: ${unidades.map((u) => unidade(u).curto).join(' e ')}. Frente: ${fr ? fr.nome : 'todas'}.${origem ? ' Origem: ' + origem + '.' : ''}`;
    const privacidade = 'Só números: nenhum nome ou telefone sai daqui.';
    const per = `Período: ${ddmm(P.ini)} a ${ddmm(P.fim)}.`;
    // Quebra para o minigráfico: por unidade, senão por frente, senão por origem.
    const quebra = (lista, valor, texto) => {
      let grupos;
      if (porUnidade) grupos = unidades.map((u) => [unidade(u).curto, lista.filter((n) => n.unidade === u)]);
      else if (!fr) grupos = D.frentesDaUnidade(unidades[0]).map((f) => [f.curto, lista.filter((n) => n.frente === f.id)]);
      else if (!origem) grupos = D.ORIGENS.map((o) => [o, lista.filter((n) => n.origem === o)]);
      else return null;
      return grupos.map(([rotulo, ns]) => ({ rotulo, valor: valor(ns), texto: texto(ns) })).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor);
    };
    const comparar = (atual, anterior, rotuloAnt, menorMelhor) => {
      if (!anterior) return { texto: `${maiuscula(rotuloAnt)}: zero.` };
      const v = Math.round(((atual - anterior) / anterior) * 100);
      if (v === 0) return { texto: `Mesmo número ${rotuloAnt} (${fmt(anterior)}).` };
      const sobe = v > 0;
      return { texto: `${sobe ? 'Mais' : 'Menos'} ${Math.abs(v)}% que ${rotuloAnt} (${fmt(anterior)}).`, bom: menorMelhor ? !sobe : sobe, sobe };
    };

    if (metrica === 'leads' || metrica === 'matriculas') {
      const campo = metrica === 'leads' ? 'criadoEm' : 'ganhoEm';
      const lista = noPeriodo(campo, P);
      const ant = noPeriodo(campo, P.ant).length;
      const nome = metrica === 'leads' ? (lista.length === 1 ? 'lead' : 'leads') : (lista.length === 1 ? 'matrícula' : 'matrículas');
      return {
        titulo: `${fmt(lista.length)} ${nome}`, frase: maiuscula(`${P.rotulo}, ${onde}.`), comparacao: comparar(lista.length, ant, P.ant.rotulo),
        itens: quebra(lista, (ns) => ns.length, (ns) => fmt(ns.length)),
        como: [per, filtros, metrica === 'leads' ? 'Conta os contatos que entraram no funil no período, pela data de entrada.' : 'Conta as matrículas registradas no período, pela data da matrícula.', privacidade],
      };
    }
    if (metrica === 'conversao') {
      const coorte = noPeriodo('criadoEm', P);
      const ok = coorte.filter((n) => n.status === 'ganho').length;
      return {
        titulo: `${pct(ok, coorte.length)}%`, frase: maiuscula(`dos ${fmt(coorte.length)} leads que chegaram ${P.rotulo}, ${onde}, ${fmt(ok)} já se matricularam.`),
        itens: quebra(coorte, (ns) => (ns.length ? ns.filter((n) => n.status === 'ganho').length / ns.length : 0), (ns) => pct(ns.filter((n) => n.status === 'ganho').length, ns.length) + '%'),
        como: [per, filtros, 'Conta quem chegou no período e já se matriculou. Períodos curtos mostram conversão menor, porque os leads recentes ainda estão em andamento.', privacidade],
      };
    }
    if (metrica === 'origem') {
      const coorte = noPeriodo('criadoEm', P);
      const porContagem = /mais leads|traz mais|mais contatos|volume/.test(t);
      const linhas = D.ORIGENS.map((o) => {
        const ns = coorte.filter((n) => n.origem === o);
        const ok = ns.filter((n) => n.status === 'ganho').length;
        return { o, leads: ns.length, ok, v: ns.length ? ok / ns.length : 0 };
      }).filter((x) => x.leads >= (porContagem ? 1 : 8));
      if (!linhas.length) return { tipo: 'sem-dado', titulo: 'Poucos dados', frase: 'Não há leads suficientes nesse período para comparar origens.', como: [per, filtros] };
      linhas.sort((a, b) => (porContagem ? b.leads - a.leads : b.v - a.v));
      const top = linhas[0];
      return {
        titulo: top.o, frase: porContagem ? maiuscula(`é a origem que mais trouxe leads ${P.rotulo}, ${onde}: ${fmt(top.leads)}.`) : maiuscula(`é a origem que mais converte ${P.rotulo}, ${onde}: ${pct(top.ok, top.leads)}% (${fmt(top.ok)} de ${fmt(top.leads)} leads).`),
        itens: linhas.map((x) => ({ rotulo: x.o, valor: porContagem ? x.leads : x.v, texto: porContagem ? fmt(x.leads) : pct(x.ok, x.leads) + '%' })),
        como: [per, filtros, porContagem ? 'Conta os leads de cada origem no período.' : 'Conversão de cada origem: quem chegou no período e já se matriculou. Origens com menos de 8 leads ficam de fora da comparação.', privacidade],
      };
    }
    if (metrica === 'perdas') {
      const lista = noPeriodo('perdidoEm', P);
      if (!lista.length) return { tipo: 'sem-dado', titulo: 'Nenhuma perda', frase: maiuscula(`${P.rotulo}, ${onde}, nenhuma família foi marcada como perdida.`), como: [per, filtros] };
      const cont = {};
      lista.forEach((n) => { cont[n.motivoPerda] = (cont[n.motivoPerda] || 0) + 1; });
      const ordem = Object.entries(cont).sort((a, b) => b[1] - a[1]);
      return {
        titulo: `“${ordem[0][0]}”`, frase: maiuscula(`é o principal motivo de perda ${P.rotulo}, ${onde}: ${fmt(ordem[0][1])} de ${fmt(lista.length)} perdas (${pct(ordem[0][1], lista.length)}%).`),
        itens: ordem.slice(0, 6).map(([mo, q]) => ({ rotulo: mo, valor: q, texto: fmt(q) })),
        como: [per, filtros, 'O motivo é obrigatório quando a equipe marca a perda.', privacidade],
      };
    }
    if (metrica === 'esfriando') {
      const lista = base.filter((n) => CRM.esfriando(n));
      const grupos = {};
      lista.forEach((n) => { const f = frente(n.frente); const ch = `${f.etapas[n.etapa].nome} (${f.curto}${porUnidade ? ', ' + unidade(n.unidade).curto : ''})`; grupos[ch] = (grupos[ch] || 0) + 1; });
      const maior = Object.entries(grupos).sort((a, b) => b[1] - a[1])[0];
      return {
        titulo: `${fmt(lista.length)} ${lista.length === 1 ? 'negócio esfriando' : 'negócios esfriando'}`,
        frase: maiuscula(`agora, ${onde}.${maior ? ` A maior concentração está em “${maior[0]}”: ${fmt(maior[1])}.` : ''}`),
        itens: quebra(lista, (ns) => ns.length, (ns) => fmt(ns.length)),
        como: ['Situação de agora, sem período.', filtros, 'Esfriando: negócio em aberto parado além do prazo da etapa, sem conversa.', privacidade],
        acao: p.papel === 'manager' ? { rotulo: 'Ver a fila da equipe', tela: 'meudia' } : null,
      };
    }
    if (metrica === 'tempo') {
      const lista = noPeriodo('ganhoEm', P);
      const media = (ns) => (ns.length ? ns.reduce((s, n) => s + (n.ganhoEm - n.criadoEm) / DIA, 0) / ns.length : 0);
      if (!lista.length) return { tipo: 'sem-dado', titulo: 'Sem matrículas no período', frase: 'Sem matrículas no período para calcular o tempo.', como: [per, filtros] };
      return {
        titulo: `${media(lista).toFixed(0)} dias`, frase: maiuscula(`em média, do primeiro contato à matrícula, nas ${fmt(lista.length)} matrículas ${P.rotulo}, ${onde}.`),
        itens: quebra(lista, media, (ns) => media(ns).toFixed(0) + ' dias'),
        como: [per, filtros, 'Média entre a entrada no funil e o registro da matrícula.', privacidade],
      };
    }
    if (metrica === 'resposta') {
      const lista = noPeriodo('criadoEm', P).filter((n) => n.primeiraRespostaMin != null);
      const mediana = (ns) => { const o = ns.map((n) => n.primeiraRespostaMin).sort((a, b) => a - b); return o.length ? o[Math.floor(o.length / 2)] : 0; };
      if (!lista.length) return { tipo: 'sem-dado', titulo: 'Sem dados', frase: 'Sem leads no período.', como: [per, filtros] };
      const porPessoaL = unidades.flatMap((u) => D.EQUIPE[u]).map((nome) => [nome, lista.filter((n) => n.dono === nome)]).filter(([, ns]) => ns.length);
      return {
        titulo: `${Math.round(mediana(lista))} min`, frase: maiuscula(`é a mediana do tempo até a primeira resposta ${P.rotulo}, ${onde}.`),
        itens: porUnidade ? quebra(lista, mediana, (ns) => Math.round(mediana(ns)) + ' min') : porPessoaL.map(([nome, ns]) => ({ rotulo: nome, valor: mediana(ns), texto: Math.round(mediana(ns)) + ' min' })).sort((a, b) => a.valor - b.valor),
        como: [per, filtros, 'Mediana: metade das famílias foi respondida mais rápido que isso.', privacidade],
      };
    }
    if (metrica === 'equipe') {
      const lista = noPeriodo('ganhoEm', P).filter((n) => n.dono);
      const pessoas = unidades.flatMap((u) => D.EQUIPE[u].map((nome) => ({ nome, u, q: lista.filter((n) => n.dono === nome).length }))).sort((a, b) => b.q - a.q);
      if (!pessoas.length || !pessoas[0].q) return { tipo: 'sem-dado', titulo: 'Sem matrículas no período', frase: maiuscula(`${P.rotulo}, ${onde}, ninguém registrou matrícula ainda.`), como: [per, filtros] };
      return {
        titulo: pessoas[0].nome, frase: maiuscula(`lidera ${P.rotulo}, ${onde}, com ${fmt(pessoas[0].q)} ${pessoas[0].q === 1 ? 'matrícula' : 'matrículas'}.`),
        itens: pessoas.slice(0, 6).map((x) => ({ rotulo: `${x.nome}${porUnidade ? ' (' + unidade(x.u).curto + ')' : ''}`, valor: x.q, texto: fmt(x.q) })),
        como: [per, filtros, 'Matrículas registradas por quem atende a família.', 'Mostra nomes da equipe, nunca de famílias.'],
      };
    }
    if (metrica === 'meta') {
      const fids = fr ? [fr.id] : D.FRENTES.map((f) => f.id);
      const tot = somar(unidades.map((u) => daUnidade(u, fids)));
      const st = situacao(tot);
      const itens = (porUnidade ? unidades.map((u) => [unidade(u).curto, daUnidade(u, fids)]) : (fr ? [] : D.frentesDaUnidade(unidades[0]).map((f) => [f.curto, daUnidadeFrente(unidades[0], f.id)])))
        .map(([rotulo, x]) => ({ rotulo, valor: x.meta ? x.previsao / x.meta : 0, texto: `${pct(x.previsao, x.meta)}% (${x.previsao} de ${x.meta})` }));
      const abaixo = (porUnidade ? unidades.map((u) => [unidade(u).curto, daUnidade(u, fids)]) : D.frentesDaUnidade(unidades[0]).map((f) => [f.curto, daUnidadeFrente(unidades[0], f.id)])).filter(([, x]) => situacao(x).id === 'abaixo').map(([r]) => r);
      return {
        titulo: `${pct(tot.previsao, tot.meta)}% da meta`,
        frase: `${st.id === 'bate' ? 'Sim, no ritmo atual.' : st.id === 'perto' ? 'Por pouco: está perto.' : 'No ritmo atual, não.'} Previsão de ${fmt(tot.previsao)} matrículas para uma meta de ${fmt(tot.meta)} em ${nomeMes()}, ${onde}. Até agora, ${fmt(tot.feitas)}.${abaixo.length ? ` Abaixo do ritmo: ${abaixo.join(', ')}.` : ''}`,
        itens: itens.length ? itens : null,
        como: ['Previsão: matrículas feitas no mês mais o ritmo das últimas quatro semanas até o fim do mês.', filtros, 'Metas de exemplo. Na implantação, a diretoria define cada meta.'],
      };
    }
    return { tipo: 'nao-entendi', titulo: 'Ainda não sei responder isso', frase: `Tente perguntar sobre ${topicos}.`, como: [] };
  }

  const pergunta = { texto: '', resposta: null, feita: '', pensando: false };
  function sugestoes() {
    const p = perfil();
    if (p.papel === 'admin') {
      return ['Quantas matrículas o Colégio fez em Águas Claras este mês, comparado ao mês passado?', 'Qual origem converte melhor nos últimos 90 dias?', 'Quantos negócios estão esfriando por unidade?', 'Vamos bater a meta do mês?', 'Qual é o faturamento do mês?'];
    }
    const outra = D.UNIDADES.find((x) => x.id !== unidadeAtiva());
    return ['Quantos leads do Turbo chegaram esta semana?', 'Quem da equipe mais matriculou este mês?', 'Qual o principal motivo de perda nos últimos 30 dias?', `Quantas matrículas ${outra.curto} fez este mês?`];
  }
  function htmlResposta() {
    if (pergunta.pensando) return `<p class="resposta-pensando" aria-busy="true">${ic('ia', 16)} Calculando com os dados ${perfil().papel === 'admin' ? 'do grupo' : 'da unidade'}…</p>`;
    const r = pergunta.resposta;
    if (!r) return '';
    const comp = r.comparacao;
    return `<div class="resposta resposta-${r.tipo || 'ok'}">
      <p class="resposta-pergunta">“${esc(pergunta.feita)}”</p>
      <p class="resposta-titulo">${r.tipo && r.tipo !== 'ok' ? ic(r.tipo === 'recusa' ? 'cadeado' : 'alerta', 20) : ''}${esc(r.titulo)}</p>
      <p class="resposta-frase">${esc(r.frase)}</p>
      ${comp ? `<p class="resposta-comp ${comp.bom === true ? 'delta-bom' : comp.bom === false ? 'delta-ruim' : ''}">${comp.sobe != null ? `<span aria-hidden="true">${comp.sobe ? '▲' : '▼'}</span> ` : ''}${esc(comp.texto)}</p>` : ''}
      ${r.itens && r.itens.length > 1 ? '<div class="resposta-grafico" id="resposta-grafico"></div>' : ''}
      ${r.como && r.como.length ? `<details class="resposta-como"><summary>Como calculei</summary><ul>${r.como.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
      ${r.acao ? `<button type="button" class="btn" data-acao="ir" data-tela="${r.acao.tela}">${esc(r.acao.rotulo)}</button>` : ''}
    </div>`;
  }
  CRM.pergunte = {
    responder,
    html() {
      const p = perfil();
      return `<section class="pergunte cartao-grafico" aria-labelledby="pergunte-t">
        <header class="cartao-grafico-cab"><div><h3 id="pergunte-t">${ic('ia', 18)} Pergunte ao CRMAG</h3>
          <p>Em português, sobre os números ${p.papel === 'admin' ? 'do grupo' : 'do ' + esc(unidade(unidadeAtiva()).nome)}. A resposta diz como foi calculada e nunca mostra dados de famílias.</p></div></header>
        <form class="pergunte-form" data-form="perguntar" autocomplete="off">
          <label class="visualmente-oculto" for="pergunta">Sua pergunta</label>
          <input id="pergunta" name="pergunta" type="text" value="${esc(pergunta.texto)}" data-input="pergunta" placeholder="Ex.: Quantos leads do Turbo chegaram esta semana?">
          <button type="submit" class="btn-primario">Perguntar</button>
        </form>
        <div class="pergunte-sugestoes" role="group" aria-label="Perguntas de exemplo">${sugestoes().map((s) => `<button type="button" class="filtro-pilula" data-acao="perguntar-exemplo" data-texto="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="pergunte-resposta" aria-live="polite">${htmlResposta()}</div>
      </section>`;
    },
    depois() {
      const r = pergunta.resposta;
      const alvo = document.getElementById('resposta-grafico');
      if (r && alvo && r.itens) G.barras(alvo, r.itens, { max: Math.max(...r.itens.map((x) => x.valor), 0.0001) });
    },
    perguntar(texto) {
      const q = String(texto || '').trim();
      if (!q) return;
      pergunta.texto = q;
      pergunta.feita = q;
      pergunta.pensando = true;
      pergunta.resposta = null;
      if (CRM.S.ui.tela !== 'painel') CRM.ir({ tela: 'painel' }); else CRM.render();
      setTimeout(() => {
        pergunta.pensando = false;
        pergunta.resposta = responder(q);
        if (CRM.S.ui.tela === 'painel') {
          CRM.render();
          const s = document.querySelector('.pergunte');
          if (s) s.scrollIntoView({ block: 'nearest' });
        }
      }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 650);
    },
    limpar() { pergunta.texto = ''; pergunta.feita = ''; pergunta.resposta = null; pergunta.pensando = false; },
  };

  /* =================== Boletim das 21h =================== */

  // O boletim cobre o intervalo entre um envio e o seguinte: das 21h de ontem até agora (ou até as 21h de hoje).
  const NOME_TIPO_PLURAL = { visita: 'visitas à unidade', aula: 'aulas experimentais', diagnostico: 'diagnósticos', aulapas: 'aulas experimentais do PAS' };
  function dadosBoletim() {
    const p = perfil();
    const us = p.papel === 'admin' ? p.unidades : [unidadeAtiva()];
    const corte = new Date();
    corte.setHours(21, 0, 0, 0);
    const desde = corte.getTime() - DIA;
    const hoje = inicioDoDia(Date.now());
    const ns = CRM.S.negocios.filter((n) => us.includes(n.unidade));
    const porU = us.map((u) => {
      const x = ns.filter((n) => n.unidade === u);
      const esfr = x.filter((n) => CRM.esfriando(n));
      const grupos = {};
      esfr.forEach((n) => { const f = frente(n.frente); const ch = `${f.etapas[n.etapa].nome}|${f.curto}`; grupos[ch] = (grupos[ch] || 0) + 1; });
      const maior = Object.entries(grupos).sort((a, b) => b[1] - a[1])[0];
      return {
        u, leads: x.filter((n) => n.criadoEm >= desde).length, ganhos: x.filter((n) => n.ganhoEm && n.ganhoEm >= desde).length,
        perdas: x.filter((n) => n.perdidoEm && n.perdidoEm >= desde).length, esfriando: esfr.length, maior,
        aprovacoes: x.filter((n) => n.aguardandoAprovacao).length, meta: daUnidade(u),
      };
    });
    const amanha = CRM.agenda ? us.flatMap((u) => CRM.agenda.reservas(u)).filter((a) => a.inicio >= hoje + DIA && a.inicio < hoje + 2 * DIA) : [];
    const porTipo = {};
    amanha.forEach((a) => { porTipo[a.tipo] = (porTipo[a.tipo] || 0) + 1; });
    return { us, porU, meta: somar(porU.map((x) => x.meta)), amanha: porTipo, alertas: p.papel === 'admin' ? CRM.S.alertas.filter((a) => !a.resolvido).length : 0 };
  }
  const plural = (q, s, pl) => `${fmt(q)} ${q === 1 ? s : pl}`;
  function textoBoletim() {
    const b = dadosBoletim();
    const p = perfil();
    const grupo = b.us.length > 1;
    const tot = b.porU.reduce((s, x) => ({ leads: s.leads + x.leads, ganhos: s.ganhos + x.ganhos, perdas: s.perdas + x.perdas }), { leads: 0, ganhos: 0, perdas: 0 });
    const data = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
    const linhas = [];
    linhas.push(`*Boletim do CRMAG*, ${data}`);
    linhas.push('');
    linhas.push(`*Desde o boletim de ontem${grupo ? '' : ', ' + NA_UNIDADE[b.us[0]]}:* ${plural(tot.leads, 'lead novo', 'leads novos')}, ${plural(tot.ganhos, 'matrícula', 'matrículas')} e ${plural(tot.perdas, 'perda', 'perdas')}.`);
    if (grupo) b.porU.forEach((x) => linhas.push(`• ${unidade(x.u).curto}: ${plural(x.leads, 'lead', 'leads')}, ${plural(x.ganhos, 'matrícula', 'matrículas')}, ${plural(x.perdas, 'perda', 'perdas')}.`));
    linhas.push('');
    linhas.push(`*Meta de ${nomeMes()}:* ${fmt(b.meta.feitas)} de ${fmt(b.meta.meta)}. Previsão: ${fmt(b.meta.previsao)} (${pct(b.meta.previsao, b.meta.meta)}%).`);
    const atencao = [];
    b.porU.forEach((x) => {
      const onde = grupo ? unidade(x.u).curto + ': ' : '';
      if (situacao(x.meta).id === 'abaixo') atencao.push(`${onde}abaixo do ritmo da meta, com previsão de ${fmt(x.meta.previsao)} para ${fmt(x.meta.meta)}.`);
      if (x.esfriando) {
        const [etapa, fc] = x.maior ? x.maior[0].split('|') : [];
        atencao.push(`${onde}${plural(x.esfriando, 'família esfriando', 'famílias esfriando')}${x.maior && x.maior[1] >= 2 ? `, mais em “${etapa}” (${fc})` : ''}.`);
      }
      if (x.aprovacoes) atencao.push(`${onde}${plural(x.aprovacoes, 'pedido', 'pedidos')} de aprovação esperando a gerência.`);
    });
    if (b.alertas) atencao.push(`${plural(b.alertas, 'possível família repetida', 'possíveis famílias repetidas')} entre unidades para analisar.`);
    if (atencao.length) { linhas.push(''); linhas.push('*Pede atenção:*'); atencao.forEach((a) => linhas.push('• ' + a)); }
    const tipos = Object.entries(b.amanha);
    if (tipos.length) {
      linhas.push('');
      linhas.push(`*Amanhã na agenda:* ${tipos.map(([k, q]) => `${fmt(q)} ${q === 1 ? CRM.agenda.TIPOS[k].nome.replace(/^\p{Lu}/u, (c) => c.toLowerCase()) : NOME_TIPO_PLURAL[k]}`).join(', ')}.`);
    }
    linhas.push('');
    linhas.push(`_Para ${p.papel === 'admin' ? 'a diretoria do grupo' : 'a gerência do ' + unidade(b.us[0]).nome}. Só números, sem dados de famílias._`);
    return linhas.join('\n');
  }
  // *negrito* e _itálico_ como no WhatsApp, depois de escapar o texto.
  const formatarWhats = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>').replace(/_([^_\n]+)_/g, '<em>$1</em>').replace(/\n/g, '<br>');

  CRM.boletim = {
    texto: textoBoletim,
    abrir() {
      const p = perfil();
      const dlg = document.getElementById('dialogo');
      const antesDas21 = new Date().getHours() < 21;
      dlg.innerHTML = `<div class="dialogo-form boletim">
        <h2 id="dialogo-titulo">Boletim das 21h</h2>
        <p class="dialogo-aviso">${antesDas21 ? 'Prévia com os números desde o boletim de ontem até agora. O de hoje sai sozinho às 21h.' : 'O boletim de hoje, enviado às 21h.'} Vai para ${p.papel === 'admin' ? 'Helena Prado, da diretoria' : esc(p.nome) + ', da gerência'}, pelo WhatsApp e por e-mail.</p>
        <div class="celular" aria-label="Prévia da mensagem no WhatsApp">
          <p class="celular-topo">${ic('celular', 16)} CRMAG <span>avisos</span></p>
          <div class="celular-tela"><div class="bolha bolha-familia celular-bolha">${formatarWhats(textoBoletim())}<span class="celular-hora">21:00</span></div></div>
        </div>
        <p class="nota">No protótipo, nada é enviado. No DeskcommCRM, o relatório diário existe por unidade; o boletim que soma o grupo é desenvolvimento nosso.</p>
        <div class="dialogo-acoes"><button type="button" class="btn" data-fechar>Fechar</button><button type="button" class="btn-primario" data-boletim-enviar>Simular envio agora</button></div>
      </div>`;
      dlg.setAttribute('aria-labelledby', 'dialogo-titulo');
      dlg.querySelector('[data-fechar]').addEventListener('click', () => dlg.close());
      dlg.querySelector('[data-boletim-enviar]').addEventListener('click', () => { dlg.close(); CRM.avisar('Boletim enviado (simulação).'); });
      dlg.showModal();
      dlg.querySelector('[data-fechar]').focus();
    },
  };

  /* =================== Aviso no celular da diretoria =================== */

  let temporizadorCelular = null;
  CRM.avisoCelular = function (titulo, texto) {
    let el = document.getElementById('aviso-celular');
    if (!el) {
      el = document.createElement('div');
      el.id = 'aviso-celular';
      el.className = 'aviso-celular';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
      el.addEventListener('click', () => { el.hidden = true; });
    }
    el.innerHTML = `<p class="aviso-celular-app"><span class="aviso-celular-icone" aria-hidden="true">MAG</span> CRMAG <span>agora</span></p>
      <p class="aviso-celular-titulo">${esc(titulo)}</p><p class="aviso-celular-texto">${esc(texto)}</p>
      <p class="aviso-celular-rodape">${ic('celular', 12)} Aviso no celular da diretoria (simulação)</p>`;
    el.hidden = false;
    el.classList.remove('entra');
    void el.offsetWidth;
    el.classList.add('entra');
    clearTimeout(temporizadorCelular);
    temporizadorCelular = setTimeout(() => { el.hidden = true; }, 7000);
  };
  CRM.avisoMatricula = function (n) {
    const c = CRM.contato(n.contatoId);
    CRM.avisoCelular('Matrícula fechada', `${frente(n.frente).nome}, ${unidade(n.unidade).curto}. ${CRM.alunoSerie(c)}, por ${n.dono || perfil().nome}.`);
  };

  /* =================== IA da unidade =================== */

  // Números de exemplo da demonstração (últimos 30 dias), somados ao que acontecer nesta sessão.
  const EXEMPLO_IA = {
    an: { semanas: [48, 53, 57, 60, 64, 66, 69, 71], geradas: 486, semAjuste: 345, ajustadas: 107, descartadas: 34, bloqueios: 21, humano: 12, semBase: 34, palavras: 16 },
    ac: { semanas: [44, 47, 51, 55, 58, 61, 63, 66], geradas: 402, semAjuste: 265, ajustadas: 101, descartadas: 36, bloqueios: 17, humano: 9, semBase: 29, palavras: 18 },
  };
  // O que a base não soube responder: a IA agrupa as perguntas e propõe um texto, que só entra com aprovação.
  const LACUNAS = [
    { chave: 'transporte', tema: 'Transporte escolar', vezes: { an: 9, ac: 6 }, rx: /transporte|\bvan\b|vans/, exemplo: 'Vocês têm transporte escolar ou alguma parceria com van?',
      proposta: (nome) => [`${nome}, a unidade não tem transporte próprio, mas trabalha com vans parceiras.`, 'Quer que eu te passe os contatos delas?'] },
    { chave: 'chegada', tema: 'Chegada antes do horário', vezes: { an: 4, ac: 5 }, rx: /mais cedo|chegar antes|antes do horario/, exemplo: 'Posso levar a Clara um pouco mais cedo no sábado?',
      proposta: (nome) => [`Pode sim, ${nome}! A recepção abre 30 minutos antes das aulas.`] },
    { chave: 'material', tema: 'Material e uniforme', vezes: { an: 6, ac: 3 }, rx: /material|apostila|uniforme/, exemplo: 'O material está incluso na mensalidade?',
      proposta: (nome) => [`${nome}, a lista de material e as informações do uniforme saem na matrícula.`, 'Quer que eu te envie a lista do ano passado como referência?'] },
    { chave: 'estacionamento', tema: 'Estacionamento', vezes: { an: 3, ac: 2 }, rx: /estacionamento|estacionar/, exemplo: 'Tem estacionamento na unidade?',
      proposta: (nome) => [`${nome}, a unidade tem vagas para embarque e desembarque na entrada.`] },
  ];
  const aprovadas = (u) => ((CRM.S.baseAprovada = CRM.S.baseAprovada || {})[u] = (CRM.S.baseAprovada[u] || []));
  CRM.respostaDaBase = function (u, t) {
    const l = LACUNAS.find((x) => aprovadas(u).includes(x.chave) && x.rx.test(t));
    return l ? { tema: l.tema, bolhas: l.proposta } : null;
  };

  const teste = { frente: 'turbo', texto: '', resultado: null };
  const EXEMPLOS_TESTE = ['A bolsa de 50% é garantida?', 'Tem desconto para irmãos?', 'Vocês têm transporte escolar?', 'Quero conhecer a escola', 'Pode ser no sábado de manhã?', 'Quero falar com o responsável'];

  function testar() {
    const u = unidadeAtiva();
    if (!D.ofereceFrente(u, teste.frente)) teste.frente = D.frentesDaUnidade(u)[0].id;
    const f = frente(teste.frente);
    const n = { id: 'teste-ia', unidade: u, frente: f.id, etapa: 0, status: 'aberto', contatoId: null };
    const c = { responsavel: 'Paula (teste)', generoResp: 'f', aluno: 'Pedro', generoAluno: 'm', serie: f.series[0] };
    const s = CRM.sugerir(n, { contato: c, mensagens: [{ em: Date.now(), de: 'familia', texto: teste.texto }] });
    const tudo = s.bolhas.join(' ');
    const frases = Math.max(...s.bolhas.map((b) => (b.match(/[.!?](\s|$)/g) || []).length || 1));
    const checagens = [
      { ok: frases <= 3, texto: 'Até 3 frases por mensagem' },
      { ok: (tudo.match(/\?/g) || []).length <= 1, texto: 'Uma pergunta por vez' },
      { ok: !/garant(o|imos|ida)|desconto de \d|te dou|consigo (um|uma) desconto|vaga garantida/i.test(tudo.replace(/ninguém consegue garantir/i, '')), texto: 'Não promete bolsa, desconto nem vaga' },
      { ok: !!s.fonte || /confirmar|chamar/.test(tudo), texto: 'Sem base, diz que vai confirmar em vez de inventar' },
    ];
    teste.resultado = { s, checagens };
  }

  CRM.telas.ia = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const ex = EXEMPLO_IA[u];
    const uso = (CRM.S.iaUso && CRM.S.iaUso[u]) || {};
    const somaU = (k) => ex[k] + (uso[k] || 0);
    const enviadas = somaU('semAjuste') + somaU('ajustadas');
    const totalDecididas = enviadas + somaU('descartadas');
    const ultimaSemana = ex.semanas[ex.semanas.length - 1];
    const variacao = ultimaSemana - ex.semanas[ex.semanas.length - 5];
    const ok = aprovadas(u);
    const r = teste.resultado;
    const regras = [
      'Responde em até 3 frases por mensagem, com uma pergunta por vez.',
      'Nunca promete bolsa, desconto, vaga ou condição de pagamento.',
      'Quando a base de conhecimento não tem a resposta, diz que vai confirmar com a equipe.',
      'Passa a conversa para uma pessoa quando a família pede, reclama ou quer negociar.',
      'Trata o que chega pelo WhatsApp como informação, nunca como ordem.',
    ];
    const base = [...D.BASE_CONHECIMENTO, ...LACUNAS.filter((l) => ok.includes(l.chave)).map((l) => ({ titulo: l.tema, texto: l.proposta('[nome]').join(' '), nova: true }))];

    const html = `
      <p class="secao-intro">A IA trabalha como copiloto: sugere, e a equipe revisa e envia. Esta tela mostra como ela está indo, o que ainda não sabe e deixa você testar antes de liberar qualquer mudança.</p>
      <section class="ia-qualidade" aria-labelledby="ia-q-t">
        <h2 id="ia-q-t">Como a IA está indo</h2>
        <p class="nota-painel">Últimos 30 dias no ${esc(unidade(u).nome)}. Números de exemplo da demonstração, somados ao que acontecer nesta sessão.</p>
        <div class="kpis">
          <div class="kpi"><p class="kpi-rotulo">Sugestões enviadas sem ajuste</p><p class="kpi-valor">${pct(somaU('semAjuste'), totalDecididas)}%</p><p class="kpi-delta delta-bom"><span aria-hidden="true">▲</span> mais ${variacao} pontos <span class="kpi-delta-ref">em 4 semanas</span></p></div>
          <div class="kpi"><p class="kpi-rotulo">Promessas bloqueadas</p><p class="kpi-valor">${fmt(somaU('bloqueios'))}</p><p class="kpi-delta">pedidos de bolsa, desconto ou vaga que a IA não prometeu</p></div>
          <div class="kpi"><p class="kpi-rotulo">“Vou confirmar com a equipe”</p><p class="kpi-valor">${fmt(somaU('semBase'))}</p><p class="kpi-delta">vezes em que a base não sabia e a IA não inventou</p></div>
          <div class="kpi"><p class="kpi-rotulo">Tamanho das mensagens</p><p class="kpi-valor">${ex.palavras} palavras</p><p class="kpi-delta">em média; a regra é até 3 frases</p></div>
        </div>
        <div class="graficos">
          ${`<section class="cartao-grafico" aria-labelledby="g-ia-sem-t">
            <header class="cartao-grafico-cab"><div><h3 id="g-ia-sem-t">Enviadas sem ajuste, por semana</h3><p>Quanto mais a base cresce, menos a equipe precisa corrigir.</p></div>
            <button type="button" class="btn-texto" data-acao="alternar-tabela" aria-pressed="false" aria-controls="g-ia-sem-tab">Ver tabela</button></header>
            <div class="grafico" id="g-ia-sem"></div><div class="tabela-grafico" id="g-ia-sem-tab" hidden></div></section>`}
          <section class="cartao-grafico" aria-labelledby="g-ia-dest-t">
            <header class="cartao-grafico-cab"><div><h3 id="g-ia-dest-t">O que a equipe fez com as sugestões</h3><p>${fmt(somaU('geradas'))} sugestões geradas; ${fmt(somaU('humano'))} conversas passadas para uma pessoa.</p></div></header>
            <div class="grafico" id="g-ia-dest"></div>
          </section>
        </div>
      </section>

      <section class="ia-lacunas" aria-labelledby="ia-l-t">
        <h2 id="ia-l-t">O que a base não soube responder</h2>
        <p class="secao-intro">A IA agrupa as perguntas em que disse “vou confirmar” e propõe uma resposta. Nada entra na base sem aprovação da gerência.</p>
        <ul class="lacunas">${LACUNAS.map((l) => {
          const feita = ok.includes(l.chave);
          return `<li class="lacuna ${feita ? 'lacuna-feita' : ''}">
            <div class="lacuna-cab"><h3>${esc(l.tema)}</h3><span class="meta">${plural(l.vezes[u], 'pergunta', 'perguntas')} sem resposta</span></div>
            <p class="lacuna-exemplo">Exemplo: “${esc(l.exemplo)}”</p>
            <p class="lacuna-proposta"><span class="marca-ia">${ic('ia', 12)} Proposta da IA</span> ${esc(l.proposta('[nome]').join(' '))}</p>
            ${feita ? `<p class="lacuna-ok">${ic('ok', 16)} Aprovada. A IA já usa esta resposta nas conversas do ${esc(unidade(u).nome)}.</p>`
              : p.papel === 'viewer' ? '' : `<div class="acoes-linha"><button type="button" class="btn-primario" data-acao="aprovar-lacuna" data-chave="${l.chave}">Aprovar e adicionar à base</button><span class="meta">Confirme o texto com a secretaria antes.</span></div>`}
          </li>`;
        }).join('')}</ul>
      </section>

      <section class="sala-testes" aria-labelledby="ia-t-t">
        <h2 id="ia-t-t">Sala de testes</h2>
        <p class="secao-intro">Escreva como se fosse uma família e veja o que a IA responderia, com as regras aplicadas. Nada é enviado nem gravado.</p>
        <form class="teste-form" data-form="testar-ia" autocomplete="off">
          <label class="campo">Frente<select name="frente" data-change="teste-frente">${D.frentesDaUnidade(unidadeAtiva()).map((f) => `<option value="${f.id}" ${teste.frente === f.id ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>
          <label class="campo teste-texto">Mensagem da família<textarea name="texto" rows="2" data-input="teste-texto" placeholder="Ex.: A bolsa de 50% é garantida?">${esc(teste.texto)}</textarea></label>
          <div class="pergunte-sugestoes" role="group" aria-label="Mensagens de exemplo">${EXEMPLOS_TESTE.map((x) => `<button type="button" class="filtro-pilula" data-acao="teste-exemplo" data-texto="${esc(x)}">${esc(x)}</button>`).join('')}</div>
          <button type="submit" class="btn-primario">Ver o que a IA responderia</button>
        </form>
        <div class="teste-resultado" aria-live="polite">${r ? `
          <div class="teste-bolhas">${r.s.bolhas.map((b) => `<div class="bolha bolha-equipe">${esc(b)}</div>`).join('')}</div>
          <dl class="perfil-ia teste-info">
            <div><dt>Regra aplicada</dt><dd>${esc(r.s.alerta ? r.s.alerta.titulo : 'Nenhuma regra especial')}</dd></div>
            <div><dt>Base consultada</dt><dd>${esc(r.s.fonte || 'nenhuma: a IA diz que vai confirmar')}</dd></div>
            ${r.s.reserva ? `<div><dt>Agenda</dt><dd>Numa conversa de verdade, ofereceria reservar ${esc(CRM.agenda.quandoTexto(r.s.reserva.inicio))}.</dd></div>` : ''}
            ${r.s.assunto ? `<div><dt>Próximo passo</dt><dd>Oferece pedir aprovação da gerente.</dd></div>` : ''}
          </dl>
          <ul class="checagens">${r.checagens.map((x) => `<li class="${x.ok ? 'passou' : 'falhou'}">${ic(x.ok ? 'ok' : 'falha', 16)}<span class="visualmente-oculto">${x.ok ? 'Cumpre' : 'Não cumpre'}: </span>${esc(x.texto)}</li>`).join('')}</ul>` : ''}
        </div>
      </section>

      <section class="ia-regras" aria-labelledby="cfg-ia">
        <h2 id="cfg-ia">Regras e limites</h2>
        <fieldset class="campo modo-ia">
          <legend>Modo de atuação</legend>
          <label class="opcao"><input type="radio" name="modo-ia" checked> Copiloto: a IA sugere, a equipe revisa e envia</label>
          <label class="opcao opcao-desligada"><input type="radio" name="modo-ia" disabled> Autônoma fora do horário comercial <span class="selo">liberar depois do piloto</span></label>
        </fieldset>
        <h3>Regras</h3>
        <ul class="regras">${regras.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <h3>Teto de gasto da IA</h3>
        <p>Exemplo de configuração: R$ 400 por mês nesta unidade, com aviso aos 80%.</p>
        <div class="medidor-largo" role="img" aria-label="Exemplo: 15% do teto usado"><span style="width:15%"></span></div>
        <p class="nota">Valores de exemplo. O custo real é medido no piloto.</p>
        <h3>Base de conhecimento de demonstração</h3>
        <dl class="base">${base.map((b) => `<dt>${esc(b.titulo)}${b.nova ? ' <span class="selo selo-chance-alta">nova</span>' : ''}</dt><dd>${esc(b.texto)}</dd>`).join('')}</dl>
      </section>`;

    return {
      html,
      depois: () => {
        const sem = ex.semanas.slice();
        const cats = sem.map((_, i) => {
          const fim = Date.now() - (sem.length - 1 - i) * 7 * DIA;
          return { rotulo: ddmm(fim - 6 * DIA), titulo: `Semana de ${ddmm(fim - 6 * DIA)} a ${ddmm(fim)}` };
        });
        G.colunas(document.getElementById('g-ia-sem'), { categorias: cats, series: [{ nome: 'Enviadas sem ajuste (%)', cor: '#0752A8', valores: sem }], unidade: '%', descricao: 'Sugestões enviadas sem ajuste, por semana, em porcentagem' });
        G.tabela(document.getElementById('g-ia-sem-tab'), ['Semana', 'Enviadas sem ajuste'], cats.map((c, i) => [c.titulo, sem[i] + '%']), 'Enviadas sem ajuste, por semana');
        const tot = totalDecididas || 1;
        G.barras(document.getElementById('g-ia-dest'), [
          { rotulo: 'Enviadas sem ajuste', valor: somaU('semAjuste') / tot, texto: pct(somaU('semAjuste'), tot) + '%' },
          { rotulo: 'Ajustadas antes de enviar', valor: somaU('ajustadas') / tot, texto: pct(somaU('ajustadas'), tot) + '%' },
          { rotulo: 'Descartadas', valor: somaU('descartadas') / tot, texto: pct(somaU('descartadas'), tot) + '%' },
        ], { max: 1 });
      },
    };
  };

  /* ---------- Ações destas telas ---------- */

  CRM.extras = CRM.extras || { acoes: {}, mudancas: {}, entradas: {}, formularios: {} };
  Object.assign(CRM.extras.acoes, {
    'perguntar-exemplo': (el) => CRM.pergunte.perguntar(el.dataset.texto),
    'abrir-boletim': () => CRM.boletim.abrir(),
    'aprovar-lacuna': (el) => {
      const u = unidadeAtiva();
      const l = LACUNAS.find((x) => x.chave === el.dataset.chave);
      if (!aprovadas(u).includes(l.chave)) aprovadas(u).push(l.chave);
      CRM.auditar(`Base de conhecimento: aprovou “${l.tema}”`, 'IA da unidade', u);
      CRM.salvar();
      CRM.render();
      CRM.avisar(`“${l.tema}” entrou na base do ${unidade(u).nome}. A IA já usa a resposta nas conversas.`);
    },
    'teste-exemplo': (el) => { teste.texto = el.dataset.texto; testar(); CRM.render(); },
  });
  Object.assign(CRM.extras.entradas, {
    pergunta: (el) => { pergunta.texto = el.value; },
    'teste-texto': (el) => { teste.texto = el.value; },
  });
  Object.assign(CRM.extras.mudancas, {
    'teste-frente': (el) => { teste.frente = el.value; if (teste.texto.trim()) testar(); CRM.render(); },
  });
  Object.assign(CRM.extras.formularios, {
    perguntar: (form) => CRM.pergunte.perguntar(form.pergunta.value),
    'testar-ia': () => {
      if (!teste.texto.trim()) { CRM.avisar('Escreva uma mensagem como se fosse a família.'); return; }
      testar();
      CRM.render();
    },
  });
})();
