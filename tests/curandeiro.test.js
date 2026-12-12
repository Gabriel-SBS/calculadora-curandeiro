'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = path.join(__dirname, '..', 'src');
const ARQUIVOS = [
  'data/ramos.js',
  'data/herbalismo.js',
  'data/classe.js',
  'data/receitas.js',
  'data/arquetipos.js',
  'data/novidades.js',
  'core/util.js',
  'core/notas-md.js',
  'regras/estado.js',
  'regras/comum.js',
  'regras/curandeiro.js',
  'regras/carteira.js',
  'regras/bancada-ponte.js',
  'regras/perfis.js',
  'regras/integracoes.js',
  'regras/mesas.js',
];

// btoa/atob são da web e não existem num contexto vm vazio
const app = { btoa, atob };
vm.createContext(app);
for (const f of ARQUIVOS) {
  vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), app, { filename: f });
}

// Copiados do Forjador sem alteração: precisam continuar servindo para as três calculadoras
const COMPARTILHADOS = [
  'core/util.js', 'core/icones.js', 'core/combo.js', 'core/campo-moeda.js', 'core/menu-sel.js', 'core/notas-md.js',
  'data/ramos.js', 'data/herbalismo.js', 'regras/comum.js', 'ui/controles.js', 'ui/tema.js',
];

test('Esqueleto: carrega dados, utilitários e estado do Curandeiro', () => {
  assert.equal(app.APP_ID, 'curandeiro');
  assert.equal(app.estadoPadrao().nivelCurandeiro, 1);
  assert.equal(app.RAMOS_DB.length, 8);
  assert.equal(app.HERBAL_DB.length, 23);
  assert.equal(app.fmtMoeda(9.6), '9 PO 6 PP');
});

test('Arquivos compartilhados não citam nada do Curandeiro', () => {
  for (const f of COMPARTILHADOS) {
    const codigo = fs.readFileSync(path.join(SRC, f), 'utf8');
    const achado = codigo.match(/curandeiro|Curandeiro|APP_ID = /);
    assert.equal(achado, null, `${f} cita "${achado && achado[0]}"`);
  }
});

// Só roda quando a pasta do Forjador está ao lado (como na Bancada Multiversal)
const FORJADOR = path.join(__dirname, '..', '..', 'calculadora-forjador', 'src');
test('Arquivos compartilhados continuam iguais aos do Forjador', { skip: !fs.existsSync(FORJADOR) }, () => {
  for (const f of COMPARTILHADOS) {
    const aqui = fs.readFileSync(path.join(SRC, f), 'utf8');
    const la = fs.readFileSync(path.join(FORJADOR, f), 'utf8');
    assert.equal(aqui, la, `${f} divergiu do Forjador`);
  }
});

test('build.py junta todos os arquivos de src/ que existem', () => {
  const build = fs.readFileSync(path.join(__dirname, '..', 'build.py'), 'utf8');
  for (const f of ['data/ramos.js', 'data/herbalismo.js', 'data/classe.js', 'data/receitas.js', 'data/arquetipos.js', 'regras/estado.js', 'regras/curandeiro.js', 'regras/carteira.js', 'regras/bancada-ponte.js', 'regras/perfis.js', 'ui/abas.js', 'ui/ficha.js', 'ui/botica.js', 'ui/enfermaria.js', 'ui/doutorado.js', 'ui/dados.js', 'ui/novidades.js', 'ui/embed.js', 'data/novidades.js']) {
    const [pasta, nome] = f.split('/');
    assert.ok(build.includes(`SRC / "${pasta}" / "${nome}"`), `build.py não inclui ${f}`);
  }
});

// Dados do Guia (etapa 2)

test('Progressão: 20 níveis com o bônus de proficiência do livro (p. 44)', () => {
  const p = app.CURANDEIRO_PROGRESSAO;
  assert.equal(p.length, 20);
  p.forEach((n, i) => {
    assert.equal(n.nivel, i + 1);
    assert.equal(n.bp, 2 + Math.floor(i / 4));
  });
  for (const nv of app.DOUTORADO_NIVEIS) {
    assert.ok(p[nv - 1].caracteristicas.includes('Doutorado em Medicina'), `nível ${nv}`);
  }
});

test('Receitas: todo ramo e toda base existem', () => {
  const ids = new Set([...app.HERBAL_DB, ...app.CURANDEIRO_RECEITAS].map((r) => r.id));
  assert.equal(ids.size, app.HERBAL_DB.length + app.CURANDEIRO_RECEITAS.length, 'id repetido');
  for (const r of app.CURANDEIRO_RECEITAS) {
    assert.ok(r.pagina >= 46 && r.pagina <= 56, `${r.id} sem página`);
    if (r.base) assert.ok(ids.has(r.base), `${r.id}: base ${r.base} não existe`);
    for (const ing of r.ramos) {
      const cores = ing.qualquer ? [] : ing.opcoes || [ing.id];
      for (const c of cores) assert.ok(app.RAMOS_MAP[c], `${r.id}: ramo ${c}`);
      assert.ok(ing.qtd >= 1);
    }
    if (r.arquetipo) assert.ok(app.CURANDEIRO_ARQUETIPOS.some((a) => a.id === r.arquetipo), `${r.id}: ${r.arquetipo}`);
  }
});

test('Última Poção custa 4.500 PO em ramos comprados', () => {
  const r = app.CURANDEIRO_RECEITAS.find((x) => x.id === 'ultima_pocao');
  const total = r.ramos.reduce((s, i) => s + app.RAMOS_MAP[i.id].preco * i.qtd, 0);
  assert.equal(total, 4500);
});

test('Arquétipos: 5, com características só nos níveis do Doutorado (exceto o 15 do Farmacêutico)', () => {
  assert.equal(app.CURANDEIRO_ARQUETIPOS.length, 5);
  for (const a of app.CURANDEIRO_ARQUETIPOS) {
    for (const c of a.caracteristicas) {
      const ok = app.DOUTORADO_NIVEIS.includes(c.nivel) || (a.id === 'farmaceutico' && c.nivel === 15);
      assert.ok(ok, `${a.id}: ${c.nome} no nível ${c.nivel}`);
    }
  }
});

test('Compatibilidade sanguínea: quem doa para X aparece no "recebe de" de X', () => {
  const tabela = app.COMPATIBILIDADE_SANGUINEA;
  const porTipo = Object.fromEntries(tabela.map((t) => [t.tipo, t]));
  for (const t of tabela) {
    for (const alvo of t.doaPara) assert.ok(porTipo[alvo].recebeDe.includes(t.tipo), `${t.tipo} -> ${alvo}`);
    for (const fonte of t.recebeDe) assert.ok(porTipo[fonte].doaPara.includes(t.tipo), `${fonte} -> ${t.tipo}`);
  }
});

