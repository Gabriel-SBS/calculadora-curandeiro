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
  'core/util.js',
  'core/notas-md.js',
  'regras/estado.js',
  'regras/comum.js',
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
  for (const f of ['data/ramos.js', 'data/herbalismo.js', 'data/classe.js', 'data/receitas.js', 'data/arquetipos.js', 'regras/estado.js', 'ui/abas.js']) {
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
