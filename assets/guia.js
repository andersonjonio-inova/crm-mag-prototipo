/*
 * Guia de primeiros passos.
 * Um passeio em capítulos: cada passo destaca uma parte da tela e explica para que ela serve.
 * Os capítulos mudam conforme o papel escolhido em "Ver como". O progresso fica salvo neste navegador,
 * separado dos dados da demonstração (restaurar os dados não apaga o que a pessoa já viu).
 */
(function () {
  'use strict';

  const CRM = window.CRM;
  const { esc, perfil, unidade, unidadeAtiva, icone } = CRM;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduzMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const proximoQuadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  /* ---------- Progresso ---------- */

  const CHAVE = 'mag-crm-guia-v1';
  const progresso = (() => {
    try { return Object.assign({ visto: false, concluidos: [] }, JSON.parse(localStorage.getItem(CHAVE))); } catch (e) { return { visto: false, concluidos: [] }; }
  })();
  function gravar() { try { localStorage.setItem(CHAVE, JSON.stringify(progresso)); } catch (e) { /* navegação privada */ } }
  function concluir(id) {
    if (!progresso.concluidos.includes(id)) progresso.concluidos.push(id);
    progresso.visto = true;
    gravar();
  }

  /* ---------- Quem vê o quê ---------- */

  const ehGestao = (p) => p.papel === 'manager' || p.papel === 'admin';
  const ehAdmin = (p) => p.papel === 'admin';
  const podeEditar = (p) => p.papel !== 'viewer';
  const nomeUnidade = () => unidade(unidadeAtiva()).nome;
  // Passos que dependem dos dados só entram na contagem quando há o que mostrar.
  const haEsfriando = (p) => CRM.negociosDaUnidade(p, unidadeAtiva()).some((n) => n.frente === CRM.S.ui.frente && n.status === 'aberto' && CRM.esfriando(n));

  /* ---------- Preparar a tela de cada passo ---------- */

  const gaveta = () => $('#gaveta');
  function fecharGaveta() { const g = gaveta(); if (g.open) g.close(); }
  function naTela(tela, extra) {
    fecharGaveta();
    const ui = CRM.S.ui;
    const diferente = ui.tela !== tela || Object.keys(extra || {}).some((k) => ui[k] !== extra[k]);
    if (diferente) CRM.ir(Object.assign({ tela }, extra));
  }

  // Um negócio com conversa escrita à mão, da unidade que a pessoa está vendo.
  const DESTAQUES = { an: ['d-patricia', 'd-sandra', 'd-roberto'], ac: ['d-renata', 'd-eduardo', 'd-luciana'] };
  function negocioDestaque() {
    for (const id of DESTAQUES[unidadeAtiva()] || []) {
      const n = CRM.abrirNegocio(id);
      if (n && n.status === 'aberto') return n;
    }
    return CRM.negociosDaUnidade(perfil(), unidadeAtiva()).find((n) => n.status === 'aberto') || null;
  }

  function prepFunil() {
    const ui = CRM.S.ui;
    const fl = ui.funilFiltros || {};
    const filtrado = ui.busca || ui.soMeus || Object.values(fl).some(Boolean);
    ui.busca = '';
    ui.soMeus = false;
    ui.funilFiltros = { chance: false, esfriando: false, aguardando: false };
    if (filtrado && ui.tela === 'funil') { fecharGaveta(); CRM.render(); } else naTela('funil');
  }
  function prepCard() {
    const n = negocioDestaque();
    if (!n) return;
    const g = gaveta();
    if (g.open && g.dataset.id === n.id) return;
    naTela('funil', { frente: n.frente });
    CRM.ui.abrirGaveta(n.id);
  }
  function prepConversa(verConversa) {
    return () => {
      const n = negocioDestaque();
      fecharGaveta();
      CRM.S.ui.filtroConversas = 'todas';
      CRM.ui.mostrarConversa(n ? n.id : null, verConversa);
    };
  }
  async function prepSugestao() {
    prepConversa(true)();
    if (!$('[data-acao="sugerir"]')) return;
    const caixa = $('.assistencia');
    if (!caixa) CRM.ui.sugerir();
    if (!caixa || caixa.getAttribute('aria-busy')) await esperar(reduzMovimento() ? 250 : 850);
  }
  function prepCampanhas() {
    const ui = CRM.S.ui;
    const editando = !!ui.campanhaEditando;
    ui.campanhaEditando = null;
    if (editando && ui.tela === 'campanhas') { fecharGaveta(); CRM.render(); } else naTela('campanhas');
  }
  function prepEditorCampanha() {
    naTela('campanhas');
    if (!CRM.S.ui.campanhaEditando) {
      if (!CRM.campanhas.editar('cp1')) CRM.campanhas.nova();
      CRM.render();
    }
  }

  /* ---------- Conteúdo ---------- */

  const nomesDoMenu = () => {
    const nomes = $$('#trilho .menu-item').map((b) => b.querySelector('span').textContent.trim());
    return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes.join('');
  };

  const CAPITULOS = [
    {
      id: 'basico', nome: 'O básico', resumo: 'Menu, unidade e como trocar de pessoa no protótipo.',
      preparar: fecharGaveta,
      passos: [
        { alvo: '#trilho .menu', titulo: 'Menu principal',
          texto: () => `Aqui ficam as telas do seu papel: ${nomesDoMenu()}. Clique em uma delas para trocar de tela.` },
        { alvo: '#trilho .menu-item[data-tela="conversas"]', titulo: 'Famílias esperando resposta',
          texto: 'Quando aparece um número amarelo em Conversas, é a quantidade de famílias que mandaram mensagem e ainda aguardam a equipe.' },
        { alvo: '#trilho .unidade-atual',
          titulo: (p) => (ehAdmin(p) ? 'Trocar de unidade' : 'Sua unidade'),
          texto: (p) => (ehAdmin(p)
            ? 'Como diretoria, você escolhe aqui qual unidade quer ver. A equipe de cada unidade só enxerga as próprias famílias.'
            : `Tudo o que aparece no sistema é do ${nomeUnidade()}. Uma família de outra unidade não aparece em busca, lista nem campanha.`) },
        { alvo: '#topo .ver-como', titulo: 'Ver como, só no protótipo',
          texto: 'Troca a pessoa que está usando o sistema, para você ver o que cada papel enxerga. No CRM de verdade, cada pessoa entra com o próprio login.' },
        { alvo: '#topo [data-acao="abrir-guia"]', titulo: 'Guia e Roteiro',
          texto: 'O Guia volta a qualquer capítulo deste passeio. O Roteiro, ao lado, lista os requisitos da MAG um a um, com um botão para ver cada um funcionando.' },
      ],
    },
    {
      id: 'meudia', nome: 'Meu dia', resumo: 'A fila do dia, com o motivo de cada família estar nela.', tela: 'meudia', para: (p) => p.papel !== 'admin',
      preparar: () => naTela('meudia'),
      pratica: 'clique no botão da primeira família da lista e resolva o que ela precisa.',
      passos: [
        { alvo: '.meudia-resumo', titulo: (p) => (ehGestao(p) ? 'O dia da equipe em uma tela' : 'Seu dia em uma tela'),
          texto: (p) => (ehGestao(p)
            ? 'A fila mostra a equipe inteira da unidade: aprovações pendentes, quem espera resposta, a agenda de hoje, os próximos passos e quem está esfriando. Os números levam direto a cada lista.'
            : 'Ao entrar, o CRM mostra o que fazer hoje, em ordem: quem espera resposta, a agenda de hoje, os próximos passos e quem está esfriando. Os números levam direto a cada lista.') },
        { alvo: '.meudia-meta', opcional: true, titulo: 'Meta do mês',
          texto: 'Matrículas feitas, a meta e a previsão no ritmo das últimas quatro semanas. A parte listrada da barra é a previsão; o traço escuro marca a meta.' },
        { alvo: '#secao-aprovacoes', para: (p) => p.papel === 'manager', opcional: true, titulo: 'Aprovações',
          texto: 'Pedidos de bolsa ou desconto que a equipe encaminhou. Abra o card para aprovar ou recusar: a decisão fica no registro de auditoria.' },
        { alvo: '#secao-mencoes', opcional: true, se: (p) => CRM.comp.mencoesPara(p, unidadeAtiva()).length > 0, titulo: 'Menções para você',
          texto: 'Quando alguém da equipe chama você com @ numa nota interna, a conversa aparece aqui até você responder.' },
        { alvo: () => $('.meudia-secao .tarefa .tarefa-principal'), opcional: true, titulo: 'Por que esta família, e por que agora',
          texto: 'Cada item diz por que está na lista e, na faixa azul, o que pesa a favor e contra a matrícula. A IA explica; quem decide é você.' },
        { alvo: () => $('.meudia-secao .tarefa .tarefa-acao'), opcional: true, titulo: 'Um clique para agir',
          texto: 'O botão leva direto à conversa ou ao card. Quando a família é atendida, ela sai da lista.' },
      ],
    },
    {
      id: 'funil', nome: 'Funil', resumo: 'As frentes, as etapas e o que cada card mostra.', tela: 'funil',
      preparar: prepFunil,
      pratica: 'arraste um card para a etapa seguinte e depois clique em “Desfazer” no aviso que aparece embaixo.',
      passos: [
        { alvo: '.abas-frentes', titulo: 'Uma aba por frente',
          texto: 'Cada frente da MAG tem o próprio funil, com etapas, nomes e motivos de perda próprios. O MAG PAS também tem o seu. Cada unidade vê só as frentes que oferece: o Colégio MAG fica em Águas Claras e o Curso Seleção na Asa Norte. O Prep. Colégios Militares usa o Método Turbo, e o card mostra a turma pela série. O número na aba é quantos negócios estão em aberto.' },
        { alvo: () => [$('.percurso'), ...$$('.coluna-cab')], titulo: 'Etapas da jornada',
          texto: 'Cada coluna é uma etapa, e a linha no alto sobe até a matrícula, marcada em amarelo. Arraste um card para mudar de etapa. Durante o arraste aparece embaixo a área “Perdido”, que pede o motivo da perda.' },
        { alvo: '.coluna:not(.coluna-ganho) .cartao', titulo: 'O card',
          texto: 'Cada card é uma família. Mostra o responsável, o aluno, a chance de matrícula e, no canto, as iniciais de quem atende. Clique no nome para abrir a jornada completa.' },
        { alvo: '.coluna:not(.coluna-ganho) .cartao .proximo', opcional: true, titulo: 'Próximo passo',
          texto: 'O ponto amarelo marca a próxima ação combinada com a família e o prazo dela. Quando o prazo passa, o texto fica vermelho: “atrasado”.' },
        { alvo: '.cartao-frio', opcional: true, se: haEsfriando, titulo: 'Esfriando',
          texto: 'Cada etapa tem um prazo. Se a família fica parada além dele, sem conversa, o card ganha o selo “Esfriando”: é a hora de retomar o contato.' },
        { alvo: '.funil-visoes', titulo: 'Visões e campos do card',
          texto: 'Escolha uma visão da equipe, como “Perto de fechar”, ou combine os filtros rápidos e salve a sua. Em “Campos do card”, cada pessoa decide o que o card mostra, com modo compacto. No Colégio MAG e no Prep. Colégios Militares, o filtro “Turma complementar” junta quem tem Fênix, Aceleração ou Reforço em aberto. No alto de cada coluna, a soma das mensalidades de referência.' },
        { alvo: '.funil-ferramentas', titulo: 'Buscar e cadastrar',
          texto: (p) => (podeEditar(p)
            ? 'Busque pela família ou pelo aluno, mostre só os seus cards ou cadastre um contato novo. O cadastro pede só nome, WhatsApp, frente e série.'
            : 'Busque pela família ou pelo aluno, ou mostre só os cards de uma pessoa.') },
      ],
    },
    {
      id: 'card', nome: 'Card da família', resumo: 'A jornada completa: etapa, follow-up, IA e histórico.',
      preparar: prepCard,
      pratica: 'escreva uma anotação e veja ela entrar na linha do tempo.',
      passos: [
        { alvo: '#gaveta .gaveta-cab', lado: 'esquerda', titulo: 'A jornada de uma família',
          texto: 'Abrir um card mostra tudo sobre a família sem sair do funil: frente, aluno, conversa, anotações e histórico.' },
        { alvo: '#gaveta .nota-topo', lado: 'esquerda', opcional: true, titulo: 'Anotação fixada',
          texto: 'O que ninguém pode esquecer fica no topo do card e aparece também no funil. Qualquer anotação pode ser fixada ou desafixada.' },
        { alvo: '#gaveta .gaveta-situacao', lado: 'esquerda', titulo: 'Etapa e chance',
          texto: 'Mude a etapa por este campo, que também funciona pelo teclado. A chance de matrícula ajuda a decidir quem atender primeiro.' },
        { alvo: '#gaveta .bloco-proximo', lado: 'esquerda', opcional: true, titulo: 'Próximo passo e follow-up',
          texto: 'Se a família não responder até o prazo, o sistema envia uma mensagem curta de retomada. Você vê o texto antes e pode pausar.' },
        { alvo: '#gaveta section[aria-labelledby="g-docs"]', lado: 'esquerda', opcional: true, titulo: 'Documentos da matrícula',
          texto: 'Na etapa final, a lista do que a secretaria já recebeu. O card no funil mostra quantos faltam.' },
        { alvo: '#gaveta section[aria-labelledby="g-turmas"]', lado: 'esquerda', opcional: true, titulo: 'Turmas complementares',
          texto: 'No Colégio MAG e no Prep. Colégios Militares, a Turma Fênix, a Turma de Aceleração e o Reforço entram no card. Só aparecem as que cabem na série, com o que a trilha do MAG indica agora e no ano seguinte. Quando a família dá o sinal na conversa, a IA sugere a turma e mostra de onde tirou.' },
        { alvo: '#gaveta section[aria-labelledby="g-ia"]', lado: 'esquerda', titulo: 'Perfil preenchido pela IA',
          texto: 'A IA lê a conversa e anota série, escola, objetivo e outras informações. O ✦ marca o que ela preencheu e diz de onde veio, como “lido na mensagem de 12/11, 14h”. Corrija um campo e ele fica com o seu nome: a IA não o troca mais.' },
        { alvo: '#gaveta [data-acao="resumir"]', lado: 'esquerda', titulo: 'Resumir com a IA',
          texto: 'Quem é a família, o que procura, o que pede atenção e o próximo passo, em poucas linhas. Na transferência entre unidades, o resumo vai junto.' },
        { alvo: '#gaveta section[aria-labelledby="g-tempo"]', lado: 'esquerda', titulo: 'Linha do tempo',
          texto: 'Cada evento mostra quem fez: o nome da pessoa, a IA ou o sistema, no automático. Use os filtros para ver só o que a IA fez.' },
        { alvo: '#gaveta .gaveta-rodape', lado: 'esquerda', opcional: true, titulo: 'Fechar a jornada',
          texto: (p) => (ehGestao(p)
            ? 'Registre a matrícula, marque como perdido (o motivo é obrigatório) ou troque de frente, o que não conta como perda. A gerência também transfere a família para outra unidade, com registro na auditoria.'
            : 'Registre a matrícula, marque como perdido (o motivo é obrigatório) ou troque de frente, o que não conta como perda.') },
      ],
    },
    {
      id: 'conversas', nome: 'Conversas e IA', resumo: 'O WhatsApp da unidade e a IA que sugere respostas.', tela: 'conversas',
      preparar: prepConversa(true),
      pratica: 'clique em “Simular resposta da família” e peça uma nova sugestão.',
      passos: [
        { alvo: '.lista-conversas', preparar: prepConversa(false), lado: 'direita', titulo: 'Fila de conversas',
          texto: 'As conversas do WhatsApp da unidade, das mais recentes para as mais antigas. O filtro “Aguardando resposta” mostra só quem falou por último e espera a equipe.' },
        { alvo: '.conversa-cab', titulo: 'A conversa aberta',
          texto: 'O cabeçalho mostra a frente, a etapa e o aluno. “Abrir card” leva para a jornada completa da família.' },
        { alvo: '[data-acao="sugerir"]', opcional: true, titulo: 'Sugerir resposta',
          texto: 'A IA escreve um rascunho curto a partir da conversa e da base de conhecimento da unidade. Nada é enviado sem você.' },
        { alvo: '.assistencia', preparar: prepSugestao, opcional: true, lado: 'esquerda', titulo: 'Revise antes de enviar',
          texto: 'Cada mensagem da sugestão pode ser editada. Se a família pedir bolsa, desconto ou vaga garantida, a IA não promete nada: mostra um alerta e oferece pedir a aprovação da gerente.' },
        { alvo: '.compositor', opcional: true, titulo: 'Escrever e responder',
          texto: 'Enter envia e Shift+Enter quebra a linha. Áudios da família chegam com a transcrição, e a IA lê o que foi dito.' },
        { alvo: '.compositor-modos', opcional: true, titulo: 'Nota interna',
          texto: 'Em “Nota interna”, você escreve para a equipe, e a família não vê. Chame alguém com @: a pessoa vê a menção no Meu dia.' },
        { alvo: '.rapidas', opcional: true, titulo: 'Respostas rápidas',
          texto: 'Textos prontos e arquivos aprovados pela coordenação: o edital em PDF, o vídeo da unidade e o folder do Método Turbo.' },
      ],
    },
    {
      id: 'agenda', nome: 'Agenda', resumo: 'Prova de Bolsas, visitas e diagnósticos.', tela: 'agenda',
      preparar: () => naTela('agenda'),
      pratica: () => (unidadeAtiva() === 'an'
        ? 'abra a conversa da Camila, clique em “Simular resposta da família” e depois em “Sugerir resposta”. A IA oferece a vaga de sábado e reserva ao enviar.'
        : 'numa conversa, quando a família pedir um dia, peça uma sugestão à IA: ela oferece uma vaga desta agenda e reserva ao enviar.'),
      passos: [
        { alvo: '.agenda-prova', titulo: 'Prova de Bolsas',
          texto: 'Cada família agenda a sua Prova de Bolsas. Aqui ficam as provas da semana e as vagas livres. Na véspera, às 18h, a família recebe as orientações do dia.' },
        { alvo: '.agenda-semana', titulo: 'A semana da unidade',
          texto: 'Cada dia mostra os horários da unidade, com as vagas livres: Prova de Bolsas, visita ao Colégio, diagnóstico do Curso Seleção e aula experimental do PAS. O nome do tipo está escrito em cada horário; a cor da borda ajuda a achar mais rápido.' },
        { alvo: () => $('.agenda-reserva'), opcional: true, titulo: 'Reservas e lembretes',
          texto: 'O nome leva ao card da família. O sino mostra quando sai o lembrete automático da véspera, e “Reservada pela IA” marca o que a IA agendou na conversa.' },
        { alvo: '.agenda-barra', titulo: 'Semana e filtro',
          texto: 'Veja a próxima semana ou só as suas reservas. Quando a família pede um dia na conversa, a IA procura a vaga aqui.' },
      ],
    },
    {
      id: 'contatos', nome: 'Contatos', resumo: 'Busca e autorização para receber avisos.', tela: 'contatos',
      preparar: () => naTela('contatos', { buscaContatos: '' }),
      pratica: () => `procure por “${unidadeAtiva() === 'an' ? 'Renata' : 'Patrícia'}”, uma família da outra unidade, e veja que ela não aparece.`,
      passos: [
        { alvo: '.busca-larga', titulo: 'Encontrar uma família',
          texto: () => `Busque pelo nome do responsável, do aluno ou por parte do telefone. A busca olha só o ${nomeUnidade()}.` },
        { alvo: () => [$('.tabela thead'), $('.tabela tbody tr:nth-child(3)')], titulo: 'Lista de contatos',
          texto: 'A coluna Avisos mostra quem autorizou receber mensagens de campanha. Quem não autorizou ou pediu para sair fica fora de qualquer envio.' },
      ],
    },
    {
      id: 'campanhas', nome: 'Campanhas', resumo: 'Avisos só da unidade e só para quem autorizou.', tela: 'campanhas', para: ehGestao,
      preparar: prepCampanhas,
      pratica: 'mude o público para “Todos os contatos das frentes” e veja o resumo mudar.',
      passos: [
        { alvo: '.tabela-rolagem', titulo: 'Campanhas da unidade',
          texto: 'Só a gerência cria campanhas. Cada uma alcança apenas famílias desta unidade que autorizaram receber avisos.' },
        { alvo: '.editor-resumo', preparar: prepEditorCampanha, lado: 'esquerda', titulo: 'Quem recebe',
          texto: 'Antes de agendar, o resumo mostra quantas famílias recebem, quantas ficam de fora e por quê, e o custo estimado.' },
        { alvo: '.previa-mensagem', preparar: prepEditorCampanha, titulo: 'Modelo aprovado',
          texto: 'As mensagens usam modelos aprovados pela Meta para o WhatsApp oficial e sempre oferecem a opção de sair da lista.' },
      ],
    },
    {
      id: 'painel', nome: (p) => (ehAdmin(p) ? 'Painel do grupo' : 'Painel da unidade'), resumo: 'Os indicadores da jornada, do lead à matrícula.', tela: 'painel', para: ehGestao,
      preparar: () => naTela('painel'),
      pratica: 'troque o período para 90 dias e compare as frentes.',
      passos: [
        { alvo: '.filtros', titulo: 'Filtros',
          texto: (p) => (ehAdmin(p)
            ? 'Escolha o período e a frente, e veja as duas unidades juntas ou uma de cada vez.'
            : 'Escolha o período e a frente. Os números são só desta unidade.') },
        { alvo: '[data-acao="abrir-boletim"]', titulo: 'Boletim das 21h',
          texto: (p) => `Prévia do resumo que ${ehAdmin(p) ? 'a diretoria' : 'a gerência'} recebe no celular todo dia às 21h: números do dia, meta do mês e o que pede atenção. Cada matrícula também avisa na hora.` },
        { alvo: '.pergunte', titulo: 'Pergunte ao CRMAG',
          texto: 'Escreva uma pergunta em português, como “Quantos leads dos Colégios Militares chegaram esta semana?”. A resposta traz o número, um gráfico e como foi calculada. Nunca mostra nomes ou telefones, e só responde sobre o que você já pode ver.' },
        { alvo: '.metas', titulo: 'Meta do mês',
          texto: (p) => `Matrículas feitas, previsão no ritmo das últimas quatro semanas e a meta, ${ehAdmin(p) ? 'por unidade e por frente' : 'por frente e por pessoa'}. O selo diz se deve bater, se está perto ou abaixo do ritmo.` },
        { alvo: '.alertas-painel', para: ehAdmin, opcional: true, se: () => CRM.S.alertas.some((a) => !a.resolvido), titulo: 'Família repetida entre unidades',
          texto: 'Quando um número cadastrado numa unidade já existe na outra, só a diretoria recebe o aviso, com o telefone mascarado.' },
        { alvo: '.painel-subtitulo + .kpis', titulo: 'Os números do período',
          texto: 'Leads captados, matrículas, conversão e tempo até a matrícula. As setas comparam com o período anterior.' },
        { alvo: 'section[aria-labelledby="g-custo-t"]', titulo: 'Custo por matrícula',
          texto: 'Ao lado da conversão por origem, quanto custou cada matrícula em cada canal. O investimento é de exemplo; no produto, vem do que a MAG lança por mês.' },
        { alvo: 'section[aria-labelledby="g-satisfacao-t"]', titulo: 'Satisfação',
          texto: 'Depois de cada matrícula, a família responde de 1 a 5 pelo WhatsApp. Aqui ficam a média, as notas e quantas famílias responderam.' },
        { alvo: 'section[aria-labelledby="g-abandono-t"]', titulo: 'Onde as famílias desistem',
          texto: 'Mostra quantos leads chegam a cada etapa, frente por frente. A etapa com a maior queda ganha um alerta.' },
        { alvo: 'section[aria-labelledby="g-gargalos-t"]', titulo: 'Gargalos',
          texto: 'Tempo médio parado em cada etapa, comparado com o prazo combinado. As barras destacadas estão acima do prazo.' },
        { alvo: 'section[aria-labelledby="g-turmas-t"]', titulo: 'Turmas complementares',
          texto: 'Quantas vezes a Fênix, a Aceleração e o Reforço foram indicados, quantas viraram matrícula e quanto isso soma por mês. Também mostra quanto veio de sugestão da IA.' },
        { alvo: 'section[aria-labelledby="g-perdas-t"] [data-acao="alternar-tabela"]', titulo: 'Ver tabela',
          texto: 'Todo gráfico tem a versão em tabela, para conferir os números exatos ou ler com leitor de tela.' },
        { alvo: 'section[aria-labelledby="g-equipe-t"]', titulo: 'Desempenho das equipes',
          texto: 'Quantos leads cada pessoa recebeu no período e o que aconteceu com eles.' },
      ],
    },
    {
      id: 'ia', nome: (p) => (ehAdmin(p) ? 'IA' : 'IA da unidade'), resumo: 'Qualidade das sugestões, base de conhecimento e sala de testes.', tela: 'ia', para: ehGestao,
      preparar: () => naTela('ia'),
      pratica: 'aprove “Transporte escolar” e teste “Vocês têm transporte escolar?” na sala de testes.',
      passos: [
        { alvo: '.ia-qualidade .kpis', titulo: 'Como a IA está indo',
          texto: 'Quanto das sugestões a equipe envia sem mexer, quantas promessas a IA se recusou a fazer e quantas vezes disse que ia confirmar em vez de inventar.' },
        { alvo: () => $('.lacuna'), titulo: 'O que a base não sabe',
          texto: 'A IA agrupa as perguntas que ficaram sem resposta e propõe um texto. Só entra na base quando a gerência aprova, e a aprovação fica no registro de auditoria.' },
        { alvo: '.sala-testes', titulo: 'Sala de testes',
          texto: 'Escreva como uma família e veja o que a IA responderia, a regra aplicada e a checagem: até 3 frases, uma pergunta por vez, nenhuma promessa. Nada é enviado.' },
        { alvo: '.ia-regras', titulo: 'Regras e limites',
          texto: 'A IA trabalha como copiloto: sugere, e a equipe envia. As regras proíbem prometer bolsa, desconto ou vaga, e o teto de gasto evita surpresa na conta.' },
      ],
    },
    {
      id: 'config', nome: 'Configurações', resumo: 'Papéis, funis, telas ocultas e auditoria.', tela: 'config', para: ehGestao,
      preparar: () => naTela('config'),
      pratica: 'abra uma frente em “Funis” e confira o prazo de cada etapa.',
      passos: [
        { alvo: 'section[aria-labelledby="cfg-papeis"]', titulo: 'Papéis',
          texto: 'Quatro papéis com permissões claras. Cada cartão lista o que a pessoa pode e o que não pode fazer.' },
        { alvo: 'section[aria-labelledby="cfg-funis"]', titulo: 'Funis por frente',
          texto: 'Etapas, prazo de esfriamento e motivos de perda de cada frente. Abra uma frente para ver os detalhes.' },
        { alvo: 'section[aria-labelledby="cfg-aud"]', titulo: 'Registro de auditoria',
          texto: 'Transferências, aprovações, cadastros e campanhas ficam registrados com quem fez, o quê e quando.' },
      ],
    },
  ];

  const valor = (x, p) => (typeof x === 'function' ? x(p) : x);

  /* ---------- Estado do passeio ---------- */

  const est = { modo: null, caps: [], cap: 0, passo: 0, dir: 1, geracao: 0 };
  const dlg = $('#guia');
  dlg.innerHTML = '<div class="guia-foco" aria-hidden="true" hidden></div><section class="guia-balao"></section>';
  dlg.setAttribute('aria-labelledby', 'guia-titulo');
  dlg.setAttribute('aria-describedby', 'guia-texto');
  const foco = $('.guia-foco', dlg);
  const balao = $('.guia-balao', dlg);

  function capitulosDoPerfil() {
    const p = perfil();
    return CAPITULOS
      .filter((c) => !c.para || c.para(p))
      .map((c) => Object.assign({}, c, { passos: c.passos.filter((s) => (!s.para || s.para(p)) && (!s.se || s.se(p))) }))
      .filter((c) => c.passos.length);
  }

  function abrirDialogo() {
    if (!dlg.open) dlg.showModal();
    document.body.classList.add('guia-aberto');
  }
  function sair(opcoes) {
    est.geracao++;
    progresso.visto = true;
    gravar();
    if (dlg.open) dlg.close();
    document.body.classList.remove('guia-aberto');
    est.modo = null;
    if (opcoes && opcoes.aviso) CRM.avisar(opcoes.aviso);
    const voltar = !gaveta().open && $('#topo [data-acao="abrir-guia"]');
    if (voltar) voltar.focus();
  }

  /* ---------- Desenho ---------- */

  // A trilha do passo: a mesma linha que sobe no funil, terminando no marcador amarelo.
  function trilha(i, n) {
    if (n < 2) return '';
    const passo = 18;
    const w = (n - 1) * passo + 14;
    const pts = Array.from({ length: n }, (_, k) => [7 + k * passo, 15 - (k / (n - 1)) * 8]);
    const linha = (ate) => pts.slice(0, ate + 1).map((q) => q.join(',')).join(' ');
    const pontos = pts.map(([x, y], k) => (k < i
      ? `<circle cx="${x}" cy="${y}" r="3.5" class="feito"/>`
      : k === i ? `<circle cx="${x}" cy="${y}" r="5" class="atual"/>` : `<circle cx="${x}" cy="${y}" r="3.5" class="falta"/>`)).join('');
    return `<svg class="guia-trilha" width="${w}" height="22" viewBox="0 0 ${w} 22" aria-hidden="true" focusable="false">
      <polyline points="${linha(n - 1)}" class="trilha-base"/><polyline points="${linha(i)}" class="trilha-feita"/>${pontos}</svg>`;
  }

  function cabecalho(rotulo, contagem) {
    return `<div class="guia-cab">
      <p class="guia-capitulo">${esc(rotulo)}${contagem ? ` <span class="guia-contagem">${esc(contagem)}</span>` : ''}</p>
      <button type="button" class="btn-icone guia-fechar" data-guia="sair" aria-label="Sair do guia">${icone('fechar', 18)}</button>
    </div>`;
  }

  function htmlMenu() {
    const p = perfil();
    const caps = est.caps;
    const feitos = caps.filter((c) => progresso.concluidos.includes(c.id)).length;
    const telaAtual = CRM.S.ui.tela;
    const papel = CRM.D.PAPEIS[p.papel].nome.toLowerCase();
    return `${cabecalho('Guia do CRM')}
      <h2 id="guia-titulo">Conheça o CRMAG</h2>
      <p id="guia-texto">Um passeio pelas partes do sistema, com o que cada uma faz e quando usar. Os capítulos são curtos: faça todos agora ou só o que precisar.</p>
      <p class="guia-quem">Você está vendo como <strong>${esc(p.nome)}</strong>, ${esc(papel)}${ehAdmin(p) ? ' do grupo' : ` do ${esc(nomeUnidade())}`}.${ehGestao(p) ? '' : ' As telas da gerência (Campanhas, Painel, IA e Configurações) entram no guia quando você escolhe Juliana ou Helena em “Ver como”.'}</p>
      <ol class="guia-capitulos">${caps.map((c, i) => {
        const feito = progresso.concluidos.includes(c.id);
        return `<li><button type="button" class="guia-cap ${feito ? 'feito' : ''}" data-guia="capitulo" data-i="${i}">
          <span class="guia-cap-num" aria-hidden="true">${feito ? icone('ok', 16) : i + 1}</span>
          <span class="guia-cap-texto"><span class="guia-cap-nome">${esc(valor(c.nome, p))}</span>
            <span class="guia-cap-resumo">${esc(c.resumo)}${c.tela && c.tela === telaAtual ? ' <span class="guia-aqui">Tela atual</span>' : ''}</span></span>
          <span class="guia-cap-meta">${feito ? 'Visto' : `${c.passos.length} passos`}</span>
        </button></li>`;
      }).join('')}</ol>
      <div class="guia-acoes">
        <button type="button" class="btn-texto" data-guia="sair">${progresso.visto ? 'Fechar' : 'Agora não'}</button>
        <span class="guia-espaco"></span>
        <button type="button" class="btn-primario" data-guia="comecar">${feitos === 0 ? 'Começar pelo início' : feitos === caps.length ? 'Recomeçar do início' : 'Continuar de onde parei'}</button>
      </div>`;
  }

  function htmlPasso(cap, passo, i, n) {
    const p = perfil();
    const ultimoDoCap = i === n - 1;
    const ultimoGeral = ultimoDoCap && est.cap === est.caps.length - 1;
    const temAnterior = est.cap > 0 || i > 0;
    const pratica = ultimoDoCap && cap.pratica ? valor(cap.pratica, p) : '';
    return `${cabecalho(valor(cap.nome, p), `passo ${i + 1} de ${n}`)}
      <div class="guia-conteudo" aria-live="polite">
        <h2 id="guia-titulo">${esc(valor(passo.titulo, p))}</h2>
        <p id="guia-texto">${esc(valor(passo.texto, p))}</p>
        ${pratica ? `<p class="guia-pratica"><strong>Para praticar:</strong> ${esc(pratica)} <button type="button" class="btn-texto" data-guia="experimentar">Experimentar agora</button></p>` : ''}
      </div>
      ${trilha(i, n)}
      <div class="guia-acoes">
        <button type="button" class="btn-texto" data-guia="menu">Capítulos</button>
        <span class="guia-espaco"></span>
        ${temAnterior ? '<button type="button" class="btn" data-guia="voltar">Voltar</button>' : ''}
        <button type="button" class="btn-primario" data-guia="proximo">${ultimoGeral ? 'Concluir' : ultimoDoCap ? 'Próximo capítulo' : 'Próximo'}</button>
      </div>`;
  }

  function htmlFinal() {
    const p = perfil();
    const tarefas = ehGestao(p) ? [
      'No Painel, pergunte “Vamos bater a meta do mês?” e abra “Como calculei”.',
      `Em ${ehAdmin(p) ? 'IA' : 'IA da unidade'}, aprove uma resposta para a base e teste na sala de testes.`,
      'Abra o Boletim das 21h e veja o que pede atenção hoje.',
    ] : [
      'Em Meu dia, resolva a primeira família da lista.',
      unidadeAtiva() === 'an' ? 'Na conversa da Camila, deixe a IA agendar a Prova de Bolsas e confira na Agenda.' : 'Abra uma conversa e peça uma sugestão à IA.',
      'Arraste um card para a etapa seguinte e use “Desfazer”.',
    ];
    return `${cabecalho('Guia do CRM')}
      <h2 id="guia-titulo">Pronto, você já conhece o CRMAG</h2>
      <p id="guia-texto">Para fixar, experimente três coisas:</p>
      <ol class="guia-tarefas">${tarefas.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      <p class="nota">O Guia continua no alto da tela, ao lado do Roteiro.</p>
      <div class="guia-acoes">
        <button type="button" class="btn-texto" data-guia="menu">Ver capítulos</button>
        <span class="guia-espaco"></span>
        <button type="button" class="btn-primario" data-guia="sair">Fechar o guia</button>
      </div>`;
  }

  /* ---------- Posição do destaque e do balão ---------- */

  function elementosDoAlvo(passo) {
    let a = typeof passo.alvo === 'function' ? passo.alvo() : passo.alvo;
    if (typeof a === 'string') a = $(a);
    const lista = Array.isArray(a) ? a : [a];
    return lista.filter((el) => el && el.getClientRects().length && el.getBoundingClientRect().width > 0);
  }

  // A parte do elemento que aparece de fato: corta pelo que as áreas com rolagem (gaveta, quadro, lista) escondem.
  function recorte(el) {
    const r = el.getBoundingClientRect();
    let box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (/(auto|scroll|hidden)/.test(cs.overflowX + ' ' + cs.overflowY)) {
        const ar = a.getBoundingClientRect();
        box = { left: Math.max(box.left, ar.left), top: Math.max(box.top, ar.top), right: Math.min(box.right, ar.right), bottom: Math.min(box.bottom, ar.bottom) };
      }
    }
    return box.right > box.left && box.bottom > box.top ? box : null;
  }

  function retanguloVisivel(els) {
    const rs = els.map(recorte).filter(Boolean);
    if (!rs.length) return null;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const r = {
      left: Math.max(Math.min(...rs.map((x) => x.left)) - 6, 4),
      top: Math.max(Math.min(...rs.map((x) => x.top)) - 6, 4),
      right: Math.min(Math.max(...rs.map((x) => x.right)) + 6, vw - 4),
      bottom: Math.min(Math.max(...rs.map((x) => x.bottom)) + 6, vh - 4),
    };
    return r.right - r.left > 8 && r.bottom - r.top > 8 ? r : null;
  }

  function centralizar() {
    dlg.classList.add('sem-alvo');
    foco.hidden = true;
    balao.style.cssText = '';
  }

  function posicionar(passo) {
    const r = retanguloVisivel(elementosDoAlvo(passo));
    if (!r) return centralizar();
    dlg.classList.remove('sem-alvo');
    foco.hidden = false;
    Object.assign(foco.style, { left: r.left + 'px', top: r.top + 'px', width: r.right - r.left + 'px', height: r.bottom - r.top + 'px' });

    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const estreito = vw < 600;
    const w = estreito ? vw - 16 : Math.min(380, vw - 24);
    balao.style.cssText = `width:${w}px;left:0;top:0;visibility:hidden`;
    const h = balao.offsetHeight;
    const lim = (v, min, max) => Math.max(min, Math.min(v, max));
    let pos;
    if (estreito) {
      // No celular o balão vira uma folha: embaixo, ou em cima se o destaque estiver na metade de baixo.
      pos = { left: 8, top: (r.top + r.bottom) / 2 > vh / 2 ? 8 : vh - h - 8 };
    } else {
      const lados = {
        baixo: () => vh - r.bottom >= h + 20 && { left: lim(r.left, 12, vw - w - 12), top: r.bottom + 12 },
        cima: () => r.top >= h + 20 && { left: lim(r.left, 12, vw - w - 12), top: r.top - h - 12 },
        esquerda: () => r.left >= w + 20 && { left: r.left - w - 12, top: lim(r.top, 12, vh - h - 12) },
        direita: () => vw - r.right >= w + 20 && { left: r.right + 12, top: lim(r.top, 12, vh - h - 12) },
      };
      const ordem = [passo.lado, 'baixo', 'cima', 'direita', 'esquerda'].filter(Boolean);
      for (const lado of ordem) { pos = lados[lado](); if (pos) break; }
      if (!pos) pos = { left: vw - w - 16, top: vh - h - 16 };
    }
    balao.style.cssText = `width:${w}px;left:${Math.round(pos.left)}px;top:${Math.round(Math.max(8, pos.top))}px`;
  }

  /* ---------- Navegação ---------- */

  function mostrarMenu() {
    est.geracao++;
    est.modo = 'menu';
    est.caps = capitulosDoPerfil();
    dlg.classList.remove('sem-alvo');
    dlg.classList.add('modo-centro');
    foco.hidden = true;
    balao.className = 'guia-balao guia-menu';
    balao.style.cssText = '';
    balao.innerHTML = htmlMenu();
    abrirDialogo();
    const b = $('[data-guia="comecar"]', balao);
    if (b) b.focus();
  }

  function mostrarFinal() {
    est.geracao++;
    est.modo = 'final';
    dlg.classList.add('modo-centro');
    foco.hidden = true;
    balao.className = 'guia-balao guia-menu';
    balao.style.cssText = '';
    balao.innerHTML = htmlFinal();
    abrirDialogo();
    $('[data-guia="sair"].btn-primario', balao).focus();
  }

  // Anda um passo na direção pedida; ao sair do último passo do capítulo, marca o capítulo como visto.
  function andar(dir) {
    const caps = est.caps;
    let { cap, passo } = est;
    passo += dir;
    if (passo >= caps[cap].passos.length) {
      concluir(caps[cap].id);
      cap += 1;
      passo = 0;
      if (cap >= caps.length) return mostrarFinal();
    } else if (passo < 0) {
      cap -= 1;
      if (cap < 0) return;
      passo = caps[cap].passos.length - 1;
    }
    est.cap = cap;
    est.passo = passo;
    est.dir = dir;
    mostrarPasso();
  }

  async function mostrarPasso() {
    const geracao = ++est.geracao;
    est.modo = 'passo';
    const cap = est.caps[est.cap];
    const passo = cap.passos[est.passo];
    const g = gaveta();
    const gavetaAntes = g.open;

    const preparar = passo.preparar || cap.preparar;
    if (preparar) await preparar();
    if (geracao !== est.geracao) return;

    const els = elementosDoAlvo(passo);
    if (!els.length && passo.opcional) return andar(est.dir);
    if (els.length) {
      const r = els[0].getBoundingClientRect();
      const v = recorte(els[0]);
      const fora = !v || v.top > r.top + 1 || v.bottom < r.bottom - 1 || r.top < 0 || r.bottom > window.innerHeight;
      if (fora) els[0].scrollIntoView({ block: 'center', inline: 'nearest' });
      await proximoQuadro();
      if (geracao !== est.geracao) return;
    }

    // A gaveta abriu por cima do guia: reabre o guia para ele voltar a ficar na frente.
    if (dlg.open && g.open && !gavetaAntes) dlg.close();

    dlg.classList.remove('modo-centro');
    balao.className = 'guia-balao';
    balao.innerHTML = htmlPasso(cap, passo, est.passo, cap.passos.length);
    abrirDialogo();
    posicionar(passo);
    $('[data-guia="proximo"]', balao).focus({ preventScroll: true });
  }

  function iniciar(i) {
    CRM.fecharRoteiro();
    est.caps = est.caps.length ? est.caps : capitulosDoPerfil();
    est.cap = i;
    est.passo = 0;
    est.dir = 1;
    mostrarPasso();
  }

  /* ---------- Eventos ---------- */

  const acoesGuia = {
    comecar: () => {
      const i = est.caps.findIndex((c) => !progresso.concluidos.includes(c.id));
      iniciar(i < 0 ? 0 : i);
    },
    capitulo: (el) => iniciar(+el.dataset.i),
    proximo: () => andar(1),
    voltar: () => andar(-1),
    menu: () => mostrarMenu(),
    sair: () => sair(),
    experimentar: () => {
      concluir(est.caps[est.cap].id);
      sair({ aviso: 'Pode experimentar. O Guia continua no alto da tela.' });
    },
  };

  dlg.addEventListener('click', (e) => {
    const el = e.target.closest('[data-guia]');
    if (el && acoesGuia[el.dataset.guia]) acoesGuia[el.dataset.guia](el);
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); sair(); });
  // Se o navegador fechar o guia por conta própria (Esc repetido), arruma o estado. Fechar para reabrir não conta.
  dlg.addEventListener('close', () => { if (!dlg.open && est.modo !== null) sair(); });
  dlg.addEventListener('keydown', (e) => {
    if (est.modo !== 'passo' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); andar(1); }
    if (e.key === 'ArrowLeft' && (est.cap > 0 || est.passo > 0)) { e.preventDefault(); andar(-1); }
  });

  // A tela do funil e a do painel se redesenham ao mudar o tamanho da janela; o destaque espera e acompanha.
  let temporizador = null;
  window.addEventListener('resize', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      if (est.modo === 'passo' && dlg.open) posicionar(est.caps[est.cap].passos[est.passo]);
    }, 280);
  });

  // Primeira visita: o guia se apresenta sozinho, uma vez, depois que a pessoa passa pela página de entrada.
  const primeiraVisita = () => { if (!progresso.visto && CRM.S.ui.entrou) setTimeout(() => { if (!dlg.open && !gaveta().open && !$('#dialogo').open) mostrarMenu(); }, 600); };
  CRM.guia = { abrir: mostrarMenu, primeiraVisita };
  primeiraVisita();
})();
