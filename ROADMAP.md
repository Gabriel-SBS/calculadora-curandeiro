# Roadmap e padrão de versões

A Enfermaria do Curandeiro segue a mesma regra de versões da Oficina do Forjador e da Cozinha do Cozinheiro. A major (`X.0`) é o lançamento grande. Os números de `.1` a `.9` lapidam o ciclo sempre na mesma ordem.

## Regra dos números (`X.1` a `X.9`, depois `X+1.0`)

- `.1`: código, organização interna e testes
- `.2`: design, celular e acessibilidade
- `.3`: estabilidade, `localStorage`, Backup, links e PWA
- `.4`: melhorias nas ferramentas que já existem
- `.5`: integrações entre as abas e com as outras calculadoras
- `.6`: qualidade de vida e atalhos para usar na mesa
- `.7`: recursos pequenos que encaixam no que já existe
- `.8`: conteúdo novo e personalização
- `.9`: estabilização e preparo dos dados para a próxima major
- `X+1.0`: lançamento grande, com mudança de estrutura e o pacote de recursos novos

Bug urgente vira patch (`1.1.1`, `1.2.1`...) sem mexer na ordem do ciclo.

---

## Ciclo atual: `v1.0` até `v2.0`

- [x] **v1.0: Primeira versão da Enfermaria**
  Botica com custo da cadeia de poções, estoque, lista de compras e Hemograma; Enfermaria com tratamentos, kit, limites por criatura, Consulta Grátis e Trabalho Honesto; Doutorado com os cinco arquétipos; vários personagens, Carteira, Backup `.json`, Ponte `bancada-pacote-v1` e Modo Embutido. Ramo marrom como Regra da Casa. Já sai com o visual da Oficina e da Cozinha (uma receita ou um tratamento por vez, resultado no painel da direita), em verde-jade, com um tom por aba. Cache `curandeiro-v1-0`.

A partir daqui, a meta do ciclo é ter tudo o que a Oficina e a Cozinha já têm, sem perder nada pelo caminho, e chegar à v2.0 sem nenhuma pendência.

### O que vale para toda versão do ciclo

Nenhuma versão sai sem:

- todos os testes passando (os de regras e, a partir da v1.1, os E2E);
- uma entrada nas Novidades, escrita para quem joga, e o cache do `sw.js` com o número novo;
- prints das três abas, nos temas claro e escuro e com 390 px de largura, conferidos lado a lado com a Oficina e a Cozinha;
- console sem erros e nada passando da largura da tela;
- os arquivos compartilhados idênticos aos do Forjador (o teste avisa se algum divergir);
- o ROADMAP marcado e o README atualizado quando mudar algo que o jogador vê.

Funcionalidade copiada das irmãs usa o mesmo nome, o mesmo lugar na tela e o mesmo atalho. Quem sabe usar a Cozinha tem que saber usar a Enfermaria sem ler nada.

---

- [x] **v1.1: Código e testes**
  - [x] Testes E2E com Playwright, como os do Forjador, cobrindo: escolher receita, pôr na lista, comprar o que falta, criar do estoque, usar tratamento com paciente, descansos, Consulta Grátis, Trabalho Honesto lançado na Carteira e um contador de cada arquétipo.
  - [x] E2E do Backup (exportar e importar) e da Ponte com pacotes reais do Forjador e do Cozinheiro.
  - [x] Tirar do `styles.css` as regras que vieram da Cozinha e o Curandeiro não usa (Mutações, Temperos).
  - [x] Teste que falha se uma receita, habilidade ou característica ficar sem página do Guia.

  Pronto quando: um `npm test` roda tudo, inclusive os E2E, e passa limpo.

