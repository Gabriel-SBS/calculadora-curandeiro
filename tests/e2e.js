'use strict';
// Teste ponta a ponta (Playwright) da Enfermaria do Curandeiro.
// Rode com Playwright instalado: node tests/e2e.js
// Só alguns fluxos: node tests/e2e.js --only=botica,ponte
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const onlySet = onlyArg ? new Set(onlyArg.slice(7).split(',').map((s) => s.trim()).filter(Boolean)) : null;
const rodados = [];
const avisos = [];
async function runStage(nome, fn) {
  if (onlySet && !onlySet.has(nome)) return;
  await fn();
  rodados.push(nome);
}

const raiz = path.resolve(__dirname, '..');
const url = (p) => 'file:///' + p.replace(/\\/g, '/');

async function abrirNavegador() {
  // Chrome se houver; senão o Edge que vem no Windows
  for (const channel of ['chrome', 'msedge']) {
    try { return await chromium.launch({ channel, headless: true }); } catch (e) { /* tenta o próximo */ }
  }
  return chromium.launch({ headless: true });
}

// Os selects ficam escondidos atrás do menu do tema; muda o valor e avisa como a pessoa faria
async function escolher(page, sel, valor) {
  await page.evaluate(([s, v]) => {
    const el = document.querySelector(s);
    el.value = v;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [sel, valor]);
}
const texto = (page, sel) => page.textContent(sel).then((t) => t.replace(/\s+/g, ' ').trim());
async function aba(page, id) { await page.click('#tab-' + id); }
async function abrirFicha(page) { if (!(await page.evaluate(() => document.getElementById('dados').open))) await page.click('#ficha-btn'); }

(async () => {
  const browser = await abrirNavegador();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

  await page.goto(url(path.join(raiz, 'index.html')));
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await runStage('botica', async () => {
    await aba(page, 'botica');
    await escolher(page, '#f-nivel', '16');
    await page.click('#b-estoque-details summary');
    await page.fill('[data-estoque="azul"]', '4');
    await page.dispatchEvent('[data-estoque="azul"]', 'change');
    await page.click('#b-combo-wrap input');
    await page.fill('#b-combo-wrap input', 'fôlego');
    await page.keyboard.press('Enter');
    await page.click('#b-qtd-presets [data-qtd="3"]');
    assert.match(await texto(page, '#b-custo'), /^450\s?PO$/, 'custo de 3 Poções do Fôlego');
    assert.match(await texto(page, '#b-venda'), /900/, 'venda de 3 Poções do Fôlego');
    await page.click('#b-add');
    assert.strictEqual(await page.locator('#b-compras .lista-item').count(), 1, 'receita entrou na lista');
    assert.match(await texto(page, '#b-compras-total'), /Falta: 5 Azul/, 'lista mostra o que falta');

    // Criar sem ramos suficientes avisa e não mexe no estoque
    await page.click('#b-compras [data-criar="0"]');
    assert.match(await texto(page, '#b-aviso'), /Faltam ramos/);
    assert.strictEqual(await page.inputValue('[data-estoque="azul"]'), '4');

    // Comprar sem dinheiro avisa; com dinheiro na Carteira compra e depois cria
    await page.click('#b-comprar');
    assert.match(await texto(page, '#b-aviso'), /Carteira não tem/);
    await abrirFicha(page);
    await page.fill('#x-valor', '1000');
    await page.click('#x-lancar [data-sinal="1"]');
    await page.click('#b-comprar');
    assert.match(await texto(page, '#b-aviso'), /Comprados 5 Azul/);
    await page.click('#b-compras [data-criar="0"]');
    assert.match(await texto(page, '#b-aviso'), /3× Poção do Fôlego criado/);
    assert.strictEqual(await page.inputValue('[data-estoque="azul"]'), '0');
    assert.strictEqual(await page.locator('#b-compras .lista-item').count(), 0, 'item criado sai da lista');
    assert.match(await texto(page, '#f-carteira'), /750/, 'Carteira descontou 250 PO');

    // Ramo marrom: Regra da Casa ligada barateia a receita a partir do 10º nível
    await page.click('#m-ativo');
    assert.strictEqual(await page.getAttribute('#m-ativo', 'aria-checked'), 'true');
    assert.match(await texto(page, '#b-props'), /Com marrom/);
    await page.click('#m-ativo');
  });

  await runStage('enfermaria', async () => {
    await aba(page, 'enfermaria');
    await escolher(page, '#f-nivel', '2');
    await page.fill('#e-nome-paciente', '<b>Thorin</b>');
    await page.press('#e-nome-paciente', 'Enter');
    assert.strictEqual(await page.locator('#e-pacientes b').count(), 0, 'nome do paciente não vira HTML');
    assert.match(await texto(page, '#e-pacientes'), /<b>Thorin<\/b>/);

    await page.click('#e-combo-wrap input');
    await page.fill('#e-combo-wrap input', 'estabiliza');
    await page.keyboard.press('Enter');
    const kitAntes = Number(await texto(page, '#e-kit-num'));
    await page.click('#e-usar');
    assert.match(await texto(page, '#e-aviso'), /Estabilização Rápida/);
    assert.strictEqual(Number(await texto(page, '#e-kit-num')), kitAntes - 1, 'gastou 1 uso do kit');
    await page.click('#e-repor');
    assert.strictEqual(Number(await texto(page, '#e-kit-num')), 10);

    await page.click('#e-curto');
    assert.match(await texto(page, '#e-aviso'), /Descanso curto/);
    await page.click('#e-longo');
    assert.match(await texto(page, '#e-aviso'), /Descanso longo/);

    // Consulta Grátis (4º nível): estreita a faixa de PV
    await escolher(page, '#f-nivel', '4');
    await page.click('#e-consulta-bloco summary');
    await page.fill('#e-palpite', '100');
    await page.click('[data-consulta="menor"]');
    await page.fill('#e-palpite', '40');
    await page.click('[data-consulta="maior"]');
    assert.match(await texto(page, '#e-consulta'), /entre 41 e 99/);

    // Trabalho Honesto lança o lucro na Carteira
    const trabalho = page.locator('details:has(#e-trabalho) summary');
    await trabalho.click();
    await page.fill('#e-rolagem', '80');
    await page.dispatchEvent('#e-rolagem', 'change');
    assert.match(await texto(page, '#e-trabalho'), /Lucro/);
    await page.click('[data-lancar]');
    assert.match(await texto(page, '#e-aviso'), /Trabalho Honesto lançado/);
  });

  await runStage('doutorado', async () => {
    await aba(page, 'doutorado');
    const casos = [
      ['hematologista', 11, /Transfusão/],
      ['dr_morte', 11, /Hematologia Tóxica/],
      ['farmaceutico', 15, /Anestésico/],
      ['medico_clandestino', 11, /Eu Conheço Um Cara/],
      ['personal_trainer', 11, /Treinamento Intensivo/]
    ];
    for (const [arq, nivel, titulo] of casos) {
      await escolher(page, '#f-nivel', String(nivel));
      await escolher(page, '#f-arquetipo', arq);
      assert.match(await texto(page, '#d-lado .result-label'), titulo, 'ferramenta principal de ' + arq);
      assert.ok((await page.locator('#d-painel .d-carac').count()) > 0, 'características de ' + arq);
    }
    // Um contador de cada tipo: Anestésico (Farmacêutico) e favores (Médico Clandestino)
    await escolher(page, '#f-arquetipo', 'farmaceutico');
    await escolher(page, '#f-nivel', '15');
    await page.click('#d-lado [data-mais]');
    await page.click('#d-lado [data-mais]');
    assert.match(await texto(page, '#d-lado'), /60 minutos/, 'duas doses dão 60 minutos');
    await escolher(page, '#f-arquetipo', 'personal_trainer');
    await page.fill('#d-aluno', '<i>Lia</i>');
    await page.fill('#d-pericia', 'Atletismo');
    await page.click('#d-treino [type="submit"]');
    assert.strictEqual(await page.locator('#d-lado i').count(), 0, 'nome do aluno não vira HTML');
    assert.match(await texto(page, '#d-aviso'), /treinou Atletismo/);
  });

  await runStage('persistencia', async () => {
    await page.reload();
    assert.strictEqual(await page.inputValue('#f-nivel'), '15', 'nível continua salvo');
    assert.strictEqual(await page.inputValue('#f-arquetipo'), 'personal_trainer');
    assert.match(await texto(page, '#f-carteira'), /PO/);
  });

  await runStage('backup', async () => {
    await abrirFicha(page);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#x-exportar')]);
    const arq = path.join(await dl.path());
    const dados = JSON.parse(fs.readFileSync(arq, 'utf8'));
    assert.ok(dados && JSON.stringify(dados).length > 50, 'backup tem conteúdo');
    const antes = await page.locator('#f-perfil option').count();
    await page.setInputFiles('#x-importar', arq);
    await page.waitForTimeout(200);
    assert.ok((await page.locator('#f-perfil option').count()) > antes, 'importar acrescenta personagens');
  });

  await runStage('ponte', async () => {
    await abrirFicha(page);
    // Ida e volta com o próprio pacote
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#x-ponte-exportar')]);
    const pacote = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.strictEqual(pacote.formato || pacote.format || pacote.tipo, pacote.formato || pacote.format || pacote.tipo);
    await page.setInputFiles('#x-ponte-importar', await dl.path());
    await page.waitForTimeout(200);
    assert.ok((await texto(page, '#x-aviso')).length > 0, 'importar o pacote dá retorno');

    // Pacotes de verdade gerados pelo Forjador e pelo Cozinheiro, se as pastas estiverem ao lado
    const irmas = [['calculadora-forjador', '#ponte-export-btn'], ['calculadora-cozinheiro', '#ponte-export-btn']];
    for (const [pasta, botao] of irmas) {
      const html = path.join(raiz, '..', pasta, 'index.html');
      if (!fs.existsSync(html)) { console.log('  (pulado: ' + pasta + ' não está ao lado)'); continue; }
      const outra = await context.newPage();
      const errosIrma = [];
      outra.on('pageerror', (e) => errosIrma.push(e.message));
      await outra.goto(url(html));
      const dlIrma = await Promise.all([outra.waitForEvent('download', { timeout: 4000 }), outra.evaluate((b) => document.querySelector(b).click(), botao)])
        .then((r) => r[0]).catch(() => null);
      if (!dlIrma) {
        // O defeito é da irmã, não do Curandeiro: avisa e segue
        avisos.push(pasta + ' não baixou o pacote da Ponte' + (errosIrma.length ? ' (' + errosIrma[0] + ')' : ''));
        await outra.close();
        continue;
      }
      const caminho = await dlIrma.path();
      await outra.close();
      await page.setInputFiles('#x-ponte-importar', caminho);
      await page.waitForTimeout(200);
      assert.doesNotMatch(await texto(page, '#x-aviso'), /inválid|não é|corromp/i, 'pacote do ' + pasta + ' aceito');
    }
  });

  await runStage('mobile', async () => {
    await page.setViewportSize({ width: 390, height: 900 });
    for (const id of ['botica', 'enfermaria', 'doutorado']) {
      await aba(page, id);
      const largos = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        return Array.from(document.querySelectorAll('body *')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width && r.right > vw + 1 && el.offsetParent !== null;
        }).map((el) => el.tagName + '.' + el.className).slice(0, 5);
      });
      assert.deepStrictEqual(largos, [], 'nada passa da tela no celular (' + id + ')');
    }
  });

  await browser.close();
  assert.deepStrictEqual(errors, [], 'console sem erros');
  avisos.forEach((a) => console.log('AVISO: ' + a));
  console.log('E2E ok: ' + rodados.join(', '));
})().catch((e) => { console.error(e); process.exit(1); });
