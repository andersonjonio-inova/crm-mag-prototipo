# CRMAG: funcionalidades do protótipo

O CRMAG é o CRM da MAG Educacional. Este documento descreve, tela por tela, tudo o que o protótipo faz: para que serve cada funcionalidade, como ela funciona e onde vê-la.

- **Protótipo online**: https://andersonjonio-inova.github.io/crm-mag-prototipo/
- **Dados**: todos fictícios. Nenhuma mensagem é enviada, e a IA é simulada no próprio navegador.
- **O que você muda** fica salvo só no seu navegador. Para voltar ao início, use "Restaurar dados da demonstração", dentro do Roteiro.

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Meu dia](#2-meu-dia)
3. [Funil](#3-funil)
4. [Card da família](#4-card-da-família)
5. [Conversas](#5-conversas)
6. [Agenda](#6-agenda)
7. [Contatos](#7-contatos)
8. [Campanhas](#8-campanhas)
9. [Painel](#9-painel)
10. [IA da unidade](#10-ia-da-unidade)
11. [Configurações](#11-configurações)
12. [Trilha do MAG: MAG PAS e turmas complementares](#12-trilha-do-mag-mag-pas-e-turmas-complementares)
13. [Regras da IA](#13-regras-da-ia)
14. [Privacidade e acesso](#14-privacidade-e-acesso)
15. [O que é simulado](#15-o-que-é-simulado)
16. [Mapa do roteiro](#16-mapa-do-roteiro)

---

## 1. Visão geral

### Unidades e frentes

O grupo tem duas unidades, MAG Asa Norte e MAG Águas Claras. Cada frente tem o próprio funil, e cada unidade vê só as frentes que oferece.

| Frente | Asa Norte | Águas Claras | O lead se chama |
|---|---|---|---|
| Prep. Colégios Militares (Método Turbo) | Sim | Sim | Candidato |
| Colégio MAG | Não | Sim | Família |
| Carreiras Militares (Curso Seleção) | Sim | Não | Candidato |
| MAG PAS | Sim | Sim | Estudante |

O Método Turbo não é uma frente à parte: é o método do Prep. Colégios Militares. A turma vem da série:

| Série | Turma no preparatório |
|---|---|
| 3º, 4º e 5º ano | 3º, 4º e 5º Turbo, rumo ao 6º ano do CMB, do CMT e do CMDP II. No 5º ano, a Turma Fênix é a outra opção. |
| 6º ao 8º ano | Não há turma Turbo: o card mostra "rumo ao 9º Turbo", e a caixa de turmas indica a Turma de Aceleração. A Prova de Bolsas não vale para a série, então o primeiro convite é outro: a ficha da Turma de Aceleração na Asa Norte e o folder do Método Turbo em Águas Claras. |
| 9º ano | 9º Turbo, rumo à 1ª série do Ensino Médio dos colégios militares. |

A Turma Fênix, a Turma de Aceleração e o Reforço não são frentes: ficam numa caixa dentro do card (veja a [seção 12](#12-trilha-do-mag-mag-pas-e-turmas-complementares)). Fênix e Aceleração só existem na Asa Norte; o Reforço, nas duas unidades.

O Curso Seleção é a marca do grupo para escolas e academias militares: EPCAr e Colégio Naval; EsPCEx, AFA, Escola Naval e EFOMM.

### Pessoas e papéis

O seletor **Ver como**, no alto da tela, troca a pessoa que está usando o sistema. Ele só existe no protótipo, para mostrar o que cada papel enxerga.

| Pessoa | Papel | Unidade | Menu |
|---|---|---|---|
| Ana Ribeiro | Atendente | Asa Norte | Meu dia, Funil, Conversas, Agenda, Contatos |
| Bruno Lima | Atendente | Águas Claras | Meu dia, Funil, Conversas, Agenda, Contatos |
| Juliana Mota | Gerente | Asa Norte | O menu do atendente, mais Campanhas, Painel da unidade, IA da unidade e Configurações |
| Helena Prado | Administradora | Grupo | Painel do grupo, Funil, Conversas, Agenda, Contatos, Campanhas, IA e Configurações |

Os quatro papéis são:

- **Atendente**: atende as famílias da própria unidade.
- **Gerente**: coordena a equipe, cria campanhas, aprova o que a IA não pode decidir e vê os indicadores da unidade.
- **Administrador**: a diretoria. Alterna entre as unidades e vê o painel do grupo, só com números agregados.
- **Somente leitura**: acompanha sem alterar nada, por exemplo um coordenador pedagógico.

A diretoria troca de unidade no seletor do menu lateral. Atendentes e gerentes ficam presos à própria unidade.

### Guia, Roteiro e verificações

- **Guia**: passeio que destaca cada parte da tela e explica para que serve.
  - Abre sozinho na primeira visita.
  - É dividido em capítulos (O básico, Meu dia, Funil, Card da família, Conversas e IA, Agenda e Contatos). Gerência e diretoria também veem Campanhas, Painel, IA e Configurações.
  - Muda conforme a pessoa escolhida e lembra os capítulos já vistos.
  - Teclado: Enter ou seta para a direita avança, seta para a esquerda volta, Esc sai.
- **Roteiro**: 37 passos para apresentar o protótipo. Cada passo diz o que foi pedido, a situação no DeskcommCRM (pronto, configurar ou desenvolver) e tem o botão "Mostrar", que leva à tela certa. O mapa completo está na [seção 16](#16-mapa-do-roteiro).
- **Verificar isolamento agora**, dentro do Roteiro: roda 12 verificações de acesso entre unidades e mostra o resultado.
- **Restaurar dados da demonstração**, dentro do Roteiro: volta tudo ao estado inicial.

O protótipo funciona no computador e no celular. No celular, o menu vira uma barra no alto, e lista e conversa se alternam na mesma tela.

---

## 2. Meu dia

Tela inicial do atendente e da gerente. Mostra uma fila curta, já em ordem, com o que fazer agora.

| Seção | O que entra |
|---|---|
| Aprovações pendentes (só gerente) | Pedidos de bolsa ou desconto esperando decisão. A IA não oferece nada até a decisão. |
| Menções para você | Notas internas em que alguém chamou você com @. |
| Responder agora | Famílias que escreveram e esperam resposta, com o trecho da última mensagem ou "mandou um áudio". |
| Agenda de hoje | Provas de Bolsas, visitas, diagnósticos e aulas experimentais do PAS do dia, com a situação do lembrete. |
| Próximos passos para hoje | Tarefas que vencem hoje ou estão atrasadas. |
| Esfriando | Negócios parados além do prazo da etapa, com o texto de follow-up que a IA sugere. |

- **Por que agora**: cada item diz por que está na fila, por exemplo "Escreveu há 2 h" ou "Parado há 5 dias em Visita agendada, que esfria após 4 dias".
- **Por que esta chance**: cada família tem a chance de matrícula (alta, média ou baixa) e a IA explica o que pesa a favor e contra, como "tem Prova de Bolsas amanhã", "veio por indicação" ou "está esfriando".
- **Um clique para agir**: cada item tem o botão certo (responder, abrir o card, decidir a aprovação).
- **Meta do mês**: o atendente vê a própria meta; a gerente, a da unidade.
- Como gerente, a fila mostra a equipe toda.

---

## 3. Funil

Um funil por frente, com etapas, vocabulário e motivos de perda próprios.

### Abas e etapas

Cada aba é uma frente da unidade, com o número de negócios em aberto. As etapas de cada frente:

| Frente | Etapas |
|---|---|
| Prep. Colégios Militares (Método Turbo) | Primeiro contato, Prova de Bolsas agendada, Fez a prova, Proposta de bolsa, Matrícula |
| Colégio MAG | Primeiro contato, Visita agendada, Visita realizada, Proposta enviada, Matrícula |
| Carreiras Militares (Curso Seleção) | Primeiro contato, Diagnóstico agendado, Aula experimental, Proposta enviada, Matrícula |
| MAG PAS | Primeiro contato, Aula experimental agendada, Aula experimental feita, Proposta enviada, Matrícula |

Cada etapa tem um prazo (por exemplo, 2 dias no primeiro contato e 5 dias com a Prova de Bolsas agendada). Passou do prazo sem conversa, o card fica "esfriando".

### O card no funil

Por padrão, o card mostra:

- responsável, aluno, série, turma e objetivo. No preparatório, a turma do Método Turbo vem da série ("Davi, 4º ano, 4º Turbo"); no MAG PAS, a turma PAS 1, 2 ou 3;
- iniciais de quem atende;
- chance de matrícula;
- alertas: esfriando, aguardando aprovação, família aguardando resposta;
- anotação fixada;
- documentos da matrícula, na etapa final ("Documentos 3/5");
- selos das turmas complementares ("+ Reforço", "✓ Aceleração");
- próximo passo e prazo.

A coluna Matrícula mostra as matrículas dos últimos 14 dias.

### Mover, perder e matricular

- **Arrastar**: o card vai de uma etapa para outra com o mouse, como no Trello. No card aberto, "Mover para" faz o mesmo.
- **Perder**: soltar o card na área "Perdido", ou usar "Marcar como perdido". O motivo é obrigatório, e cada frente tem a sua lista (por exemplo, "Não fez a prova" ou "Distância ou transporte").
- **Registrar matrícula**: pergunta, sem obrigar, o que decidiu a matrícula. Se faltar documento, avisa antes. Ao registrar, a família recebe a pesquisa de satisfação e a diretoria recebe o aviso no celular.
- **Desfazer**: depois de mover, perder, matricular ou trocar de frente, o aviso na tela tem o botão "Desfazer".

### Encontrar e organizar

- **Busca** por família ou aluno, e **Só os meus** para ver só os próprios cards.
- **Filtros rápidos**: Chance alta, Esfriando, Família aguardando e Turma complementar (este último só nas frentes com a caixa de turmas).
- **Visões salvas** da equipe: Perto de fechar, Responder primeiro, Resgatar quem esfriou e Oferecer turma complementar. Cada pessoa também pode salvar a própria visão com os filtros do momento.
- **Campos do card**: liga e desliga cada informação do card e tem um modo compacto. Também dá para mostrar a origem do contato, os dias na etapa e a mensalidade de referência.
- **Totais por coluna**: cada coluna mostra quantos negócios tem e a soma das mensalidades de referência (valores de exemplo, ainda a confirmar com a MAG). No preparatório, o valor de exemplo segue a turma: um para 3º e 4º Turbo, outro para 5º e 9º Turbo.

### Cadastro em até 4 campos

"Novo contato" pede só nome do responsável, WhatsApp, frente de interesse e, se quiser, a série. Origem e data são registradas sozinhas, e a IA completa o perfil pela conversa.

- Só aparecem as frentes da unidade. A tela lembra o que existe só na outra unidade, como o Colégio MAG em Águas Claras.
- Número que já existe na unidade: o sistema avisa e mostra em nome de quem está.
- Número que já existe na outra unidade: o cadastro entra normalmente, sem revelar nada à atendente, e a diretoria recebe um alerta com o número mascarado no Painel do grupo.

---

## 4. Card da família

Clicar num card abre a jornada completa da família, numa gaveta à direita.

| Parte do card | O que faz |
|---|---|
| Cabeçalho | Frente, unidade, responsável, aluno e série. Mostra também a turma: a do Método Turbo no preparatório, PAS 1, 2 ou 3 no MAG PAS. |
| Anotação fixada | Fica no topo do card aberto e no card do funil, por exemplo "O irmão da Sofia já estuda na unidade". |
| Etapa e chance | "Mover para" e a chance de matrícula. |
| Próximo passo e follow-up | O que fazer e até quando. O follow-up automático sai quando a etapa esfria e pode ser pausado. |
| Resumir com a IA | Resumo em blocos: quem é, o que procura, atenção, onde está, pendente e próximo passo. O resumo pode virar anotação. |
| Documentos da matrícula | Checklist na etapa final: certidão de nascimento, RG e CPF do responsável, comprovante de residência, histórico escolar e contrato assinado. |
| Turmas complementares | Caixa com Fênix, Aceleração e Reforço, nas frentes Colégio MAG e Prep. Colégios Militares (veja a [seção 12](#12-trilha-do-mag-mag-pas-e-turmas-complementares)). |
| Perfil preenchido pela IA | Os dados que a IA leu na conversa, cada um com a origem (veja abaixo). |
| Anotações | Notas da equipe, com autor e data. Qualquer anotação pode ser fixada. |
| Conversa | Atalho para a conversa no WhatsApp. |
| Pesquisa de satisfação | Depois da matrícula, a nota de 1 a 5 que a família deu. |
| Linha do tempo | Tudo o que aconteceu, com o selo de quem fez: uma pessoa, a IA ou o sistema. Dá para filtrar por tipo. |
| Contato | WhatsApp, se a família autorizou receber avisos e quem atende. |
| Rodapé | Registrar matrícula, Marcar como perdido, Trocar de frente e, para gerência e diretoria, Transferir de unidade. |

### De onde veio cada dado da IA

Cada campo do perfil tem o sinal ✦ e a origem, como "lido na mensagem de 04/12, 9h12". Ao passar o mouse, aparece o trecho da conversa em que a IA se baseou. "Corrigir" troca o valor: o campo passa a mostrar o nome de quem digitou, e a IA não o altera mais.

### Trocar de frente

Uma família que muda de interesse, por exemplo do Prep. Colégios Militares para o Curso Seleção, troca de frente sem contar como perda. Conversa e histórico continuam, e o card entra na primeira etapa da nova frente. Só aparecem as frentes da unidade.

### Transferir de unidade

Gerência e diretoria transferem. O diálogo pede:

- **Frente no destino**: mantém a frente atual quando ela existe lá. Quem está no Prep. Colégios Militares da Asa Norte e quer o Colégio vai para Águas Claras já no Colégio MAG. Quem está no Curso Seleção e muda para Águas Claras escolhe uma frente de lá.
- **Motivo**: a família mudou de bairro, prefere a outra unidade, ou a frente ou turma procurada só existe na outra unidade.
- **Resumo da IA**, que vai junto e fica fixado no topo do card na unidade de destino.

A transferência entra no registro de auditoria. A unidade de origem deixa de ver a família, e a gerência de destino distribui o atendimento.

---

## 5. Conversas

A caixa de WhatsApp da unidade.

### Fila

Lista de conversas com filtros Todas, Aguardando resposta e Minhas. Quem espera resposta tem o selo "Aguardando você". O número no menu lateral é quantas famílias esperam.

### Sugestão da IA

"Sugerir resposta" escreve a resposta em uma ou mais mensagens curtas. A equipe pode editar cada mensagem antes de enviar ou descartar tudo. A sugestão mostra a base consultada e, quando há, um alerta com a regra aplicada.

O que a IA faz em cada situação:

| Situação | O que a IA faz |
|---|---|
| Pedido de garantia de bolsa ou desconto | Responde de forma neutra, sem prometer nada, e oferece "Pedir aprovação" da gerente. |
| Bolsa para o MAG PAS, Fênix, Aceleração, Reforço ou Curso Seleção | Explica que a Prova de Bolsas 2027 vale só para o 3º, 4º, 5º e 9º Turbo, e oferece passar as condições com a coordenação. |
| Pergunta que a base não responde | Diz que vai confirmar com a equipe, em vez de inventar. |
| Pedido para falar com uma pessoa ou reclamação | Passa a conversa para a gerência, com o resumo do caso. |
| Pedido de horário | Procura vaga na agenda da unidade. "Enviar e reservar" envia a resposta, coloca a reserva na Agenda, avança o card e programa o lembrete da véspera. No preparatório, o horário é o da Prova de Bolsas. |
| Pergunta sobre o Método Turbo | Explica que é o método do preparatório e diz a turma pela série do aluno. Oferece agendar a Prova de Bolsas. |
| Família do 6º ao 8º ano no primeiro contato | Não oferece a Prova de Bolsas. Se a família pergunta da prova, explica que ela vale a partir do 9º ano. O convite e o follow-up oferecem a ficha da Turma de Aceleração (Asa Norte) ou o folder do Método Turbo (Águas Claras). |
| Pergunta sobre uma turma complementar ou o MAG PAS | Responde com a ficha publicada: público, dias, horários e unidade. |
| Depois de uma decisão da gerência | Oferece só a condição aprovada, ou explica a recusa. |

### Aprovação pelo WhatsApp da gerente

"Pedir aprovação de Juliana" envia o pedido para o celular da gerente (simulado na tela, com os botões "Simular: Juliana aprova" e "Simular: Juliana recusa"). A decisão volta para a conversa como nota interna, e a nova sugestão da IA traz só a condição aprovada. A gerente também pode decidir em Meu dia ou no próprio card.

### Notas internas com @menção

Na caixa de texto, "Nota interna" escreve algo que só a equipe vê. "@Paulo" ou "@Juliana" avisa a pessoa, e a menção aparece no Meu dia dela.

### Respostas rápidas com arquivo

Textos e arquivos aprovados pela coordenação: edital da Prova de Bolsas em PDF, vídeo da unidade, folder do Método Turbo, convite para visita e agradecimento.

### Áudio transcrito

Áudios das famílias chegam transcritos. A IA lê a transcrição como qualquer mensagem e não promete o que a base não confirma, como uma turma da noite.

### Simular resposta da família

Só para a apresentação: mostra a próxima mensagem roteirizada da família. No produto, as mensagens chegam pelo WhatsApp.

---

## 6. Agenda

A semana da unidade, de segunda a sábado, com os horários e as vagas de cada tipo de atendimento. Cada tipo só aparece na unidade que oferece a frente.

| Tipo | Frente | Unidades | Horários de exemplo | Vagas |
|---|---|---|---|---|
| Prova de Bolsas | Prep. Colégios Militares (Método Turbo) | As duas | Asa Norte: um horário por dia, de segunda a sexta (9h ou 14h), e sábado 8h. Águas Claras: um horário por dia, de segunda a sexta (9h ou 14h) | 8 |
| Visita à unidade | Colégio MAG | Águas Claras | Terça 16h, quinta 15h, sábado 10h | 4 |
| Diagnóstico | Curso Seleção | Asa Norte | Segunda a sexta, 14h | 3 |
| Aula experimental do PAS | MAG PAS | As duas | Quarta 16h, sábado 10h | 8 |

Como no site do MAG, cada família agenda a própria Prova de Bolsas: na Asa Norte de segunda a sábado, com sábado pela manhã; em Águas Claras de segunda a sexta. O destaque no alto da Agenda mostra quantas provas a semana tem e quantas vagas ainda estão livres. O resultado sai em até 2 dias úteis e é entregue presencialmente.

- Cada reserva mostra a família, o aluno, quem atende e se foi reservada pela IA.
- O lembrete automático sai na véspera, às 18h.
- Dá para navegar entre semanas e ver só os próprios atendimentos.

---

## 7. Contatos

Lista das famílias da unidade, com busca por nome, aluno ou telefone. As colunas são responsável, aluno, frente e situação, WhatsApp, avisos (se autorizou receber) e quem atende. Uma família de outra unidade nunca aparece, nem na busca.

---

## 8. Campanhas

Só a gerência cria campanhas, e cada campanha vale para uma unidade.

- **Frentes**: só as da unidade.
- **Quem recebe**: negócios em aberto, perdidos por falta de retorno nos últimos 90 dias, ou todos os contatos das frentes.
- **Resumo do público**: quantas famílias recebem e quantas ficam de fora, separando quem não autorizou avisos de quem pediu para sair. No convite para a Prova de Bolsas, ficam de fora também as famílias do 6º ao 8º ano, porque a prova não vale para a série.
- **Modelos**: convite para a Prova de Bolsas, lembrete da Prova de Bolsas e retomar contato. Todos terminam com a opção de responder SAIR.
- **Prévia** da mensagem e **custo estimado**, a R$ 0,32 por mensagem de marketing (referência de 2026, a confirmar na tabela oficial da Meta).
- **Agendar envio**: no protótipo, só registra a campanha e a auditoria.

---

## 9. Painel

A gerente vê o Painel da unidade; a diretoria, o Painel do grupo. Tudo são números agregados, sem nomes nem telefones.

### Filtros

Período, frente e, para a diretoria, unidade. Só aparecem as frentes das unidades escolhidas.

### Alertas e destaques

- **Possível família repetida entre unidades** (só diretoria): o número mascarado e quando foi cadastrado. As equipes não são avisadas uma da outra. "Marcar como analisado" tira o alerta.
- **Pergunte ao CRMAG**: perguntas em português, com resposta, gráfico e "Como calculei".
  - Entende leads, matrículas, conversão, origem, motivos de perda, quem está esfriando, tempo até a matrícula, tempo de resposta, equipe e metas.
  - Reconhece unidade, frente, origem e período, como "esta semana", "mês passado" ou "últimos 90 dias".
  - Recusa dados de famílias, unidades fora do acesso de quem pergunta e dados que o CRMAG não guarda, como faturamento.
  - Se a frente não funciona na unidade, como o Colégio na Asa Norte, explica onde ela funciona em vez de mostrar zero.
- **Meta do mês e previsão**: matrículas feitas, previsão até o fim do mês (pelo ritmo das últimas quatro semanas) e meta, por unidade, por frente e por pessoa. Cada linha diz se deve bater, se está perto ou abaixo do ritmo.

### Indicadores

Quatro números no topo, com a comparação com o período anterior: leads captados, matrículas no período, conversão dos leads do período e tempo médio até a matrícula.

| Gráfico | O que mostra |
|---|---|
| Leads captados por semana | Novos contatos por semana de entrada. |
| Conversão por origem | Quanto converte cada canal: formulário da Prova de Bolsas, WhatsApp direto, Instagram, Google, indicação e site. |
| Custo por matrícula, por origem | Investimento do canal no período dividido pelas matrículas que ele trouxe. |
| Conversão por frente e unidade | Mapa de calor. Mostra "não funciona aqui" onde a frente não existe. |
| Satisfação depois da matrícula | Média de 1 a 5, distribuição das notas, taxa de resposta e alerta nas notas baixas. |
| Abandono por etapa | Quantos leads chegaram a cada etapa, por frente, com a maior queda destacada. |
| Motivos de perda | Os motivos escolhidos pela equipe. |
| Gargalos da jornada | Tempo médio parado em cada etapa e quantos negócios estão esfriando agora. |
| Turmas complementares | Turmas indicadas, matrículas nas turmas, soma das mensalidades e parte que veio de sugestão da IA. |
| Desempenho das equipes | Por pessoa: leads, matrículas, conversão, perdidos e mediana da primeira resposta. |

Cada gráfico tem "Ver tabela", com os mesmos números em forma de tabela.

### Boletim das 21h e aviso de matrícula

- **Boletim das 21h**: a mensagem que a diretoria (ou a gerência da unidade) recebe no celular todo dia, com leads, matrículas e perdas desde o boletim anterior, a meta do mês e a agenda de amanhã. Só números, sem dados de famílias.
- **Aviso de matrícula**: cada matrícula registrada aparece na hora no celular da diretoria.

---

## 10. IA da unidade

A IA trabalha como copiloto: sugere, e a equipe revisa e envia. Esta tela mostra como ela está indo e deixa a gerência testar antes de liberar uma mudança.

- **Como a IA está indo**: sugestões enviadas sem ajuste, promessas bloqueadas e tamanho das mensagens; um gráfico semanal das enviadas sem ajuste; e o que a equipe fez com as sugestões (enviou, ajustou ou descartou).
- **O que a base não soube responder**: a IA agrupa as perguntas em que disse "vou confirmar" e propõe uma resposta. Exemplos: transporte escolar, chegada antes do horário, material e uniforme, estacionamento. Nada entra na base sem "Aprovar e adicionar à base", e a partir daí a sugestão usa a resposta aprovada.
- **Sala de testes**: a gerência escreve como se fosse uma família, escolhe a frente e vê o que a IA responderia, com a regra aplicada, a base consultada e o próximo passo. Nada é enviado nem gravado.
- **Regras e limites**: modo de atuação (copiloto), as regras da [seção 13](#13-regras-da-ia), o teto de gasto da IA (valores de exemplo) e a base de conhecimento de demonstração.

---

## 11. Configurações

- **Papéis**: os quatro papéis, com o que cada um pode e não pode fazer.
- **Funis da unidade**: as etapas de cada frente, o prazo de cada etapa e os motivos de perda. Lembra quais frentes existem só na outra unidade.
- **IA da unidade**: atalho para a tela de IA.
- **Telas ocultas para a equipe**: o menu do atendente fica só com Meu dia, Funil, Conversas, Agenda e Contatos.
- **Registro de auditoria**: transferências, aprovações, cadastros, campanhas e matrículas em turmas complementares.

---

## 12. Trilha do MAG: MAG PAS e turmas complementares

Desenho feito a partir da trilha publicada no site do MAG, que vai da Educação Infantil ao Ensino Médio e passa pelo 5º Turbo, pelo 9º Turbo e pelo MAG PAS.

### MAG PAS

Frente própria, nas duas unidades, para estudantes da 1ª à 3ª série do Ensino Médio. O lead se chama estudante.

- O card mostra a série, a turma (PAS 1, 2 ou 3) e o curso pretendido na UnB.
- A Agenda tem a aula experimental do PAS.
- A IA responde sobre o MAG PAS com a descrição publicada e não estende a Prova de Bolsas a ele.
- Caso de demonstração: a Júlia, ex-aluna do 9º Turbo aprovada no CMB, volta pela trilha para o PAS 2.

### Caixa "Turmas complementares"

Fica no card do Colégio MAG e do Prep. Colégios Militares. A família continua no funil em que entrou, e a turma é uma oferta a mais. No preparatório, a Turma Fênix é a outra opção ao 5º Turbo, não uma soma: o botão de adicionar avisa "outra opção no 5º ano", e a IA não a sugere.

| Turma | Para quem | Onde | Dias e horários publicados |
|---|---|---|---|
| Turma Fênix | 5º ano | Asa Norte | Terça, quarta e quinta, das 8h às 11h30 ou das 14h às 17h30 |
| Turma de Aceleração | 6º ao 8º ano | Asa Norte | Segunda e sexta ou quarta e sexta, das 14h às 17h30 |
| Reforço e aulas particulares | Fundamental e Médio | As duas | Pacotes a partir de 2 horas/aula, com horário combinado |

Como a caixa funciona:

- **Linha da trilha**: o que a trilha do MAG indica para a série agora e no ano seguinte. Por exemplo: "8º ano: a Turma de Aceleração. Depois, no 9º ano, o 9º Turbo."
- **Só o que cabe**: os botões de adicionar mostram só as turmas que cabem na série. Num card de Águas Claras, Fênix e Aceleração aparecem como "só no MAG Asa Norte"; se a equipe adicionar mesmo assim, a caixa pede para confirmar se a família pode ir até lá.
- **Sugestão da IA**: quando a conversa traz um sinal claro, como "dificuldade", "recuperação", "aula particular" ou "mais preparação", a IA sugere a turma e mostra o trecho em que se baseou. A equipe adiciona ao card ou dispensa. A IA só sugere turmas que a unidade do card oferece.
- **Reforço**: ao adicionar, a equipe escolhe as disciplinas (Português, Matemática, Inglês, Biologia, Química e Física). Quando a família cita a disciplina, a IA já traz marcada.
- **Situação de cada turma**: Interesse, Proposta enviada, Matriculado ou Não quis. A matrícula numa turma entra no registro de auditoria e na linha do tempo.
- **Enviar a ficha pela conversa**: leva a ficha da turma para a caixa de resposta, pronta para revisar e enviar.
- **No funil**: selos no card, o filtro "Turma complementar" e a visão "Oferecer turma complementar".
- **No painel**: o cartão "Turmas complementares".

A Prova de Bolsas 2027 não vale para as turmas complementares. Vagas e valores ficam com a coordenação.

---

## 13. Regras da IA

- A IA sugere; quem envia é sempre uma pessoa da equipe.
- Nunca promete bolsa, desconto, vaga garantida nem condição de pagamento. Esses pedidos vão para a gerente.
- A Prova de Bolsas 2027 vale só para o 3º, 4º, 5º e 9º Turbo. A IA não estende a bolsa ao MAG PAS, às turmas complementares nem ao Curso Seleção.
- Quando a base não sabe, a IA diz que vai confirmar. A pergunta vai para "O que a base não soube responder".
- Depois de uma decisão da gerência, a IA oferece só o que foi aprovado.
- Pedido de atendimento humano ou reclamação vai para a gerência.
- Todo dado que a IA preenche mostra de onde veio. O que uma pessoa corrigiu, a IA não troca mais.
- Mensagens curtas, divididas em bolhas, como no WhatsApp.

---

## 14. Privacidade e acesso

- **Isolamento entre unidades**: a equipe de uma unidade não vê, não busca e não abre famílias da outra. O Roteiro tem 12 verificações automáticas disso.
- **Painel só com números**: nenhum nome ou telefone de família aparece no painel, no boletim ou no Pergunte ao CRMAG.
- **Campanhas com consentimento**: só entram famílias da unidade que autorizaram avisos. Quem pediu para sair fica de fora.
- **Família repetida**: o alerta vai só para a diretoria, com o número mascarado.
- **Auditoria**: transferências, aprovações, cadastros, campanhas e matrículas em turmas ficam registrados.

---

## 15. O que é simulado

- **IA**: um conjunto de regras no navegador imita o modo copiloto. Não há modelo de linguagem nem chamada externa.
- **WhatsApp**: as respostas das famílias são roteirizadas ("Simular resposta da família"). Nada é enviado.
- **Isolamento**: no protótipo, uma camada de acesso no navegador separa as unidades. No produto, quem garante isso é o banco de dados.
- **Agenda**: horários e vagas de exemplo. Os reais vêm da agenda de cada unidade.
- **Metas**: valores de exemplo, 50% acima da média mensal dos dois meses anteriores. Na implantação, a diretoria define cada meta.
- **Mensalidades de referência**: valores de exemplo por frente e por turma, ainda a confirmar com a MAG, usados só para somar colunas e indicadores.
- **Investimento por canal**: valores de exemplo por unidade e por mês (Instagram R$ 2.400, Google R$ 1.800, formulário R$ 900, site R$ 300). Indicação e WhatsApp direto não têm custo de mídia.
- **Custo de campanha**: R$ 0,32 por mensagem, referência a confirmar na tabela oficial da Meta.
- **Qualidade da IA**: números de exemplo dos últimos 30 dias, somados ao que acontece na sessão.
- **Pesquisa de satisfação**: notas de exemplo nas matrículas antigas, com cerca de 70% de resposta.
- **Boletim, aviso de matrícula e celular da gerente**: aparecem só na tela.
- **Áudio e arquivos**: o áudio não tem som, só a transcrição. Edital, vídeo e folder são nomes de arquivo de exemplo.
- **Dados**: cerca de 1.100 negócios fictícios em 180 dias, gerados sempre iguais. Cada unidade só tem leads das frentes que oferece. Os telefones seguem o padrão (61) 90000-XXXX, e os do MAG PAS, (61) 90001-XXXX. Oito casos têm conversas escritas à mão para a apresentação.

---

## 16. Mapa do roteiro

Situação no DeskcommCRM: **Pronto** (já faz), **Configurar** (faz, mas precisa de configuração para a MAG) ou **Desenvolver** (teríamos de construir).

### Requisitos da MAG

| # | Passo | Situação | Onde ver |
|---|---|---|---|
| 1 | Isolamento entre unidades | Pronto | Como Ana, em Contatos, busque "Renata": ela é de Águas Claras e não aparece. |
| 2 | Cadastro em até 4 campos | Configurar | Funil > Novo contato. |
| 3 | Um funil por frente, de arrastar | Configurar | Funil, abas das frentes da unidade. |
| 4 | Card com a jornada inteira | Pronto | Qualquer card. |
| 5 | IA que sugere, equipe que envia | Pronto | Conversas > Patrícia Gomes > Sugerir resposta. |
| 6 | A IA não promete bolsa nem desconto | Desenvolver | Na mesma conversa, a família pergunta se a bolsa de 50% é garantida. |
| 7 | A IA diz que vai confirmar quando não sabe | Configurar | Conversas > Roberto Nunes (pergunta sobre transporte). |
| 8 | Follow-up automático e "esfriando" | Pronto | Card da Camila Teixeira. |
| 9 | Motivo de perda obrigatório | Pronto | Marcar o card da Camila como perdido. |
| 10 | Trocar de frente sem contar como perda | Pronto | Card do Roberto > Trocar de frente (por exemplo, para o Curso Seleção). |
| 11 | Campanha só da unidade, só com consentimento | Pronto | Como Juliana, em Campanhas, abra o rascunho. |
| 12 | Poucos papéis, com nomes claros | Configurar | Configurações > Papéis. |
| 13 | Painel do grupo com os 7 indicadores | Desenvolver | Como Helena, no Painel do grupo. |
| 14 | Transferir família entre unidades | Desenvolver | Como Helena, card do Roberto > Transferir de unidade. |

### Primeira onda

| # | Passo | Situação | Onde ver |
|---|---|---|---|
| 15 | Meu dia | Desenvolver | Tela inicial da Ana; como Juliana, a fila da equipe. |
| 16 | A IA marca horário na conversa | Configurar | Conversas > Camila Teixeira: a família pede sábado de manhã, e a IA agenda a Prova de Bolsas do Davi no sábado às 8h. |
| 17 | Metas e previsão do mês | Configurar | Painel, como Helena ou Juliana. |
| 18 | Pergunte ao CRMAG | Desenvolver | Painel, como Helena. Como Juliana, pergunte sobre Águas Claras. |
| 19 | Qualidade e sala de testes da IA | Desenvolver | Como Juliana, IA da unidade. Aprove "Transporte escolar". |
| 20 | Boletim das 21h e aviso de matrícula | Configurar | Painel > Boletim das 21h. |

### Segunda onda

| # | Passo | Situação | Onde ver |
|---|---|---|---|
| 21 | Resumo da conversa e passagem com contexto | Desenvolver | Card da Sandra Duarte > Resumir com a IA. |
| 22 | De onde veio cada dado da IA | Desenvolver | Card do Roberto > Perfil preenchido pela IA. |
| 23 | Aprovação de bolsa pelo WhatsApp da gerente | Configurar | Conversas > Patrícia Gomes > Pedir aprovação de Juliana. |
| 24 | Visões salvas, card do seu jeito e totais por coluna | Desenvolver | Funil > Visão e Campos do card. |
| 25 | Custo por matrícula, por origem | Desenvolver | Painel, como Helena. |
| 26 | Checklist de documentos da matrícula | Desenvolver | Como Bruno, card da Luciana Carvalho. |
| 27 | Pesquisa de satisfação | Configurar | Painel; e no card, depois de registrar uma matrícula. |
| 28 | Notas internas com @menção | Desenvolver | Como Juliana, Meu dia: o Paulo chamou você. |
| 29 | Transcrição de áudio | Pronto | Conversas > Sandra Duarte. |
| 30 | Linha do tempo: pessoa, IA ou automático | Desenvolver | Card da Patrícia > Linha do tempo. |
| 31 | Anotação fixada no topo | Pronto | Card do Roberto. |
| 32 | Respostas rápidas com arquivo | Configurar | Conversas > Respostas rápidas. |

### Trilha do MAG

| # | Passo | Situação | Onde ver |
|---|---|---|---|
| 33 | MAG PAS: uma frente só dele | Configurar | Funil > MAG PAS > card da Cláudia Ramos (Júlia, 2ª série EM). |
| 34 | Turmas complementares no card | Desenvolver | Como Ana, card do Roberto Nunes: a IA sugere a Turma de Aceleração. |
| 35 | Turmas no funil: selo, filtro e visão | Desenvolver | Como Bruno, Funil > Colégio MAG, filtro "Turma complementar". |
| 36 | A bolsa fica no edital | Configurar | Conversas > Cláudia Ramos > Sugerir resposta. |
| 37 | Turmas complementares no painel | Desenvolver | Como Helena, Painel do grupo. |
