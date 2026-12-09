/*
 * Interface: estrutura, funil, painel do negócio, diálogos, conversas, contatos e eventos.
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const { D, DIA, HORA, esc, fmt, frente, unidade, perfil, contato, unidadeAtiva, iniciais, primeiroNome } = CRM;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduzMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Ícones ---------- */
  const ICONES = {
    funil: '<rect x="3.5" y="4" width="4.5" height="16" rx="1"/><rect x="10" y="4" width="4.5" height="10" rx="1"/><rect x="16.5" y="4" width="4.5" height="13" rx="1"/>',
    conversas: '<path d="M4 5h16v11H9.5L4 20z"/>',
    contatos: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c1.6.7 2.6 2.3 3 4.7"/>',
    campanhas: '<path d="M4 10v4h3l7 4V6l-7 4z"/><path d="M17.5 9.5a3.5 3.5 0 0 1 0 5"/>',
    painel: '<path d="M4 4v16h16"/><path d="M8.5 16v-5M12.5 16V8M16.5 16v-3"/>',
    config: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    roteiro: '<path d="M6 4h12v16H6z"/><path d="M9 9h6M9 13h6M9 17h3"/>',
    ia: '<path d="M12 3.5l1.7 5 5 1.7-5 1.7-1.7 5-1.7-5-5-1.7 5-1.7z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    frio: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
    fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    falha: '<path d="M6 6l12 12M18 6L6 18"/>',
    voltar: '<path d="M15 5l-7 7 7 7"/>',
    alerta: '<path d="M12 3.5L21.5 20h-19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
    pessoa: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-3.8 3.8-5.8 7-5.8s6 2 7 5.8"/>',
    guia: '<circle cx="12" cy="12" r="8.5"/><path d="M14.9 9.1l-1.8 4-4 1.8 1.8-4z"/>',
    meudia: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9.5l1.6 1.6L12.5 8M8 15.5h8"/>',
    agenda: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
    sino: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    celular: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>',
    cadeado: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    seta: '<path d="M4 12h15M13.5 6.5L19 12l-5.5 5.5"/>',
    pino: '<path d="M9 3.5h6l-1 5 3 3v1.5H7v-1.5l3-3z"/><path d="M12 13v7.5"/>',
    documento: '<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5V8h4M9 12h6M9 15.5h6"/>',
    clipe: '<path d="M16.5 7.5l-7 7a2 2 0 0 0 2.8 2.8l7.4-7.4a4 4 0 0 0-5.7-5.7L6.6 11.6a6 6 0 0 0 8.5 8.5l5.4-5.4"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    relogio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    trilha: '<circle cx="5" cy="18" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><path d="M6.6 16.6l3.8-3.2M13.6 10.6l3.8-3.2"/>',
    mais: '<path d="M12 5v14M5 12h14"/>',
    aprovacoes: '<path d="M12 3.5l7 2.6v5.4c0 4.3-2.8 7.6-7 9-4.2-1.4-7-4.7-7-9V6.1z"/><path d="M8.8 12.2l2.3 2.3 4.2-4.4"/>',
    sair: '<path d="M14 4.5h4.5v15H14"/><path d="M4.5 12H14M10 7.5L14.5 12 10 16.5"/>',
  };
  CRM.icone = (nome, tam) => `<svg class="icone" viewBox="0 0 24 24" width="${tam || 20}" height="${tam || 20}" aria-hidden="true" focusable="false">${ICONES[nome] || ''}</svg>`;
  const icone = CRM.icone;

  /* ---------- Navegação e permissões ---------- */
  function menu(p) {
    const base = [['funil', 'Funil'], ['conversas', 'Conversas'], ['agenda', 'Agenda'], ['contatos', 'Contatos']];
    if (p.papel === 'manager') return [['meudia', 'Meu dia'], ...base, ['aprovacoes', 'Aprovações'], ['campanhas', 'Campanhas'], ['painel', 'Painel da unidade'], ['ia', 'IA da unidade'], ['config', 'Configurações']];
    if (p.papel === 'admin') return [['painel', 'Painel do grupo'], ...base, ['aprovacoes', 'Aprovações'], ['campanhas', 'Campanhas'], ['ia', 'IA'], ['config', 'Configurações']];
    return [['meudia', 'Meu dia'], ...base, ['aprovacoes', 'Aprovações']];
  }
  const podeEditar = (p) => p.papel !== 'viewer';
  const ehGestao = (p) => p.papel === 'manager' || p.papel === 'admin';

  CRM.ir = function (dest) {
    const ui = CRM.S.ui;
    if (dest.perfil) {
      ui.entrou = true;
      CRM.entrada.marcarSessao(true);
      ui.perfilId = dest.perfil;
      const p = perfil();
      if (!p.unidades.includes(ui.unidade)) ui.unidade = p.unidades[0];
    }
    if (dest.unidade && perfil().unidades.includes(dest.unidade)) ui.unidade = dest.unidade;
    if (dest.tela) ui.tela = dest.tela;
    if (dest.frente) ui.frente = dest.frente;
    if (dest.conversa) ui.conversa = dest.conversa;
    if (dest.buscaContatos != null) ui.buscaContatos = dest.buscaContatos;
    ui.campanhaEditando = dest.tela === 'campanhas' ? ui.campanhaEditando : null;
    transitorio.sugestao = null;
    fecharModais();
    CRM.salvar();
    CRM.render();
    const principal = $('#principal');
    if (principal) principal.focus({ preventScroll: true });
  };

  function fecharModais() {
    ['#gaveta', '#dialogo'].forEach((s) => { const d = $(s); if (d && d.open) d.close(); });
  }

  /* ---------- Estado transitório (não salvo) ---------- */
  const transitorio = { sugestao: null, gerando: false, digitando: false, roteiroResultados: null, conversaMovel: false };

  /* ---------- Avisos ---------- */
  function avisar(texto, opcoes) {
    const box = $('#avisos');
    const el = document.createElement('div');
    el.className = 'aviso';
    const t = document.createElement('span');
    t.textContent = texto;
    el.appendChild(t);
    if (opcoes && opcoes.desfazer) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-texto btn-texto-claro';
      b.textContent = 'Desfazer';
      b.addEventListener('click', () => {
        const r = CRM.desfazer();
        el.remove();
        if (r) { CRM.render(); avisar(`Desfeito: ${r}.`); }
      });
      el.appendChild(b);
    }
    box.appendChild(el);
    setTimeout(() => el.remove(), opcoes && opcoes.desfazer ? 8000 : 5000);
  }
  CRM.avisar = avisar;

  /* ---------- Estrutura ---------- */
  function renderTrilho() {
    const p = perfil();
    const u = unidadeAtiva();
    const tela = CRM.S.ui.tela;
    const esperando = CRM.negociosDaUnidade(p, u).filter((n) => n.status === 'aberto' && CRM.S.mensagens[n.id] && CRM.aguardandoEquipe(n));
    const aguardando = esperando.length;
    // O contador das conversas fica vermelho quando alguma família passou do prazo de resposta.
    const vencidas = esperando.filter((n) => CRM.atendimento.estourado(CRM.atendimento.prazo(n))).length;
    const pedidos = CRM.aprov.pendentesDaUnidade(p, u);
    const contador = (id) => {
      if (id === 'conversas' && aguardando) return `<span class="contador ${vencidas ? 'contador-vencido' : ''}" aria-label="${aguardando} aguardando resposta${vencidas ? `, ${vencidas} com o prazo vencido` : ''}">${aguardando}</span>`;
      if (id === 'aprovacoes' && pedidos) return `<span class="contador" aria-label="${pedidos} ${pedidos === 1 ? 'pedido esperando' : 'pedidos esperando'} decisão">${pedidos}</span>`;
      return '';
    };
    $('#trilho').innerHTML = `
      <div class="marca">${CRM.logoMAG(30)}<span class="marca-mag"><span class="marca-cr">CR</span>MAG</span><span class="marca-sub">MAG Educacional</span></div>
      <div class="unidade-atual">
        ${p.unidades.length > 1
          ? `<label for="sel-unidade">Unidade</label><select id="sel-unidade" data-change="unidade">${p.unidades.map((x) => `<option value="${x}" ${x === u ? 'selected' : ''}>${esc(unidade(x).nome)}</option>`).join('')}</select>`
          : `<span class="unidade-rotulo">Unidade</span><span class="unidade-nome">${esc(unidade(u).nome)}</span>`}
      </div>
      <nav class="menu" aria-label="Principal">
        <ul>${menu(p).map(([id, nome]) => `<li><button type="button" class="menu-item" data-acao="ir" data-tela="${id}" ${tela === id ? 'aria-current="page"' : ''}>
          ${icone(id === 'painel' ? 'painel' : id)}<span>${esc(nome)}</span>${contador(id)}</button></li>`).join('')}</ul>
      </nav>
      <div class="quem">
        <span class="avatar avatar-claro" aria-hidden="true">${esc(iniciais(p.nome))}</span>
        <span><span class="quem-nome">${esc(p.nome)}</span><span class="quem-papel">${esc(D.PAPEIS[p.papel].nome)}${p.unidades.length > 1 ? ', grupo' : ''}</span></span>
      </div>`;
  }

  const TITULOS = {
    meudia: () => ['Meu dia', perfil().papel === 'manager' ? `Equipe do ${unidade(unidadeAtiva()).nome}` : `${perfil().nome}, ${unidade(unidadeAtiva()).nome}`],
    agenda: () => ['Agenda', `Prova de Bolsas e outros agendamentos do ${unidade(unidadeAtiva()).nome}`],
    ia: () => [perfil().papel === 'admin' ? 'IA' : 'IA da unidade', unidade(unidadeAtiva()).nome],
    funil: () => ['Funil', `${frente(CRM.S.ui.frente).nome}, ${unidade(unidadeAtiva()).nome}`],
    conversas: () => ['Conversas', `WhatsApp do ${unidade(unidadeAtiva()).nome}`],
    contatos: () => ['Contatos', unidade(unidadeAtiva()).nome],
    campanhas: () => ['Campanhas', unidade(unidadeAtiva()).nome],
    painel: () => (perfil().papel === 'admin' ? ['Painel do grupo', 'MAG Educacional, todas as unidades'] : ['Painel da unidade', unidade(unidadeAtiva()).nome]),
    config: () => ['Configurações', unidade(unidadeAtiva()).nome],
    aprovacoes: () => ['Aprovações', `Bolsa, desconto e vaga no ${unidade(unidadeAtiva()).nome}`],
  };

  function renderTopo() {
    const [titulo, sub] = TITULOS[CRM.S.ui.tela]();
    $('#topo').innerHTML = `
      <div class="topo-titulo"><h1>${esc(titulo)}</h1><p>${esc(sub)}</p></div>
      <div class="topo-acoes">
        <label class="ver-como">Ver como
          <select data-change="perfil">${D.PERFIS.map((p) => `<option value="${p.id}" ${p.id === CRM.S.ui.perfilId ? 'selected' : ''}>${esc(p.nome)}, ${esc(D.PAPEIS[p.papel].nome.toLowerCase())} (${p.unidades.length > 1 ? 'grupo' : esc(unidade(p.unidades[0]).curto)})</option>`).join('')}</select>
        </label>
        <button type="button" class="btn" data-acao="abrir-guia">${icone('guia')}<span>Guia</span></button>
        <button type="button" class="btn" data-acao="abrir-roteiro" aria-expanded="${!$('#roteiro').hidden}" aria-controls="roteiro">${icone('roteiro')}<span>Roteiro</span></button>
        <button type="button" class="btn" data-acao="sair" title="Sair e escolher outra pessoa">${icone('sair')}<span>Sair</span></button>
      </div>`;
  }

  // "Colégio MAG funciona só no MAG Águas Claras." Lembra à equipe o que só existe na outra unidade.
  function outrasFrentesHTML(u) {
    const fora = D.FRENTES.filter((f) => !f.unidades.includes(u));
    if (!fora.length) return '';
    return `<p class="nota">${fora.map((f) => `${esc(f.nome)} funciona só no ${esc(juntarUnidades(f.unidades))}`).join('; ')}. A família interessada vai para lá por “Transferir de unidade”, no card.</p>`;
  }
  const juntarUnidades = (ids) => ids.map((id) => unidade(id).nome).join(' e no ');

  CRM.render = function () {
    // Antes de tudo, a página de entrada: a pessoa escolhe com que perfil quer ver o CRMAG.
    const entrada = $('#entrada');
    if (!CRM.S.ui.entrou) {
      document.body.classList.add('na-entrada');
      entrada.hidden = false;
      entrada.innerHTML = CRM.entrada.html();
      document.title = 'Entrar: CRMAG (protótipo)';
      return;
    }
    if (!entrada.hidden) { document.body.classList.remove('na-entrada'); entrada.hidden = true; entrada.innerHTML = ''; }
    const p = perfil();
    const permitidas = menu(p).map((m) => m[0]);
    if (!permitidas.includes(CRM.S.ui.tela)) CRM.S.ui.tela = permitidas[0];
    // Cada unidade tem as suas frentes: ao trocar de unidade, a aba aberta precisa existir nela.
    if (!D.ofereceFrente(unidadeAtiva(), CRM.S.ui.frente)) CRM.S.ui.frente = D.frentesDaUnidade(unidadeAtiva())[0].id;
    renderTrilho();
    renderTopo();
    const tela = CRM.telas[CRM.S.ui.tela]();
    const principal = $('#principal');
    principal.className = 'principal tela-' + CRM.S.ui.tela;
    principal.innerHTML = tela.html;
    if (tela.depois) tela.depois();
    document.title = `${TITULOS[CRM.S.ui.tela]()[0]}: CRMAG (protótipo)`;
  };

  /* =================== Funil =================== */

  function rotuloChance(c) {
    return { alta: 'Chance alta', media: 'Chance média', baixa: 'Chance baixa' }[c];
  }
  function textoProximo(n) {
    if (!n.proximo) return '';
    const atrasado = n.proximo.em < Date.now();
    return `<p class="proximo"><span class="marcador" aria-hidden="true"></span><span class="proximo-texto"><span class="visualmente-oculto">Próximo passo: </span>${esc(n.proximo.texto)}</span>
      <span class="proximo-quando ${atrasado ? 'atrasado' : ''}">${atrasado ? 'atrasado, ' + esc(CRM.rel(n.proximo.em).replace('há ', '')) : esc(CRM.rel(n.proximo.em))}</span></p>`;
  }
  function cartao(n, arrastavel) {
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    const esfr = CRM.esfriando(n);
    const pz = CRM.atendimento.prazo(n);
    // A turma vem da série: PAS 1, 2 ou 3 no MAG PAS; 3º, 4º, 5º ou 9º Turbo no Prep. Colégios Militares.
    const turma = n.frente === 'pas' && CRM.trilha ? CRM.trilha.turmaPAS(c.serie) : n.frente === 'prepcm' ? D.turmaTurbo(c.serie) : null;
    const aluno = `${CRM.alunoSerie(c)}${turma ? ', ' + turma : ''}${n.objetivo && n.objetivo !== 'Ensino regular' ? ', objetivo ' + n.objetivo : ''}`;
    if (n.status === 'ganho') {
      return `<article class="cartao cartao-ganho" data-id="${n.id}" data-acao="abrir-negocio">
        <div class="cartao-topo"><button type="button" class="cartao-nome" data-acao="abrir-negocio" data-id="${n.id}">${esc(c.responsavel)}</button></div>
        <p class="cartao-aluno">${esc(aluno)}</p>
        <p class="cartao-ganho-info">Matrícula ${esc(CRM.rel(n.ganhoEm))}${n.motivoGanho ? `. ${esc(n.motivoGanho)}` : ''}</p>
        ${CRM.comp.seloDocumentosHTML(n) ? `<div class="selos">${CRM.comp.seloDocumentosHTML(n)}</div>` : ''}
        ${CRM.trilha && CRM.comp.mostra('turmas') ? CRM.trilha.cardHTML(n) : ''}
      </article>`;
    }
    // Cada pessoa escolhe os campos do card (CRM.comp.mostra); o modo compacto deixa só o essencial.
    const m = CRM.comp.mostra;
    const alertas = m('alertas') ? `${esfr ? `<span class="selo selo-frio">${icone('frio', 14)}Esfriando ${esc(CRM.rel(CRM.ultimaAtividade(n)))}</span>` : ''}
        ${n.aguardandoAprovacao ? '<span class="selo selo-aprovacao">Aguardando aprovação</span>' : ''}
        ${pz ? CRM.atendimento.seloPrazoHTML(pz) : ''}` : '';
    const selos = `${m('chance') ? `<span class="selo selo-chance-${n.chance}">${rotuloChance(n.chance)}</span>` : ''}${alertas}${CRM.comp.seloDocumentosHTML(n)}`;
    return `<article class="cartao ${esfr ? 'cartao-frio' : ''} ${pz ? 'cartao-sla-' + pz.nivel : ''} ${CRM.comp.compacto() ? 'cartao-compacto' : ''}" data-id="${n.id}" data-acao="abrir-negocio" ${arrastavel ? 'draggable="true"' : ''}>
      <div class="cartao-topo">
        <button type="button" class="cartao-nome" data-acao="abrir-negocio" data-id="${n.id}">${esc(c.responsavel)}</button>
        ${m('dono') ? `<span class="avatar" title="Atendido por ${esc(n.dono || 'ninguém ainda')}">${esc(n.dono ? iniciais(n.dono) : '?')}<span class="visualmente-oculto">Atendido por ${esc(n.dono || 'ninguém ainda')}</span></span>` : ''}
      </div>
      ${m('aluno') ? `<p class="cartao-aluno">${esc(aluno)}</p>` : ''}
      ${CRM.comp.fixadaCardHTML(n)}
      ${selos.trim() ? `<div class="selos">${selos}</div>` : ''}
      ${CRM.trilha && m('turmas') ? CRM.trilha.cardHTML(n) : ''}
      ${CRM.comp.extrasCardHTML(n)}
      ${m('proximo') ? textoProximo(n) : ''}
    </article>`;
  }

  CRM.telas.funil = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const ui = CRM.S.ui;
    const f = frente(ui.frente);
    const daUnidade = CRM.negociosDaUnidade(p, u);
    const termo = CRM.norm(ui.busca).trim();
    const filtra = (n) => {
      if (ui.soMeus && n.dono !== p.nome) return false;
      if (!termo) return true;
      const c = contato(n.contatoId);
      return CRM.norm(c.responsavel + ' ' + c.aluno).includes(termo);
    };
    const daFrente = daUnidade.filter((n) => n.frente === f.id && filtra(n));
    const abertosTodos = daFrente.filter((n) => n.status === 'aberto');
    // Filtros rápidos e visões salvas valem para os cards em aberto.
    const abertos = abertosTodos.filter(CRM.comp.filtrarFunil);
    const ganhos = daFrente.filter((n) => n.status === 'ganho' && n.ganhoEm > Date.now() - 14 * DIA).sort((a, b) => b.ganhoEm - a.ganhoEm);
    const arrastavel = podeEditar(p);
    const ordem = (a, b) => (CRM.aguardandoEquipe(b) - CRM.aguardandoEquipe(a)) || (a.proximo && b.proximo ? a.proximo.em - b.proximo.em : 0);
    const plural = (q) => `${q} ${(q === 1 ? f.lead : f.leadPlural).toLowerCase()}`;

    const colunas = f.etapas.map((e, i) => {
      const lista = e.ganho ? ganhos : abertos.filter((n) => n.etapa === i).sort(ordem);
      return `<section class="coluna ${e.ganho ? 'coluna-ganho' : ''}" aria-labelledby="col-${i}">
        <header class="coluna-cab"><h2 id="col-${i}">${esc(e.nome)}</h2><span class="coluna-qtd">${e.ganho ? `${lista.length} nos últimos 14 dias` : plural(lista.length)}</span></header>
        ${CRM.comp.somaColunaHTML(lista, e.ganho)}
        <div class="coluna-corpo" data-etapa="${i}" ${arrastavel ? 'data-soltar="1"' : ''}>
          ${lista.map((n) => cartao(n, arrastavel)).join('') || `<p class="coluna-vazia">${e.ganho ? 'Arraste para cá quando a família fechar a matrícula.' : 'Nenhum card nesta etapa.'}</p>`}
        </div>
      </section>`;
    }).join('');

    const html = `
      <div class="funil-barra">
        <nav class="abas-frentes" aria-label="Frentes">
          ${D.frentesDaUnidade(u).map((x) => {
            const q = daUnidade.filter((n) => n.frente === x.id && n.status === 'aberto').length;
            return `<button type="button" class="aba" data-acao="frente" data-frente="${x.id}" ${x.id === f.id ? 'aria-current="true"' : ''}>${esc(x.nome)} <span class="aba-qtd">${q}</span></button>`;
          }).join('')}
        </nav>
        <div class="funil-ferramentas">
          <label class="busca"><span class="visualmente-oculto">Buscar no funil</span><input type="search" placeholder="Buscar família ou aluno" value="${esc(ui.busca)}" data-input="busca-funil"></label>
          <label class="opcao"><input type="checkbox" data-change="so-meus" ${ui.soMeus ? 'checked' : ''}> Só os meus</label>
          ${podeEditar(p) ? '<button type="button" class="btn-primario" data-acao="novo-contato">Novo contato</button>' : ''}
        </div>
      </div>
      ${CRM.comp.barraVisoesHTML({ mostrando: abertos.length, total: abertosTodos.length })}
      <p class="dica-funil">Arraste os cards entre as etapas, ou abra o card e use “Mover para”. Nesta frente, o lead se chama ${esc(f.lead.toLowerCase())}. A soma de cada coluna usa mensalidades de referência, valores de exemplo que a MAG ainda vai confirmar.</p>
      <div class="legenda-linha"><span>Cores de alerta:</span>${CRM.atendimento.legendaHTML()}</div>
      <div class="quadro" id="quadro">
        <svg class="percurso" aria-hidden="true" focusable="false" height="36"></svg>
        <div class="quadro-colunas">${colunas}</div>
      </div>`;
    return { html, depois: () => { desenharPercurso(); ligarArrastar(); } };
  };

  // A linha de percurso: liga as etapas subindo da esquerda para a direita e termina no marcador amarelo da matrícula.
  function desenharPercurso() {
    const quadro = $('#quadro');
    if (!quadro) return;
    const alvo = $('.percurso', quadro);
    const cols = $$('.coluna', quadro);
    if (!cols.length) return;
    const largura = quadro.scrollWidth;
    alvo.setAttribute('width', largura);
    alvo.setAttribute('viewBox', `0 0 ${largura} 36`);
    const n = cols.length;
    const pts = cols.map((c, i) => [c.offsetLeft + 20, 28 - (n > 1 ? (i * 18) / (n - 1) : 0)]);
    let s = `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" class="percurso-linha"/>`;
    pts.forEach((p, i) => {
      s += i === n - 1
        ? `<circle cx="${p[0]}" cy="${p[1]}" r="7" class="percurso-fim"/>`
        : `<circle cx="${p[0]}" cy="${p[1]}" r="5" class="percurso-marco"/>`;
    });
    alvo.innerHTML = s;
  }

  function ligarArrastar() {
    const zonaPerda = $('#zona-perda');
    $$('.cartao[draggable="true"]').forEach((el) => {
      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', el.dataset.id);
        e.dataTransfer.effectAllowed = 'move';
        el.classList.add('arrastando');
        zonaPerda.hidden = false;
      });
      el.addEventListener('dragend', () => {
        el.classList.remove('arrastando');
        zonaPerda.hidden = true;
        $$('.solta-aqui').forEach((z) => z.classList.remove('solta-aqui'));
      });
    });
    const zonas = [...$$('.coluna-corpo[data-soltar]'), zonaPerda];
    zonas.forEach((z) => {
      z.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; z.classList.add('solta-aqui'); });
      z.addEventListener('dragleave', () => z.classList.remove('solta-aqui'));
      z.addEventListener('drop', (e) => {
        e.preventDefault();
        z.classList.remove('solta-aqui');
        zonaPerda.hidden = true;
        const id = e.dataTransfer.getData('text/plain');
        if (z === zonaPerda) return CRM.ui.perder(id);
        moverPara(id, +z.dataset.etapa);
      });
    });
  }

  function moverPara(id, etapa) {
    const n = CRM.abrirNegocio(id);
    if (!n || n.status !== 'aberto') return;
    const f = frente(n.frente);
    if (etapa === CRM.etapaGanho(f)) return CRM.ui.ganhar(id);
    if (CRM.mover(n, etapa)) {
      CRM.render();
      avisar(`Movido para “${f.etapas[etapa].nome}”.`, { desfazer: true });
    }
  }

  /* =================== Painel do negócio (gaveta) =================== */

  function gavetaHTML(n) {
    const p = perfil();
    const c = contato(n.contatoId);
    const f = frente(n.frente);
    const msgs = CRM.mensagensDe(n);
    const esfr = CRM.esfriando(n);
    const aberto = n.status === 'aberto';
    const statusTexto = n.status === 'ganho' ? 'Matrícula registrada' : n.status === 'perdido' ? `Perdido: ${n.motivoPerda}` : f.etapas[n.etapa].nome;
    const consent = { sim: 'Autorizou receber avisos', nao: 'Ainda não autorizou avisos', descadastrado: 'Pediu para não receber avisos' }[c.consentimento];
    return `
      <div class="gaveta-cab">
        <div>
          <p class="gaveta-contexto">${esc(f.nome)}, ${esc(unidade(n.unidade).nome)}</p>
          <h2 id="gaveta-titulo">${esc(c.responsavel)}</h2>
          <p class="gaveta-aluno">${esc(f.lead === 'Candidato' || f.lead === 'Estudante' ? f.lead : (c.generoAluno === 'f' ? 'Aluna' : 'Aluno'))}: ${esc(CRM.alunoSerie(c))}${f.id === 'pas' && CRM.trilha && CRM.trilha.turmaPAS(c.serie) ? `, turma MAG ${esc(CRM.trilha.turmaPAS(c.serie))}` : ''}</p>
        </div>
        <button type="button" class="btn-icone" data-acao="fechar-gaveta" aria-label="Fechar">${icone('fechar')}</button>
      </div>

      <div class="gaveta-corpo">
        ${CRM.comp.fixadaTopoHTML(n)}
        <div class="gaveta-situacao">
          ${aberto && podeEditar(p) ? `<label class="campo campo-linha">Mover para
            <select data-change="mover-etapa" data-id="${n.id}">${f.etapas.map((e, i) => `<option value="${i}" ${i === n.etapa ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')}</select>
          </label>` : `<p class="situacao-final">${esc(statusTexto)}</p>`}
          <div class="selos">
            ${aberto ? `<span class="selo selo-chance-${n.chance}">${rotuloChance(n.chance)}</span>` : ''}
            ${esfr ? `<span class="selo selo-frio">${icone('frio', 14)}Esfriando: parado há ${Math.round(CRM.horasParado(n) / 24)} dias, a janela desta etapa é de ${f.etapas[n.etapa].janelaH / 24} dias</span>` : ''}
          </div>
        </div>

        ${n.aguardandoAprovacao ? `<div class="aprovacao" role="status">
          <p><strong>Aguardando aprovação da gerência:</strong> ${esc(n.aguardandoAprovacao)}.</p>
          ${ehGestao(p) ? `<div class="acoes-linha"><button type="button" class="btn-primario" data-acao="aprovar" data-id="${n.id}">Aprovar</button><button type="button" class="btn" data-acao="recusar" data-id="${n.id}">Recusar</button><button type="button" class="btn-texto" data-acao="ir-aprovacoes">Escrever o texto para a família</button></div>`
            : `<p class="nota">${esc(D.GERENTE[n.unidade])} recebeu o pedido pelo WhatsApp. A IA não oferece nada até a decisão.</p>
              <button type="button" class="btn-texto" data-acao="ver-whats-aprovacao" data-id="${n.id}">${icone('celular', 16)}Ver o pedido no WhatsApp de ${esc(primeiroNome(D.GERENTE[n.unidade]))}</button>`}
        </div>` : ''}
        ${aberto && podeEditar(p) && !n.aguardandoAprovacao ? `<p class="pedir-aprovacao"><button type="button" class="btn-texto" data-acao="pedir-aprovacao-card" data-id="${n.id}">${icone('aprovacoes', 16)}Pedir aprovação da gerência (bolsa, desconto ou vaga)</button></p>` : ''}
        ${!n.aguardandoAprovacao && n.decisao ? `<p class="decisao decisao-${n.decisao.aprovado ? 'ok' : 'nao'}">${icone(n.decisao.aprovado ? 'ok' : 'falha', 16)}<span><strong>${n.decisao.aprovado ? 'Aprovado' : 'Recusado'} por ${esc(n.decisao.por)}${n.decisao.via === 'WhatsApp' ? ' pelo WhatsApp' : ''}</strong>, ${esc(CRM.quando(n.decisao.em))}: ${esc(n.decisao.texto)}</span></p>` : ''}
        ${CRM.comp.pesquisaHTML(n)}

        ${aberto ? `<section class="bloco-proximo" aria-labelledby="g-prox">
          <h3 id="g-prox">Próximo passo</h3>
          ${textoProximo(n)}
          ${n.followup ? (CRM.aguardandoEquipe(n)
            ? '<div class="followup"><p><strong>Follow-up em espera:</strong> a família respondeu e aguarda a equipe.</p></div>'
            : `<div class="followup">
            <p><strong>Follow-up automático ${n.followup.pausado ? 'pausado' : esc(CRM.quando(CRM.atendimento.ajustarSilencio(n.followup.em, n.unidade)))}</strong>, se a família não responder antes.</p>
            <p class="nota">${!n.followup.pausado && CRM.atendimento.ajustarSilencio(n.followup.em, n.unidade) !== n.followup.em ? `Venceria ${esc(CRM.quando(n.followup.em))}, no horário de silêncio: fica para o próximo horário permitido. ` : ''}Até ${CRM.atendimento.de(n.unidade).tentativas} ${CRM.atendimento.de(n.unidade).tentativas === 1 ? 'tentativa' : 'tentativas'} por família; depois, o sistema sugere marcar como perdido.</p>
            <p class="followup-previa">“${esc(CRM.followupTexto(n))}”</p>
            ${podeEditar(p) ? `<button type="button" class="btn-texto" data-acao="pausar-followup" data-id="${n.id}">${n.followup.pausado ? 'Retomar follow-up' : 'Pausar follow-up'}</button>` : ''}
          </div>`) : ''}
        </section>` : ''}

        ${CRM.comp.documentosHTML(n)}
        ${CRM.trilha ? CRM.trilha.caixaHTML(n) : ''}

        <section aria-labelledby="g-ia">
          <h3 id="g-ia">${icone('ia', 16)} Perfil preenchido pela IA</h3>
          ${CRM.comp.perfilHTML(n)}
        </section>

        <section aria-labelledby="g-notas">
          <h3 id="g-notas">Anotações</h3>
          ${CRM.comp.notasHTML(n)}
        </section>

        <section aria-labelledby="g-conv">
          <h3 id="g-conv">Conversa</h3>
          <ol class="mini-conversa">${msgs.slice(-3).map((m) => `<li class="mini-${m.de}"><span class="meta">${m.de === 'familia' ? esc(primeiroNome(c.responsavel)) : m.de === 'equipe' ? esc(primeiroNome(m.por || '')) : m.de === 'interna' ? 'Nota interna de ' + esc(primeiroNome(m.por || '')) : 'Sistema'}, ${esc(CRM.quando(m.em))}</span> ${esc(CRM.textoMsg(m))}</li>`).join('')}</ol>
          <div class="acoes-linha">
            <button type="button" class="btn" data-acao="abrir-conversa" data-id="${n.id}">${icone('conversas', 16)}Abrir conversa</button>
            <button type="button" class="btn" data-acao="resumir" data-id="${n.id}">${icone('ia', 16)}Resumir com a IA</button>
          </div>
        </section>

        <section aria-labelledby="g-tempo">
          <h3 id="g-tempo">Linha do tempo</h3>
          ${CRM.comp.linhaDoTempoHTML(n)}
        </section>

        <section aria-labelledby="g-contato">
          <h3 id="g-contato">Contato</h3>
          <dl class="perfil-ia">
            <div><dt>WhatsApp</dt><dd>${esc(c.telefone)}</dd></div>
            <div><dt>Avisos</dt><dd>${esc(consent)}</dd></div>
            <div><dt>Atendido por</dt><dd>${esc(n.dono || 'Aguarda distribuição')}</dd></div>
          </dl>
        </section>
      </div>

      ${aberto && podeEditar(p) ? `<div class="gaveta-rodape">
        <button type="button" class="btn-primario" data-acao="ganhar" data-id="${n.id}">Registrar matrícula</button>
        <button type="button" class="btn" data-acao="perder" data-id="${n.id}">Marcar como perdido</button>
        <button type="button" class="btn" data-acao="trocar-frente" data-id="${n.id}">Trocar de frente</button>
        ${ehGestao(p) ? `<button type="button" class="btn" data-acao="transferir" data-id="${n.id}">Transferir de unidade</button>` : ''}
      </div>` : ''}`;
  }

  /* =================== Diálogos =================== */

  function dialogo({ titulo, corpo, confirmar, aoConfirmar, aviso }) {
    const dlg = $('#dialogo');
    dlg.innerHTML = `<form class="dialogo-form" novalidate>
      <h2 id="dialogo-titulo">${esc(titulo)}</h2>
      ${aviso ? `<p class="dialogo-aviso">${aviso}</p>` : ''}
      ${corpo}
      <p class="dialogo-erro" role="alert" hidden></p>
      <div class="dialogo-acoes">
        <button type="button" class="btn" data-fechar>Cancelar</button>
        <button type="submit" class="btn-primario">${esc(confirmar)}</button>
      </div>
    </form>`;
    dlg.setAttribute('aria-labelledby', 'dialogo-titulo');
    const form = $('form', dlg);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const erro = aoConfirmar(new FormData(form), form);
      if (erro) {
        const el = $('.dialogo-erro', form);
        el.textContent = erro;
        el.hidden = false;
        return;
      }
      dlg.close();
    });
    form.addEventListener('change', () => { $('.dialogo-erro', form).hidden = true; });
    $('[data-fechar]', dlg).addEventListener('click', () => dlg.close());
    dlg.showModal();
    const primeiro = $('input:not([type=hidden]), select, textarea', dlg);
    if (primeiro) primeiro.focus();
  }

  function depoisDeMudar(n, mensagem, comDesfazer) {
    const g = $('#gaveta');
    if (g.open) {
      if (n.status === 'aberto' && CRM.abrirNegocio(n.id)) abrirGavetaCom(n);
      else g.close();
    }
    CRM.render();
    avisar(mensagem, comDesfazer ? { desfazer: true } : null);
  }

  function abrirGavetaCom(n) {
    const g = $('#gaveta');
    const rolagem = g.open && g.dataset.id === n.id && $('.gaveta-corpo', g) ? $('.gaveta-corpo', g).scrollTop : 0;
    g.innerHTML = gavetaHTML(n);
    g.setAttribute('aria-labelledby', 'gaveta-titulo');
    g.dataset.id = n.id;
    if (!g.open) g.showModal();
    // Ao redesenhar o mesmo card (anotação, documento, correção), a gaveta fica onde a pessoa estava.
    if (rolagem) $('.gaveta-corpo', g).scrollTop = rolagem;
  }
  CRM.dialogo = dialogo;

  CRM.ui = {
    // Usadas pelo guia: abrir uma conversa já na visão certa (no celular, lista ou conversa) e saber se há sugestão na tela.
    mostrarConversa(id, verConversa) {
      transitorio.conversaMovel = !!verConversa;
      const ui = CRM.S.ui;
      if (ui.tela === 'conversas' && (!id || ui.conversa === id)) return CRM.render();
      CRM.ir({ tela: 'conversas', conversa: id || ui.conversa });
    },
    abrirGaveta(id) {
      const n = CRM.abrirNegocio(id);
      if (!n) return avisar('Este negócio não está disponível para você nesta unidade.');
      abrirGavetaCom(n);
      CRM.salvar();
    },
    // Redesenha a gaveta aberta depois de uma mudança feita por outro módulo (anotação, documento, correção).
    atualizarGaveta(n) {
      const g = $('#gaveta');
      if (g.open && g.dataset.id === n.id) abrirGavetaCom(n);
    },
    perder(id) {
      const n = CRM.abrirNegocio(id);
      if (!n || n.status !== 'aberto') return;
      const f = frente(n.frente);
      const c = contato(n.contatoId);
      dialogo({
        titulo: `Marcar ${c.responsavel} como perdido`,
        aviso: 'O motivo é obrigatório. É ele que alimenta o painel de motivos de perda.',
        corpo: `<fieldset class="campo"><legend>Motivo da perda</legend>
          ${f.perdas.map((m) => `<label class="opcao"><input type="radio" name="motivo" value="${esc(m)}"> ${esc(m)}</label>`).join('')}
        </fieldset>
        <label class="campo">Comentário (opcional)<textarea name="nota" rows="2"></textarea></label>`,
        confirmar: 'Marcar como perdido',
        aoConfirmar: (fd) => {
          const motivo = fd.get('motivo');
          if (!motivo) return 'Escolha o motivo da perda para continuar.';
          CRM.perder(n, motivo, (fd.get('nota') || '').trim());
          depoisDeMudar(n, `${c.responsavel} marcad${c.generoResp === 'f' ? 'a' : 'o'} como perdid${c.generoResp === 'f' ? 'a' : 'o'}: ${motivo}.`, true);
          return null;
        },
      });
    },
    ganhar(id) {
      const n = CRM.abrirNegocio(id);
      if (!n || n.status !== 'aberto') return;
      const c = contato(n.contatoId);
      dialogo({
        titulo: `Registrar matrícula de ${c.aluno || primeiroNome(c.responsavel) + ' (aluno a confirmar)'}`,
        aviso: CRM.comp.avisoDocumentos(n),
        corpo: `<label class="campo">O que decidiu a matrícula? (opcional)
          <select name="motivo"><option value="">Prefiro não informar</option>${D.MOTIVOS_GANHO.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>`,
        confirmar: 'Registrar matrícula',
        aoConfirmar: (fd) => {
          CRM.ganhar(n, fd.get('motivo'));
          depoisDeMudar(n, `Matrícula de ${c.aluno || 'aluno de ' + c.responsavel} registrada. A pesquisa de satisfação foi enviada à família.`, true);
          if (CRM.avisoMatricula) CRM.avisoMatricula(n);
          return null;
        },
      });
    },
    trocarFrente(id) {
      const n = CRM.abrirNegocio(id);
      if (!n || n.status !== 'aberto') return;
      const c = contato(n.contatoId);
      dialogo({
        titulo: `Trocar ${c.responsavel} de frente`,
        aviso: 'A família continua a mesma jornada, com conversa e histórico. Não conta como perda.',
        corpo: `<fieldset class="campo"><legend>Nova frente no ${esc(unidade(n.unidade).nome)}</legend>${D.frentesDaUnidade(n.unidade).filter((f) => f.id !== n.frente).map((f) => `<label class="opcao"><input type="radio" name="frente" value="${f.id}"> ${esc(f.nome)}</label>`).join('')}</fieldset>
          ${outrasFrentesHTML(n.unidade)}`,
        confirmar: 'Trocar de frente',
        aoConfirmar: (fd) => {
          const nova = fd.get('frente');
          if (!nova) return 'Escolha a nova frente.';
          if (CRM.trocarFrente(n, nova) === false) return 'Esta frente não funciona nesta unidade.';
          CRM.S.ui.frente = nova;
          depoisDeMudar(n, `${c.responsavel} agora está em ${frente(nova).nome}, na primeira etapa.`, true);
          return null;
        },
      });
    },
    transferir(id) {
      const n = CRM.abrirNegocio(id);
      if (!n || n.status !== 'aberto') return;
      const c = contato(n.contatoId);
      const destinos = D.UNIDADES.filter((u) => u.id !== n.unidade);
      // O protótipo tem duas unidades: o destino é a outra. A família pode mudar de frente na mesma passagem
      // (quem está no Prep. Colégios Militares da Asa Norte e quer o Colégio vai para Águas Claras já no Colégio).
      const destino = destinos[0];
      const mesmaFrente = D.ofereceFrente(destino.id, n.frente);
      const frentesDestino = D.frentesDaUnidade(destino.id);
      dialogo({
        titulo: `Transferir ${c.responsavel} de unidade`,
        aviso: 'Função a desenvolver. No protótipo, serve para validar o fluxo: a transferência fica no registro de auditoria e a unidade de origem deixa de ver a família.',
        corpo: `<label class="campo">Unidade de destino<select name="destino">${destinos.map((u) => `<option value="${u.id}">${esc(u.nome)}</option>`).join('')}</select></label>
          <label class="campo">Frente no ${esc(destino.nome)}<select name="frente-destino">${frentesDestino.map((f) => `<option value="${f.id}" ${f.id === n.frente ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>
          <p class="nota">${mesmaFrente ? `Mantém ${esc(frente(n.frente).nome)} e a etapa atual. Se mudar a frente, a família entra na primeira etapa dela, sem contar como perda.` : `${esc(frente(n.frente).nome)} não funciona no ${esc(destino.nome)}. A família entra na primeira etapa da frente escolhida, sem contar como perda.`}</p>
          <label class="campo">Motivo<select name="motivo"><option>A família mudou de bairro</option><option>A família prefere a outra unidade</option><option>A frente ou a turma procurada só existe na outra unidade</option></select></label>
          ${CRM.comp.passagemHTML(n)}`,
        confirmar: 'Transferir com o resumo',
        aoConfirmar: (fd) => {
          CRM.comp.salvarPassagem(n, fd.get('destino'));
          CRM.transferirUnidade(n, fd.get('destino'), fd.get('motivo'));
          if (fd.get('frente-destino') !== n.frente) CRM.trocarFrente(n, fd.get('frente-destino'));
          $('#gaveta').close();
          CRM.render();
          avisar(`${c.responsavel} foi para o ${unidade(fd.get('destino')).nome}, com o resumo da IA fixado no card. A gerência de lá distribui o atendimento.`);
          return null;
        },
      });
    },
    novoContato() {
      const u = unidadeAtiva();
      dialogo({
        titulo: 'Novo contato',
        aviso: `Entra no ${esc(unidade(u).nome)}, sua unidade. Origem e data são registradas sozinhas, e a IA completa o perfil pela conversa.`,
        corpo: `${outrasFrentesHTML(u)}<div class="campos-grade">
          <label class="campo">Nome do responsável<input name="nome" required autocomplete="off"></label>
          <label class="campo">WhatsApp<input name="telefone" inputmode="tel" placeholder="(61) 90000-0000" required autocomplete="off"></label>
          <label class="campo">Frente de interesse<select name="frente">${D.frentesDaUnidade(u).map((f) => `<option value="${f.id}" ${f.id === CRM.S.ui.frente ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>
          <label class="campo">Série do aluno (opcional)<input name="serie" placeholder="Ex.: 5º ano" autocomplete="off"></label>
        </div>`,
        confirmar: 'Cadastrar',
        aoConfirmar: (fd) => {
          const nome = (fd.get('nome') || '').trim();
          const tel = (fd.get('telefone') || '').trim();
          const digitos = tel.replace(/\D/g, '');
          if (nome.length < 3) return 'Informe o nome do responsável.';
          if (digitos.length < 10 || digitos.length > 11) return 'Informe o WhatsApp com DDD, por exemplo (61) 90000-0000.';
          const r = CRM.novoContato({ nome, telefone: tel, frente: fd.get('frente'), serie: (fd.get('serie') || '').trim() });
          if (r.erro === 'frente') return `Esta frente não funciona no ${unidade(u).nome}.`;
          if (r.erro === 'duplicado') return `Este número já está no ${unidade(u).nome}, em nome de ${r.contato.responsavel}. Procure em Contatos.`;
          CRM.S.ui.frente = fd.get('frente');
          CRM.render();
          avisar(`${nome} entrou no funil ${frente(fd.get('frente')).nome}, em “Primeiro contato”.`);
          return null;
        },
      });
    },
    sugerir() {
      const n = CRM.abrirNegocio(CRM.S.ui.conversa);
      if (transitorio.sugestao) CRM.contarIA(n ? n.unidade : unidadeAtiva(), 'descartadas');
      if (!n) return;
      transitorio.gerando = true;
      transitorio.sugestao = null;
      CRM.render();
      setTimeout(() => {
        transitorio.gerando = false;
        transitorio.sugestao = Object.assign({ negocioId: n.id }, CRM.sugerir(n));
        transitorio.sugestao.original = transitorio.sugestao.bolhas.slice();
        contarSugestao(n, transitorio.sugestao);
        CRM.render();
        const primeiro = $('.rascunho textarea');
        if (primeiro) primeiro.focus();
      }, reduzMovimento() ? 150 : 700);
    },
  };

  /* =================== Conversas =================== */

  CRM.telas.conversas = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const ui = CRM.S.ui;
    const candidatos = CRM.negociosDaUnidade(p, u).filter((n) => n.status === 'aberto' || (n.status === 'ganho' && n.ganhoEm > Date.now() - 7 * DIA));
    let itens = candidatos.map((n) => ({ n, msgs: CRM.mensagensDe(n) })).filter((x) => x.msgs.length);
    if (ui.filtroConversas === 'aguardando') itens = itens.filter((x) => CRM.aguardandoEquipe(x.n));
    if (ui.filtroConversas === 'meus') itens = itens.filter((x) => x.n.dono === p.nome);
    // A lista mostra e ordena pela última fala com a família, sem os avisos do sistema e sem as notas internas.
    const ultimaFala = (msgs) => [...msgs].reverse().find((m) => m.de === 'familia' || m.de === 'equipe') || msgs[msgs.length - 1];
    itens.sort((a, b) => ultimaFala(b.msgs).em - ultimaFala(a.msgs).em);
    let atual = CRM.abrirNegocio(ui.conversa);
    if (!atual || !itens.some((x) => x.n.id === atual.id)) atual = itens.length ? itens[0].n : null;
    if (atual) ui.conversa = atual.id;

    const lista = `<div class="lista-conversas" aria-label="Conversas">
      <div class="filtro-conversas" role="group" aria-label="Filtrar conversas">
        ${[['todas', 'Todas'], ['aguardando', 'Aguardando resposta'], ['meus', 'Minhas']].map(([k, v]) => `<button type="button" class="filtro-pilula" data-acao="filtro-conversas" data-filtro="${k}" aria-pressed="${ui.filtroConversas === k}">${v}</button>`).join('')}
      </div>
      <ul>${itens.map(({ n, msgs }) => {
        const c = contato(n.contatoId);
        const ultima = ultimaFala(msgs);
        const aguardando = CRM.aguardandoEquipe(n);
        const pz = CRM.atendimento.prazo(n);
        return `<li><button type="button" class="item-conversa ${pz ? 'item-sla-' + pz.nivel : ''}" data-acao="selecionar-conversa" data-id="${n.id}" ${atual && atual.id === n.id ? 'aria-current="true"' : ''}>
          <span class="avatar" aria-hidden="true">${esc(iniciais(c.responsavel))}</span>
          <span class="item-conversa-texto">
            <span class="item-conversa-linha"><span class="item-conversa-nome">${esc(c.responsavel)}</span><span class="item-conversa-hora">${esc(CRM.rel(ultima.em))}</span></span>
            <span class="item-conversa-previa">${ultima.de === 'equipe' ? 'Você: ' : ''}${esc(CRM.textoMsg(ultima))}</span>
            <span class="item-conversa-linha"><span class="item-conversa-frente">${esc(frente(n.frente).curto)}</span>${pz ? CRM.atendimento.seloPrazoHTML(pz) : aguardando ? '<span class="selo selo-resposta">Aguardando você</span>' : ''}</span>
          </span>
        </button></li>`;
      }).join('') || '<li class="vazio-curto">Nenhuma conversa neste filtro.</li>'}</ul>
    </div>`;

    if (!atual) return { html: `<div class="conversas">${lista}<div class="conversa conversa-vazia"><p>Escolha uma conversa.</p></div></div>` };

    const c = contato(atual.contatoId);
    const f = frente(atual.frente);
    const msgs = CRM.mensagensDe(atual);
    const sug = transitorio.sugestao && transitorio.sugestao.negocioId === atual.id ? transitorio.sugestao : null;
    const bolhas = msgs.map((m) => {
      if (m.de === 'sistema') return `<li class="msg-sistema"><span>${esc(m.texto)}</span> <span class="meta">${esc(CRM.quando(m.em))}</span></li>`;
      if (m.de === 'interna') return CRM.comp.notaInternaHTML(m);
      const equipe = m.de === 'equipe';
      return `<li class="msg ${equipe ? 'msg-equipe' : 'msg-familia'}">
        <div class="bolha ${equipe ? 'bolha-equipe' : 'bolha-familia'}${m.audio ? ' bolha-audio' : ''}${m.anexo ? ' bolha-anexo' : ''}">${CRM.comp.conteudoBolha(m)}</div>
        <p class="meta">${equipe ? esc(m.por || '') + ', ' : ''}${esc(CRM.quando(m.em))}${m.ia ? ` <span class="marca-ia">${icone('ia', 12)}${m.editada ? 'sugestão da IA, ajustada' : 'sugestão da IA'}</span>` : ''}</p>
      </li>`;
    }).join('');

    const alerta = sug && sug.alerta ? `<div class="alerta-ia alerta-${sug.alerta.tipo}" role="note">${icone('alerta', 18)}<div><p class="alerta-titulo">${esc(sug.alerta.titulo)}</p><p>${esc(sug.alerta.texto)}</p></div></div>` : '';
    const assistencia = transitorio.gerando
      ? `<div class="assistencia" aria-busy="true"><p class="assistencia-titulo">${icone('ia', 16)} Gerando sugestão a partir da conversa e da base da unidade…</p></div>`
      : sug ? `<div class="assistencia" aria-labelledby="sug-t">
          <p class="assistencia-titulo" id="sug-t">${icone('ia', 16)} Sugestão da IA <span>revise antes de enviar${sug.fonte ? `. Base usada: ${esc(sug.fonte)}` : ''}</span></p>
          ${alerta}
          ${sug.reserva ? `<div class="reserva-ia" role="note">${icone('agenda', 18)}<p><strong>Vaga na agenda da unidade:</strong> ${esc(CRM.agenda.quandoTexto(sug.reserva.inicio))}, ${esc(CRM.agenda.nomeNaFrase(sug.reserva.tipo))} (${sug.reserva.livres === 1 ? 'última vaga' : sug.reserva.livres + ' vagas livres'}). Ao enviar, a reserva entra na Agenda, o card avança e o lembrete da véspera fica programado.</p></div>` : ''}
          <ol class="rascunho">${sug.bolhas.map((b, i) => `<li><label class="visualmente-oculto" for="bolha-${i}">Mensagem ${i + 1} de ${sug.bolhas.length}</label><textarea id="bolha-${i}" rows="2" data-input="bolha" data-i="${i}">${esc(b)}</textarea></li>`).join('')}</ol>
          <div class="acoes-linha">
            <button type="button" class="btn-primario" data-acao="enviar-sugestao">${sug.reserva ? 'Enviar e reservar' : 'Enviar ' + (sug.bolhas.length === 1 ? 'mensagem' : sug.bolhas.length + ' mensagens')}</button>
            ${sug.assunto && !atual.aguardandoAprovacao ? `<button type="button" class="btn" data-acao="pedir-aprovacao">Pedir aprovação de ${esc(primeiroNome(D.GERENTE[atual.unidade]))}</button>` : ''}
            <button type="button" class="btn-texto" data-acao="descartar-sugestao">Descartar</button>
          </div>
        </div>` : '';

    const html = `<div class="conversas ${transitorio.conversaMovel ? 'ver-conversa' : ''}">
      ${lista}
      <section class="conversa" aria-labelledby="conv-titulo">
        <header class="conversa-cab">
          <button type="button" class="btn-icone voltar-lista" data-acao="voltar-lista" aria-label="Voltar para a lista">${icone('voltar')}</button>
          <div>
            <h2 id="conv-titulo">${esc(c.responsavel)}</h2>
            <p>${esc(f.nome)}: ${esc(atual.status === 'aberto' ? f.etapas[atual.etapa].nome : 'Matrícula registrada')}. ${esc(CRM.alunoSerie(c))}.</p>
            ${CRM.atendimento.prazo(atual) ? `<p class="conversa-prazo">${CRM.atendimento.seloPrazoHTML(CRM.atendimento.prazo(atual))}</p>` : ''}
          </div>
          <button type="button" class="btn" data-acao="abrir-negocio" data-id="${atual.id}">Abrir card</button>
        </header>
        <ol class="mensagens" id="mensagens" aria-live="polite">${bolhas}${transitorio.digitando ? `<li class="msg msg-familia"><div class="bolha bolha-familia digitando">${esc(primeiroNome(c.responsavel))} está digitando…</div></li>` : ''}</ol>
        ${assistencia}
        ${podeEditar(p) ? CRM.comp.compositorHTML(atual, c, transitorio.gerando) : ''}
        <p class="simulacao"><button type="button" class="btn-texto" data-acao="simular-familia" ${transitorio.digitando ? 'disabled' : ''}>Simular resposta da família</button> <span>Só para a apresentação: no produto, as mensagens chegam pelo WhatsApp.</span></p>
      </section>
    </div>`;
    return {
      html,
      depois: () => {
        const m = $('#mensagens');
        if (m) m.scrollTop = m.scrollHeight;
      },
    };
  };

  /* =================== Contatos =================== */

  CRM.telas.contatos = function () {
    const p = perfil();
    const u = unidadeAtiva();
    const ui = CRM.S.ui;
    return { html: `<div class="cabecalho-secao">
        <label class="busca busca-larga"><span class="visualmente-oculto">Buscar contatos</span>
          <input type="search" placeholder="Buscar por nome, aluno ou telefone" value="${esc(ui.buscaContatos)}" data-input="busca-contatos"></label>
        ${podeEditar(p) ? '<button type="button" class="btn-primario" data-acao="novo-contato">Novo contato</button>' : ''}
      </div>
      <div id="resultado-contatos">${listaContatos(p, u)}</div>` };
  };

  function listaContatos(p, u) {
    const ui = CRM.S.ui;
    const achados = CRM.buscarContatos(ui.buscaContatos, p, u).sort((a, b) => b.criadoEm - a.criadoEm);
    const negocioDe = {};
    CRM.negociosDaUnidade(p, u).forEach((n) => { negocioDe[n.contatoId] = n; });
    const consent = { sim: 'Autorizou', nao: 'Pendente', descadastrado: 'Pediu para sair' };
    if (!achados.length) {
      return `<div class="vazio">
        <h2>Nenhum contato com “${esc(ui.buscaContatos)}” no ${esc(unidade(u).nome)}</h2>
        <p>Confira a grafia ou o número. Se a família ainda não está aqui, cadastre o contato.</p>
        ${podeEditar(p) ? '<button type="button" class="btn-primario" data-acao="novo-contato">Cadastrar contato</button>' : ''}
      </div>`;
    }
    const mostra = achados.slice(0, ui.limiteContatos);
    return `<p class="contagem" role="status">${fmt(achados.length)} ${achados.length === 1 ? 'contato' : 'contatos'} no ${esc(unidade(u).nome)}${ui.buscaContatos ? ' para esta busca' : ''}.</p>
      <div class="tabela-rolagem"><table class="tabela">
        <caption class="visualmente-oculto">Contatos da unidade</caption>
        <thead><tr><th scope="col">Responsável</th><th scope="col">Aluno</th><th scope="col">Frente e situação</th><th scope="col">WhatsApp</th><th scope="col">Avisos</th><th scope="col">Atendido por</th></tr></thead>
        <tbody>${mostra.map((c) => {
          const n = negocioDe[c.id];
          const f = n && frente(n.frente);
          const sit = !n ? 'sem negócio' : n.status === 'ganho' ? 'Matrícula' : n.status === 'perdido' ? `Perdido: ${n.motivoPerda}` : f.etapas[n.etapa].nome;
          return `<tr>
            <th scope="row">${n ? `<button type="button" class="link" data-acao="abrir-negocio" data-id="${n.id}">${esc(c.responsavel)}</button>` : esc(c.responsavel)}</th>
            <td>${esc(CRM.alunoSerie(c))}</td>
            <td>${n ? esc(f.curto) + ': ' : ''}${esc(sit)}</td>
            <td class="nao-quebra">${esc(c.telefone)}</td>
            <td><span class="selo selo-consent-${c.consentimento}">${consent[c.consentimento]}</span></td>
            <td>${esc(n ? n.dono || 'Aguarda distribuição' : '')}</td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
      ${achados.length > mostra.length ? `<p class="mais"><button type="button" class="btn" data-acao="mais-contatos">Mostrar mais ${Math.min(40, achados.length - mostra.length)}</button></p>` : ''}`;
  }

  /* =================== Roteiro =================== */

  function renderRoteiro() {
    $('#roteiro').innerHTML = CRM.roteiro.html(transitorio.roteiroResultados);
  }
  function abrirRoteiro() {
    const r = $('#roteiro');
    renderRoteiro();
    r.hidden = false;
    document.body.classList.add('com-roteiro');
    const b = $('[data-acao="abrir-roteiro"]');
    if (b) b.setAttribute('aria-expanded', 'true');
    $('#roteiro-titulo').setAttribute('tabindex', '-1');
    $('#roteiro-titulo').focus();
  }
  CRM.fecharRoteiro = () => { if (!$('#roteiro').hidden) fecharRoteiro(); };
  function fecharRoteiro() {
    $('#roteiro').hidden = true;
    document.body.classList.remove('com-roteiro');
    const b = $('[data-acao="abrir-roteiro"]');
    if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
  }

  /* =================== Eventos =================== */

  // Cada sugestão alimenta os números da tela "IA da unidade".
  function contarSugestao(n, s) {
    CRM.contarIA(n.unidade, 'geradas');
    if (!s.alerta) return;
    if (s.alerta.tipo === 'limite') CRM.contarIA(n.unidade, 'bloqueios');
    if (s.alerta.tipo === 'humano') CRM.contarIA(n.unidade, 'humano');
    if (s.alerta.tipo === 'sem-base') CRM.contarIA(n.unidade, 'semBase');
  }

  const acoes = {
    ir: (el) => { transitorio.conversaMovel = false; CRM.ir({ tela: el.dataset.tela }); },
    frente: (el) => { CRM.S.ui.frente = el.dataset.frente; CRM.salvar(); CRM.render(); },
    'novo-contato': () => CRM.ui.novoContato(),
    'abrir-negocio': (el) => CRM.ui.abrirGaveta(el.dataset.id),
    'fechar-gaveta': () => $('#gaveta').close(),
    ganhar: (el) => CRM.ui.ganhar(el.dataset.id),
    perder: (el) => CRM.ui.perder(el.dataset.id),
    'trocar-frente': (el) => CRM.ui.trocarFrente(el.dataset.id),
    transferir: (el) => CRM.ui.transferir(el.dataset.id),
    'pausar-followup': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      n.followup.pausado = !n.followup.pausado;
      CRM.evento(n, n.followup.pausado ? 'Pausou o follow-up automático.' : 'Retomou o follow-up automático.');
      CRM.salvar();
      abrirGavetaCom(n);
      avisar(n.followup.pausado ? 'Follow-up pausado.' : 'Follow-up retomado.');
    },
    aprovar: (el) => { const n = CRM.abrirNegocio(el.dataset.id); CRM.decidirAprovacao(n, true); depoisDeMudar(n, 'Aprovado. A decisão ficou no registro de auditoria.'); },
    recusar: (el) => { const n = CRM.abrirNegocio(el.dataset.id); CRM.decidirAprovacao(n, false); depoisDeMudar(n, 'Recusado. A decisão ficou no registro de auditoria.'); },
    'abrir-conversa': (el) => { transitorio.conversaMovel = true; CRM.ir({ tela: 'conversas', conversa: el.dataset.id }); },
    'selecionar-conversa': (el) => { CRM.S.ui.conversa = el.dataset.id; transitorio.sugestao = null; transitorio.conversaMovel = true; CRM.salvar(); CRM.render(); const t = $('#texto-msg'); if (t) t.focus(); },
    'voltar-lista': () => { transitorio.conversaMovel = false; CRM.render(); },
    'filtro-conversas': (el) => { CRM.S.ui.filtroConversas = el.dataset.filtro; CRM.salvar(); CRM.render(); },
    sugerir: () => CRM.ui.sugerir(),
    'descartar-sugestao': () => {
      const s = transitorio.sugestao;
      if (s) { const n = CRM.S.negocios.find((x) => x.id === s.negocioId); if (n) CRM.contarIA(n.unidade, 'descartadas'); }
      transitorio.sugestao = null;
      CRM.render();
      const t = $('#texto-msg');
      if (t) t.focus();
    },
    'enviar-sugestao': () => {
      const s = transitorio.sugestao;
      const n = CRM.abrirNegocio(s.negocioId);
      const textos = s.bolhas.map((b) => b.trim()).filter(Boolean);
      if (!textos.length) return avisar('A sugestão ficou vazia. Escreva algo ou descarte.');
      const editada = textos.join('|') !== s.original.join('|');
      CRM.enviarMensagens(n, textos, { ia: true, editada });
      CRM.contarIA(n.unidade, editada ? 'ajustadas' : 'semAjuste');
      transitorio.sugestao = null;
      const etapa = s.reserva && CRM.agenda ? CRM.agenda.reservar(n, s.reserva) : null;
      CRM.render();
      if (etapa) avisar(`Reservado: ${CRM.agenda.quandoTexto(s.reserva.inicio)}. O card foi para “${etapa}” e o lembrete da véspera ficou programado.`);
      else avisar(textos.length === 1 ? 'Mensagem enviada (simulação).' : `${textos.length} mensagens enviadas (simulação).`);
    },
    'pedir-aprovacao': () => {
      const s = transitorio.sugestao;
      const n = CRM.abrirNegocio(s.negocioId);
      CRM.pedirAprovacao(n, s.assunto);
      CRM.render();
      // O pedido chega no WhatsApp da gerente; a resposta dela volta para a conversa.
      CRM.comp.abrirCelularAprovacao(n);
    },
    'simular-familia': () => {
      const n = CRM.abrirNegocio(CRM.S.ui.conversa);
      if (!n) return;
      transitorio.digitando = true;
      transitorio.sugestao = null;
      CRM.render();
      setTimeout(() => {
        transitorio.digitando = false;
        CRM.receberDaFamilia(n, CRM.proximaDaFamilia(n));
        CRM.render();
      }, reduzMovimento() ? 200 : 1100);
    },
    'mais-contatos': () => { CRM.S.ui.limiteContatos += 40; $('#resultado-contatos').innerHTML = listaContatos(perfil(), unidadeAtiva()); },
    'nova-campanha': () => { CRM.campanhas.nova(); CRM.render(); },
    'editar-campanha': (el) => { if (CRM.campanhas.editar(el.dataset.id)) CRM.render(); },
    'cancelar-campanha': () => { CRM.S.ui.campanhaEditando = null; CRM.render(); },
    'alternar-tabela': (el) => {
      const card = el.closest('.cartao-grafico');
      const mostrandoTabela = el.getAttribute('aria-pressed') === 'true';
      $('.grafico', card).hidden = !mostrandoTabela;
      $('.tabela-grafico', card).hidden = mostrandoTabela;
      const leg = $('.legenda', card);
      if (leg) leg.hidden = !mostrandoTabela;
      el.setAttribute('aria-pressed', String(!mostrandoTabela));
      el.textContent = mostrandoTabela ? 'Ver tabela' : 'Ver gráfico';
    },
    'resolver-alerta': (el) => {
      const a = CRM.S.alertas.find((x) => x.id === el.dataset.id);
      a.resolvido = true;
      CRM.auditar(`Analisou possível família repetida (${a.telefone})`, 'Alerta', a.unidades[1]);
      CRM.salvar();
      CRM.render();
    },
    'abrir-guia': () => CRM.guia && CRM.guia.abrir(),
    'abrir-roteiro': () => ($('#roteiro').hidden ? abrirRoteiro() : fecharRoteiro()),
    'fechar-roteiro': () => fecharRoteiro(),
    'verificar-isolamento': () => { transitorio.roteiroResultados = CRM.verificarIsolamento(); renderRoteiro(); const v = $('.verificacao'); if (v) v.scrollIntoView({ block: 'nearest' }); },
    'roteiro-mostrar': (el) => {
      if (window.matchMedia('(max-width: 1100px)').matches) fecharRoteiro();
      CRM.roteiro.PASSOS[+el.dataset.i].mostrar();
    },
    restaurar: () => {
      CRM.restaurar();
      transitorio.sugestao = null;
      transitorio.roteiroResultados = null;
      fecharModais();
      CRM.render();
      renderRoteiro();
      avisar('Dados da demonstração restaurados.');
    },
  };

  const mudancas = {
    perfil: (el) => { transitorio.conversaMovel = false; CRM.ir({ perfil: el.value }); avisar(`Agora você vê o CRM como ${perfil().nome}.`); },
    unidade: (el) => CRM.ir({ unidade: el.value }),
    'so-meus': (el) => { CRM.S.ui.soMeus = el.checked; CRM.salvar(); CRM.render(); },
    'mover-etapa': (el) => {
      const n = CRM.abrirNegocio(el.dataset.id);
      const etapa = +el.value;
      const f = frente(n.frente);
      if (etapa === CRM.etapaGanho(f)) { el.value = n.etapa; return CRM.ui.ganhar(n.id); }
      if (CRM.mover(n, etapa)) depoisDeMudar(n, `Movido para “${f.etapas[etapa].nome}”.`, true);
    },
    'filtro-periodo': (el) => { CRM.S.ui.filtro.periodo = +el.value; CRM.salvar(); CRM.render(); },
    'filtro-unidade': (el) => { CRM.S.ui.filtro.unidade = el.value; CRM.salvar(); CRM.render(); },
    'filtro-frente': (el) => { CRM.S.ui.filtro.frente = el.value; CRM.salvar(); CRM.render(); },
    'campanha-frente': (el) => {
      const ed = CRM.S.ui.campanhaEditando;
      ed.frentes = el.checked ? [...new Set([...ed.frentes, el.value])] : ed.frentes.filter((x) => x !== el.value);
      CRM.render();
    },
    'campanha-etapas': (el) => { CRM.S.ui.campanhaEditando.etapas = el.value; CRM.render(); },
    'campanha-modelo': (el) => { CRM.S.ui.campanhaEditando.modelo = el.value; CRM.render(); },
  };

  let temporizadorBusca = null;
  const entradas = {
    'busca-funil': (el) => {
      CRM.S.ui.busca = el.value;
      clearTimeout(temporizadorBusca);
      temporizadorBusca = setTimeout(() => {
        const pos = el.selectionStart;
        CRM.render();
        const novo = $('[data-input="busca-funil"]');
        novo.focus();
        novo.setSelectionRange(pos, pos);
      }, 200);
    },
    'busca-contatos': (el) => {
      CRM.S.ui.buscaContatos = el.value;
      CRM.S.ui.limiteContatos = 40;
      $('#resultado-contatos').innerHTML = listaContatos(perfil(), unidadeAtiva());
    },
    bolha: (el) => { if (transitorio.sugestao) transitorio.sugestao.bolhas[+el.dataset.i] = el.value; },
    'campanha-nome': (el) => {
      CRM.S.ui.campanhaEditando.nome = el.value;
      const b = $('.editor-resumo .btn-primario');
      if (b) b.disabled = !el.value.trim() || /^0\b/.test($('.resumo-grande').textContent.trim());
    },
  };

  const formularios = {
    // Responder à família (com arquivo das respostas rápidas) ou salvar nota interna com @menção.
    mensagem: (form) => {
      const n = CRM.abrirNegocio(CRM.S.ui.conversa);
      if (!n) return;
      const r = CRM.comp.enviarDoCompositor(n, form.texto.value.trim());
      if (!r) return;
      CRM.render();
      if (r.aviso) avisar(r.aviso);
      const t = $('#texto-msg');
      if (t) t.focus();
    },
    nota: (form) => {
      const texto = form.texto.value.trim();
      if (!texto) return;
      const n = CRM.abrirNegocio(form.dataset.id);
      CRM.anotar(n, texto);
      abrirGavetaCom(n);
      avisar('Anotação salva.');
    },
    'agendar-campanha': () => {
      if (!CRM.campanhas.agendar()) return;
      CRM.render();
      avisar('Campanha agendada (simulação). Ela aparece no registro de auditoria.');
    },
  };

  // Telas em outros arquivos (Agenda, Meu dia, IA, Pergunte ao CRMAG) registram aqui as suas ações.
  const extras = CRM.extras || {};
  Object.assign(acoes, extras.acoes);
  Object.assign(mudancas, extras.mudancas);
  Object.assign(entradas, extras.entradas);
  Object.assign(formularios, extras.formularios);

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-acao]');
    if (!el || !acoes[el.dataset.acao]) return;
    acoes[el.dataset.acao](el, e);
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (el && mudancas[el.dataset.change]) mudancas[el.dataset.change](el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]');
    if (el && entradas[el.dataset.input]) entradas[el.dataset.input](el, e);
  });
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    if (formularios[form.dataset.form]) formularios[form.dataset.form](form);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#roteiro').hidden && !$('#gaveta').open && !$('#dialogo').open && !$('#guia').open) fecharRoteiro();
    // Enter envia a mensagem; Shift+Enter quebra a linha.
    if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'texto-msg') {
      e.preventDefault();
      e.target.form.requestSubmit();
    }
  });
  // Fechar o diálogo clicando fora dele.
  ['#gaveta', '#dialogo'].forEach((s) => {
    $(s).addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  });
  $('#gaveta').addEventListener('close', () => {
    const id = $('#gaveta').dataset.id;
    const volta = id && $(`.cartao-nome[data-id="${id}"]`);
    if (volta) volta.focus();
  });

  let temporizadorTela = null;
  window.addEventListener('resize', () => {
    clearTimeout(temporizadorTela);
    temporizadorTela = setTimeout(() => {
      if (['painel', 'funil', 'ia'].includes(CRM.S.ui.tela)) CRM.render();
    }, 200);
  });

  CRM.render();
})();