- [x] **v1.2: Design, celular e acessibilidade**
  - [x] Modo de partículas temático (ervas e vapor), com o mesmo interruptor do Modo fogão e do Modo forja, e desligado quando o sistema pede menos movimento.
  - [x] Lista de atalhos de teclado no rodapé, igual à das irmãs.
  - [x] As três abas usáveis só com teclado: foco visível, ordem lógica, `Esc` fecha menus e gavetas.
  - [x] Contraste conferido nos dois temas e nos três tons de aba.
  - [x] Revisão no celular: alvos de toque de 44 px, nada escondido atrás do teclado virtual.

  Pronto quando: a auditoria de acessibilidade não acha nada grave e os prints batem com os das irmãs.

- [ ] **v1.3: Estabilidade, Backup e links**
  - [x] Copiar link da receita ou do tratamento escolhido; abrir o link leva direto a ele.
  - [x] Diagnóstico no rodapé: reparar dados, limpar sessão e snapshot.
  - [x] Restaurar padrão, com confirmação.
  - [x] Exportar a ficha em `.md`.
  - [x] Teste com dados velhos ou quebrados no `localStorage`: a página abre e conserta o que der, sem perder personagens.
  - [ ] Funcionamento offline conferido depois de publicada (PWA instalada no celular). No navegador do computador já abre sem internet; falta conferir instalada no celular.

  Pronto quando: apagar, corromper ou importar dados nunca derruba a página.

- [x] **v1.4: Melhorias nas ferramentas**
  - [x] Chave de Progressão, que esconde o que o nível ainda não libera (desligada, mostra tudo com o nível pedido).
  - [x] Comparar duas receitas lado a lado (custo, venda, ramos, lucro).
  - [x] Regras da Casa completas e Tabela 1–20 na Ficha.
  - [x] Orçamento e Planejar dias na lista de compras.
  - [x] Lista de compras separando cores diferentes de verdade (Ração Vegetal, Kit de Disfarce), em vez de contar tudo na cor mais barata.
  - [x] Ramo marrom entrando na lista de compras quando a Regra da Casa estiver ligada.

- [ ] **v1.5: Integrações**
  - [x] Resumo p/ Mestre com personagem, nível, Doutorado, kit, usos e o que está na lista.
  - [x] Cartão PNG (2× HD) da receita ou do tratamento, com exportação para VTT em JSON e macros de Roll20 e Foundry.
  - [x] Lista para copiar, mandar no Discord, baixar em CSV e compartilhar.
  - [ ] Modo Embutido testado dentro do site da Bancada de verdade, inclusive a troca de tema e de aba. O site ainda só tem links para as calculadoras; o teste de tela já abre a Enfermaria num iframe de outra origem e confere tema, aba e resumo.
  - [x] Trabalho Honesto e vendas da Botica aparecendo no histórico da Carteira com o mesmo formato das irmãs.

- [x] **v1.6: Qualidade de vida na mesa**
  - [x] Busca com `Ctrl+K` em receitas, tratamentos, características e ações.
  - [x] Guia com prints das três abas, aberto pelo mesmo botão das irmãs.
  - [x] Modo Sessão (Iniciar sessão) e Combate, com os contadores por rodada que fizerem sentido (Hemorragia, Hemostasia).
  - [x] Copiar resultado, limpar concluídos na lista, converter troco e dividir saque na Carteira.
  - [x] Desfazer na última ação que gasta algo (kit, ramos, Carteira).

- [x] **v1.7: Recursos pequenos**
  - [x] Grupo, Caderno e Diário na Ficha.
  - [x] Receitas e tratamentos favoritos nos atalhos.
  - [x] Imprimir e salvar em PDF, com uma folha limpa por aba.

- [ ] **v1.8: Conteúdo e personalização**
  - [x] Enciclopédia com tudo do capítulo e do Herbalismo, pesquisável.
  - [x] Modo Editor do catálogo e Homebrew (receitas e tratamentos próprios da mesa).
  - [x] Mesas/Campanha, como nas irmãs.
  - [ ] Variantes do D&D 2024 numa opção, se a mesa quiser. Fica para quando a mesa disser quais regras de 2024 quer. O Guia é de 5e, mas a p. 149 recomenda uma delas: tomar poção e aplicar veneno com ação bônus.

