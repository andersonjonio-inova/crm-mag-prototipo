/*
 * Trilha do MAG: o MAG PAS como frente própria e as turmas complementares
 * (Turma Fênix, Turma de Aceleração e Reforço) como uma caixa no card de quem
 * já é lead do Colégio MAG ou do Prep. Colégios Militares (que usa o Método Turbo).
 * Turmas, públicos e horários seguem o site MAG 2027 (seção Trilha e páginas de
 * cada turma, consultadas em 08/12/2026). Valores são de exemplo.
 * As telas chamam CRM.trilha; as ações entram em CRM.extras.
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const { D, DIA, esc, norm, frente, unidade, perfil, contato, primeiroNome, hash } = CRM;
  const HORA = D.HORA;
  const $ = (s, r) => (r || document).querySelector(s);
  const ic = (nome, tam) => (CRM.icone ? CRM.icone(nome, tam) : '');
  const podeEditar = (p) => p.papel !== 'viewer';
  const juntar = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}` : xs.join(''));
  const brl = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
  const trecho = (s, max) => (s.length > max ? s.slice(0, max - 1).trim() + '…' : s);
  function diaHora(ms) {
    const d = new Date(ms);
    const m = d.getMinutes();
    return `${CRM.dataCurta(ms)}, ${d.getHours()}h${m ? String(m).padStart(2, '0') : ''}`;
  }

  /* =================== Série e trilha =================== */

  // "5º ano" -> { nivel: 'ef', ano: 5 }; "2ª série EM" -> { nivel: 'em', ano: 2 }.
  function etapaEscolar(serie) {
    const s = norm(serie || '');
    if (/infantil/.test(s)) return { nivel: 'ei', ano: 0 };
    if (/medio conclu/.test(s)) return { nivel: 'egresso', ano: 0 };
    let m = s.match(/(\d)\s*[ªa]?\s*serie/);
    if (m) return { nivel: 'em', ano: +m[1] };
    m = s.match(/(\d)\s*[ºo°]?\s*ano/);
    if (m) return { nivel: 'ef', ano: +m[1] };
    return null;
  }

  // O que a trilha do site indica para cada série, e o que vem no ano seguinte.
  function trilhaDa(e) {
    if (!e) return null;
    if (e.nivel === 'ei') return { agora: 'o Colégio MAG, a base da trilha', depois: 'no 1º ano, professores específicos no Colégio MAG' };
    if (e.nivel === 'em') return { agora: `o MAG PAS ${e.ano}, para a ${e.ano}ª etapa do PAS/UnB`, depois: e.ano < 3 ? `na ${e.ano + 1}ª série, o MAG PAS ${e.ano + 1}` : 'o PAS 3, o vestibular e o ENEM' };
    if (e.nivel !== 'ef') return null;
    const a = e.ano;
    const agora = a <= 2 ? 'o Colégio MAG, a base da trilha'
      : a <= 4 ? `o ${a}º Turbo`
        : a === 5 ? 'o 5º Turbo ou a Turma Fênix, rumo ao 6º ano do colégio militar'
          : a <= 8 ? 'a Turma de Aceleração'
            : 'o 9º Turbo, rumo à 1ª série do colégio militar';
    const depois = a <= 1 ? `no ${a + 1}º ano, o Colégio MAG`
      : a <= 3 ? `no ${a + 1}º ano, o ${a + 1}º Turbo`
        : a === 4 ? 'no 5º ano, o 5º Turbo ou a Turma Fênix'
          : a === 5 ? 'o ingresso no 6º ano do colégio militar e, depois, a Turma de Aceleração'
            : a <= 7 ? `no ${a + 1}º ano, a Turma de Aceleração`
              : a === 8 ? 'no 9º ano, o 9º Turbo'
                : 'o ingresso na 1ª série do Ensino Médio e, depois, o MAG PAS 1';
    return { agora, depois };
  }
  const turmaPAS = (serie) => { const e = etapaEscolar(serie); return e && e.nivel === 'em' ? `PAS ${e.ano}` : null; };

  /* =================== Turmas complementares =================== */

  const TURMAS = [
    {
      id: 'fenix', nome: 'Turma Fênix', curto: 'Fênix', artigo: 'a', publico: '5º ano', paraQuem: 'no 5º ano',
      cabe: (e) => !!e && e.nivel === 'ef' && e.ano === 5,
      resumo: 'Preparação intensiva em Matemática, Língua Portuguesa e Produção Textual para o 6º ano dos colégios militares e bolsas em colégios particulares.',
      quando: 'Terça, quarta e quinta, das 8h às 11h30 ou das 14h às 17h30',
      unidades: ['an'], mensalidade: 620,
    },
    {
      id: 'aceleracao', nome: 'Turma de Aceleração', curto: 'Aceleração', artigo: 'a', publico: '6º ao 8º ano', paraQuem: 'do 6º ao 8º ano',
      cabe: (e) => !!e && e.nivel === 'ef' && e.ano >= 6 && e.ano <= 8,
      resumo: 'Português e Matemática em turmas reduzidas, com acompanhamento de cada aluno no seu ritmo.',
      quando: 'Segunda e sexta ou quarta e sexta, das 14h às 17h30',
      unidades: ['an'], mensalidade: 420,
    },
    {
      id: 'reforco', nome: 'Reforço e aulas particulares', curto: 'Reforço', artigo: 'o', publico: 'Fundamental e Médio', paraQuem: 'do Fundamental ao Médio',
      cabe: (e) => !!e && (e.nivel === 'ef' || e.nivel === 'em'),
      resumo: 'Aulas particulares e acompanhamento escolar na disciplina em que o aluno precisa de apoio.',
      quando: 'Pacotes a partir de 2 horas/aula, com horário combinado',
      unidades: ['an', 'ac'], mensalidade: 360, disciplinas: true,
    },
  ];
  const turma = (id) => TURMAS.find((t) => t.id === id);
  // Nome curto para frases: "o Reforço em Matemática", "a Turma Fênix".
  const nomeFrase = (t) => `${t.artigo} ${t.id === 'reforco' ? t.curto : t.nome}`;
  const DISCIPLINAS = ['Português', 'Matemática', 'Inglês', 'Biologia', 'Química', 'Física'];
  const FRENTES_CAIXA = ['colegio', 'prepcm'];
  const temCaixa = (fid) => FRENTES_CAIXA.includes(fid);
  const STATUS = [['interesse', 'Interesse'], ['proposta', 'Proposta enviada'], ['matriculado', 'Matriculado'], ['desistiu', 'Não quis']];
  const rotuloStatus = (s) => (STATUS.find(([k]) => k === s) || [s, s])[1];
  const emAberto = (x) => x.status === 'interesse' || x.status === 'proposta';

  const etapaDo = (n) => etapaEscolar(contato(n.contatoId).serie);
  // No Prep. Colégios Militares, a Fênix é a outra opção ao 5º Turbo, não uma soma: a IA não a sugere,
  // e o botão avisa. A família que escolher a Fênix fica com ela na caixa.
  const ehAlternativa = (n, t) => t.id === 'fenix' && n.frente === 'prepcm';
  const cabemNa = (n) => TURMAS.filter((t) => t.cabe(etapaDo(n)));

  function disciplinasExemplo(n, e) {
    const q = hash(n.id + ':disc');
    if (e && e.nivel === 'em') return [q < 0.4 ? 'Matemática' : q < 0.6 ? 'Física' : q < 0.8 ? 'Química' : 'Biologia'];
    return [q < 0.55 ? 'Matemática' : q < 0.85 ? 'Português' : 'Inglês'];
  }

  // Os cards de exemplo já têm parte das turmas, de forma estável. Os casos escritos à mão trazem as suas.
  function turmasDe(n) {
    if (n.turmas) return n.turmas;
    if (!temCaixa(n.frente) || n.destaque) return [];
    const e = etapaDo(n);
    const out = [];
    for (const t of TURMAS) {
      // Os exemplos só trazem turmas que a unidade do card oferece (Fênix e Aceleração ficam na Asa Norte).
      if (!t.cabe(e) || !t.unidades.includes(n.unidade)) continue;
      const limite = { fenix: 0.16, aceleracao: 0.24, reforco: 0.09 }[t.id];
      if (hash(t.id + n.id + ':turma') >= limite) continue;
      const q = hash('st' + n.id + t.id);
      const status = n.status === 'ganho' ? (q < 0.5 ? 'matriculado' : q < 0.65 ? 'proposta' : q < 0.8 ? 'interesse' : 'desistiu')
        : n.status === 'perdido' ? (q < 0.12 ? 'matriculado' : 'desistiu')
          : (q < 0.55 ? 'interesse' : q < 0.88 ? 'proposta' : 'desistiu');
      const ia = hash('ia' + n.id + t.id) < 0.4;
      const fim = n.ganhoEm || n.perdidoEm || Date.now();
      const em = Math.min(fim, n.criadoEm + (3 + q * 60) * HORA);
      out.push({ id: t.id, status, por: n.dono || 'Equipe', ia, em, disciplinas: t.disciplinas ? disciplinasExemplo(n, e) : undefined });
    }
    return out;
  }
  // Na primeira mudança, a lista de exemplo vira dado do card.
  const materializar = (n) => { n.turmas = turmasDe(n).map((x) => Object.assign({}, x)); return n.turmas; };

  /* =================== A IA lê a conversa e sugere =================== */

  const RX_DISCIPLINA = [['Matemática', /matematic|contas|fracoes|tabuada/], ['Português', /portugues|redacao|leitura|interpretac/], ['Inglês', /ingles/], ['Biologia', /biolog/], ['Química', /quimic/], ['Física', /fisic/]];
  const SINAIS = {
    fenix: /\bcmb\b|\bcmt\b|dom pedro|colegio militar|6 ?º? ano do/,
    aceleracao: /dificuldade|nota(s)? baixa|recupera|reforc|mais preparac|acompanhamento|nao (vai|esta indo) bem|ficou de prova/,
    reforco: /aula(s)? particular|reforc|dificuldade em|recupera|nota(s)? baixa/,
  };
  function disciplinasNa(t) {
    return RX_DISCIPLINA.filter(([, rx]) => rx.test(t)).map(([d]) => d);
  }
  // Uma sugestão por vez: a turma que cabe na série, que ainda não está no card e que a família sinalizou.
  function sugestaoIA(n) {
    if (!temCaixa(n.frente) || n.status === 'perdido') return null;
    const msgs = CRM.S.mensagens[n.id];
    if (!msgs) return null;
    const ja = new Set(turmasDe(n).map((x) => x.id).concat(n.turmasDispensadas || []));
    const daFamilia = msgs.filter((m) => m.de === 'familia').reverse();
    for (const t of cabemNa(n)) {
      if (ja.has(t.id) || ehAlternativa(n, t)) continue;
      // A IA só sugere o que existe na unidade do card. Fora dela, a equipe ainda pode adicionar à mão.
      if (!t.unidades.includes(n.unidade)) continue;
      // A Fênix só é sugerida como soma ao Colégio: no preparatório ela é outra opção ao 5º Turbo, e quem decide é a equipe.
      if (t.id === 'fenix' && n.frente !== 'colegio') continue;
      for (const m of daFamilia) {
        const tx = norm(m.texto);
        const achou = tx.match(SINAIS[t.id]);
        if (!achou) continue;
        return { turma: t, m, pos: achou.index, disciplinas: t.disciplinas ? disciplinasNa(tx) : null };
      }
    }
    return null;
  }

  // Produto citado pela família, para a regra da bolsa e para a ficha.
  function produtoCitado(t, n) {
    if (/fenix/.test(t)) return { id: 'fenix', ao: 'à Turma Fênix', do: 'da Turma Fênix' };
    if (/aceleracao/.test(t)) return { id: 'aceleracao', ao: 'à Turma de Aceleração', do: 'da Turma de Aceleração' };
    if (/reforco|aula(s)? particular/.test(t)) return { id: 'reforco', ao: 'ao Reforço e às aulas particulares', do: 'do Reforço' };
    if (/curso selecao/.test(t) || (n && n.frente === 'carreiras')) return { id: 'selecao', ao: 'ao Curso Seleção', do: 'do Curso Seleção' };
    if (/\bpas\b/.test(t) || (n && n.frente === 'pas')) return { id: 'pas', ao: 'ao MAG PAS', do: 'do MAG PAS' };
    return null;
  }

  // Trecho da mensagem em volta do que a IA leu (o texto normalizado tem o mesmo tamanho do original).
  function trechoEmVolta(texto, pos, max) {
    if (texto.length <= max) return texto;
    let ini = Math.max(0, pos - Math.floor(max / 3));
    ini = Math.min(ini, texto.length - max);
    if (ini > 0) { const esp = texto.indexOf(' ', ini); if (esp > 0 && esp < pos) ini = esp + 1; }
    const fim = Math.min(texto.length, ini + max);
    return (ini > 0 ? '…' : '') + texto.slice(ini, fim).trim() + (fim < texto.length ? '…' : '');
  }

  /* =================== Caixa no card =================== */

  function ondeTexto(t) {
    return juntar(t.unidades.map((u) => unidade(u).nome));
  }
  function itemHTML(n, x, pode) {
    const t = turma(x.id);
    const fora = !t.unidades.includes(n.unidade);
    const disc = x.disciplinas && x.disciplinas.length ? ` em ${juntar(x.disciplinas)}` : '';
    return `<li class="turma turma-${x.status}">
      <div class="turma-cab">
        <p class="turma-nome"><strong>${esc(t.nome)}</strong>${esc(disc)}</p>
        ${pode ? `<label class="turma-status"><span class="visualmente-oculto">Situação da ${esc(t.nome)}</span>
          <select data-change="turma-status" data-id="${n.id}" data-turma="${t.id}">${STATUS.map(([k, v]) => `<option value="${k}" ${k === x.status ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`
          : `<span class="selo selo-turma-${x.status}">${esc(rotuloStatus(x.status))}</span>`}
      </div>
      <p class="turma-info">${esc(t.publico)} · ${esc(t.quando)} · ${esc(ondeTexto(t))}</p>
      ${fora ? `<p class="turma-alerta">${ic('alerta', 14)}Hoje só no ${esc(ondeTexto(t))}. Confirme se a família pode ir até lá.</p>` : ''}
      <p class="turma-meta">${x.ia ? '<span class="marca-ia"><span aria-hidden="true">✦</span> Sugerida pela IA</span>, adicionada' : 'Adicionada'} por ${esc(x.por)}, ${esc(CRM.quando(x.em))}</p>
      ${pode && n.status !== 'perdido' ? `<div class="acoes-linha">
        ${emAberto(x) ? `<button type="button" class="btn" data-acao="turma-ficha" data-id="${n.id}" data-turma="${t.id}">${ic('conversas', 15)}Enviar a ficha pela conversa</button>` : ''}
        <button type="button" class="btn-texto" data-acao="turma-remover" data-id="${n.id}" data-turma="${t.id}">Remover</button>
      </div>` : ''}
    </li>`;
  }
  // "Fênix e Aceleração só no MAG Asa Norte."
  function notaUnidades() {
    const porUnidade = {};
    TURMAS.filter((t) => t.unidades.length === 1).forEach((t) => { (porUnidade[t.unidades[0]] = porUnidade[t.unidades[0]] || []).push(t.curto); });
    return Object.entries(porUnidade).map(([u, nomes]) => ` ${juntar(nomes)} só no ${unidade(u).nome}.`).join('');
  }
  function caixaHTML(n) {
    if (!temCaixa(n.frente)) return '';
    const p = perfil();
    const pode = podeEditar(p);
    const c = contato(n.contatoId);
    const e = etapaDo(n);
    const lista = turmasDe(n);
    const tr = trilhaDa(e);
    const ja = new Set(lista.map((x) => x.id));
    const podeAdicionar = cabemNa(n).filter((t) => !ja.has(t.id));
    const sug = pode ? sugestaoIA(n) : null;
    const ativas = lista.filter((x) => x.status !== 'desistiu').length;
    return `<section class="caixa-turmas" aria-labelledby="g-turmas">
      <h3 id="g-turmas">${ic('trilha', 18)} Turmas complementares ${ativas ? `<span class="coluna-qtd">${ativas}</span>` : ''}</h3>
      ${tr ? `<p class="trilha-linha">Na trilha do MAG, ${esc(c.serie)}: ${esc(tr.agora)}. Depois, ${esc(tr.depois)}.</p>` : '<p class="trilha-linha">Informe a série do aluno para ver as turmas que cabem.</p>'}
      ${sug ? `<div class="turma-sugestao">
        <p><span class="marca-ia"><span aria-hidden="true">✦</span> A IA sugere</span> <strong>${esc(sug.turma.nome)}${sug.disciplinas && sug.disciplinas.length ? ' em ' + esc(juntar(sug.disciplinas)) : ''}</strong>.
          Lido na mensagem de ${esc(diaHora(sug.m.em))}: “${esc(trechoEmVolta(sug.m.texto, sug.pos, 110))}”</p>
        <div class="acoes-linha">
          <button type="button" class="btn-primario" data-acao="turma-adicionar" data-id="${n.id}" data-turma="${sug.turma.id}" data-ia="1" ${sug.disciplinas && sug.disciplinas.length ? `data-disciplinas="${esc(sug.disciplinas.join('|'))}"` : ''}>${ic('mais', 15)}Adicionar ao card</button>
          <button type="button" class="btn-texto" data-acao="turma-dispensar" data-id="${n.id}" data-turma="${sug.turma.id}">Dispensar</button>
        </div>
      </div>` : ''}
      ${lista.length ? `<ul class="turmas-lista">${lista.map((x) => itemHTML(n, x, pode)).join('')}</ul>` : (sug ? '' : '<p class="nota">Nenhuma turma complementar neste card.</p>')}
      ${pode && n.status !== 'perdido' && podeAdicionar.length ? `<div class="turmas-adicionar" role="group" aria-label="Adicionar turma complementar">
        <span>Adicionar:</span>
        ${podeAdicionar.map((t) => `<button type="button" class="btn btn-turma" data-acao="turma-adicionar" data-id="${n.id}" data-turma="${t.id}">${ic('mais', 14)}${esc(t.curto)}${ehAlternativa(n, t) ? ' <span class="btn-turma-nota">(outra opção no 5º ano)</span>' : ''}${t.unidades.includes(n.unidade) ? '' : ` <span class="btn-turma-nota">(só no ${esc(ondeTexto(t))})</span>`}</button>`).join('')}
      </div>` : ''}
      <p class="nota">Para quem: ${esc(TURMAS.map((t) => `${t.curto} ${t.paraQuem}`).join('; '))}.${esc(notaUnidades())} A Prova de Bolsas 2027 não vale para estas turmas. Horários publicados no site do MAG; vagas e valores com a coordenação.</p>
    </section>`;
  }

  // Selos no card do funil: as turmas em andamento e as já matriculadas.
  function cardHTML(n) {
    const ativas = turmasDe(n).filter((x) => x.status !== 'desistiu');
    if (!ativas.length) return '';
    return `<p class="cartao-turmas">${ativas.map((x) => `<span class="chip-turma chip-turma-${x.status}" title="${esc(turma(x.id).nome)}: ${esc(rotuloStatus(x.status))}">${x.status === 'matriculado' ? ic('ok', 12) : ic('mais', 12)}${esc(turma(x.id).curto)}<span class="visualmente-oculto">, ${esc(rotuloStatus(x.status))}</span></span>`).join('')}</p>`;
  }
  // Filtro do funil: turma em aberto ou sugestão da IA esperando a equipe.
  const temTurmaEmAberto = (n) => turmasDe(n).some(emAberto) || !!sugestaoIA(n);
  // Linha para o resumo da IA.
  function resumoTurmas(n) {
    const xs = turmasDe(n).filter((x) => x.status !== 'desistiu');
    return xs.length ? `turmas complementares: ${juntar(xs.map((x) => `${turma(x.id).curto} (${rotuloStatus(x.status).toLowerCase()})`))}` : '';
  }

  /* =================== Mudanças =================== */

  function adicionar(n, id, info) {
    const t = turma(id);
    const lista = materializar(n);
    if (lista.some((x) => x.id === id)) return;
    const ia = !!(info && info.ia);
    const disciplinas = t.disciplinas ? ((info && info.disciplinas) || []) : undefined;
    lista.push({ id, status: 'interesse', por: perfil().nome, ia, em: Date.now(), disciplinas });
    n.turmasDispensadas = (n.turmasDispensadas || []).filter((x) => x !== id);
    const disc = disciplinas && disciplinas.length ? ` em ${juntar(disciplinas)}` : '';
    CRM.evento(n, `Adicionou ${nomeFrase(t)}${disc} às turmas complementares${ia ? ', por sugestão da IA' : ''}.`);
  }
  function mudarStatus(n, id, status) {
    const x = materializar(n).find((y) => y.id === id);
    if (!x || x.status === status) return;
    x.status = status;
    x.atualizadoEm = Date.now();
    const t = turma(id);
    CRM.evento(n, `${t.nome}: ${rotuloStatus(status).toLowerCase()}.`);
    if (status === 'matriculado') CRM.auditar(`Matrícula na ${t.nome}`, `Negócio ${n.id}`, n.unidade);
  }
  function remover(n, id) {
    n.turmas = materializar(n).filter((x) => x.id !== id);
    CRM.evento(n, `Tirou ${nomeFrase(turma(id))} das turmas complementares.`);
  }

  function fichaTexto(n, x) {
    const c = contato(n.contatoId);
    const nome = primeiroNome(c.responsavel);
    const t = turma(x.id);
    const onde = ondeTexto(t);
    if (t.id === 'fenix') return `Oi, ${nome}! Segue a ficha da Turma Fênix, para o 5º ano: preparação intensiva em Matemática, Língua Portuguesa e Produção Textual para o 6º ano dos colégios militares, com simulados todo mês. Aulas às terças, quartas e quintas, das 8h às 11h30 ou das 14h às 17h30, no ${onde}. Posso ver a vaga com a coordenação?`;
    if (t.id === 'aceleracao') return `Oi, ${nome}! Segue a ficha da Turma de Aceleração, do 6º ao 8º ano: Português e Matemática em turmas reduzidas, com os professores acompanhando cada aluno de perto. Aulas às segundas e sextas ou às quartas e sextas, das 14h às 17h30, no ${onde}. Posso ver a vaga com a coordenação?`;
    const disc = x.disciplinas && x.disciplinas.length ? juntar(x.disciplinas) : 'a disciplina que precisar';
    return `Oi, ${nome}! Sobre o reforço: temos aulas particulares de ${disc}, em pacotes a partir de 2 horas/aula, com horário combinado com a família. Posso ver os horários com a coordenação?`;
  }
  function enviarFicha(n, id) {
    const x = turmasDe(n).find((y) => y.id === id);
    if (!x) return;
    const texto = fichaTexto(n, x);
    CRM.ir({ tela: 'conversas', conversa: n.id });
    if (CRM.comp && CRM.comp.modo === 'interna') { const b = $('[data-acao="modo-compositor"][data-modo="responder"]'); if (b) b.click(); }
    const t = $('#texto-msg');
    if (t) { t.value = texto; t.focus(); }
    CRM.avisar('Ficha pronta no campo de mensagem. Revise e envie.');
  }

  function abrirReforco(n, info) {
    const marcadas = (info && info.disciplinas) || disciplinasNa(norm((CRM.S.mensagens[n.id] || []).filter((m) => m.de === 'familia').map((m) => m.texto).join(' ')));
    CRM.dialogo({
      titulo: 'Reforço e aulas particulares',
      aviso: 'Escolha as disciplinas. Pacotes a partir de 2 horas/aula; a coordenação combina os horários com a família.',
      corpo: `<fieldset class="campo"><legend>Disciplinas</legend>
        ${DISCIPLINAS.map((d) => `<label class="opcao"><input type="checkbox" name="disciplinas" value="${d}" ${marcadas.includes(d) ? 'checked' : ''}> ${d}</label>`).join('')}
      </fieldset>`,
      confirmar: 'Adicionar ao card',
      aoConfirmar: (fd) => {
        const ds = fd.getAll('disciplinas');
        if (!ds.length) return 'Escolha pelo menos uma disciplina.';
        adicionar(n, 'reforco', { ia: info && info.ia, disciplinas: ds });
        depois(n, 'reforco', `Reforço em ${juntar(ds)} adicionado ao card.`);
        return null;
      },
    });
  }
  function depois(n, id, aviso, foco) {
    CRM.salvar();
    CRM.render();
    CRM.ui.atualizarGaveta(n);
    CRM.avisar(aviso);
    const alvo = (foco && $(foco)) || $(`#gaveta [data-change="turma-status"][data-turma="${id}"]`) || $('#gaveta #g-turmas');
    if (alvo) alvo.focus();
  }

  /* =================== Painel =================== */

  function estatisticas(lista) {
    return TURMAS.map((t) => {
      let interesse = 0;
      let matriculas = 0;
      let ia = 0;
      for (const n of lista) {
        const x = turmasDe(n).find((y) => y.id === t.id);
        if (!x) continue;
        interesse++;
        if (x.status === 'matriculado') matriculas++;
        if (x.ia) ia++;
      }
      return { t, interesse, matriculas, ia, receita: matriculas * t.mensalidade };
    });
  }

  CRM.trilha = {
    TURMAS, FRENTES_CAIXA, temCaixa, etapaEscolar, trilhaDa, turmaPAS, turmasDe, sugestaoIA, produtoCitado,
    caixaHTML, cardHTML, temTurmaEmAberto, resumoTurmas, estatisticas, turma,
  };

  /* =================== Ações =================== */

  CRM.extras = CRM.extras || { acoes: {}, mudancas: {}, entradas: {}, formularios: {} };
  Object.assign(CRM.extras.acoes, {
    'turma-adicionar': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      if (!n || !podeEditar(perfil())) return;
      const id = el.dataset.turma;
      const ia = el.dataset.ia === '1';
      const disciplinas = el.dataset.disciplinas ? el.dataset.disciplinas.split('|') : null;
      if (id === 'reforco' && !(ia && disciplinas)) return abrirReforco(n, { ia, disciplinas });
      adicionar(n, id, { ia, disciplinas });
      const t = turma(id);
      depois(n, id, `${t.nome} adicionada ao card, como interesse.`);
    },
    'turma-remover': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      if (!n) return;
      remover(n, el.dataset.turma);
      depois(n, el.dataset.turma, `${turma(el.dataset.turma).nome} saiu do card.`, '#gaveta #g-turmas');
    },
    'turma-dispensar': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      if (!n) return;
      n.turmasDispensadas = (n.turmasDispensadas || []).concat(el.dataset.turma);
      CRM.evento(n, `Dispensou a sugestão da IA: ${turma(el.dataset.turma).nome}.`);
      depois(n, el.dataset.turma, 'Sugestão dispensada. A IA não volta a sugerir esta turma para este card.', '#gaveta #g-turmas');
    },
    'turma-ficha': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      if (n) enviarFicha(n, el.dataset.turma);
    },
  });
  Object.assign(CRM.extras.mudancas, {
    'turma-status': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      if (!n) return;
      mudarStatus(n, el.dataset.turma, el.value);
      depois(n, el.dataset.turma, `${turma(el.dataset.turma).nome}: ${rotuloStatus(el.value).toLowerCase()}.`);
    },
  });
})();