test('Anestésico e Hemograma cobrem os 8 ramos', () => {
  const cores = [...app.RAMOS_DB.map((r) => r.id)].sort();
  assert.deepEqual(Object.keys(app.ANESTESICO_RAMOS).sort(), cores);
  assert.deepEqual([...app.HEMOGRAMA_ANALISES.map((h) => h.ramo)].sort(), cores);
});

// Regras (etapa 3)

test('Bônus de proficiência e características até o nível, com as do arquétipo', () => {
  assert.equal(app.bpCurandeiro(1), 2);
  assert.equal(app.bpCurandeiro(20), 6);
  assert.equal(app.bpCurandeiro(99), 6);
  const ate6 = app.caracteristicasAte(6, 'hematologista').map((c) => c.nome);
  assert.ok(ate6.includes('Transfusão Sanguínea'));
  assert.ok(!ate6.includes('Hemostasia'));
  assert.equal(app.caracteristicasAte(2, '').length, 6);
});

test('Receitas disponíveis dependem do nível e do arquétipo', () => {
  const ids = (n, a) => app.receitasDisponiveis(n, a).map((r) => r.id);
  assert.ok(ids(1, '').includes('cura_menor'), 'conhece todas as gerais');
  assert.ok(!ids(15, 'farmaceutico').includes('cura_superior'));
  assert.ok(ids(16, 'farmaceutico').includes('cura_superior'));
  assert.ok(ids(15, 'farmaceutico').includes('ultra_energetico'));
  assert.ok(!ids(20, 'hematologista').includes('ultra_energetico'));
});

test('Custo soma a cadeia inteira de poções', () => {
  // Completa = Suprema + Superior + Maior + Menor
  const c = app.custoReceita('cura_completa', { nivel: 16 });
  assert.deepEqual([...c.cadeia], ['cura_completa', 'cura_suprema', 'cura_superior', 'cura_maior', 'cura_menor']);
  assert.deepEqual({ ...c.ramos }, { branco: 7, preto: 7, vermelho: 2, azul: 2, roxo: 1, amarelo: 1, laranja: 1, verde: 1 });
  assert.equal(c.custoPo, 7 * 150 * 2 + 2 * 50 * 2 + 4 * 5);
});

test('Ramo "qualquer" e "X ou Y" usam o mais barato, ou a escolha feita', () => {
  assert.equal(app.custoReceita('envenenamento').custoPo, 5 + 150 + 150);
  assert.equal(app.custoReceita('envenenamento', { escolhas: { envenenamento: 'azul' } }).custoPo, 50 + 300);
  assert.equal(app.custoReceita('anestesico', { escolhas: { anestesico: 'vermelho' } }).ramos.vermelho, 1);
});

test('Receitas sobre qualquer base: sem base avisam, com base somam', () => {
  assert.equal(app.custoReceita('cura_melhorada').baseIndefinida, true);
  const c = app.custoReceita('cura_melhorada', { base: 'cura_maior' });
  assert.equal(c.baseIndefinida, false);
  assert.equal(c.custoPo, 5 * 150 + 5 * 50 + 50 + 50 + 4 * 5);
});

test('Ramo marrom: Regra da Casa desligada por padrão, só a partir do nível 10', () => {
  const livro = { ...app.estadoPadrao().ramoMarrom, ativo: true };
  assert.equal(app.estadoPadrao().ramoMarrom.ativo, false);
  assert.equal(app.custoReceita('ultima_pocao', { nivel: 20 }).custoComMarrom, 4500, 'desligado');
  assert.equal(app.custoReceita('ultima_pocao', { nivel: 9, marrom: livro }).custoComMarrom, 4500, 'sem Raiz');
  const tudo = app.custoReceita('ultima_pocao', { nivel: 10, marrom: livro });
  assert.equal(tudo.marromMax, 50);
  assert.equal(tudo.custoComMarrom, 50);
  const casa = app.custoReceita('ultima_pocao', { nivel: 10, marrom: { ativo: true, preco: 10, troca: ['vermelho', 'azul'] } });
  assert.equal(casa.marromMax, 30);
  assert.equal(casa.custoComMarrom, 3000 + 30 * 10);
});

test('Ramo marrom: valores estranhos de backup viram algo seguro', () => {
  const s = app.sanitizarRamoMarrom({ ativo: 'sim', preco: -5, troca: ['azul', 'azul', 'rosa'] });
  assert.deepEqual({ ...s, troca: [...s.troca] }, { ativo: false, preco: 0, troca: ['azul'] });
  assert.equal(app.sanitizarRamoMarrom(null).ativo, false);
});

test('Regras da Casa: multiplicador de economia muda o preço dos ramos', () => {
  assert.equal(app.custoReceita('folego', { rc: { economiaMult: 2 } }).custoPo, 300);
});

test('Mão Firme zera o kit no nível 7; cura usa o nível', () => {
  const estab = app.CURANDEIRO_HABILIDADES.find((h) => h.id === 'estabilizacao_rapida');
  assert.deepEqual({ ...app.custoHabilidade(estab, 6) }, { kit: 1, ramos: 0, cura: 6, bonusCura: 0 });
  assert.equal(app.custoHabilidade(estab, 7).kit, 0);
  const consulta = app.CURANDEIRO_HABILIDADES.find((h) => h.id === 'consulta_gratis');
  assert.deepEqual({ ...app.limiteHabilidade(consulta) }, { usos: 3, janela: 'criatura-total' });
  assert.equal(app.limiteHabilidade(app.CURANDEIRO_HABILIDADES[0]), null);
});

test('Sangue, Hematologia Tóxica, Anestésico, Consulta e Trabalho Honesto', () => {
  assert.equal(app.podeDoarSangue('O-', 'AB+'), true);
  assert.equal(app.podeDoarSangue('AB+', 'O-'), false);
  const v = app.venenosHematologia(30);
  assert.deepEqual([...v.map((l) => l.possivel)], [true, true, false, false, false, false]);
  assert.equal(app.vulnerabilidadeAnestesico(1), 30);
  assert.equal(app.vulnerabilidadeAnestesico(3), 90);
  assert.equal(app.palpiteConsulta(0, 51), 25);
  const t = app.trabalhoHonesto(9, true);
  assert.equal(t.dados, '3d100');
  assert.equal(t.qtdD100, 3);
  assert.equal(t.fracaoOuro, 0.5);
});

// Botica (etapa 4)

