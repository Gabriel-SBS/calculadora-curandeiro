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
  for (const f of ['data/ramos.js', 'data/herbalismo.js', 'regras/estado.js', 'ui/abas.js']) {
    const [pasta, nome] = f.split('/');
    assert.ok(build.includes(`SRC / "${pasta}" / "${nome}"`), `build.py não inclui ${f}`);
  }
});
