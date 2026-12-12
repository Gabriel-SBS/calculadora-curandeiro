  // "O que tem de novo". Nova versão: um objeto no topo da lista e NOVIDADES_VERSAO atualizado.
  var NOVIDADES_VERSAO = 'v2.5.1';

  var NOVIDADES = [
    {
      versao: 'v2.5.1',
      titulo: 'Prints do Guia no mesmo padrão',
      alterado: [
        'Os 6 prints do Guia foram refeitos com marcações numeradas, no mesmo padrão da Oficina e da Cozinha, e já mostram o botão Mais.'
      ]
    },
    {
      versao: 'v2.5',
      titulo: 'Botões que respondem e menos coisa na tela',
      novo: [
        'Ao salvar, anotar ou adicionar algo, o botão dá um pulso e fica verde por um instante, para você saber que gravou.',
        'A Ficha, as Novidades e as outras janelas crescem a partir do botão que você tocou. Atrás delas o fundo escurece e fica borrado. Abrindo pelo teclado, a janela aparece direto, sem animação.',
        'No fim da página a rolagem estica um pouco e volta.',
        'Na Botica e na Enfermaria, Copiar link, Cartão PNG, Copiar resultado e Favoritar foram para o botão Mais. Os botões de uso diário ficam à vista.'
      ],
      alterado: [
        'Troca de aba e itens da lista aparecem na hora, sem animação, porque você usa isso o tempo todo.',
        'No celular, os botões de + e − e as caixinhas de marcar ficaram com área de toque maior.',
        'O ícone de Copiado e o do tema claro e escuro trocam com um leve desfoque.'
      ]
    },
    {
      versao: 'v2.4',
      titulo: 'Dados no Doutorado e rolagem para o Discord',
      novo: [
        'Botão Rolar ao lado de cada dado do Doutorado: tipo sanguíneo (d8) de cada paciente, sintoma do Dr. Morte (d20), Cura Vital Ultrapoderosa, Medicina Rústica, Sangria Rápida e Acupuntura Agressiva. O campo de digitar continua para quem rola na mesa.',
        'Trabalho Honesto: role os d100 aqui ou digite o total da mesa.',
        'Arma Endógena: campo do veneno de cada acerto com Rolar. No 18º nível, o Contágio Viral devolve metade desse veneno aos seus PV num toque.',
        'Todo botão Rolar copia o resultado pronto para colar no Discord, com cada dado e o total (ex.: 🎲 Trabalho Honesto: 3d100 (45 + 12 + 88) = 145). O botão mostra Copiado por um instante.'
      ]
    },
    {
      versao: 'v2.3',
      titulo: 'Ramos iguais nas três, com Forragear e Herbolário',
      novo: [
        'Estoque dos 8 Ramos aberto, igual nas três calculadoras, com a Tabela dos 8 numa gaveta logo abaixo.',
        'Forragear: digite o d20 que tirou na mesa ou role no app, veja a cor e some 4 ramos no estoque, com Desfazer. O Curandeiro acha 4 ramos por forrageio, não 2 (p. 45).',
        'Herbolário do dia: role a loja (cada lote é um d20 para a cor e um d4 para a quantidade) ou anote os lotes tirados na mesa. Comprei leva o lote para o estoque; o pagamento você lança na Carteira.'
      ],
      alterado: [
        'O botão +2 de cada cor no estoque virou +4, que é o que o Curandeiro acha num forrageio (p. 45).',
        'O ramo marrom agora segue o livro (Raiz, p. 48) e deixou de ser Regra da Casa. A partir do 10º nível, cada forrageio que dá certo traz 1 Marrom, que fica no estoque e entra no lugar de qualquer cor que falte numa receita, começando pelas mais caras. Ele não se compra, então a lista não cobra mais 1 PO por ramo trocado.'
      ]
    },
    {
      versao: 'v2.2.1',
      titulo: 'Ícone e instalação no celular',
      alterado: [
        'Agora dá para instalar no celular pelo Chrome (Instalar app), não só criar atalho. O app ganhou ícone próprio na tela inicial, na aba do navegador e no iPhone.'
      ]
    },
    {
      versao: 'v2.2',
      titulo: 'Doutorado por nível e Ficha em duas janelas',
      novo: [
        "Doutorado: um seletor 3º · 6º · 11º · 18º no topo do painel. Cada nível mostra o que a característica faz e a ferramenta logo abaixo, e o cartão ao lado mostra a tabela dela, como a de compatibilidade da Transfusão.",
        "Janela Personagens e Mesas (Alt+P): personagem ativo, Regras da Casa, Mesa e Homebrew num lugar só."
      ],
      alterado: [
        "A Ficha (Alt+F) ficou só com Carteira, Grupo, Caderno, Diário, Tabela 1–20 e Imprimir / PDF.",
        "As gavetas do Doutorado sumiram. A Ponte com a Oficina e a Cozinha foi para o Diagnóstico, e o Backup ficou no rodapé.",
        "Com a Enfermaria aberta em duas abas, mudar algo numa não apaga o que você salvou na outra.",
        "Textos de homebrew que chegam de outra pessoa pela Mesa são limpos e cortados no tamanho máximo."
      ]
    },
    {
      versao: 'v2.1',
      titulo: 'Pacientes com PV e um Doutorado que faz coisas',
      novo: [
        "Enfermaria: cada paciente guarda PV atual e máximo. A cura entra no PV sozinha e o Bálsamo de Risco soma o BP quando o paciente está abaixo da metade.",
        "Enfermaria: botão Usar em todos, que aplica o mesmo tratamento em quem está na lista, pula quem está com PV cheio ou sem usos e volta tudo com um Desfazer.",
        "Enfermaria: cada paciente mostra os usos que ainda tem do tratamento escolhido e os 3 últimos que recebeu. O descanso longo limpa o histórico.",
        "Doutorado com ferramentas em todos os arquétipos: tipo sanguíneo e Transfusão no Hematologista; tabela de sintomas, criação de veneno com PV e Arma Endógena no Dr. Morte; Efeito Placebo, Cura Vital e Última Poção no Farmacêutico; kit rústico, Sangria, Acupuntura, dívida e lavagem no Médico Clandestino; perícias e Manual do Exercício no Personal Trainer.",
        "Antes do 3º nível, o Doutorado compara os cinco arquétipos em duas colunas. Clique num deles para ver o que cada característica faz.",
        "Fundo da Enfermaria com cruzes em relevo, selos de kit, gotas de soro e ataduras sobre uma luz suave."
      ],
      alterado: [
        "Onde o Guia pede dado, a página mostra qual é e você digita o resultado tirado na mesa ou no Discord. Nada é rolado pelo app.",
        "Antes do 3º nível, o Doutorado agora é índigo, para não se confundir com o verde da Enfermaria.",
        "No tema claro, os elementos do fundo da Enfermaria ficaram mais fortes.",
        "Personagens salvos na v2.0 continuam abrindo sem perder nada."
      ]
    },
    {
      versao: 'v2.0',
      titulo: 'Cores e fundos de cada aba',
      novo: [
        "Cada aba tem a sua cor: ouro-mel na Botica, verde-esmeralda na Enfermaria. No Doutorado, a cor segue o arquétipo escolhido na Ficha (carmim no Hematologista, verde-veneno no Dr. Morte, ciano no Farmacêutico, grafite e âmbar no Médico Clandestino e laranja no Personal Trainer).",
        "Fundos animados novos. Na Botica, os 8 ramos caem como plantas, cada um na sua cor, levados por um vento que muda de direção. Na Enfermaria, cruzes de cura acendem, sobem um pouco e se apagam. No Doutorado, cada arquétipo tem a sua cena: glóbulos, bolhas de veneno e caveiras, cápsulas, um beco com chuva e moedas, ou o monitor cardíaco.",
        "Origem dos ramos na Botica: comprar, forrageados, do estoque ou comprar pronto. Do estoque, a página avisa o que falta e só desconta quando tem tudo.",
        "Talento Artesão na Botica, que tira 20% de toda compra de ramos. A porcentagem muda nas Regras da Casa, na Ficha."
      ],
      alterado: [
        "Nada no fundo pisca. Com \"menos movimento\" ligado no sistema, cada aba mostra um quadro parado.",
        "No tema claro, as cores de destaque ficaram um pouco mais escuras, para os textos pequenos ficarem legíveis.",
        "No celular, a barra do navegador acompanha a cor da aba e do arquétipo.",
        "Os campos dos formulários do Doutorado não encostam mais no botão logo abaixo.",
        "O botão do personagem e as bolinhas de cor do cartão respondem ao toque."
      ]
    },
    {
      versao: 'v1.9',
      titulo: 'Estabilização',
      novo: [
        "Animação de fundo diferente em cada aba: Modo infusão na Botica (folhas e bolhas de poção), Modo bálsamo na Enfermaria (cruzes e halos de cura) e Modo laboratório no Doutorado, na cor do arquétipo."
      ],
      alterado: [
        "Os pontos do Guia que esperavam o Mestre foram decididos: o Ultra Energético fica no 15º nível, o Antídoto de Petrificação leva Vermelho, Azul e Branco ou Preto, a Cura Maior fica nas receitas gerais e os venenos levam 1 minuto, como os outros itens.",
        "O Antídoto do Dr. Morte agora usa o Kit de Herbalismo.",
        "Na Botica, o filtro \"Buscar entre\" vem antes da busca de receita.",
        "Os dados salvos ficam com o formato fechado para a v2.0. Personagens da v1.0 em diante continuam abrindo sem perder nada."
      ]
    },
    {
      versao: 'v1.8',
      titulo: 'Conteúdo e personalização',
      novo: [
        "Enciclopédia (Alt+E ou o botão na barra): todas as receitas do Curandeiro e do Herbalismo, os tratamentos, as características dos 5 Doutorados e os 8 ramos, com busca e filtro. Cada receita e tratamento abre direto na aba.",
        "Mesas na Ficha: cada mesa guarda o próprio Homebrew e as edições, e vale para todos os personagens. O Pacote da Mesa leva tudo para outro jogador.",
        "Homebrew: receitas (com ramos e preço de venda) e tratamentos (com kit, ramos e tempo) próprios da mesa. Eles aparecem na Botica, na Enfermaria, na busca e na Enciclopédia.",
        "Modo Editor: ligado na Mesa, mostra Editar na Botica e na Enfermaria para mudar a venda, o kit, os ramos e o efeito do livro só naquela mesa, com um botão para voltar ao livro."
      ]
    },
    {
      versao: 'v1.7',
      titulo: 'Recursos pequenos',
      novo: [
        "Efeitos no Grupo, Caderno e Diário na Ficha. O Caderno tem a mesma formatação da Oficina e da Cozinha (negrito, itálico, listas) e um checklist.",
        "Encerrar a sessão registra o resumo no Diário sozinho.",
        "Receitas e tratamentos favoritos: o botão Favoritar põe a receita ou o tratamento com uma estrela no começo dos atalhos.",
        "Imprimir / PDF na Ficha: uma folha limpa da aba aberta, com o grupo, o caderno e o diário."
      ],
      alterado: [
        "Corrigido: o Modo Combate só mostrava a Hemostasia e a Hemorragia do Hematologista com a Progressão desligada.",
        "Corrigido: o resumo do Modo Sessão mostrava \"NaN min\", e uma sessão aberta se perdia ao recarregar a página."
      ]
    },
    {
      versao: 'v1.6',
      titulo: 'Qualidade de vida na mesa',
      novo: [
        "Busca com Ctrl+K (ou a lupa no topo): acha qualquer receita, tratamento, característica do Doutorado ou ação e leva você até ela.",
        "Guia com prints das três abas, da Ficha e do Combate, no botão Guia ao lado das Novidades.",
        "Modo Sessão: inicie na barra do personagem e, no fim, ganhe um resumo pronto para o Discord com o ouro, o kit, os ramos e o que você fez.",
        "Modo Combate (Alt+B): conta as rodadas, gasta o kit e usa os tratamentos de ação e ação bônus com um clique. O Hematologista ganha a Hemostasia e a Hemorragia de 1d6 a 5d6.",
        "Desfazer: toda ação que gasta kit, ramos ou dinheiro mostra um aviso com Desfazer por alguns segundos.",
        "Copiar resultado na Botica e na Enfermaria, e Dividir saque na Carteira."
      ],
      alterado: [
        "A receita criada pela lista fica riscada em vez de sumir; \"limpar concluídos\" tira as que já foram feitas."
      ]
    },
    {
      versao: 'v1.5',
      titulo: 'Integrações: Mestre, Discord e VTT',
      novo: [
        "Resumo p/ Mestre na barra do personagem (Alt+R): copia nível, Doutorado, Carteira, kit, ramos, usos gastos e a lista, pronto para colar no Discord.",
        "Cartão PNG 2× HD da receita ou do tratamento, com 5 temas e 6 cores, assinatura no rodapé, copiar imagem, JSON para VTT (item do Foundry) e macros de Roll20 e Foundry.",
        "A lista de compras agora copia no formato do Discord, baixa em CSV e abre o compartilhar do celular.",
        "Botão Vender na Botica: lança a venda na Carteira."
      ],
      alterado: [
        "O histórico da Carteira mostra o motivo e a data à esquerda e o valor à direita, como na Oficina e na Cozinha.",
        "O Modo Embutido foi testado dentro de uma página de outra origem: tema, aba e resumo respondem."
      ]
    },
    {
      versao: 'v1.4',
      titulo: 'Ferramentas da Botica e da Ficha',
      novo: [
        "Chave de Progressão no topo: desligada, a Botica, a Enfermaria e o Doutorado mostram tudo, marcando o que o seu nível ainda não libera.",
        "Comparar A vs B na Botica: custo, venda, lucro e ramos de duas receitas lado a lado.",
        "Orçamento na lista de compras. Sem orçamento, ela compara com o saldo da Carteira.",
        "A lista de compras mostra quanto tempo leva para preparar tudo e em quantos dias de trabalho.",
        "Regras da Casa na Ficha: multiplicador de economia e horas de trabalho por dia.",
        "Tabela 1–20 na Ficha, com características, receitas e habilidades de cada nível e o Doutorado escolhido."
      ],
      alterado: [
        "Ração Vegetal e Kit de Disfarce agora pedem um ramo de cada cor, como diz o livro, e não vários da mesma cor.",
        "Com o ramo marrom ligado, a lista de compras mostra quanto sai trocando os ramos por marrom.",
        "Receitas gerais não mostram mais \"Nível undefinedº\"."
      ]
    },
    {
      versao: 'v1.3',
      titulo: 'Estabilidade, backup e links',
      novo: [
        "Botão Copiar link na Botica e na Enfermaria: quem abre o link cai direto na receita (com a quantidade) ou no tratamento.",
        "Diagnóstico no rodapé: mostra o que está salvo no navegador, repara dados estragados e limpa só a sessão.",
        "Ponto de Recuperação: salvo sozinho antes de importar um backup ou pacote, de reparar e de restaurar o padrão, e dá para voltar para ele.",
        "Restaurar padrão no rodapé, com confirmação.",
        "Ficha do personagem em .md: nível, Doutorado, Carteira, kit, ramos, lista de compras e pacientes."
      ],
      alterado: [
        "A página abre normalmente mesmo com dados quebrados no navegador e mantém os personagens que dá para salvar."
      ]
    },
    {
      versao: 'v1.2',
      titulo: 'Modo ervas e atalhos',
      novo: [
        "Modo ervas: no topo, ao lado do tema, liga folhas caindo na Botica, vapor na Enfermaria e gotas no Doutorado, atrás da página. Fica parado se o seu sistema pede menos movimento.",
        "Atalhos de teclado, os mesmos da Oficina e da Cozinha: 1, 2 e 3 trocam de aba, / vai para a busca, Alt+F abre a Ficha, Alt+C lança na Carteira, Alt+S e Alt+L fazem os descansos e ? mostra a lista."
      ],
      alterado: [
        "No celular, os botões ficaram maiores para acertar com o dedo.",
        "O contraste das cores foi conferido nos dois temas e nas três abas."
      ]
    },
    {
      versao: 'v1.1',
      titulo: 'Mais leve e mais testada',
      alterado: [
        'A página ficou mais leve: saíram do código mais de 400 regras de visual que não eram usadas aqui.',
        'No celular, as linhas do Hemograma não passam mais da borda da tela.',
        'Cada versão agora passa por um teste automático que usa a página como você usaria: escolhe receita, compra, cria, trata paciente, troca de arquétipo, faz backup e importa pacotes da Oficina e da Cozinha.'
      ]
    },
    {
      versao: 'v1.0',
      titulo: 'Primeira versão da Enfermaria',
      novo: [
        'Botica: todas as receitas que o seu Curandeiro conhece no nível e no Doutorado dele, com o custo dos ramos somando a cadeia inteira de poções, a página do livro e a escolha de cor ou de base quando a receita pede.',
        'Estoque dos 8 ramos, lista de compras que mostra o que falta e o botão Criar, que só desconta se houver ramo para tudo. "Comprar o que falta" paga pela Carteira.',
        'Enfermaria: os tratamentos com custo em kit e ramos, a cura pelo nível e os limites por criatura, por dia e por descanso. Mão Firme no 7º nível, Consulta Grátis e Trabalho Honesto lançado na Carteira.',
        'Doutorado: um painel para cada arquétipo, com tabela de sangue, venenos pagos com PV, doses do Anestésico e do Ultra Energético, serviços do submundo e treinos do Personal Trainer.',
        'Vários personagens, Carteira em PO/PP/PC, Backup .json e a Ponte com a Oficina do Forjador e a Cozinha do Cozinheiro.',
        'Ramo marrom como Regra da Casa: desligado por padrão; a mesa escolhe o preço e quais cores ele troca.'
      ]
    }
  ];