test('Estado salvo é conferido ao carregar', () => {
  const e = app.carregarEstado({
    nivelCurandeiro: '50', arquetipoCurandeiro: 'bruxo',
    estoque: { verde: '7', azul: -3, rosa: 9 },
    lista: [{ id: 'folego', qtd: 0 }, { id: 'nao_existe', qtd: 2 }, null],
    escolhas: { envenenamento: 'azul', folego: 'rosa' },
    bases: { diluido: 'envenenamento', cura_melhorada: 'xxx' },
    filtro: 'hack'
  });
  assert.equal(e.nivelCurandeiro, 20);
  assert.equal(e.arquetipoCurandeiro, '');
  assert.equal(e.estoque.verde, 7);
  assert.equal(e.estoque.azul, 0);
  assert.equal(e.estoque.rosa, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(e.lista)), [{ id: 'folego', qtd: 1 }]);
  assert.deepEqual({ ...e.escolhas }, { envenenamento: 'azul' });
  assert.deepEqual({ ...e.bases }, { diluido: 'envenenamento' });
  assert.equal(e.filtro, 'todas');
  assert.equal(app.carregarEstado('lixo').nivelCurandeiro, 1);
});

test('Bases possíveis: curas e venenos que o personagem conhece', () => {
  const curas = app.basesPossiveis('cura', 16, '').map((r) => r.id);
  assert.ok(curas.includes('cura_menor') && curas.includes('cura_superior'));
  assert.ok(!curas.includes('cura_melhorada'));
  const venenos = app.basesPossiveis('veneno', 1, '').map((r) => r.id);
  assert.ok(venenos.includes('envenenamento') && venenos.includes('veneno_5e'));
  assert.ok(!venenos.includes('diluido'));
});

test('Lista de compras soma a cadeia e mostra o que falta', () => {
  const itens = [{ id: 'folego', qtd: 2 }, { id: 'cura_maior', qtd: 1 }];
  const l = app.listaCompras(itens, { azul: 4 });
  const azul = l.linhas.find((x) => x.cor === 'azul');
  assert.deepEqual({ ...azul }, { cor: 'azul', precisa: 7, tem: 4, falta: 3, trocaMarrom: false });
  assert.equal(l.custoFalta, 3 * 50 + 50 + 4 * 5);
  assert.equal(app.listaCompras([{ id: 'diluido', qtd: 1 }], {}).baseIndefinida, true);
});

test('Criar do estoque desconta tudo ou nada', () => {
  const est = { azul: 5, verde: 1 };
  const ok = app.criarDoEstoque(est, { id: 'folego', qtd: 1 });
  assert.equal(ok.ok, true);
  assert.equal(ok.estoque.azul, 2);
  assert.equal(ok.estoque.verde, 1);
  const falha = app.criarDoEstoque(est, { id: 'folego', qtd: 2 });
  assert.equal(falha.ok, false);
  assert.equal(falha.faltando[0].falta, 1);
  assert.equal(est.azul, 5, 'estoque original intacto');
});

test('Receitas gerais com ramo "qualquer" (formato do Forjador) também têm custo', () => {
  for (const r of app.HERBAL_DB) {
    const c = app.custoReceita(r.id);
    assert.ok(Number.isFinite(c.custoPo) && c.custoPo > 0, r.id);
  }
  assert.equal(app.custoReceita('racao_vegetal').custoPo, 15);
});

// Enfermaria (etapa 5)

const hab = (id) => app.habilidadeById(id);
const est0 = (extra) => ({ nivelCurandeiro: 1, kitUsos: 10, estoque: { amarelo: 1, verde: 2, branco: 3 }, usos: {}, ...extra });

test('Habilidades liberadas pelo nível', () => {
  assert.equal(app.habilidadesDisponiveis(1).length, 5);
  assert.ok(app.habilidadesDisponiveis(14).some((h) => h.id === 'tratamento_especial'));
});

test('Usar gasta kit e o ramo mais barato, e conta o limite por criatura', () => {
  const r = app.usarHabilidade(est0(), hab('acupuntura'), 'p1');
  assert.equal(r.ok, true);
  assert.equal(r.kitUsos, 8);
  assert.deepEqual([...r.ramosUsados], ['amarelo']);
  assert.equal(r.estoque.amarelo, 0);
  assert.equal(app.usosRestantes(hab('acupuntura'), r.usos, 'p1'), 0);
  assert.equal(app.usosRestantes(hab('acupuntura'), r.usos, 'p2'), 1);
  assert.equal(app.usarHabilidade({ ...est0(), usos: r.usos }, hab('acupuntura'), 'p1').motivo, 'limite');
});

test('Usar falha sem mudar nada quando falta kit, ramo ou paciente', () => {
  assert.equal(app.usarHabilidade(est0({ kitUsos: 1 }), hab('massagem_revitalizante')).motivo, 'kit');
  assert.equal(app.usarHabilidade(est0({ estoque: {} }), hab('pre_medicacao')).motivo, 'ramos');
  assert.equal(app.usarHabilidade(est0(), hab('acupuntura'), '').motivo, 'paciente');
});

test('Mão Firme: no nível 7 o kit não é gasto; cura igual ao nível', () => {
  const r = app.usarHabilidade(est0({ nivelCurandeiro: 7, kitUsos: 0 }), hab('estabilizacao_rapida'));
  assert.equal(r.ok, true);
  assert.equal(r.kitUsos, 0);
  assert.equal(r.cura, 7);
});

test('Tratamento Especial pede 3 ramos de cores diferentes', () => {
  const pouco = { nivelCurandeiro: 14, kitUsos: 10, estoque: { verde: 5, branco: 1 }, usos: {} };
  assert.equal(app.usarHabilidade(pouco, hab('tratamento_especial')).motivo, 'ramos');
  const ok = app.usarHabilidade({ ...pouco, estoque: { verde: 5, branco: 1, azul: 1 } }, hab('tratamento_especial'));
  assert.deepEqual([...ok.ramosUsados].sort(), ['azul', 'branco', 'verde']);
});

test('Descansos zeram só as janelas certas; Consulta Grátis nunca volta', () => {
  const usos = { 'acupuntura|p1': 1, 'tratamento_intensivo|*': 1, 'consulta_gratis|p1': 3, 'analise_critica|p2': 1 };
  assert.deepEqual({ ...app.aplicarDescanso(usos, 'curto') }, { 'acupuntura|p1': 1, 'consulta_gratis|p1': 3 });
  assert.deepEqual({ ...app.aplicarDescanso(usos, 'longo') }, { 'consulta_gratis|p1': 3 });
});

test('Consulta Grátis estreita o intervalo a cada resposta', () => {
  let c = { min: 0, max: null, tentativas: 0 };
  c = app.registrarConsulta(c, 100, 'menor');
  assert.deepEqual({ ...c }, { min: 0, max: 99, tentativas: 1 });
  c = app.registrarConsulta(c, 50, 'maior');
  assert.deepEqual({ ...c }, { min: 51, max: 99, tentativas: 2 });
  assert.equal(app.palpiteConsulta(c.min, c.max), 75);
  assert.equal(app.registrarConsulta({ min: 0, max: null, tentativas: 0 }, 30, 'maior').min, 31);
});

