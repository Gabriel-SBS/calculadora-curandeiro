  // Receitas próprias do Curandeiro (Guia de Xyleff Sualky, p. 46 a 56).
  // Mesmo formato do HERBAL_DB, mais: pagina, nivel, arquetipo, kit ('herbalismo' ou 'venenos')
  // e base (id de outra receita, deste arquivo ou do HERBAL_DB, que entra como ingrediente).
  // baseCategoria: a receita aceita qualquer poção de cura ('cura') ou qualquer veneno ('veneno').
  // Ramo "qualquer cor": { qualquer: true, qtd }. Ramo "X ou Y": { opcoes: [ids], qtd }.
  // preco null = o livro não dá preço de venda.

  var CURANDEIRO_RECEITAS = [
    // Fundamentos da Medicina: receitas exclusivas (p. 46).
    // A Cura Maior também aparece aqui como exclusiva, mas está nas receitas gerais (p. 149): a mesa decidiu que fica só no HERBAL_DB.
    // A "Poção específica" da mesma página não entra: receita e preço são a critério do Mestre.
    { id: 'repouso_verde', nome: 'Repouso Verde', nivel: 1, kit: 'herbalismo', preco: 400, pagina: 46,
      ramos: [{ id: 'verde', qtd: 3 }, { id: 'branco', qtd: 1 }, { id: 'preto', qtd: 1 }],
      efeito: 'Pomada passada no cadáver: protege da decomposição por 5 dias e estende o prazo para trazê-lo de volta à vida. Pode ser reaplicada a cada 5 dias.' },
    { id: 'folego', nome: 'Poção do Fôlego', nivel: 1, kit: 'herbalismo', preco: 300, pagina: 46,
      ramos: [{ id: 'azul', qtd: 3 }],
      efeito: 'Quem bebe pode prender a respiração por 1 hora.' },
    // O livro lista "1 Vermelho + 1 Azul + 1 Branco ou 1 Preto": a mesa confirmou vermelho + azul + (branco ou preto).
    { id: 'antidoto_petrificacao', nome: 'Antídoto de Petrificação', nivel: 1, kit: 'herbalismo', preco: 150, pagina: 46,
      ramos: [{ id: 'vermelho', qtd: 1 }, { id: 'azul', qtd: 1 }, { opcoes: ['branco', 'preto'], qtd: 1 }],
      efeito: 'Creme passado numa criatura petrificada: ela se despetrifica em 1d10 horas.' },
    { id: 'item_falso', nome: 'Item Herbáceo Falso', nivel: 1, kit: 'herbalismo', preco: 5, pagina: 46,
      ramos: [{ qualquer: true, qtd: 1 }],
      efeito: 'Parece perfeitamente com qualquer item herbáceo, mas não produz efeito nenhum.' },

    // Toxicologia (p. 46). Trocar o tipo de um veneno custa 1 ramo de qualquer cor e 1 minuto (VENENO_TIPOS).
    { id: 'envenenamento', nome: 'Poção de Envenenamento', nivel: 1, kit: 'venenos', preco: 500, pagina: 46,
      ramos: [{ qualquer: true, qtd: 1 }, { id: 'branco', qtd: 1 }, { id: 'preto', qtd: 1 }],
      tipo: 'ingestao', dano: '3d6', cd: 13,
      efeito: 'Parece uma poção de cura. Quem bebe sofre 3d6 de veneno e faz TR de Constituição CD 13 ou fica envenenado, sofrendo 3d6 por turno; cada sucesso reduz 1d6.' },
    { id: 'diluido', nome: 'Frasco de Veneno Diluído', nivel: 1, kit: 'venenos', preco: null, precoRegra: 'metade do veneno usado', baseCategoria: 'veneno', pagina: 46,
      ramos: [{ qualquer: true, qtd: 1 }],
      efeito: 'Transforma 1 frasco de veneno em 2 do mesmo veneno, cada um com metade do dano.' },
    { id: 'soro_verdade', nome: 'Soro da Verdade', nivel: 1, kit: 'venenos', preco: 250, pagina: 46,
      ramos: [{ id: 'branco', qtd: 1 }, { id: 'azul', qtd: 1 }], tipo: 'ingestao', cd: '8 + proficiência em Medicina',
      efeito: 'Quem bebe faz TR de Carisma; se falhar, não pode mentir deliberadamente por 1 minuto.' },

    // Reagente Saturado (nível 15, p. 49)
    { id: 'cura_melhorada', nome: 'Poção de Cura Melhorada', nivel: 15, kit: 'herbalismo', preco: null, baseCategoria: 'cura', pagina: 49,
      ramos: [{ id: 'branco', qtd: 5 }, { id: 'vermelho', qtd: 5 }],
      efeito: 'Os dados de cura da poção usada são dobrados. Depois, a criatura não consegue beber nenhuma poção por 24 horas.' },
    { id: 'veneno_melhorado', nome: 'Veneno Melhorado', nivel: 15, kit: 'venenos', preco: null, baseCategoria: 'veneno', pagina: 49,
      ramos: [{ id: 'preto', qtd: 5 }, { id: 'azul', qtd: 5 }],
      efeito: 'Os dados de dano do veneno usado são dobrados. Depois, a criatura não sofre dano de nenhum outro veneno por 24 horas.' },

    // Poções Melhores (nível 16, p. 49): cada cura pede a anterior como base
    { id: 'cura_superior', nome: 'Poção de Cura Superior', nivel: 16, kit: 'herbalismo', preco: 1000, base: 'cura_maior', pagina: 49,
      ramos: [{ id: 'branco', qtd: 1 }, { id: 'preto', qtd: 1 }, { id: 'vermelho', qtd: 1 }, { id: 'azul', qtd: 1 }],
      efeito: 'Cura 8d4 + 8 pontos de vida.' },
    { id: 'cura_suprema', nome: 'Poção de Cura Suprema', nivel: 16, kit: 'herbalismo', preco: 3000, base: 'cura_superior', pagina: 49,
      ramos: [{ id: 'branco', qtd: 3 }, { id: 'preto', qtd: 3 }],
      efeito: 'Cura 10d4 + 20 pontos de vida.' },
    { id: 'cura_completa', nome: 'Poção de Cura Completa', nivel: 16, kit: 'herbalismo', preco: 6000, base: 'cura_suprema', pagina: 49,
      ramos: [{ id: 'branco', qtd: 3 }, { id: 'preto', qtd: 3 }],
      efeito: 'Cura 70 pontos de vida, cegueira, surdez e qualquer doença.' },
    { id: 'vitalidade', nome: 'Poção de Vitalidade', nivel: 16, kit: 'herbalismo', preco: 8000, base: 'cura_completa', pagina: 49,
      ramos: [{ id: 'branco', qtd: 3 }, { id: 'preto', qtd: 3 }],
      efeito: 'Remove toda exaustão e cura doenças e venenos. Por 24 horas, cada Dado de Vida gasto cura o valor máximo.' },
    { id: 'velocidade', nome: 'Poção de Velocidade', nivel: 16, kit: 'herbalismo', preco: 3000, pagina: 49,
      ramos: [{ id: 'branco', qtd: 3 }, { id: 'preto', qtd: 3 }, { id: 'vermelho', qtd: 2 }, { id: 'azul', qtd: 2 }],
      efeito: 'Efeitos da magia Velocidade por 1 minuto, sem concentração.' },

    // Receitas de arquétipo. O livro não diz qual kit o Antídoto do Dr. Morte usa: a mesa decidiu pelo Kit de Herbalismo.
    { id: 'antidoto_dr_morte', nome: 'Antídoto', nivel: 18, arquetipo: 'dr_morte', kit: 'herbalismo', preco: null, pagina: 52,
      ramos: [{ id: 'branco', qtd: 1 }, { id: 'preto', qtd: 2 }, { id: 'azul', qtd: 3 }, { id: 'vermelho', qtd: 3 }, { id: 'roxo', qtd: 3 }],
      efeito: 'Cura a doença do Dr. Morte para sempre. Curado, você pode trocar de arquétipo e perde as habilidades deste.' },
    { id: 'anestesico', nome: 'Anestésico da Resistência Inabalável', nivel: 6, arquetipo: 'farmaceutico', kit: 'herbalismo', preco: null, pagina: 52,
      ramos: [{ id: 'branco', qtd: 2 }, { opcoes: ['preto', 'verde', 'vermelho', 'azul', 'branco', 'roxo', 'amarelo', 'laranja'], qtd: 1 }],
      efeito: 'Resistência ao tipo de dano do ramo extra (veja a tabela de ramos) por 10 minutos; depois, vulnerabilidade a ele por 30 minutos, +30 a cada nova dose.' },
    { id: 'cura_vital', nome: 'Cura Vital Ultrapoderosa', nivel: 11, arquetipo: 'farmaceutico', kit: 'herbalismo', preco: null, pagina: 53,
      ramos: [{ id: 'verde', qtd: 1 }, { id: 'roxo', qtd: 1 }, { id: 'amarelo', qtd: 1 }],
      efeito: 'Cura 3d8, 5d8, 7d8 ou 9d8, à escolha. Depois de 24 horas, a criatura sofre em dano o que curou, sem resistência.' },
    // Nível 15, fora dos níveis do Doutorado (3, 6, 11, 18): a mesa decidiu manter como está no livro.
    { id: 'ultra_energetico', nome: 'Ultra Energético Incrível', nivel: 15, arquetipo: 'farmaceutico', kit: 'herbalismo', preco: null, pagina: 53,
      ramos: [{ id: 'branco', qtd: 5 }, { id: 'vermelho', qtd: 3 }, { id: 'amarelo', qtd: 1 }, { id: 'verde', qtd: 1 }],
      efeito: 'Por 5 minutos: +3 m de deslocamento, uma ação adicional por turno, vantagem em testes e TR de Destreza, +2 de CA. No fim, exaustão 2 (3 junto com Velocidade). Mais de 3 no mesmo dia mata.' },
    { id: 'ultima_pocao', nome: 'Última Poção do Poder Supremo', nivel: 18, arquetipo: 'farmaceutico', kit: 'herbalismo', preco: null, pagina: 53,
      ramos: [{ id: 'preto', qtd: 10 }, { id: 'branco', qtd: 10 }, { id: 'vermelho', qtd: 15 }, { id: 'azul', qtd: 15 }],
      efeito: 'Por 10 minutos: vantagem em todos os ataques, resistência a todo dano, +5 em testes e TR, +6 m de deslocamento. No fim, 0 PV e 5 níveis de exaustão.' },
    { id: 'substancia', nome: 'Substância', nivel: 3, arquetipo: 'medico_clandestino', kit: 'herbalismo', preco: 150, pagina: 54,
      ramos: [{ id: 'verde', qtd: 3 }],
      efeito: 'Inalada, deixa a pessoa calma, sem efeito relevante. Vende por 150 PO. Altamente viciante.' },
    { id: 'shake', nome: 'Shake Proteico', nivel: 6, arquetipo: 'personal_trainer', kit: 'herbalismo', preco: null, pagina: 56,
      ramos: [{ id: 'verde', qtd: 3 }, { id: 'vermelho', qtd: 1 }],
      efeito: 'Vantagem para resistir a exaustão por 1 hora e permite fazer o Treinamento Intensivo durante o descanso curto sem perder o descanso.' },
    { id: 'o_suco', nome: 'O Suco', nivel: 18, arquetipo: 'personal_trainer', kit: 'herbalismo', preco: null, pagina: 56,
      ramos: [{ id: 'preto', qtd: 3 }, { id: 'branco', qtd: 3 }, { id: 'vermelho', qtd: 1 }, { id: 'laranja', qtd: 1 }],
      efeito: 'Força máxima vira 24 e +4 de Força por 24 horas. Depois, desvantagem em testes e TR por tantos dias quanto as doses seguidas.' }
  ];

  var VENENO_TIPOS = ['contato', 'ingestao', 'inalacao', 'ferimento']; // p. 46

  // Hemograma Completo (nível 2, p. 47): 1 minuto, 1 gota de sangue + 1 ramo da cor da análise
  var HEMOGRAMA_ANALISES = [
    { ramo: 'amarelo', revela: 'DNA, tipo sanguíneo, gravidez e raça' },
    { ramo: 'verde', revela: 'Doenças, venenos, poções e drogas no organismo' },
    { ramo: 'azul', revela: 'Maldições, nível de conjurador e efeitos mágicos' },
    { ramo: 'preto', revela: 'Quantas vezes foi ressuscitado' },
    { ramo: 'branco', revela: 'Resistências, imunidades e vulnerabilidades' },
    { ramo: 'laranja', revela: 'Outras informações específicas' },
    { ramo: 'vermelho', revela: 'Pontos de vida máximos e temporários' },
    { ramo: 'roxo', revela: 'Tamanho, idade, tipo de criatura, região, linhagem e antepassados' }
  ];
