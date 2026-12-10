  // Classe O Curandeiro (Guia de Xyleff Sualky, p. 43 a 49)

  var CURANDEIRO_INFO = {
    dadoVida: 10, // p. 44: 10 + CON no 1º nível, 1d10 (ou 6) + CON depois
    resistencias: ['sab', 'int'],
    armaduras: 'Leves, médias e escudos',
    armas: 'Adagas, dardos, fundas, bordões e bestas leves',
    ferramentas: ['Kit de Herbalismo', 'Kit de Venenos'],
    pericias: { escolhe: 2, de: ['Percepção', 'Intuição', 'Sobrevivência', 'Adestrar Animais', 'Natureza', 'Medicina', 'Investigação', 'Persuasão'] },
    riquezaInicial: '5d4 × 10 PO',
    ramosIniciais: { amarelo: 2, verde: 2, laranja: 2, roxo: 2 },
    multiclasse: { requisito: '13 de Sabedoria ou 13 de Destreza', ganha: 'Armadura leve, uma perícia e uma ferramenta à escolha' }, // p. 6
    pagina: 44
  };

  // Tabela O Curandeiro (p. 44). O arquétipo entra pelo Doutorado em Medicina.
  var CURANDEIRO_PROGRESSAO = [
    { nivel: 1, bp: 2, caracteristicas: ['Fundamentos da Medicina', 'Herbalismo', 'Toxicologia'] },
    { nivel: 2, bp: 2, caracteristicas: ['Hemograma Completo', 'Índole', 'Trabalho Honesto'] },
    { nivel: 3, bp: 2, caracteristicas: ['Doutorado em Medicina'] },
    { nivel: 4, bp: 2, caracteristicas: ['Incremento no Valor de Habilidade', 'Consulta Grátis'] },
    { nivel: 5, bp: 3, caracteristicas: ['Assistente de Campo'] },
    { nivel: 6, bp: 3, caracteristicas: ['Doutorado em Medicina'] },
    { nivel: 7, bp: 3, caracteristicas: ['Mão Firme', 'Síntese de Antídoto'] },
    { nivel: 8, bp: 3, caracteristicas: ['Incremento no Valor de Habilidade', 'Síntese de Veneno'] },
    { nivel: 9, bp: 4, caracteristicas: ['Reanimação'] },
    { nivel: 10, bp: 4, caracteristicas: ['Incremento no Valor de Habilidade', 'Raiz'] },
    { nivel: 11, bp: 4, caracteristicas: ['Doutorado em Medicina'] },
    { nivel: 12, bp: 4, caracteristicas: ['Incremento no Valor de Habilidade', 'Tratamento Intensivo'] },
    { nivel: 13, bp: 5, caracteristicas: ['Análise Crítica'] },
    { nivel: 14, bp: 5, caracteristicas: ['Tratamento Especial'] },
    { nivel: 15, bp: 5, caracteristicas: ['Reagente Saturado'] },
    { nivel: 16, bp: 5, caracteristicas: ['Incremento no Valor de Habilidade', 'Poções Melhores'] },
    { nivel: 17, bp: 6, caracteristicas: ['Socorrista'] },
    { nivel: 18, bp: 6, caracteristicas: ['Doutorado em Medicina'] },
    { nivel: 19, bp: 6, caracteristicas: ['Incremento no Valor de Habilidade', 'Check-Up Geral'] },
    { nivel: 20, bp: 6, caracteristicas: ['Cafézinho'] }
  ];

  var DOUTORADO_NIVEIS = [3, 6, 11, 18]; // p. 47
  var INDOLE_NIVEIS = [2, 7]; // p. 47: 2 perícias no 2º e mais 2 no 7º
  var MAO_FIRME_NIVEL = 7; // p. 48: a partir daqui nenhuma habilidade gasta uso do kit
  var KIT_SOCORROS_USOS = 10; // o Guia não diz; é o kit de primeiros socorros do Livro do Jogador

  // Herbalismo do Curandeiro (p. 45) comparado ao de quem não é Curandeiro (p. 148 e 149)
  var HERBALISMO_CURANDEIRO = {
    pericia: 'Medicina',
    ramosPorForrageio: 4, // os outros ganham 2
    minutosPorItem: 1, // os outros levam 1 hora
    minutosParaEnsinar: 1,
    conheceTodas: true,
    pagina: 45
  };

  // Raiz (p. 48): todo forrageio bem-sucedido também traz 1 ramo marrom, que substitui qualquer planta.
  // Na calculadora é Regra da Casa: a mesa liga, define o preço e quais cores ele troca (estado.ramoMarrom).
  // O preço e o "troca tudo" daqui são os do livro, usados quando a mesa liga sem mudar nada.
  var RAMO_MARROM = { id: 'marrom', nome: 'Marrom', preco: 1, podeComprar: false, nivel: 10, pagina: 48 };

  // Trabalho Honesto (p. 47): 8 horas e 25 PO de material, paga conforme o nível
  var TRABALHO_HONESTO = {
    horas: 8,
    custoMaterial: 25,
    faixas: [
      { de: 1, ate: 4, dados: '1d100' },
      { de: 5, ate: 8, dados: '2d100' },
      { de: 9, ate: 12, dados: '3d100' },
      { de: 13, ate: 16, dados: '4d100' },
      { de: 17, ate: 20, dados: '5d100' }
    ],
    pagina: 47
  };

  // Habilidades com custo ou limite que a Enfermaria controla.
  // kit = usos do Kit de Primeiros Socorros (zerados pela Mão Firme no nível 7)
  // ramos = ramos de qualquer cor; ramosDiferentes = precisa ser de cores diferentes
  // limite: 'dia-criatura', 'dia', 'descanso-curto', 'descanso-curto-aliado', 'criatura-total'
  var CURANDEIRO_HABILIDADES = [
    { id: 'estabilizacao_rapida', nome: 'Estabilização Rápida', nivel: 1, kit: 1, ramos: 0, tempo: 'Ação bônus', cura: 'nivel', pagina: 45,
      efeito: 'Estabiliza sem teste de Medicina. Gastando 1 uso do kit, a criatura recupera PV igual ao seu nível de Curandeiro.' },
    { id: 'pre_medicacao', nome: 'Pré-Medicação', nivel: 1, kit: 1, ramos: 1, tempo: 'Ação bônus', bonusCura: 'nivel', pagina: 45,
      efeito: 'Aliado a até 1,5 m: na próxima cura em até 1 minuto, recebe bônus igual ao seu nível de Curandeiro. Pode usar seguido.' },
    { id: 'estimular_regeneracao', nome: 'Estimular Regeneração', nivel: 1, kit: 1, ramos: 1, tempo: 'Descanso curto', limite: 'dia-criatura', pagina: 45,
      efeito: 'A criatura recupera o máximo de cada Dado de Vida gasto no descanso e perde 1 nível de exaustão.' },
    { id: 'massagem_revitalizante', nome: 'Massagem Revitalizante', nivel: 1, kit: 2, ramos: 1, tempo: '1 minuto', pagina: 45,
      efeito: 'A criatura gasta quantos Dados de Vida quiser para se curar, sem precisar descansar.' },
    { id: 'acupuntura', nome: 'Acupuntura', nivel: 1, kit: 2, ramos: 1, tempo: '1 minuto', limite: 'dia-criatura', pagina: 45,
      efeito: 'Recupera metade (para baixo) dos Dados de Vida que faltavam. Não cura PV na hora.' },
    { id: 'consulta_gratis', nome: 'Consulta Grátis', nivel: 4, kit: 0, ramos: 0, tempo: 'Ação livre, 1 por turno', limite: 'criatura-total', usosPorCriatura: 3, pagina: 47,
      efeito: 'Dê um palpite dos PV atuais de uma criatura que veja; o Mestre diz se é maior ou menor.' },
    { id: 'reanimacao', nome: 'Reanimação', nivel: 9, kit: 2, ramos: 0, tempo: 'Ação (estabilizar)', limite: 'dia-criatura', pagina: 48,
      efeito: 'Criatura morta há no máximo 1 minuto volta à vida estabilizada.' },
    { id: 'tratamento_intensivo', nome: 'Tratamento Intensivo', nivel: 12, kit: 1, ramos: 0, tempo: 'Ação', limite: 'descanso-curto', pagina: 48,
      efeito: 'A próxima cura que a criatura receber, mágica ou não, é dobrada.' },
    { id: 'analise_critica', nome: 'Análise Crítica', nivel: 13, kit: 0, ramos: 0, tempo: 'Ação', limite: 'descanso-curto-aliado', pagina: 48,
      efeito: 'Inimigo a até 15 m: o próximo ataque de um aliado contra ele neste turno é crítico se acertar. Um aliado por turno.' },
    { id: 'tratamento_especial', nome: 'Tratamento Especial', nivel: 14, kit: 3, ramos: 3, ramosDiferentes: true, tempo: 'Descanso curto', limite: 'dia', pagina: 48,
      efeito: 'O aliado tratado ganha os benefícios de um descanso longo; você ainda recebe os do descanso curto.' }
  ];