test('Trabalho Honesto: confere a rolagem e desconta os 25 PO', () => {
  assert.deepEqual({ ...app.ganhoTrabalho(5, 120, false) }, { valido: true, bruto: 120, liquido: 95, minimo: 2, maximo: 200 });
  assert.equal(app.ganhoTrabalho(5, 120, true).bruto, 60);
  assert.equal(app.ganhoTrabalho(1, 101, false).valido, false);
});

test('Estado da Enfermaria é conferido ao carregar', () => {
  const e = app.carregarEstado({
    kitUsos: 50,
    pacientes: [{ id: 'p1', nome: 'Thorin', consulta: { min: 5, max: '', tentativas: 9 } }, { id: '<x>', nome: 'mal' }],
    pacienteAtual: 'p9',
    usos: { 'acupuntura|p1': 1, 'voar|p1': 2, 'reanimacao|p1': -1 }
  });
  assert.equal(e.kitUsos, 10);
  assert.equal(e.pacientes.length, 1);
  assert.deepEqual({ ...e.pacientes[0].consulta }, { min: 5, max: null, tentativas: 3 });
  assert.equal(e.pacienteAtual, '');
  assert.deepEqual({ ...e.usos }, { 'acupuntura|p1': 1 });
});

// Doutorado (etapa 6)

test('Hemorragia vai de 1d6 a 5d6; Arma Endógena cresce no 15º e no 20º', () => {
  assert.equal(app.danoHemorragia(1), '1d6');
  assert.equal(app.danoHemorragia(9), '5d6');
  assert.equal(app.danoArmaEndogena(11), '1d8');
  assert.equal(app.danoArmaEndogena(15), '2d8');
  assert.equal(app.danoArmaEndogena(20), '3d8');
});

test('Ultra Energético: exaustão 2 ou 3, e a 4ª dose no dia mata', () => {
  assert.deepEqual({ ...app.riscoUltra(1, false) }, { exaustao: 2, morte: false, ultimaSegura: false });
  assert.equal(app.riscoUltra(1, true).exaustao, 3);
  assert.equal(app.riscoUltra(3).ultimaSegura, true);
  assert.equal(app.riscoUltra(4).morte, true);
  assert.equal(app.diasPenalidadeSuco(3), 3);
});

test('Serviços do submundo: frete de 1/4, limite de 5.000 PO, diárias e lavagem', () => {
  assert.equal(app.custoServico('entrega', 1000), 1250);
  assert.equal(app.custoServico('entrega', 6000), null);
  assert.equal(app.custoServico('guarda_costas', 0, 3, 2), 60);
  assert.equal(app.custoServico('esconderijo', 0, 0, 4), 1000);
  assert.equal(app.custoServico('lavagem', 2500), 250);
});

test('Estado do Doutorado é conferido ao carregar', () => {
  const e = app.carregarEstado({ doutorado: { ultraDoses: -2, favores: '4', oCaraUsado: 'sim', treinos: [{ aluno: 'Lia', pericia: 'Atletismo' }, { aluno: 3 }] } });
  assert.equal(e.doutorado.ultraDoses, 0);
  assert.equal(e.doutorado.favores, 4);
  assert.equal(e.doutorado.oCaraUsado, false);
  assert.equal(e.doutorado.treinos.length, 1);
});

// v1.0: personagens, Carteira, Backup e Ponte (etapa 7)

const T = '2026-12-10T12:00:00.000Z';

test('Carteira: entrada, saída sem saldo recusada e histórico', () => {
  let c = app.sanitizarCarteira(null);
  let r = app.lancarCarteira(c, 12.5, 'Trabalho Honesto', T);
  assert.equal(r.ok, true);
  assert.deepEqual([r.carteira.po, r.carteira.pp, r.carteira.pc], [12, 5, 0]);
  assert.equal(r.carteira.hist[0].deltaPc, 1250);
  assert.equal(app.lancarCarteira(r.carteira, -20, 'x', T).motivo, 'saldo');
  r = app.lancarCarteira(r.carteira, -0.07, 'giz', T);
  assert.equal(app.totalPcCarteira(r.carteira), 1243);
});

test('Comprar o que falta na Botica: estoque sobe e a Carteira paga, tudo ou nada', () => {
  const est = { lista: [{ id: 'folego', qtd: 1 }], estoque: { azul: 1 }, carteira: app.sanitizarCarteira({ po: 120 }) };
  const ok = app.comprarFaltantes(est, { agora: T });
  assert.equal(ok.ok, true);
  assert.equal(ok.estoque.azul, 3);
  assert.equal(ok.carteira.po, 20);
  assert.equal(app.comprarFaltantes({ ...est, carteira: app.sanitizarCarteira({ po: 50 }) }).motivo, 'saldo');
  assert.equal(app.comprarFaltantes({ ...est, estoque: { azul: 9 } }).motivo, 'nada');
});

test('Multiplicador de economia do personagem entra no custo', () => {
  const e = app.carregarEstado({ regrasCasa: { economiaMult: 1.5 } });
  assert.equal(e.regrasCasa.economiaMult, 1.5);
  assert.equal(app.custoReceita('folego', { rc: e.regrasCasa }).custoPo, 225);
  assert.equal(app.estadoPadrao().regrasCasa.economiaMult, 1);
});

test('Perfis: o estado antigo vira o primeiro personagem; ids ruins caem', () => {
  const d = app.carregarPerfis(null, { nivelCurandeiro: 9 });
  assert.equal(d.perfis.length, 1);
  assert.equal(d.perfis[0].estado.nivelCurandeiro, 9);
  assert.equal(d.ativo, d.perfis[0].id);
  const d2 = app.carregarPerfis({ ativo: 'zz', perfis: [{ id: 'a1', estado: {} }, { id: 'a1', estado: {} }, { id: '<x>', estado: {} }] });
  assert.equal(d2.perfis.length, 1);
  assert.equal(d2.ativo, 'a1');
});

test('Backup: ida e volta, checksum e importar só acrescenta', () => {
  const dados = app.carregarPerfis({ ativo: 'a1', perfis: [{ id: 'a1', estado: { nomePersonagem: 'Ilsa', nivelCurandeiro: 5 } }] });
  const arq = JSON.parse(JSON.stringify(app.montarBackup(dados, T)));
  const v = app.validarBackup(arq);
  assert.equal(v.ok, true);
  assert.equal(v.checksumOk, true);
  arq.perfis[0].estado.nivelCurandeiro = 20;
  assert.equal(app.validarBackup(arq).checksumOk, false);
  assert.equal(app.validarBackup({ tipo: 'outro' }).ok, false);
  const r = app.acrescentarPerfis(dados, v.perfis);
  assert.equal(r.dados.perfis.length, 2);
  assert.notEqual(r.dados.perfis[1].id, 'a1', 'id repetido ganha outro');
  assert.equal(r.dados.perfis[1].estado.nomePersonagem, 'Ilsa');
});

