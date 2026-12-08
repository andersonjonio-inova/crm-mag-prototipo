/*
 * Gráficos do painel: SVG e HTML simples, sem biblioteca.
 * Regras seguidas: barras de até 24px com ponta arredondada de 4px e base reta,
 * espaço de 2px entre segmentos, grade em linha fina, legenda para 2+ séries,
 * dica no passar do mouse e no foco do teclado, e tabela equivalente em cada cartão.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const RAMPA = ['#8FB8E3', '#5B95D6', '#2C72C4', '#0752A8', '#062C63'];
  const TEXTO_CLARO_A_PARTIR = 2; // índice da rampa a partir do qual o rótulo interno é branco

  /* ---------- Dica (tooltip) ---------- */
  let dicaEl = null;
  function dica() {
    if (!dicaEl) {
      dicaEl = document.createElement('div');
      dicaEl.className = 'dica';
      dicaEl.setAttribute('role', 'tooltip');
      dicaEl.hidden = true;
      document.body.appendChild(dicaEl);
    }
    return dicaEl;
  }
  // linhas: [{ valor, rotulo, cor }]
  function mostrarDica(titulo, linhas, x, y) {
    const el = dica();
    el.textContent = '';
    if (titulo) {
      const t = document.createElement('div');
      t.className = 'dica-titulo';
      t.textContent = titulo;
      el.appendChild(t);
    }
    for (const l of linhas) {
      const row = document.createElement('div');
      row.className = 'dica-linha';
      if (l.cor) {
        const k = document.createElement('span');
        k.className = 'dica-chave';
        k.style.background = l.cor;
        row.appendChild(k);
      }
      const v = document.createElement('strong');
      v.textContent = l.valor;
      row.appendChild(v);
      if (l.rotulo) {
        const r = document.createElement('span');
        r.textContent = l.rotulo;
        row.appendChild(r);
      }
      el.appendChild(row);
    }
    el.hidden = false;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let left = x + 14;
    let top = y - h - 12;
    if (left + w > window.innerWidth - 8) left = x - w - 14;
    if (top < 8) top = y + 16;
    el.style.left = Math.max(8, left) + 'px';
    el.style.top = top + 'px';
  }
  function esconderDica() {
    if (dicaEl) dicaEl.hidden = true;
  }
  function ligarDica(alvo, conteudo) {
    const aoMover = (e) => {
      const c = conteudo();
      mostrarDica(c.titulo, c.linhas, e.clientX, e.clientY);
    };
    alvo.addEventListener('pointermove', aoMover);
    alvo.addEventListener('pointerleave', esconderDica);
    alvo.addEventListener('focus', () => {
      const r = alvo.getBoundingClientRect();
      const c = conteudo();
      mostrarDica(c.titulo, c.linhas, r.left + r.width / 2, r.top);
    });
    alvo.addEventListener('blur', esconderDica);
  }

  /* ---------- Utilidades ---------- */
  function tetoBonito(max) {
    if (max <= 0) return 4;
    const exp = Math.pow(10, Math.floor(Math.log10(max)));
    for (const passo of [1, 2, 2.5, 5, 10]) {
      const teto = Math.ceil(max / (passo * exp)) * passo * exp;
      if (teto / (passo * exp) <= 5) return teto;
    }
    return Math.ceil(max / exp) * exp;
  }
  function svg(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  // Retângulo com os dois cantos de cima arredondados (base reta).
  function caminhoTopoRedondo(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }

  /* ---------- Colunas empilhadas (ou simples) ---------- */
  // dados: { categorias: [{ rotulo, titulo }], series: [{ nome, cor, valores: [] }], unidade: 'leads' }
  function colunas(container, dados) {
    container.textContent = '';
    const largura = Math.max(280, container.clientWidth || 600);
    const altura = 220;
    const m = { t: 22, r: 8, b: 28, l: 34 };
    const pw = largura - m.l - m.r;
    const ph = altura - m.t - m.b;
    const n = dados.categorias.length;
    const totais = dados.categorias.map((_, i) => dados.series.reduce((s, se) => s + se.valores[i], 0));
    const teto = tetoBonito(Math.max(...totais, 1));
    const y = (v) => m.t + ph - (v / teto) * ph;
    const slot = pw / n;
    const bw = Math.min(24, slot * 0.62);

    const el = svg('svg', { width: largura, height: altura, viewBox: `0 0 ${largura} ${altura}`, role: 'img', 'aria-label': dados.descricao || '' });
    el.classList.add('grafico-svg');

    // grade e eixo y
    const passos = 4;
    for (let i = 0; i <= passos; i++) {
      const v = (teto / passos) * i;
      const yy = Math.round(y(v)) + 0.5;
      el.appendChild(svg('line', { x1: m.l, x2: largura - m.r, y1: yy, y2: yy, class: i === 0 ? 'eixo' : 'grade' }));
      const t = svg('text', { x: m.l - 8, y: yy + 4, class: 'tick', 'text-anchor': 'end' });
      t.textContent = Number.isInteger(v) ? v.toLocaleString('pt-BR') : v.toFixed(1);
      el.appendChild(t);
    }

    // rótulos do eixo x, sem colisão
    const cada = slot < 44 ? Math.ceil(44 / slot) : 1;
    dados.categorias.forEach((c, i) => {
      if ((n - 1 - i) % cada !== 0) return;
      const t = svg('text', { x: m.l + slot * i + slot / 2, y: altura - 8, class: 'tick', 'text-anchor': 'middle' });
      t.textContent = c.rotulo;
      el.appendChild(t);
    });

    // colunas
    dados.categorias.forEach((c, i) => {
      const x = m.l + slot * i + (slot - bw) / 2;
      let acumulado = 0;
      const ultimaComValor = dados.series.map((s) => s.valores[i] > 0).lastIndexOf(true);
      dados.series.forEach((s, si) => {
        const v = s.valores[i];
        if (v <= 0) return;
        const y0 = y(acumulado);
        const y1 = y(acumulado + v);
        const gap = acumulado > 0 ? 2 : 0;
        const h = Math.max(0, y0 - y1 - gap);
        if (si === ultimaComValor) {
          el.appendChild(svg('path', { d: caminhoTopoRedondo(x, y1, bw, h, 4), fill: s.cor }));
        } else {
          el.appendChild(svg('rect', { x, y: y1, width: bw, height: h, fill: s.cor }));
        }
        acumulado += v;
      });
    });

    // rótulo direto: só o total da última coluna
    const ult = n - 1;
    const tt = svg('text', { x: m.l + slot * ult + slot / 2, y: y(totais[ult]) - 6, class: 'rotulo-direto', 'text-anchor': 'middle' });
    tt.textContent = totais[ult].toLocaleString('pt-BR');
    el.appendChild(tt);

    // alvos de interação (a fatia inteira, maior que a marca)
    const linhaFoco = svg('rect', { x: 0, y: m.t, width: slot, height: ph, class: 'faixa-foco', visibility: 'hidden' });
    el.insertBefore(linhaFoco, el.firstChild);
    dados.categorias.forEach((c, i) => {
      const alvo = svg('rect', { x: m.l + slot * i, y: m.t, width: slot, height: ph, fill: 'transparent', tabindex: 0, class: 'alvo' });
      const partes = dados.series.map((s) => `${s.nome}: ${s.valores[i]}`).join(', ');
      alvo.setAttribute('aria-label', `${c.titulo}. ${partes}. Total ${totais[i]} ${dados.unidade}.`);
      ligarDica(alvo, () => ({
        titulo: c.titulo,
        linhas: [
          ...dados.series.map((s) => ({ valor: s.valores[i].toLocaleString('pt-BR'), rotulo: s.nome, cor: s.cor })),
          ...(dados.series.length > 1 ? [{ valor: totais[i].toLocaleString('pt-BR'), rotulo: 'no total' }] : []),
        ],
      }));
      const destacar = (on) => {
        linhaFoco.setAttribute('x', m.l + slot * i);
        linhaFoco.setAttribute('visibility', on ? 'visible' : 'hidden');
      };
      alvo.addEventListener('pointerenter', () => destacar(true));
      alvo.addEventListener('pointerleave', () => destacar(false));
      alvo.addEventListener('focus', () => destacar(true));
      alvo.addEventListener('blur', () => destacar(false));
      el.appendChild(alvo);
    });

    container.appendChild(el);
  }

  /* ---------- Barras horizontais (HTML) ---------- */
  // itens: [{ rotulo, valor (número para o comprimento), texto (rótulo da ponta), dica: {titulo, linhas}, enfase, alerta }]
  function barras(container, itens, opcoes) {
    opcoes = opcoes || {};
    container.textContent = '';
    const max = opcoes.max || Math.max(...itens.map((i) => i.valor), 1);
    const lista = document.createElement('div');
    lista.className = 'barras' + (opcoes.compacta ? ' barras-compactas' : '');
    for (const item of itens) {
      const linha = document.createElement('div');
      linha.className = 'barra-linha';
      linha.tabIndex = 0;
      const rotulo = document.createElement('span');
      rotulo.className = 'barra-rotulo';
      rotulo.textContent = item.rotulo;
      if (item.alerta) {
        const a = document.createElement('span');
        a.className = 'selo-alerta';
        a.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 1.5 15 14H1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 6v3.6M8 11.6v.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
        a.appendChild(document.createTextNode(item.alerta));
        rotulo.appendChild(a);
      }
      const trilho = document.createElement('span');
      trilho.className = 'barra-trilho';
      const b = document.createElement('span');
      b.className = 'barra' + (opcoes.enfase ? (item.enfase ? ' barra-enfase' : ' barra-contexto') : '');
      b.style.width = Math.max(item.valor > 0 ? 1.5 : 0, (item.valor / max) * 100) + '%';
      trilho.appendChild(b);
      const valor = document.createElement('span');
      valor.className = 'barra-valor';
      valor.textContent = item.texto;
      linha.append(rotulo, trilho, valor);
      linha.setAttribute('aria-label', `${item.rotulo}: ${item.texto}${item.alerta ? ', ' + item.alerta : ''}`);
      if (item.dica) ligarDica(linha, () => item.dica);
      lista.appendChild(linha);
    }
    container.appendChild(lista);
  }

  /* ---------- Mapa de calor ---------- */
  // dados: { linhas: [{id, nome}], colunas: [{id, nome}], celula(l, c) -> { v (0..1) | null, texto, dica } }
  function mapaCalor(container, dados) {
    container.textContent = '';
    const grade = document.createElement('div');
    grade.className = 'mapa';
    grade.style.gridTemplateColumns = `minmax(9rem, 1.3fr) repeat(${dados.colunas.length}, minmax(5.5rem, 1fr))`;
    grade.appendChild(document.createElement('span'));
    for (const c of dados.colunas) {
      const h = document.createElement('span');
      h.className = 'mapa-cab';
      h.textContent = c.nome;
      grade.appendChild(h);
    }
    const valores = [];
    dados.linhas.forEach((l) => dados.colunas.forEach((c) => { const x = dados.celula(l, c); if (x.v != null) valores.push(x.v); }));
    const maxV = Math.max(...valores, 0.0001);
    for (const l of dados.linhas) {
      const h = document.createElement('span');
      h.className = 'mapa-linha';
      h.textContent = l.nome;
      grade.appendChild(h);
      for (const c of dados.colunas) {
        const x = dados.celula(l, c);
        const cel = document.createElement('span');
        cel.className = 'mapa-celula';
        cel.tabIndex = 0;
        if (x.v == null) {
          cel.classList.add('mapa-vazia');
          cel.textContent = x.vazio || 'sem leads';
        } else {
          const idx = Math.min(RAMPA.length - 1, Math.floor((x.v / maxV) * RAMPA.length * 0.999));
          cel.style.background = RAMPA[idx];
          cel.style.color = idx >= TEXTO_CLARO_A_PARTIR ? '#FFFFFF' : '#102B4C';
          cel.textContent = x.texto;
        }
        cel.setAttribute('aria-label', `${l.nome}, ${c.nome}: ${x.texto || x.vazio || 'sem leads'}`);
        if (x.dica) ligarDica(cel, () => x.dica);
        grade.appendChild(cel);
      }
    }
    container.appendChild(grade);

    const legenda = document.createElement('div');
    legenda.className = 'mapa-legenda';
    const ini = document.createElement('span');
    ini.textContent = '0%';
    legenda.appendChild(ini);
    for (const cor of RAMPA) {
      const s = document.createElement('span');
      s.className = 'mapa-passo';
      s.style.background = cor;
      legenda.appendChild(s);
    }
    const fim = document.createElement('span');
    fim.textContent = Math.round(maxV * 100) + '%';
    legenda.appendChild(fim);
    container.appendChild(legenda);
  }

  /* ---------- Tabela equivalente ---------- */
  function tabela(container, cabecalho, linhas, legendaTexto) {
    container.textContent = '';
    const t = document.createElement('table');
    t.className = 'tabela tabela-numeros';
    if (legendaTexto) {
      const cap = document.createElement('caption');
      cap.className = 'visualmente-oculto';
      cap.textContent = legendaTexto;
      t.appendChild(cap);
    }
    const thead = document.createElement('thead');
    const trh = document.createElement('tr');
    cabecalho.forEach((c) => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; trh.appendChild(th); });
    thead.appendChild(trh);
    const tbody = document.createElement('tbody');
    linhas.forEach((l) => {
      const tr = document.createElement('tr');
      l.forEach((v, i) => {
        const td = document.createElement(i === 0 ? 'th' : 'td');
        if (i === 0) td.scope = 'row';
        td.textContent = v;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    t.append(thead, tbody);
    container.appendChild(t);
  }

  window.Graficos = { colunas, barras, mapaCalor, tabela, esconderDica, RAMPA };
})();
