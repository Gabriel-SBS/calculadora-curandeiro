  // Doutorado em Medicina: os 5 arquétipos (Guia de Xyleff Sualky, p. 50 a 56).
  // As receitas de arquétipo ficam em CURANDEIRO_RECEITAS (campo arquetipo).

  var CURANDEIRO_ARQUETIPOS = [
    { id: 'hematologista', nome: 'Hematologista', pagina: 50, caracteristicas: [
      { nivel: 3, nome: 'Controle Sanguíneo', pagina: 50, efeito: 'Truque Moldar Sangue (1 ação, 9 m): move ou coagula até 2 L de sangue, estabiliza uma criatura ou identifica o tipo sanguíneo.' },
      { nivel: 6, nome: 'Transfusão Sanguínea', pagina: 50, efeito: 'Num descanso curto, troca PV entre até 5 criaturas de sangue compatível (veja a tabela de compatibilidade).' },
      { nivel: 11, nome: 'Hemostasia', pagina: 50, efeito: 'Ação, 9 m: o alvo resiste a cortante, perfurante e concussão e é estabilizado se cair a 0 PV. Mantém gastando a ação.' },
      { nivel: 18, nome: 'Hemorragia', pagina: 51, efeito: 'Ação, 9 m, alvo que sofreu dano cortante ou perfurante: sangra 1d6 por turno, +1d6 por ação gasta, até 5d6.' }
    ] },
    { id: 'dr_morte', nome: 'Dr. Morte', pagina: 51, caracteristicas: [
      { nivel: 3, nome: 'Patologia Pestilenta', pagina: 51, efeito: 'Imune a doenças e venenos; desvantagem em Força (Atletismo). Tabela de sintomas só para interpretação.' },
      { nivel: 6, nome: 'Hematologia Tóxica', pagina: 51, efeito: 'Cria venenos gastando PV (veja a tabela de venenos) + 1 ramo preto ou branco por frasco. Antitoxina por 5 PV + 1 uso do kit. Os PV só voltam com 3 L de água e um descanso curto; cair a 0 PV assim é morte.' },
      { nivel: 11, nome: 'Arma Endógena', pagina: 52, efeito: 'Arma leve do próprio corpo por 5 PV: +1d8 de veneno que ignora resistência e imunidade (2d8 no 15º, 3d8 no 20º).' },
      { nivel: 18, nome: 'Contágio Viral', pagina: 52, efeito: 'A arma endógena pode ser marcial; recupera PV igual à metade do dano de veneno causado e transmite a doença.' },
      { nivel: 18, nome: 'Antídoto', pagina: 52, efeito: 'Receita que cura sua doença e permite trocar de arquétipo.' }
    ] },
    { id: 'farmaceutico', nome: 'Farmacêutico', pagina: 52, caracteristicas: [
      { nivel: 3, nome: 'Efeito Placebo', pagina: 52, efeito: 'Depois de 2 doses do mesmo item herbáceo, a 3ª pode ser falsa e funciona igual.' },
      { nivel: 6, nome: 'Anestésico da Resistência Inabalável', pagina: 52, efeito: 'Receita de resistência a um tipo de dano por 10 minutos.' },
      { nivel: 11, nome: 'Cura Vital Ultrapoderosa', pagina: 53, efeito: 'Receita de cura de 3d8 a 9d8 que vira dano em 24 horas.' },
      // Nível 15, fora dos níveis do Doutorado (3, 6, 11, 18): a mesa decidiu manter como está no livro
      { nivel: 15, nome: 'Ultra Energético Incrível', pagina: 53, efeito: 'Receita de velocidade por 5 minutos, com exaustão no fim.' },
      { nivel: 18, nome: 'Última Poção de Poder Supremo', pagina: 53, efeito: 'Receita de 10 minutos de poder que termina em 0 PV e exaustão 5.' }
    ] },
    { id: 'medico_clandestino', nome: 'Médico Clandestino', pagina: 53, caracteristicas: [
      { nivel: 3, nome: 'Na Margem da Lei', pagina: 53, efeito: 'Eu Conheço Um Cara (Trabalho Honesto por metade do ouro + 1 favor), Rede de Contatos, Medicina Rústica (kit de 1d10 usos, 1 vez por dia) e a receita Substância.' },
      { nivel: 6, nome: 'Curandeiro do Submundo', pagina: 54, efeito: 'Medicina no lugar de Intimidação e Persuasão, Mercado Clandestino, Sangria Rápida (1d6), Acupuntura Agressiva (1d6) e Bálsamo de Risco (+BP de cura abaixo da metade dos PV).' },
      { nivel: 11, nome: 'Fornecimento Ilícito', pagina: 54, efeito: 'Serviços pagos do submundo: entrega, limpeza, guarda-costas, esconderijo, lavagem de dinheiro e empréstimo.' },
      { nivel: 18, nome: 'Favor dos Grandes', pagina: 55, efeito: 'Uma vez por mês, um favor de um líder influente.' },
      { nivel: 18, nome: 'Eu Conheço O Cara', pagina: 55, efeito: 'Uma única vez: um Campeão derrota uma criatura de ND até 30.' }
    ] },
    { id: 'personal_trainer', nome: 'Personal Trainer', pagina: 55, caracteristicas: [
      { nivel: 3, nome: 'Treinamento Intensivo', pagina: 55, efeito: '1 hora de treino: proficiência ou especialização numa perícia por 24 horas, renovando todo dia.' },
      { nivel: 6, nome: 'Motivar', pagina: 56, efeito: 'Ajudar a até 9 m e a receita Shake Proteico.' },
      { nivel: 11, nome: 'Treino Inspirador', pagina: 56, efeito: '1 hora de treino: um talento por 24 horas. Uma vez por descanso longo.' },
      { nivel: 18, nome: 'O Suco', pagina: 56, efeito: 'Receita de +4 de Força por 24 horas.' },
      { nivel: 18, nome: 'Manual do Exercício', pagina: 56, efeito: '48 horas em até 7 dias: +2 num atributo (máximo 20), uma vez por atributo, como um manual ou tomo.' }
    ] }
  ];

  // Transfusão Sanguínea (p. 50). O dado é o d8 para sortear o tipo.
  var COMPATIBILIDADE_SANGUINEA = [
    { dado: 1, tipo: 'A+', doaPara: ['A+', 'AB+'], recebeDe: ['A+', 'A-', 'O+', 'O-'] },
    { dado: 2, tipo: 'A-', doaPara: ['A+', 'A-', 'AB+', 'AB-'], recebeDe: ['A-', 'O-'] },
    { dado: 3, tipo: 'B+', doaPara: ['B+', 'AB+'], recebeDe: ['B+', 'B-', 'O+', 'O-'] },
    { dado: 4, tipo: 'B-', doaPara: ['B+', 'B-', 'AB+', 'AB-'], recebeDe: ['B-', 'O-'] },
    { dado: 5, tipo: 'AB+', doaPara: ['AB+'], recebeDe: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
    { dado: 6, tipo: 'AB-', doaPara: ['AB+', 'AB-'], recebeDe: ['AB-', 'A-', 'B-', 'O-'] },
    { dado: 7, tipo: 'O+', doaPara: ['A+', 'B+', 'AB+', 'O+'], recebeDe: ['O+', 'O-'] },
    { dado: 8, tipo: 'O-', doaPara: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], recebeDe: ['O-'] }
  ];

  // Hematologia Tóxica do Dr. Morte (p. 52): custo em PV, CD do TR de Constituição, dano e tempo
  var HEMATOLOGIA_TOXICA = [
    { pv: 5, cd: 12, dano: '1d4', tempo: '1 minuto' },
    { pv: 10, cd: 13, dano: '2d4', tempo: '2 minutos' },
    { pv: 30, cd: 14, dano: '3d6', tempo: '10 minutos' },
    { pv: 60, cd: 15, dano: '6d6', tempo: '30 minutos' },
    { pv: 90, cd: 16, dano: '9d6', tempo: '1 hora' },
    { pv: 120, cd: 17, dano: '12d6', tempo: '8 horas' }
  ];

  // Anestésico do Farmacêutico (p. 52): ramo extra -> tipos de dano
  var ANESTESICO_RAMOS = {
    preto: ['Cortante', 'Perfurante', 'Concussão'],
    verde: ['Ácido', 'Venenoso'],
    vermelho: ['Fogo'],
    azul: ['Frio', 'Elétrico'],
    branco: ['Necrótico'],
    roxo: ['Psíquico'],
    amarelo: ['Radiante'],
    laranja: ['Trovejante']
  };

  // Fornecimento Ilícito do Médico Clandestino (p. 54 e 55). custo null = a combinar com o Mestre.
  var SERVICOS_ILICITOS = [
    { id: 'entrega', nome: 'Entrega de itens', limite: 5000, frete: 0.25, efeito: 'Itens de até 5.000 PO no total, pagos depois, mais 1/4 do valor de frete.' },
    { id: 'limpeza', nome: 'Limpeza', custo: null, efeito: 'Apaga rastros e provas do grupo.' },
    { id: 'guarda_costas', nome: 'Guarda-costas', custoDia: 10, efeito: 'Criminosos de ND 1, quantos o Mestre permitir.' },
    { id: 'esconderijo', nome: 'Esconderijo', custoDia: 250, efeito: 'Até 5 pessoas, com comida e água; maior ou especial é a combinar.' },
    { id: 'lavagem', nome: 'Lavagem de dinheiro', rendimentoMes: 0.10, efeito: 'O dinheiro na conta da organização rende 10% ao mês.' },
    { id: 'emprestimo', nome: 'Empréstimo', prazoMeses: 1, efeito: 'Qualquer quantia, para pagar em 1 mês; entradas na conta abatem a dívida.' }
  ];

  // Patologia Pestilenta do Dr. Morte (p. 51): só interpretação; escolhe um ou rola 1d20 na mesa
  var SINTOMAS_DR_MORTE = [
    'Sua pele fica com uma coloração pálida e esbranquiçada.',
    'Seus olhos ficam com uma aparência turva e amarelada.',
    'Seu hálito tem um odor forte e desagradável de putrefação.',
    'Suas mãos e pés ficam constantemente úmidos e frios.',
    'Você sofre de tremores constantes em momentos calmos, que melhoram em momentos de estresse.',
    'Você fica com dificuldade em controlar seus músculos faciais, o que causa caretas involuntárias.',
    'Você tem dificuldade em se concentrar, especialmente em ambientes barulhentos.',
    'Você sente coceira constante em várias partes do corpo.',
    'Sua voz fica rouca, falhada e você constantemente tem tosses fortes.',
    'Você tem um apetite insaciável e se alimenta de maneira voraz.',
    'Você tem dificuldade em dormir e fica constantemente sonolento durante o dia.',
    'Você sofre de alucinações visuais, que podem variar de manchas na visão a visões completas.',
    'Seus cabelos costumam cair constantemente.',
    'Você tem dificuldade em respirar profundamente, especialmente em ambientes fechados.',
    'Você tem um problema de pele que dá uma aparência horrenda e putrefata.',
    'Você tem o hábito de morder objetos inapropriados, como seus próprios dedos ou objetos aleatórios.',
    'Seu corpo produz um cheiro forte e ruim que atrai insetos.',
    'Você frequentemente esquece quem você é e imita outra pessoa pensando ser ela.',
    'Você tem dificuldades para ouvir o que as pessoas dizem às vezes.',
    'Você fica com dificuldade em distinguir cores e formas, especialmente em ambientes iluminados.'
  ];

  // Treinamento Intensivo (Personal Trainer, p. 55): as 18 perícias do Livro do Jogador
  var PERICIAS = ['Acrobacia', 'Adestrar Animais', 'Arcanismo', 'Atletismo', 'Atuação', 'Enganação', 'Furtividade', 'História',
    'Intimidação', 'Intuição', 'Investigação', 'Medicina', 'Natureza', 'Percepção', 'Persuasão', 'Prestidigitação', 'Religião', 'Sobrevivência'];

  // Manual do Exercício (Personal Trainer, p. 56): 48 horas em até 7 dias, +2 num atributo (máximo 20)
  var ATRIBUTOS = ['Força', 'Destreza', 'Constituição', 'Inteligência', 'Sabedoria', 'Carisma'];
  var MANUAL_HORAS = 48;
  var MANUAL_DIAS = 7;