test('Ponte: o pacote do Curandeiro volta igual e soma ou substitui', () => {
  const pac = JSON.parse(JSON.stringify(app.montarPacoteBancada({
    carteira: { po: 10 }, estoqueRamos: { verde: 3 }, regrasCasa: { economiaMult: 1.2 }
  })));
  assert.equal(pac.tipo, 'bancada-pacote-v1');
  assert.equal(pac.origem, 'curandeiro');
  const v = app.validarPacoteBancada(pac);
  assert.equal(v.ok && v.checksumOk, true);
  assert.equal(v.regrasEconomia.multEconomia, 1.2);
  const atual = { carteira: { po: 5 }, estoqueRamos: { verde: 1, azul: 2 }, regrasCasa: {} };
  const soma = app.aplicarPacoteBancada(atual, v, 'merge');
  assert.equal(soma.carteira.po, 15);
  assert.equal(soma.estoqueRamos.verde, 4);
  assert.equal(soma.regrasCasa.economiaMult, 1.2);
  const troca = app.aplicarPacoteBancada(atual, v, 'replace');
  assert.equal(troca.carteira.po, 10);
  assert.equal(troca.estoqueRamos.azul, undefined);
});

test('v1.0: versão, cache do service worker e resumo para a Bancada', () => {
  assert.equal(app.NOVIDADES_VERSAO, app.NOVIDADES[0].versao);
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(sw.includes("'curandeiro-" + app.NOVIDADES_VERSAO.replace(/\./g, '-') + "'"), 'cache do sw.js acompanha a versão');
  const e = app.carregarEstado({ nomePersonagem: 'Ilsa', nivelCurandeiro: 6, arquetipoCurandeiro: 'farmaceutico', carteira: { po: 12, pp: 5 }, estoque: { verde: 3 }, kitUsos: 4 });
  const r = app.resumoBancada(e);
  assert.equal(r.ouroPo, 12.5);
  assert.equal(r.ramos, 3);
  assert.equal(r.resumoMestre, 'Ilsa, Curandeiro 6 (Farmacêutico): 12 PO 5 PP, 3 ramos, kit com 4 usos.');
  assert.ok(app.resumoBancada(app.estadoPadrao()).resumoMestre.startsWith('Curandeiro de nível 1:'));
});

test('Toda receita, habilidade, característica e arquétipo tem página do Guia', () => {
  const sem = [];
  const conferir = (lista, tipo) => lista.forEach((x) => {
    if (!(Number.isInteger(x.pagina) && x.pagina >= 43 && x.pagina <= 56)) sem.push(tipo + ': ' + (x.nome || x.id));
  });
  conferir(vm.runInContext('CURANDEIRO_RECEITAS', app), 'receita');
  conferir(vm.runInContext('CURANDEIRO_HABILIDADES', app), 'habilidade');
  const arqs = vm.runInContext('CURANDEIRO_ARQUETIPOS', app);
  conferir(arqs, 'arquétipo');
  arqs.forEach((a) => conferir(a.caracteristicas, a.nome));
  assert.deepEqual(sem, []);
});

test('v1.4: cores diferentes, ramo marrom na lista, dias, orçamento e Tabela 1–20', () => {
  // Ração Vegetal pede 3 ramos de cores diferentes: um de cada, das mais baratas
  const racao = app.ramosDaReceita('racao_vegetal').ramos;
  assert.equal(Object.keys(racao).length, 3);
  assert.ok(Object.values(racao).every((q) => q === 1));
  const kit = app.listaCompras([{ id: 'kit_disfarce', qtd: 2 }], {});
  assert.equal(kit.linhas.length, 4, '4 cores diferentes');
  assert.ok(kit.linhas.every((l) => l.precisa === 2));
  assert.equal(kit.custoFalta, 40);

  // Ramo marrom só entra com a Regra da Casa ligada e no nível 10
  const itens = [{ id: 'folego', qtd: 1 }];
  const marrom = { ativo: true, preco: 1, troca: ['azul'] };
  assert.equal(app.listaCompras(itens, {}, { marrom, nivel: 9 }).usaMarrom, false);
  const l = app.listaCompras(itens, {}, { marrom, nivel: 10 });
  assert.equal(l.usaMarrom, true);
  assert.equal(l.marromNecessario, 3);
  assert.equal(l.custoFalta, 150);
  assert.equal(l.custoComMarrom, 3);

  const d = app.planejarDias([{ id: 'folego', qtd: 700 }, { id: 'repouso_verde', qtd: 20 }], { horasDia: 8 });
  assert.equal(d.minutos, 720);
  assert.equal(d.dias, 2);
  assert.equal(app.planejarDias([], {}).dias, 0);

  assert.equal(app.orcamentoLista(100, 150).falta, 50);
  assert.equal(app.orcamentoLista(200, 150).sobra, 50);
  assert.equal(app.orcamentoLista(150, 150).cabe, true);

  const t = app.tabelaNiveis('farmaceutico');
  assert.equal(t.length, 20);
  assert.equal(t[2].bp, 2);
  assert.ok(t[14].caracteristicas.includes('Reagente Saturado'));
  assert.ok(t.some((n) => n.caracteristicas.length > vm.runInContext('CURANDEIRO_PROGRESSAO', app)[n.nivel - 1].caracteristicas.length), 'o Doutorado entra na tabela');

  assert.equal(app.carregarEstado({ modoProgressao: false }).modoProgressao, false);
  assert.equal(app.carregarEstado({ modoProgressao: 'sim' }).modoProgressao, true);
  assert.equal(app.carregarEstado({ orcamento: -5 }).orcamento, 0);
});

