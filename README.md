# CRMAG: protótipo navegável

CRMAG é o CRM da MAG Educacional. Este protótipo clicável serve para validar os fluxos com a equipe da MAG antes da implantação.

Todos os dados são fictícios. Nenhuma mensagem é enviada, e a IA é simulada no próprio navegador.

## Como usar

- O protótipo abre na **página de entrada**: clique em uma pessoa em "Entrar como…" para entrar com o perfil dela, sem senha. "Sair", no alto, volta para lá.
- Na primeira visita, o **Guia** se apresenta e mostra cada parte do sistema. Ele fica depois no botão Guia, no alto da tela.
- **Ver como** troca a pessoa que está usando o sistema, para ver o que cada papel enxerga:
  - atendente da Asa Norte
  - atendente de Águas Claras
  - gerente
  - diretoria do grupo
- **Roteiro** mostra, um a um, os requisitos levantados com a MAG. Depois, seis passos mostram a primeira onda de novidades:
  - **Meu dia**: a fila do atendente, com o motivo de cada família estar nela.
  - **Agenda**: a IA marca horário na conversa, como a Prova de Bolsas do preparatório.
  - **Metas e previsão** do mês.
  - **Pergunte ao CRMAG**: perguntas em português, com resposta, gráfico e como foi calculada.
  - **IA da unidade**: qualidade das sugestões, base de conhecimento e sala de testes.
  - **Boletim das 21h** e aviso de matrícula no celular da diretoria.
- Mais doze passos mostram a segunda onda, com complementos rápidos no card, na conversa, no funil e no painel:
  - **Resumo com a IA**, que vai junto quando a família é transferida de unidade.
  - **Origem de cada dado da IA**, como "lido na mensagem de 12/11, 14h". O que uma pessoa corrigiu, a IA não troca mais.
  - **Aprovação de bolsa pelo WhatsApp da gerente**. A resposta volta para a conversa.
  - **Visões salvas**, campos do card à escolha e soma das mensalidades em cada coluna do funil.
  - **Custo por matrícula** de cada canal e **pesquisa de satisfação** de 1 a 5, no painel.
  - **Checklist de documentos** da matrícula.
  - **Notas internas com @menção**, que a família não vê.
  - **Áudio transcrito**, **anotação fixada no topo** e **linha do tempo** com o que foi feito por pessoa, pela IA ou pelo sistema.
  - **Respostas rápidas com arquivo**: edital, vídeo da unidade e folder.
- Os últimos cinco passos mostram a trilha do MAG:
  - **MAG PAS** em frente própria, com funil, turma (PAS 1, 2 ou 3), curso pretendido na UnB e aula experimental na agenda.
  - **Turmas complementares**: Turma Fênix, Turma de Aceleração e Reforço numa caixa dentro do card do Colégio MAG e do Prep. Colégios Militares. A caixa mostra só as turmas que cabem na série, e a IA sugere uma turma quando a conversa dá motivo.
  - **Selo, filtro e visão** no funil para quem tem turma em aberto.
  - **A bolsa fica no edital**: a IA explica que a Prova de Bolsas vale só para o 3º, 4º, 5º e 9º Turbo.
  - **Turmas no painel**: indicações, matrículas e quanto veio de sugestão da IA.
- **Cada unidade vê só as frentes que oferece**: o Colégio MAG fica em Águas Claras, o Curso Seleção (carreiras militares) na Asa Norte, e as outras frentes nas duas.
- **O Método Turbo é o método do Prep. Colégios Militares**, não uma frente à parte. O card mostra a turma pela série (3º, 4º, 5º ou 9º Turbo), e a família entra pela Prova de Bolsas, agendada na Agenda da unidade. Na transferência entre unidades, a família pode mudar de frente na mesma passagem.
- O que você muda fica salvo só no seu navegador. Para voltar ao início, use "Restaurar dados da demonstração", dentro do Roteiro.

## Novidades de 09/12/2026

- **Aprovações**: tela própria para bolsa, desconto e vaga. A gerência escreve o texto que pode ir para a família.
- **Atendimento e follow-up**, em Configurações: prazos de resposta, horário de atendimento, horário de silêncio e número de tentativas.
- **Cores de alerta** no funil, nas conversas e no Meu dia: verde (no prazo), amarelo (metade do prazo), vermelho (prazo vencido) e ciano (esfriando).

No Roteiro, são os passos 38 a 41.

## Documentação

A descrição detalhada de cada tela e funcionalidade, com as regras da IA, o que é simulado e o mapa dos passos 1 a 37 do roteiro, está em [FUNCIONALIDADES.md](FUNCIONALIDADES.md).

## Rodar no computador

Abra o `index.html` no Chrome ou no Edge. Não precisa instalar nada.