- [ ] **v1.9: Estabilização**
  - [x] Respostas do Mestre aplicadas nos pontos em aberto: Ultra Energético no 15º nível, ingredientes do Antídoto de Petrificação, receitas sem preço, receitas com os mesmos ramos, tempo de criação dos venenos, Cura Maior repetida e kit do Antídoto do Dr. Morte.
  - [x] Sem nenhum `confirmar:` nem `shortcut:` sobrando no código.
  - [x] Formato dos dados congelado para a v2.0, com migração testada a partir da v1.0.
  - [ ] Semana de uso real numa mesa antes de fechar a versão.

- [x] **v2.0: A Enfermaria completa**
  Lançamento público. Botica em ouro-mel, Enfermaria em verde-esmeralda e Doutorado na cor do arquétipo, cada um com o seu fundo animado (ramos ao vento, cruzes de cura e uma cena por arquétipo), sem piscar e parado com menos movimento. Origem dos ramos e talento Artesão na Botica, com a porcentagem nas Regras da Casa. Cache `curandeiro-v2-0`.

  Conferido no lançamento:
  - [x] todas as receitas, tratamentos e características foram conferidos com o PDF, número por número;
  - [x] nenhum ponto do Guia está esperando resposta do Mestre;
  - [x] testes de regras e E2E passam, inclusive os de Backup, Ponte e Modo Embutido;
  - [x] a auditoria de acessibilidade não acha nada grave;
  - [x] README, Guia e Novidades descrevem a versão como ela está.

- [x] **v2.1: Pacientes com PV e um Doutorado que faz coisas**
  Enfermaria com PV dos pacientes, Usar em todos, usos restantes e histórico. Doutorado com ferramentas em todos os arquétipos, tabela de sintomas do Dr. Morte e comparação expansível antes do 3º nível, em índigo. Nenhum dado é rolado pelo app. Fundo da Enfermaria com relevo, selos, soro e ataduras. Cache `curandeiro-v2-1`.

- [x] **v2.2: Doutorado por nível e Ficha em duas janelas**
  Seletor 3º · 6º · 11º · 18º no Doutorado, sem gavetas, com a tabela de cada característica no cartão ao lado. Ficha separada da janela Personagens e Mesas (Alt+P). Ponte no Diagnóstico, Backup no rodapé. Pacote da Mesa limpo, abas sincronizadas e fontes só em cache quando chegam certas. Cache `curandeiro-v2-2`.

- [x] **v2.3: Ramos iguais nas três, com Forragear e Herbolário**
  Estoque dos 8 Ramos aberto, Tabela dos 8 numa gaveta, Forragear e Herbolário do dia com dado rolado no app ou digitado. O mesmo `core/rolador.js` vai para a Oficina e a Cozinha. Cache `curandeiro-v2-3`.

- [x] **v2.4: Dados no Doutorado e rolagem para o Discord**
  Botão Rolar em cada dado do Doutorado e no Trabalho Honesto, Contágio Viral nos PV e texto copiado para a mesa. Cache `curandeiro-v2-4`.

- [x] **v2.5: Botões que respondem e menos coisa na tela**
  Pulso verde ao salvar, janelas que crescem do botão com fundo escuro e borrado, ícones trocando com desfoque, rolagem elástica no fim da página e abas e listas sem animação. Ações secundárias da Botica e da Enfermaria no botão Mais. O mesmo `core/movimento.js` vai para a Oficina e a Cozinha. Cache `curandeiro-v2-5`.

- [ ] **v2.6: Depois do lançamento**
  O que a v2.0 deixou para conferir com o uso de verdade:
  - [ ] cada item da lista de funcionalidades das irmãs existe aqui, no mesmo lugar e com o mesmo nome;
  - [ ] funciona offline no celular, instalada como app;
  - [ ] alguém que nunca abriu a Enfermaria, mas usa a Cozinha, consegue criar uma poção e tratar um paciente sem ajuda;
  - [ ] uma semana de uso real numa mesa.