test('v1.5: Resumo p/ Mestre, lista em texto e CSV, VTT e macros', () => {
  const e = app.carregarEstado({ nomePersonagem: 'Lia', nivelCurandeiro: 4, estoque: { azul: 2 }, lista: [{ id: 'folego', qtd: 2 }], pacientes: [{ id: 'p1', nome: 'Thorin' }], usos: { 'estimular_regeneracao|p1': 1 } });
  const r = app.resumoMestre(e);
  assert.match(r, /\*\*Lia\*\*, Curandeiro 4º nível · BP \+2/);
  assert.match(r, /Ramos: 2 Azul/);
  assert.match(r, /Estimular Regeneração em Thorin \(1×\)/);
  assert.match(r, /Na lista: 2× Poção do Fôlego/);

  const t = app.textoLista(e, {});
  assert.match(t, /- 2× Poção do Fôlego \(300 PO\)/);
  assert.match(t, /Falta: 4 Azul/);
  assert.equal(app.textoLista(app.carregarEstado({}), {}), '');

  const csv = app.csvLista(app.carregarEstado({ lista: [{ id: 'folego', qtd: 2 }, { id: 'racao_vegetal', qtd: 1 }] }), {});
  const linhas = csv.trim().split('\n');
  assert.equal(linhas[0], 'Receita;Quantidade;Ramos;Custo_PO;Venda_PO');
  assert.equal(linhas[1], 'Poção do Fôlego;2;6 Azul;300;600');
  assert.match(linhas[2], /^Ração de Viagem Vegetal;1;1 Amarelo, 1 Verde, 1 Laranja;15;0,5$/);

  const v = app.vttReceita('folego', 3, {});
  assert.equal(v.type, 'consumable');
  assert.equal(v.system.quantity, 3);
  assert.equal(v.system.consumableType, 'potion');
  assert.equal(app.vttReceita('envenenamento', 1, {}).system.consumableType, 'poison');
  const h = app.habilidadeById('estabilizacao_rapida');
  const vh = app.vttHabilidade(h, 5);
  assert.equal(vh.type, 'feat');
  assert.equal(vh.system.activation.type, 'bonus');
  assert.match(vh.system.description.value, /5 PV/);

  const m = app.macrosReceita('folego', 2, {});
  assert.match(m.roll20, /^&\{template:default\} \{\{name=Poção do Fôlego ×2\}\}/);
  assert.match(m.foundry, /^ChatMessage\.create\(\{ content: "<h3>Poção do Fôlego ×2<\/h3>/);
  assert.doesNotThrow(() => new Function(m.foundry.replace('ChatMessage.create', 'void')));
  const mh = app.macrosHabilidade(h, 5);
  assert.match(mh.roll20, /\{\{Cura=5 PV\}\}/);
  assert.doesNotThrow(() => new Function(mh.foundry.replace('ChatMessage.create', 'void')));
});

test('v1.6: itens feitos, sessão, saque e Copiar resultado', () => {
  const itens = [{ id: 'folego', qtd: 2, feito: true }, { id: 'folego', qtd: 1 }];
  assert.equal(app.listaCompras(itens, {}).custoFalta, 150, 'item feito não pede ramos');
  assert.equal(app.planejarDias(itens, {}).unidades, 1);
  const e = app.carregarEstado({ lista: itens });
  assert.equal(e.lista[0].feito, true);
  assert.equal(e.lista[1].feito, undefined);
  assert.equal(app.carregarEstado({ lista: [{ id: 'folego', feito: 'sim' }] }).lista[0].feito, undefined);
  assert.equal(app.csvLista(e, {}).trim().split('\n').length, 2, 'CSV só com o que falta fazer');

  const inicio = app.fotoSessao(app.carregarEstado({ carteira: { po: 10 }, estoque: { azul: 5 } }), '2026-01-01T10:00:00Z');
  inicio.log.push('Estabilização Rápida em Thorin');
  const depois = app.carregarEstado({ carteira: { po: 35 }, estoque: { azul: 2 }, kitUsos: 8, nomePersonagem: 'Lia' });
  const r = app.resumoSessao(inicio, depois, '2026-01-01T11:30:00Z');
  assert.equal(r.minutos, 90);
  assert.equal(r.linha, 'Sessão de 1 h 30 min: 1 ação · +25 PO · -3 ramos · -2 no kit');
  assert.match(r.discord, /^\*\*Lia: resumo da sessão\*\*/);
  assert.match(r.discord, /- Estabilização Rápida em Thorin/);
  assert.equal(app.sanitizarSessao({ ts: 'ontem' }), null);
  assert.equal(app.sanitizarSessao({ ts: '2026-01-01T10:00:00Z', log: ['a', 5] }).log.length, 1);
  assert.equal(app.carregarEstado({ sessao: 'x' }).sessao, null);

  assert.deepEqual({ ...app.dividirSaque(100, 3) }, { pessoas: 3, partePc: 3333, sobraPc: 1 });
  assert.equal(app.dividirSaque(10, 0).pessoas, 1);

  assert.match(app.textoResultadoReceita('folego', 2, {}), /^Poção do Fôlego ×2: 300 PO em ramos \(6 Azul\), vende por 600 PO\./);
  assert.match(app.textoResultadoHabilidade(app.habilidadeById('estabilizacao_rapida'), 7), /^Estabilização Rápida \(Ação bônus, cura 7 PV, não gasta o kit\)/);
});

test('v1.7: favoritos, grupo, caderno e diário são conferidos ao carregar', () => {
  const e = app.carregarEstado({
    favoritos: { receitas: ['folego', 'folego', 'nao-existe'], habilidades: ['acupuntura', 7] },
    grupo: [{ id: 'g1', nome: 'Thorin', efeito: 'Hemostasia' }, { id: 'MAU ID', nome: 'x' }, { id: 'g2', nome: '  ' }],
    caderno: { notas: 42, checklist: [{ t: 'Comprar azul', ok: true }, { t: '' }, 'solto'] },
    diario: [{ ts: 'ontem', titulo: 'Sessão 1', notas: 'ok' }, { titulo: '' }]
  });
  assert.deepEqual([...e.favoritos.receitas], ['folego']);
  assert.deepEqual([...e.favoritos.habilidades], ['acupuntura']);
  assert.equal(e.grupo.length, 1);
  assert.equal(e.grupo[0].efeito, 'Hemostasia');
  assert.equal(e.caderno.notas, '');
  assert.equal(e.caderno.checklist.length, 1);
  assert.equal(e.caderno.checklist[0].ok, true);
  assert.equal(e.diario.length, 1);
  assert.equal(e.diario[0].ts, 0);
  assert.equal(app.carregarEstado(null).diario.length, 0);
});

test('v1.8: mesas, homebrew e Modo Editor', () => {
  assert.equal(JSON.stringify(app.lerRamosTexto('3 azul, 1 Brancos')), '[{"id":"azul","qtd":3},{"id":"branco","qtd":1}]');
  assert.equal(JSON.stringify(app.lerRamosTexto('2 azuis')), '[{"id":"azul","qtd":2}]');
  assert.equal(app.lerRamosTexto('2 dourado'), null);
  assert.equal(app.lerRamosTexto(''), null);

  const vazio = app.sanitizarMesas(null);
  assert.equal(vazio.mesas.length, 1);
  assert.equal(vazio.ativa, vazio.mesas[0].id);

  const raw = {
    ativa: 'mx1',
    editor: true,
    mesas: [{
      id: 'mx1', nome: 'Campanha',
      homebrew: {
        receitas: [{ id: 'hbr1', nome: 'Chá de Lua', nivel: 3, preco: 80, ramos: [{ id: 'azul', qtd: 2 }, { id: 'ouro', qtd: 1 }], efeito: 'Dorme bem.' }, { id: 'ruim', nome: 'x', ramos: [{ id: 'azul', qtd: 1 }] }],
        habilidades: [{ id: 'hbh1', nome: 'Talas', nivel: 2, kit: 3, ramos: 1, tempo: '', efeito: 'Imobiliza.' }]
      },
      editor: { receitas: { folego: { preco: 500, efeito: '' }, nao_existe: { preco: 1 } }, habilidades: { acupuntura: { kit: 1 } } }
    }, { id: 'mx1', nome: 'duplicada' }]
  };
  const ms = app.sanitizarMesas(raw);
  assert.equal(ms.mesas.length, 1, 'id repetido sai');
  assert.equal(ms.editor, true);
  const m = ms.mesas[0];
  assert.equal(m.homebrew.receitas.length, 1);
  assert.equal(m.homebrew.receitas[0].ramos.map((x) => x.id).join(), 'azul', 'cor que não existe sai');
  assert.equal(m.homebrew.habilidades[0].tempo, 'Ação');
  assert.equal(Object.keys(m.editor.receitas).join(), 'folego');

  app.aplicarMesa(m);
  assert.equal(app.receitaById('folego').preco, 500, 'edição da mesa vale');
  assert.equal(app.habilidadeById('acupuntura').kit, 1);
  assert.equal(app.receitaById('hbr1').nome, 'Chá de Lua');
  assert.ok(app.receitasDisponiveis(3, '').some((r) => r.id === 'hbr1'), 'homebrew entra na Botica no nível dele');
  assert.ok(!app.receitasDisponiveis(2, '').some((r) => r.id === 'hbr1'));
  assert.equal(app.custoReceita('hbr1', {}).custoPo, 100);
  assert.equal(app.carregarEstado({ lista: [{ id: 'hbr1', qtd: 2 }] }).lista.length, 1);

  const pacote = app.montarPacoteMesa(m, '2026-01-01T00:00:00Z');
  const volta = app.validarPacoteMesa(JSON.parse(JSON.stringify(pacote)));
  assert.ok(volta.ok);
  assert.equal(volta.mesa.homebrew.receitas[0].nome, 'Chá de Lua');
  assert.notEqual(volta.mesa.id, m.id, 'pacote importado vira mesa nova');
  assert.equal(app.validarPacoteMesa({ ...pacote, nome: 'mexido' }).ok, false, 'checksum pega alteração');

  app.aplicarMesa(app.mesaVazia());
  assert.equal(app.receitaById('folego').preco, 300, 'outra mesa volta ao livro');
  assert.equal(app.receitaById('hbr1'), null);
  assert.equal(app.carregarEstado({ lista: [{ id: 'hbr1', qtd: 2 }] }).lista.length, 0);
});

// Formato dos dados congelado na v2.0: mudar a lista abaixo exige migração e teste novo
const CAMPOS_ESTADO_V2 = ['aba', 'nomePersonagem', 'nivelCurandeiro', 'arquetipoCurandeiro', 'modoProgressao', 'orcamento', 'sessao', 'carteira',
  'favoritos', 'grupo', 'caderno', 'diario', 'regrasCasa', 'ramoMarrom', 'estoque', 'lista', 'escolhas', 'bases', 'filtro', 'artesao', 'origemRamos', 'kitUsos',
  'pacientes', 'pacienteAtual', 'usos', 'doutorado'];

test('v1.9: formato congelado e migração a partir da v1.0', () => {
  assert.equal(Object.keys(app.carregarEstado(null)).join(), CAMPOS_ESTADO_V2.join(), 'campos do estado mudaram: escreva a migração antes');

  const v10 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'perfis-v1.0.json'), 'utf8'));
  const d = app.carregarPerfis(v10, null);
  assert.equal(d.ativo, 'cm1a2b3c');
  assert.equal(d.perfis.length, 2);
  const e = d.perfis[0].estado;
  assert.equal(e.nomePersonagem, 'Ilsa Verdemar');
  assert.equal(e.nivelCurandeiro, 12);
  assert.equal(e.arquetipoCurandeiro, 'hematologista');
  assert.equal(e.modoProgressao, false);
  assert.equal(app.totalPcCarteira(e.carteira), 12034);
  assert.equal(e.carteira.hist.length, 1);
  assert.equal(e.regrasCasa.economiaMult, 1.5);
  assert.equal(e.regrasCasa.horasDia, 8);
  assert.equal(e.ramoMarrom.ativo, true);
  assert.equal(e.ramoMarrom.troca.join(), 'azul,verde');
  assert.equal(e.estoque.azul, 9);
  assert.equal(e.lista.length, 2);
  assert.equal(e.escolhas.antidoto_petrificacao, 'preto');
  assert.equal(e.kitUsos, 7);
  assert.equal(e.pacientes[0].consulta.max, 99);
  assert.equal(e.usos['acupuntura|p1'], 1);
  assert.equal(e.doutorado.favores, 3);
  assert.equal(e.doutorado.treinos[0].aluno, 'Lia');
  // O que nasceu depois da v1.0 entra com o padrão
  assert.equal(e.orcamento, 0);
  assert.equal(e.origemRamos, 'comprar-ramos');
  assert.equal(e.artesao, false);
  assert.equal(e.sessao, null);
  assert.equal(e.favoritos.receitas.length, 0);
  assert.equal(e.grupo.length, 0);
  assert.equal(e.caderno.notas, '');
  assert.equal(e.diario.length, 0);
  assert.equal(d.perfis[1].estado.nivelCurandeiro, 3);

  // Salvar e carregar de novo não muda nada
  const ida = JSON.stringify(d);
  assert.equal(JSON.stringify(app.carregarPerfis(JSON.parse(ida), null)), ida);

  // O estado de antes dos personagens (um só, na chave antiga) vira o primeiro personagem
  const legado = app.carregarPerfis(null, v10.perfis[0].estado);
  assert.equal(legado.perfis.length, 1);
  assert.equal(legado.perfis[0].estado.nomePersonagem, 'Ilsa Verdemar');
});

test('nenhum efeito mostra nome de constante do código ao jogador', () => {
  const textos = [].concat(
    app.CURANDEIRO_RECEITAS.map(r => r.efeito),
    app.CURANDEIRO_HABILIDADES.map(h => h.efeito),
    app.CURANDEIRO_ARQUETIPOS.flatMap(a => a.caracteristicas.map(c => c.efeito))
  );
  const vazou = textos.filter(t => /[A-Z]{3,}_[A-Z_]+/.test(t || ''));
  assert.deepEqual(JSON.parse(JSON.stringify(vazou)), []);
});

test('origem dos ramos muda o custo da receita', () => {
  const r = app.receitaById('folego');
  assert.equal(app.custoPorOrigem(r, 150, 2, 'comprar-ramos', 1), 300);
  assert.equal(app.custoPorOrigem(r, 150, 2, 'forragear', 1), 0);
  assert.equal(app.custoPorOrigem(r, 150, 2, 'estoque', 1), 0);
  assert.equal(app.custoPorOrigem(r, 150, 2, 'comprar-pronto', 1.5), r.preco * 2 * 1.5);
  assert.equal(app.custoPorOrigem({ preco: null }, 150, 1, 'comprar-pronto', 1), null);
  assert.equal(app.carregarEstado({ origemRamos: 'roubar' }).origemRamos, 'comprar-ramos');
  assert.equal(app.carregarEstado({ origemRamos: 'forragear' }).origemRamos, 'forragear');
});

test('talento Artesão tira 20% (ou o das Regras da Casa) da compra de ramos', () => {
  const sem = app.custoReceita('folego', {});
  const com = app.custoReceita('folego', { artesao: true });
  assert.equal(com.custoPo, sem.custoPo * 0.8);
  assert.equal(app.multCompra({ artesao: true, rc: { artesaoDesconto: 30 } }), 0.7);
  const est = { amarelo: 0, verde: 0, laranja: 0, roxo: 0, vermelho: 0, azul: 0, branco: 0, preto: 0 };
  const l1 = app.listaCompras([{ id: 'folego', qtd: 1 }], est, {});
  const l2 = app.listaCompras([{ id: 'folego', qtd: 1 }], est, { artesao: true });
  assert.equal(l2.custoFalta, l1.custoFalta * 0.8);
  assert.equal(app.carregarEstado({ artesao: 'sim' }).artesao, false);
});

test('Cura entra no PV do paciente, com o Bálsamo só abaixo da metade', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(app.curarPaciente({ atual: 4, max: 20 }, 3, 2))), { total: 5, extra: 2, pv: { atual: 9, max: 20 } });
  assert.deepEqual(JSON.parse(JSON.stringify(app.curarPaciente({ atual: 15, max: 20 }, 3, 2))), { total: 3, extra: 0, pv: { atual: 18, max: 20 } });
  assert.equal(app.curarPaciente({ atual: 19, max: 20 }, 5, 0).pv.atual, 20, 'não passa do máximo');
  assert.equal(app.curarPaciente({ atual: 25, max: 20 }, 5, 0).pv.atual, 25, 'PV acima do máximo não cai');
  assert.deepEqual(JSON.parse(JSON.stringify(app.curarPaciente({ atual: null, max: null }, 3, 2))), { total: 3, extra: 0, pv: { atual: null, max: null } });
  assert.equal(app.curarPaciente({ atual: 7, max: null }, 3, 0).pv.atual, 10);
  assert.equal(app.curarPaciente({ atual: 4, max: 20 }, 0, 2).total, 0, 'sem cura o Bálsamo não soma');
});

test('PV e histórico do paciente são conferidos ao carregar', () => {
  const e = app.carregarEstado({ pacientes: [
    { id: 'p1', nome: 'Thorin', pv: { atual: '12', max: 0 }, historico: [{ h: 'estabilizacao_rapida', cura: 3.7 }, { h: 'voar', cura: 1 }, null] },
    { id: 'p2', nome: 'Lia', pv: { atual: 'x', max: 99999 } },
    { id: 'p3', nome: 'Velho' }
  ] });
  assert.deepEqual({ ...e.pacientes[0].pv }, { atual: 12, max: 1 });
  assert.deepEqual(e.pacientes[0].historico.map(x => ({ ...x })), [{ h: 'estabilizacao_rapida', cura: 3 }]);
  assert.deepEqual({ ...e.pacientes[1].pv }, { atual: null, max: 9999 });
  assert.deepEqual({ ...e.pacientes[2].pv }, { atual: null, max: null });
  assert.equal(e.pacientes[2].historico.length, 0);
});

test('Doutorado: tipo sanguíneo pelo d8 digitado, transfusão, veneno e kit rústico', () => {
  const j = (v) => JSON.parse(JSON.stringify(v));
  assert.strictEqual(app.tipoPorDado(8), 'O-');
  assert.strictEqual(app.tipoPorDado(9), '');
  // Transfusão para no PV do doador e no espaço do receptor
  const t = j(app.transfusao({ id: 'a', pv: { atual: 5, max: 20 }, tipo: 'O-' }, { id: 'b', pv: { atual: 18, max: 20 }, tipo: 'A+' }, 10));
  assert.ok(t.ok); assert.strictEqual(t.qtd, 2);
  assert.strictEqual(j(app.transfusao({ id: 'a', pv: { atual: 0, max: 20 }, tipo: 'O-' }, { id: 'b', pv: { atual: 1, max: 20 }, tipo: 'A+' }, 3)).ok, false);
  assert.strictEqual(j(app.transfusao({ id: 'a', pv: { atual: 9, max: 20 }, tipo: 'A+' }, { id: 'b', pv: { atual: 1, max: 20 }, tipo: 'O-' }, 3)).motivo, 'incompativel');
  // Criar veneno nunca deixa você com menos de 1 PV
  assert.strictEqual(j(app.criarVeneno(5, 5, { preto: 1 })).ok, false);
  const v = j(app.criarVeneno(10, 4, { preto: 2, branco: 0 }));
  assert.ok(v.ok);
  // Kit rústico é gasto antes do normal
  const k = j(app.gastarKits(3, 2, 3));
  assert.strictEqual(k.rustico, 0); assert.strictEqual(k.kit, 2);
});

test('Pacote da Mesa de outra pessoa: texto sem tags e números dentro do limite', () => {
  const corpo = {
    nome: '<b>Mesa</b>',
    homebrew: {
      receitas: [{ id: 'hbx1', nome: '<img src=x onerror=alert(1)>Poção', nivel: 99, preco: 1e12, ramos: [{ id: 'nao-existe', qtd: 3 }, { id: 'azul', qtd: 2 }], efeito: 'cura <script>x</script>' }],
      habilidades: [{ id: 'hby1', nome: '<svg onload=x>Toque', nivel: -5, kit: 50, ramos: 99, tempo: '<i>1 ação</i>', efeito: 'ok' }]
    },
    editor: { receitas: {}, habilidades: {} }
  };
  const pacote = Object.assign({ app: app.APP_ID, tipo: app.MESA_PACOTE_TIPO, v: 1, checksum: app.calcBancadaChecksum(corpo) }, corpo);
  const r = app.validarPacoteMesa(pacote);
  assert.ok(r.ok, r.erro);
  const txt = JSON.stringify(r.mesa);
  assert.ok(!/[<>]/.test(txt), 'nenhum < ou > sobra: ' + txt);
  const rc = r.mesa.homebrew.receitas[0], hb = r.mesa.homebrew.habilidades[0];
  assert.ok(rc.nivel <= 20 && rc.preco <= 1e6, 'nível e preço limitados');
  assert.ok(hb.nivel >= 1 && hb.kit <= 10 && hb.ramos <= 8, 'tratamento limitado');
  assert.ok(rc.ramos.every((x) => app.RAMOS_MAP[x.id]), 'cor de ramo inexistente sai');
  assert.strictEqual(app.validarPacoteMesa(Object.assign({}, pacote, { nome: 'outro' })).ok, false, 'pacote alterado é recusado');
});
