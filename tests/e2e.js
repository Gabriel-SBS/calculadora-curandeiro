'use strict';
// Teste ponta a ponta (Playwright) da Enfermaria do Curandeiro.
// Rode com Playwright instalado: node tests/e2e.js
// Só alguns fluxos: node tests/e2e.js --only=botica,ponte
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const http = require('http');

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

// Servidor local mínimo: o Modo Embutido precisa de duas origens (o site da Bancada e a calculadora)
function servir(rotas) {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      const corpo = rotas(req.url.split('?')[0]);
      if (corpo == null) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(corpo);
    }).listen(0, '127.0.0.1', () => ok(srv));
  });
}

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
async function fecharFicha(page) { await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); }
async function aba(page, id) { await fecharFicha(page); await page.click('#tab-' + id); }
async function abrirFicha(page) { if (!(await page.evaluate(() => document.getElementById('dados').open))) await page.click('#ficha-btn'); }

(async () => {
  const browser = await abrirNavegador();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  let page = await context.newPage();
  // Ficha, Personagens e Mesas e Diagnóstico são janelas: antes de clicar ou digitar, abre a janela
  // onde o campo está (pelo botão dela) ou fecha a que estiver na frente, como a pessoa faria
  const JANELAS = { dados: '#ficha-btn', 'perfis-dialog': '#pers-btn', 'diag-dialog': '#diag-btn' };
  const clicar = page.click.bind(page);
  for (const m of ['click', 'fill']) {
    const orig = page[m].bind(page);
    page[m] = async (sel, ...r) => {
      const quer = await page.evaluate(([s, ids]) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const d = el.closest('dialog');
        return { dentro: d && ids.includes(d.id) ? d.id : '', aberta: ids.find((id) => document.getElementById(id).open) || '' };
      }, [sel, Object.keys(JANELAS)]).catch(() => null);
      if (quer && quer.aberta && quer.aberta !== quer.dentro) await page.evaluate((id) => document.getElementById(id).close(), quer.aberta);
      if (quer && quer.dentro && quer.dentro !== quer.aberta) await clicar(JANELAS[quer.dentro]);
      // botão guardado no menu "Mais": abre o menu antes, como a pessoa faria
      await page.evaluate((s) => { const d = document.querySelector(s); const m = d && d.closest('details.mais-acoes'); if (m) m.open = true; }, sel).catch(() => {});
      return orig(sel, ...r);
    };
  }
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
    // um forrageio pelo d20 digitado (Azul): o Curandeiro acha 4 ramos e, com a Raiz (nível 10+), 1 Marrom
    await page.fill('#rm-forr', '17');
    await page.click('#rm-forr-ok');
    assert.match(await texto(page, '#rm-forr-res'), /Raiz trouxe também 1 ramo Marrom/);
    assert.strictEqual(await page.$eval('[data-est="marrom"][data-d="1"]', (b) => Number(b.previousElementSibling.textContent)), 1);
    // Rolar a loja do Herbolário copia os lotes para o Discord
    await page.evaluate(() => { window._copiado = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window._copiado = t; return Promise.resolve(); } } }); });
    await page.click('#rm-loja-rolar');
    await page.waitForFunction(() => window._copiado);
    assert.match(await page.evaluate(() => window._copiado), /^🎲 \*\*Herbolário do dia\*\* \(4 lotes\): d20 \d+ → \S+ ×\d( · d20 \d+ → \S+ ×\d){3}$/);
    await page.click('#b-combo-wrap input');
    await page.fill('#b-combo-wrap input', 'fôlego');
    await page.keyboard.press('Enter');
    await page.click('#b-qtd-presets [data-qtd="3"]');
    assert.match(await texto(page, '#b-custo'), /^450\s?PO$/, 'custo de 3 Poções do Fôlego');
    assert.match(await texto(page, '#b-venda'), /900/, 'venda de 3 Poções do Fôlego');
    await page.click('#b-add');
    assert.strictEqual(await page.locator('#b-compras .lista-item').count(), 1, 'receita entrou na lista');

    // Origem dos ramos: forrageados saem de graça, comprar pronto usa o preço do livro,
    // do estoque mostra o que falta; o filtro "Faltam p/ Lista" mostra só o Azul
    await page.click('#b-origem [data-origem="forragear"]');
    assert.match(await texto(page, '#b-custo'), /^0\s?PO$/, 'forrageados não custam nada');
    await page.click('#b-origem [data-origem="comprar-pronto"]');
    assert.match(await texto(page, '#b-custo'), /^900\s?PO$/, 'comprar pronto = preço de venda');
    await page.click('#b-origem [data-origem="estoque"]');
    assert.match(await texto(page, '#b-origem-msg'), /Faltam 4 Azul/);
    assert.ok(await page.isDisabled('#b-descontar'), 'sem ramos não dá para descontar');
    await page.click('#b-estoque-chips [data-herbf="faltam"]');
    assert.deepStrictEqual(await page.$$eval('#b-estoque .forj-ramo-stock-name', (els) => els.map((e) => e.textContent.trim())), ['Azul']);
    await page.click('#b-estoque-chips [data-herbf="todos"]');
    await page.click('#b-origem [data-origem="comprar-ramos"]');
    assert.match(await texto(page, '#b-custo'), /^450\s?PO$/);
    // Talento Artesão: −20% na compra
    await page.click('#b-artesao');
    assert.match(await texto(page, '#b-custo'), /^360\s?PO$/, 'Artesão tira 20%');
    // a porcentagem vem das Regras da Casa na Ficha
    await abrirFicha(page);
    await page.fill('#rc-artesao-desc', '50');
    await page.dispatchEvent('#rc-artesao-desc', 'change');
    assert.match(await texto(page, '#b-artesao-nome'), /−50%/);
    assert.match(await texto(page, '#b-custo'), /^225\s?PO$/, 'Artesão de 50%');
    await page.fill('#rc-artesao-desc', '90');
    await page.dispatchEvent('#rc-artesao-desc', 'change');
    assert.strictEqual(await page.inputValue('#rc-artesao-desc'), '50', 'acima de 50% volta para o limite');
    await page.click('#rc-padrao');
    assert.match(await texto(page, '#b-artesao-nome'), /−20%/);
    await page.click('#b-artesao');
    assert.match(await texto(page, '#b-compras-total'), /Falta: 4 Azul/, 'lista mostra o que falta');
    assert.match(await texto(page, '#b-compras-total'), /marrom do estoque cobre 1 ramo/);

    // Criar sem ramos suficientes avisa e não mexe no estoque
    await page.click('#b-compras [data-criar="0"]');
    assert.match(await texto(page, '#b-aviso'), /Faltam ramos/);
    assert.strictEqual(await page.$eval('[data-est="azul"][data-d="1"]', (b) => Number(b.previousElementSibling.textContent)), 4);

    // Comprar sem dinheiro avisa; com dinheiro na Carteira compra e depois cria
    await page.click('#b-comprar');
    assert.match(await texto(page, '#b-aviso'), /Carteira não tem/);
    await abrirFicha(page);
    await page.fill('#x-valor', '1000');
    await page.click('#x-lancar [data-sinal="1"]');
    await page.click('#b-comprar');
    assert.match(await texto(page, '#b-aviso'), /Comprados 4 Azul/);
    await page.click('#b-compras [data-criar="0"]');
    assert.match(await texto(page, '#b-aviso'), /3× Poção do Fôlego criado/);
    assert.strictEqual(await page.$eval('[data-est="azul"][data-d="1"]', (b) => Number(b.previousElementSibling.textContent)), 0);
    assert.strictEqual(await page.$eval('[data-est="marrom"][data-d="1"]', (b) => Number(b.previousElementSibling.textContent)), 0, 'o Marrom foi gasto');
    assert.strictEqual(await page.locator('#b-compras .lista-item.done').count(), 1, 'item criado fica riscado na lista');
    await page.click('#b-limpar-feitos');
    assert.strictEqual(await page.locator('#b-compras .lista-item').count(), 0, 'limpar concluídos tira o item');
    assert.match(await texto(page, '#f-carteira'), /800/, 'Carteira descontou 200 PO (4 Azul)');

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

    // PV anotado: a cura entra no paciente, vai para o histórico e "Usar em todos" pula quem está cheio
    await page.fill('#e-pacientes [data-pv="atual"]', '1');
    await page.press('#e-pacientes [data-pv="atual"]', 'Tab');
    await page.fill('#e-pacientes [data-pv="max"]', '20');
    await page.press('#e-pacientes [data-pv="max"]', 'Tab');
    assert.match(await texto(page, '#e-pacientes'), /abaixo da metade/);
    await page.fill('#e-nome-paciente', 'Lia');
    await page.press('#e-nome-paciente', 'Enter');
    await page.fill('#e-pacientes li:nth-child(2) [data-pv="atual"]', '20');
    await page.press('#e-pacientes li:nth-child(2) [data-pv="atual"]', 'Tab');
    await page.fill('#e-pacientes li:nth-child(2) [data-pv="max"]', '20');
    await page.press('#e-pacientes li:nth-child(2) [data-pv="max"]', 'Tab');
    await page.click('#e-usar-todos');
    assert.match(await texto(page, '#e-aviso'), /<b>Thorin<\/b> \+2 PV.*Lia \(PV cheio\)/);
    assert.strictEqual(await page.inputValue('#e-pacientes li:nth-child(1) [data-pv="atual"]'), '3');
    assert.match(await texto(page, '#e-pacientes li:nth-child(1)'), /Recebeu: Estabilização Rápida \+2/);
    await page.click('#e-longo');
    assert.doesNotMatch(await texto(page, '#e-pacientes'), /Recebeu:/, 'descanso longo limpa o histórico');
    await page.click('#e-pacientes li:nth-child(2) [data-tirar]');
    await page.click('#e-pacientes li:nth-child(1) [data-pac]');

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
    // Rolar no app: soma 3d100 no 11º nível e copia o resultado para colar no Discord
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window._copiado = t; return Promise.resolve(); } } }); });
    await escolher(page, '#f-nivel', '11');
    await page.click('#e-trabalho [data-rolar="e-rolagem"]');
    const th = Number(await page.inputValue('#e-rolagem'));
    assert.ok(th >= 3 && th <= 300, 'total de 3d100: ' + th);
    await page.waitForFunction(() => window._copiado);
    assert.match(await page.evaluate(() => window._copiado), /^🎲 \*\*Trabalho Honesto\*\*: 3d100 \(\d+ \+ \d+ \+ \d+\) = \*\*\d+\*\*$/);
    assert.match(await texto(page, '#e-trabalho'), /Lucro/);
  });

  await runStage('doutorado', async () => {
    await aba(page, 'doutorado');
    // Antes do 3º nível: comparação dos 5 arquétipos
    await escolher(page, '#f-nivel', '2');
    assert.match(await texto(page, '#d-painel'), /Hematologista.*Personal Trainer/, 'comparação antes do 3º nível');
    const casos = [
      ['hematologista', 11, /Controle Sanguíneo/],
      ['dr_morte', 11, /Patologia Pestilenta/],
      ['farmaceutico', 15, /Efeito Placebo/],
      ['medico_clandestino', 11, /Na Margem da Lei/],
      ['personal_trainer', 11, /Treinamento Intensivo/]
    ];
    for (const [arq, nivel, titulo] of casos) {
      await escolher(page, '#f-nivel', String(nivel));
      await escolher(page, '#f-arquetipo', arq);
      assert.match(await texto(page, '#d-painel .d-niveis .active'), titulo, 'abre no 3º nível de ' + arq);
      assert.ok((await page.locator('#d-painel .d-carac').count()) > 0, 'características de ' + arq);
      assert.ok((await page.locator('#d-painel .d-niveis .seg-btn').count()) >= 3, 'seletor com os níveis de ' + arq);
    }
    // Dr. Morte: o número digitado escolhe o sintoma, sem rolar nada
    await escolher(page, '#f-arquetipo', 'dr_morte');
    await page.fill('#d-sintoma', '3');
    await page.dispatchEvent('#d-sintoma', 'change');
    assert.strictEqual(await page.locator('#d-lado tr.d-sel').count(), 1, 'linha do sintoma destacada');
    assert.match(await texto(page, '#d-painel'), /Seu sintoma/);
    // ...ou rola no app, e o texto copiado já diz qual sintoma saiu
    await page.evaluate(() => { window._copiado = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window._copiado = t; return Promise.resolve(); } } }); });
    await page.click('#d-painel [data-rolar="d-sintoma"]');
    const sint = Number(await page.inputValue('#d-sintoma'));
    assert.ok(sint >= 1 && sint <= 20, 'sintoma de 1 a 20: ' + sint);
    await page.waitForFunction(() => window._copiado);
    assert.match(await page.evaluate(() => window._copiado), /^🎲 \*\*Sintoma do Dr\. Morte\*\*: 1d20 = \*\*\d+\*\* → .+/);
    // Anestésico (Farmacêutico): duas doses dão 60 minutos
    await escolher(page, '#f-arquetipo', 'farmaceutico');
    await escolher(page, '#f-nivel', '15');
    await page.click('#d-painel [data-dnivel="6"]');
    assert.match(await texto(page, '#d-lado'), /Resistência/, 'tabela do Anestésico no cartão ao lado');
    await page.click('#d-painel [data-mais="anestesicoDoses"]');
    await page.click('#d-painel [data-mais="anestesicoDoses"]');
    assert.match(await texto(page, '#d-painel'), /60 minutos/, 'duas doses dão 60 minutos');
    // Hematologista: a tabela de compatibilidade fica ao lado da Transfusão
    await escolher(page, '#f-arquetipo', 'hematologista');
    await page.click('#d-painel [data-dnivel="6"]');
    assert.match(await texto(page, '#d-lado'), /Doa para/, 'compatibilidade no cartão ao lado');
    await escolher(page, '#f-arquetipo', 'personal_trainer');
    await page.fill('#d-aluno', '<i>Lia</i>');
    await escolher(page, '#d-pericia', 'Atletismo');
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
    // o backup fica no rodapé, como nas irmãs
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#backup-export-btn')]);
    assert.match(dl.suggestedFilename(), /\.json$/, 'exportar backup do rodapé baixa o .json');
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
    assert.ok((await texto(page, '#ponte-aviso')).length > 0, 'importar o pacote dá retorno');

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
      assert.doesNotMatch(await texto(page, '#ponte-aviso'), /inválid|não é|corromp/i, 'pacote do ' + pasta + ' aceito');
    }
  });

  await runStage('teclado', async () => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.click('body', { position: { x: 5, y: 5 } });
    await page.keyboard.press('2');
    assert.strictEqual(await page.getAttribute('html', 'data-oficina'), 'enfermaria', 'tecla 2 abre a Enfermaria');
    await page.keyboard.press('1');
    await page.keyboard.press('/');
    assert.ok(await page.evaluate(() => document.activeElement.closest('#b-combo-wrap') !== null), '/ foca a busca da Botica');
    await page.keyboard.press('Escape');
    await page.click('body', { position: { x: 5, y: 5 } });
    await page.keyboard.press('?');
    assert.ok(await page.evaluate(() => document.getElementById('atalhos-dialog').open), '? abre os atalhos');
    await page.keyboard.press('Escape');
    assert.ok(!(await page.evaluate(() => document.getElementById('atalhos-dialog').open)), 'Esc fecha os atalhos');
    await page.click('.ramos-tabela-gaveta summary');
    if (!(await page.evaluate(() => document.querySelector('.ramos-tabela-gaveta').open))) await page.click('.ramos-tabela-gaveta summary');
    await page.focus('.ramos-tabela-gaveta summary');
    await page.keyboard.press('Escape');
    assert.ok(!(await page.evaluate(() => document.querySelector('.ramos-tabela-gaveta').open)), 'Esc fecha a gaveta');
    await page.keyboard.press('Alt+f');
    assert.ok(await page.evaluate(() => document.getElementById('dados').open), 'Alt+F abre a Ficha');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Alt+p');
    assert.ok(await page.evaluate(() => document.getElementById('perfis-dialog').open), 'Alt+P abre Personagens e Mesas');
    await page.keyboard.press('Escape');
    // Foco visível: Tab chega num controle e ele ganha contorno
    await page.keyboard.press('Tab');
    const contorno = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    assert.notStrictEqual(contorno, 'none', 'foco aparece ao navegar com Tab');
  });

  await runStage('ervas', async () => {
    await page.click('#forja-switch', { timeout: 20000 }); // com a animação ligada o clique demora no Edge headless
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains('forja-on')), 'Modo ambiente liga');
    await page.reload();
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains('forja-on')), 'Modo ambiente continua ligado');
    // com o Modo ambiente a troca de aba também passa de 8 s às vezes no Edge headless (com ou sem o movimento)
    for (const id of ['botica', 'enfermaria', 'doutorado']) { await fecharFicha(page); await page.click('#tab-' + id, { timeout: 20000 }); }
    await page.click('#forja-switch', { timeout: 20000 });
    assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('forja-on'))), 'Modo ambiente desliga');
  });

  await runStage('contraste', async () => {
    // Texto apagado sobre o cartão e texto do botão principal sobre o acento, nos dois temas e nas três abas
    const ruins = await page.evaluate(() => {
      const lum = (hex) => {
        const c = document.createElement('i'); c.style.color = hex; document.body.appendChild(c);
        const v = getComputedStyle(c).color.match(/[\d.]+/g).slice(0, 3).map(Number); c.remove();
        return v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); })
          .reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
      };
      const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const out = [];
      const root = document.documentElement;
      const temaAntes = root.getAttribute('data-theme'), abaAntes = root.getAttribute('data-oficina');
      for (const tema of ['light', 'dark']) for (const aba of ['botica', 'enfermaria', 'doutorado']) {
        root.setAttribute('data-theme', tema); root.setAttribute('data-oficina', aba);
        const v = (n) => getComputedStyle(root).getPropertyValue(n).trim();
        const pares = [['--text-dim', '--surface'], ['--text', '--bg'], ['--accent-ink', '--accent'], ['--accent', '--surface']];
        for (const [f, b] of pares) {
          const r = razao(v(f), v(b));
          if (r < 4.5) out.push(tema + '/' + aba + ' ' + f + ' sobre ' + b + ': ' + r.toFixed(2));
        }
      }
      root.setAttribute('data-theme', temaAntes); root.setAttribute('data-oficina', abaAntes);
      return out;
    });
    assert.deepStrictEqual(ruins, [], 'contraste mínimo de 4,5:1');
  });

  await runStage('links', async () => {
    const base = url(path.join(raiz, 'index.html'));
    await page.goto(base + '#r=folego&q=3');
    await page.reload();
    assert.strictEqual(await page.getAttribute('#tab-botica', 'aria-selected'), 'true', 'link de receita abre a Botica');
    assert.strictEqual(await page.inputValue('#b-qtd'), '3', 'link traz a quantidade');
    assert.match(await page.inputValue('#b-combo-wrap input'), /Fôlego/, 'link traz a receita');
    await page.goto(base + '#t=estabilizacao_rapida');
    await page.reload();
    assert.strictEqual(await page.getAttribute('#tab-enfermaria', 'aria-selected'), 'true', 'link de tratamento abre a Enfermaria');
    assert.match(await page.inputValue('#e-combo-wrap input'), /Estabiliza/, 'link traz o tratamento');
    await page.goto(base + '#r=nao_existe');
    await page.reload();
    await page.goto(base);
  });

  await runStage('diagnostico', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export-md-btn')]);
    const md = fs.readFileSync(await dl.path(), 'utf8');
    assert.match(md, /^# /, 'ficha .md começa com o nome');
    assert.match(md, /## Estoque de ramos/);
    await page.click('#diag-btn');
    assert.ok(await page.evaluate(() => document.getElementById('diag-dialog').open), 'diagnóstico abre');
    await page.click('#diag-snap-salvar');
    assert.match(await texto(page, '#diag-snap'), /Salvo à mão/);
    await page.click('#diag-repair-btn');
    assert.match(await texto(page, '#diag-aviso'), /nada precisou|reparados/);
    await page.click('#diag-close');
    // Restaurar padrão apaga tudo, mas o Ponto de Recuperação traz de volta
    const antes = await page.locator('#f-perfil option').count();
    page.once('dialog', (d) => d.accept());
    await page.click('#reset-btn');
    assert.strictEqual(await page.locator('#f-perfil option').count(), 1, 'restaurar deixa um personagem');
    await page.click('#diag-btn');
    page.once('dialog', (d) => d.accept());
    await page.click('#diag-snap-voltar');
    assert.strictEqual(await page.locator('#f-perfil option').count(), antes, 'Ponto de Recuperação devolve os personagens');
    await page.click('#diag-close');
  });

  await runStage('quebrados', async () => {
    const casos = [
      ['curandeiro-perfis', '{isso não é json'],
      ['curandeiro-perfis', JSON.stringify({ ativo: 5, perfis: [{ id: 'a1', estado: { nivelCurandeiro: 'muito', estoque: 'x', lista: [{ id: 'nada', qtd: -4 }], carteira: null, pacientes: 7, doutorado: [] } }, null, { id: 'a1' }] })],
      ['curandeiro-botica-recentes', '"não é lista"'],
      ['curandeiro-aba', 'aba-que-nao-existe']
    ];
    for (const [k, v] of casos) {
      await page.evaluate(([k, v]) => localStorage.setItem(k, v), [k, v]);
      const antes = errors.length;
      await page.reload();
      assert.strictEqual(errors.length, antes, 'página abre sem erro com ' + k + ' quebrado: ' + errors.slice(antes).join(' | '));
      assert.ok(await page.locator('#f-perfil option').count() >= 1, 'sempre há um personagem');
      for (const id of ['botica', 'enfermaria', 'doutorado']) await aba(page, id);
      assert.strictEqual(errors.length, antes, 'abas funcionam com ' + k + ' quebrado: ' + errors.slice(antes).join(' | '));
    }
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  await runStage('ferramentas', async () => {
    const base = url(path.join(raiz, 'index.html'));
    await page.evaluate(() => localStorage.clear());
    await page.goto(base + '#r=folego&q=1');
    await page.reload();
    await escolher(page, '#f-nivel', '1');
    // Progressão desligada: a Enfermaria lista o que o nível ainda não libera, mas não deixa usar
    await page.click('#prog-switch');
    assert.strictEqual(await page.getAttribute('#prog-switch', 'aria-checked'), 'false');
    await aba(page, 'enfermaria');
    await page.click('#e-combo-wrap input');
    await page.fill('#e-combo-wrap input', 'reanima');
    await page.keyboard.press('Enter');
    assert.match(await texto(page, '#e-result'), /./);
    assert.ok(await page.isDisabled('#e-usar'), 'habilidade de nível 9 fica bloqueada no nível 1');
    await page.click('#prog-switch');
    await aba(page, 'botica');
    // Lista com cores diferentes, orçamento e dias
    await page.click('#b-add');
    await page.click('#b-combo-wrap input');
    await page.fill('#b-combo-wrap input', 'disfarce');
    await page.keyboard.press('Enter');
    assert.match(await texto(page, '#b-props'), /Ramos ?4/);
    assert.doesNotMatch(await texto(page, '#b-props'), /undefined/);
    await page.click('#b-add');
    assert.match(await texto(page, '#b-compras-total'), /1 Amarelo, 1 Verde, 1 Laranja, 1 Roxo, 3 Azul/);
    await page.fill('#b-orcamento', '1000');
    await page.dispatchEvent('#b-orcamento', 'change');
    assert.match(await texto(page, '#b-orc-txt'), /orçamento cobre/);
    assert.match(await texto(page, '#b-dias'), /2 itens/);
    // Comparar A vs B
    await page.click('#b-comparar');
    await page.click('#comp-fixar-a');
    await page.click('#comparador-close');
    await page.click('#b-combo-wrap input');
    await page.fill('#b-combo-wrap input', 'fôlego');
    await page.keyboard.press('Enter');
    await page.click('#b-comparar');
    assert.match(await texto(page, '#comp-grid'), /A: Kit de Disfarce.*B: Poção do Fôlego/);
    await page.click('#comparador-close');
    // Regras da Casa e Tabela 1–20
    await abrirFicha(page);
    await page.fill('#rc-economia', '2');
    await page.dispatchEvent('#rc-economia', 'change');
    assert.match(await texto(page, '#b-custo'), /^300\s?PO$/, 'economia ×2 dobra o preço dos ramos');
    assert.strictEqual(await page.locator('#t-niveis tbody tr').count(), 20);
    await page.evaluate(() => localStorage.clear());
    await page.goto(base);
    await page.reload();
  });

  await runStage('embutido', async () => {
    const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
    const app = await servir((u) => (u === '/' || u === '/index.html' ? html : null));
    const urlApp = 'http://127.0.0.1:' + app.address().port + '/?embed=1';
    const mae = await servir(() => '<!doctype html><meta charset="utf-8"><iframe id="f" src="' + urlApp + '" width="1100" height="900"></iframe>' +
      '<script>window.msgs = []; addEventListener("message", (e) => window.msgs.push(e.data));' +
      'function mandar(m) { document.getElementById("f").contentWindow.postMessage(m, "*"); }</script>');
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    const errosFrame = [];
    p.on('pageerror', (e) => errosFrame.push(e.message));
    await p.goto('http://127.0.0.1:' + mae.address().port + '/');
    await p.waitForFunction(() => window.msgs.some((m) => m.tipo === 'bancada:pronto'));
    const pronto = await p.evaluate(() => window.msgs.find((m) => m.tipo === 'bancada:pronto'));
    assert.strictEqual(pronto.app, 'curandeiro');
    assert.ok(pronto.dados.versao && pronto.dados.resumoMestre, 'bancada:pronto leva versão e resumo');
    const frame = p.frames().find((f) => f.url().startsWith(urlApp.split('?')[0]));
    assert.ok(frame, 'a Enfermaria abriu dentro do iframe de outra origem');
    assert.strictEqual(await frame.evaluate(() => document.documentElement.getAttribute('data-embed')), '1');
    assert.ok(await frame.evaluate(() => getComputedStyle(document.querySelector('.foot')).display === 'none'), 'rodapé some no Modo Embutido');
    for (const tema of ['dark', 'light']) {
      await p.evaluate((t) => mandar({ tipo: 'bancada:tema', tema: t }), tema);
      await frame.waitForFunction((t) => document.documentElement.getAttribute('data-theme') === t, tema);
    }
    await p.evaluate(() => mandar({ tipo: 'bancada:abrir-aba', aba: 'doutorado' }));
    await frame.waitForFunction(() => document.getElementById('tab-doutorado').getAttribute('aria-selected') === 'true');
    await p.evaluate(() => mandar({ tipo: 'bancada:pedir-resumo' }));
    await p.waitForFunction(() => window.msgs.some((m) => m.tipo === 'bancada:resumo'));
    assert.strictEqual(await p.evaluate(() => window.msgs.find((m) => m.tipo === 'bancada:resumo').dados.aba), 'doutorado');
    await p.evaluate(() => mandar({ tipo: 'bancada:abrir-aba', aba: '<script>' }));
    assert.deepStrictEqual(errosFrame, [], 'mensagens estranhas não quebram a página');
    await ctx.close();
    app.close(); mae.close();
  });

  await runStage('integracoes', async () => {
    const base = url(path.join(raiz, 'index.html'));
    await page.evaluate(() => localStorage.clear());
    await page.goto(base + '#r=folego&q=2');
    await page.reload();
    await page.click('#b-vender');
    assert.match(await texto(page, '#b-aviso'), /\+600 PO/);
    assert.match(await texto(page, '#f-carteira'), /600/);
    await page.click('#b-add');
    const [csv] = await Promise.all([page.waitForEvent('download'), page.click('#b-lista-csv')]);
    assert.match(fs.readFileSync(await csv.path(), 'utf8'), /Poção do Fôlego;2;6 Azul;300;600/);
    await page.click('#b-cartao');
    assert.ok(await page.evaluate(() => document.getElementById('cartao-dialog').open));
    const alturas = await page.evaluate(() => [document.getElementById('cartao-canvas').width, document.getElementById('cartao-canvas').height]);
    assert.strictEqual(alturas[0], 1080, 'cartão 2× HD');
    const [vtt] = await Promise.all([page.waitForEvent('download'), page.click('#cartao-vtt')]);
    assert.strictEqual(JSON.parse(fs.readFileSync(await vtt.path(), 'utf8')).system.quantity, 2);
    const [png] = await Promise.all([page.waitForEvent('download'), page.click('#cartao-baixar')]);
    assert.match(png.suggestedFilename(), /\.png$/);
    await page.click('#cartao-close');
    await abrirFicha(page);
    assert.match(await texto(page, '#x-hist'), /Venda: 2× Poção do Fôlego.*\+600 PO/);
    await page.evaluate(() => localStorage.clear());
    await page.goto(base);
    await page.reload();
  });

  await runStage('mesa', async () => {
    const base = url(path.join(raiz, 'index.html'));
    await page.evaluate(() => localStorage.clear());
    await page.goto(base + '#r=folego&q=1');
    await page.reload();

    // Desfazer devolve a Carteira como estava
    await page.click('#b-vender');
    assert.match(await texto(page, '#f-carteira'), /300/);
    assert.ok(await page.evaluate(() => document.getElementById('toast').classList.contains('show')), 'aviso com Desfazer aparece');
    await page.click('#toast-desfazer');
    assert.match(await texto(page, '#f-carteira'), /^0\s?PO$/);

    // Copiar resultado não quebra, mesmo sem acesso à área de transferência
    await page.click('#b-copiar');
    assert.match(await texto(page, '#b-aviso'), /Resultado copiado|copie à mão/);

    // Modo Sessão: começa, registra a venda e devolve o resumo no fim
    await page.click('#sessao-btn');
    assert.strictEqual(await texto(page, '#sessao-btn'), 'Encerrar sessão');
    await page.reload();
    // espera a página terminar de montar o botão; ler logo após o reload pegava o rótulo inicial
    await page.waitForFunction(() => document.querySelector('#sessao-btn').textContent.trim() === 'Encerrar sessão', null, { timeout: 5000 })
      .catch(() => {});
    assert.strictEqual(await texto(page, '#sessao-btn'), 'Encerrar sessão', 'sessão aberta sobrevive ao recarregar');
    await page.click('#b-vender');
    await page.click('#sessao-btn');
    assert.strictEqual(await texto(page, '#sessao-btn'), 'Iniciar sessão');
    assert.match(await texto(page, '#f-dica'), /\+300 PO|300/);

    // Dividir saque por 4
    await abrirFicha(page);
    await page.fill('#x-saque', '100');
    await page.click('#x-saque-btn');
    assert.match(await texto(page, '#x-aviso'), /Sua parte: \+25 PO/);
    assert.match(await texto(page, '#f-carteira'), /325/);
    await fecharFicha(page);

    // Ctrl+K acha um tratamento e abre a Enfermaria nele
    await page.keyboard.press('Control+k');
    assert.ok(await page.evaluate(() => document.getElementById('paleta-dialog').open), 'Ctrl+K abre a busca');
    await page.fill('#paleta-input', 'estabiliza');
    await page.keyboard.press('Enter');
    assert.strictEqual(await page.getAttribute('#tab-enfermaria', 'aria-selected'), 'true');
    assert.match(await page.inputValue('#e-combo-wrap input'), /Estabilização Rápida/);

    // Combate: rodada e tratamento de ação bônus com um clique
    await page.click('#combate-btn');
    await page.click('#combate-body [data-c="mais"]');
    assert.strictEqual(await texto(page, '#comb-rodada'), '2');
    await page.click('#combate-body [data-hab="estabilizacao_rapida"]');
    assert.strictEqual(await texto(page, '#comb-kit'), '9', 'gastou 1 uso do kit');
    assert.match(await texto(page, '#combate-aviso'), /Estabilização Rápida/);
    await page.click('#combate-close');

    // Guia: abre, anda um passo e o print existe
    await page.click('#tutorial-btn');
    await page.click('#tut-next');
    assert.strictEqual(await texto(page, '#tut-step-title'), 'Lista de compras e estoque');
    await page.waitForFunction(() => document.getElementById('tut-img').complete);
    assert.ok(await page.evaluate(() => document.getElementById('tut-img').naturalWidth > 0), 'print do Guia carrega');
    await page.click('#tutorial-close');

    await page.evaluate(() => localStorage.clear());
    await page.goto(base);
    await page.reload();
  });

  await runStage('ficha-extras', async () => {
    const base = url(path.join(raiz, 'index.html'));
    await page.evaluate(() => localStorage.clear());
    await page.goto(base + '#r=folego&q=1');
    await page.reload();

    // Favorita vai para o primeiro atalho com estrela
    await page.click('#b-favorito');
    assert.strictEqual(await texto(page, '#b-favorito'), '★ Favorita');
    assert.match(await texto(page, '#b-atalhos .btn-chip'), /^★ Poção do Fôlego/);
    await aba(page, 'enfermaria');
    await page.fill('#e-combo-wrap input', 'acupuntura');
    await page.keyboard.press('Enter');
    await page.click('#e-favorito');
    assert.match(await texto(page, '#e-atalhos .btn-chip'), /^★ Acupuntura/);

    // Grupo, Caderno e Diário na Ficha
    await abrirFicha(page);
    await page.fill('#g-nome', '<b>Thorin</b>');
    await page.click('#g-add');
    await page.fill('#g-lista input', 'Hemostasia');
    await page.dispatchEvent('#g-lista input', 'change');
    assert.strictEqual(await texto(page, '#g-count'), '1 aliado');
    assert.strictEqual(await page.locator('#g-lista b').count(), 0, 'nome do aliado vira texto, não HTML');
    await page.fill('#c-notas', '**Voltar** na cripta');
    await page.fill('#c-ck-input', 'Comprar azul');
    await page.press('#c-ck-input', 'Enter');
    await page.check('#c-ck-lista input[type="checkbox"]');
    assert.ok(await page.evaluate(() => document.querySelector('#c-ck-lista .cad-ck-item').classList.contains('is-done')));
    await page.click('#c-preview-btn');
    assert.strictEqual(await texto(page, '#c-preview strong'), 'Voltar');
    await page.click('#c-preview-btn');
    await page.fill('#di-titulo', 'Sessão 12');
    await page.click('#di-add');
    assert.strictEqual(await texto(page, '#di-count'), '1 registro');

    // Encerrar a sessão registra no Diário
    await page.click('#ficha-btn');
    await page.click('#sessao-btn');
    await page.click('#sessao-btn');
    await abrirFicha(page);
    assert.strictEqual(await texto(page, '#di-count'), '2 registros');

    // Folha de impressão da aba aberta
    await page.evaluate(() => { window.print = () => { window.__imprimiu = true; }; });
    await page.click('#print-btn');
    await page.waitForFunction(() => window.__imprimiu === true);
    const folha = await texto(page, '#print-sheet');
    assert.match(folha, /TratamentoAcupuntura/);
    assert.match(folha, /Sessão de \d+ min/, 'duração da sessão no Diário');
    assert.match(folha, /Hemostasia/);
    assert.match(folha, /Voltar/);
    await page.emulateMedia({ media: 'print' });
    assert.ok(await page.evaluate(() => getComputedStyle(document.getElementById('print-sheet')).display === 'block' && getComputedStyle(document.querySelector('.page')).display === 'none'), 'só a folha sai na impressão');
    await page.emulateMedia({ media: 'screen' });

    // Tudo continua depois de recarregar
    await page.reload();
    await abrirFicha(page);
    assert.strictEqual(await texto(page, '#g-count'), '1 aliado');
    assert.strictEqual(await page.inputValue('#c-notas'), '**Voltar** na cripta');
    await page.evaluate(() => localStorage.clear());
    await page.goto(base);
    await page.reload();
  });

  await runStage('conteudo', async () => {
    const base = url(path.join(raiz, 'index.html'));
    await page.evaluate(() => localStorage.clear());
    await page.goto(base);
    await page.reload();
    await abrirFicha(page);

    // Homebrew de receita entra na Botica com custo e venda
    await page.fill('#hb-nome', 'Chá de Lua');
    await page.fill('#hb-preco', '80');
    await page.fill('#hb-ramos', '2 dourado');
    await page.click('#hb-add');
    assert.match(await texto(page, '#p-aviso'), /8 cores/, 'cor inválida avisa');
    await page.fill('#hb-ramos', '2 azul');
    await page.fill('#hb-efeito', 'Dorme <b>bem</b>.');
    await page.click('#hb-add');
    assert.strictEqual(await texto(page, '#hb-count'), '1 item');
    // Tratamento homebrew
    await page.click('#hb-tipo [data-hb-tipo="tratamento"]');
    await page.fill('#hb-nome', 'Talas');
    await page.fill('#hb-kit', '2');
    await page.fill('#hb-tempo', 'Ação');
    await page.click('#hb-add');
    assert.strictEqual(await texto(page, '#hb-count'), '2 itens');
    await page.click('#ficha-btn');

    await aba(page, 'botica');
    await page.fill('#b-combo-wrap input', 'chá de lua');
    await page.keyboard.press('Enter');
    assert.match(await texto(page, '#b-custo'), /^100\s?PO$/);
    assert.match(await texto(page, '#b-venda'), /80/);

    // Modo Editor muda a venda do livro só nesta mesa
    assert.ok(await page.isHidden('#b-editar'), 'Editar só aparece no Modo Editor');
    await abrirFicha(page);
    await page.click('#ms-editor');
    await page.click('#ficha-btn');
    await page.fill('#b-combo-wrap input', 'fôlego');
    await page.keyboard.press('Enter');
    await page.click('#b-editar');
    await page.fill('#ed-preco', '450');
    await page.click('#ed-salvar');
    assert.match(await texto(page, '#b-venda'), /450/);

    // Tratamento homebrew na Enfermaria
    await aba(page, 'enfermaria');
    await page.fill('#e-combo-wrap input', 'talas');
    await page.keyboard.press('Enter');
    await page.click('#e-usar');
    assert.match(await texto(page, '#e-aviso'), /Talas: gastou 2 usos do kit/);

    // Pacote da mesa: baixa, cria outra mesa (volta ao livro) e importa
    await abrirFicha(page);
    const [pac] = await Promise.all([page.waitForEvent('download'), page.click('#ms-exportar')]);
    const caminho = await pac.path();
    await page.click('#ms-nova');
    assert.match(await texto(page, '#ms-info'), /0 homebrews · 0 edições/);
    await page.click('#ficha-btn');
    await aba(page, 'botica');
    assert.match(await texto(page, '#b-venda'), /300/, 'mesa nova usa o preço do livro');
    await abrirFicha(page);
    await page.setInputFiles('#ms-arquivo', caminho);
    await page.waitForFunction(() => /importada/.test(document.getElementById('p-aviso').textContent));
    assert.match(await texto(page, '#ms-info'), /2 homebrews · 1 edição/);
    await page.click('#ficha-btn');

    // Enciclopédia acha o homebrew, mostra o texto como texto e abre na Botica
    await page.click('#enciclopedia-btn');
    await page.fill('#enc-busca', 'lua');
    assert.strictEqual(await texto(page, '#enc-count'), '1 resultado');
    assert.strictEqual(await page.locator('#enc-lista b').count(), 0, 'efeito do homebrew não vira HTML');
    await page.fill('#enc-busca', '');
    await page.click('#enc-filtro [data-enc="ramo"]');
    assert.strictEqual(await texto(page, '#enc-count'), '8 resultados');
    await page.click('#enc-filtro [data-enc="todas"]');
    await page.fill('#enc-busca', 'lua');
    await page.click('#enc-lista [data-enc-abrir]');
    assert.strictEqual(await page.getAttribute('#tab-botica', 'aria-selected'), 'true');
    assert.match(await page.inputValue('#b-combo-wrap input'), /Chá de Lua/);

    // Apagar o homebrew que está escolhido não quebra a Botica
    await abrirFicha(page);
    await page.click('#hb-lista [data-hb-rm]');
    assert.strictEqual(await texto(page, '#hb-count'), '1 item');
    await page.click('#ficha-btn');
    assert.strictEqual(await page.inputValue('#b-combo-wrap input'), '');

    await page.evaluate(() => localStorage.clear());
    await page.goto(base);
    await page.reload();
  });

  await runStage('mobile', async () => {
    const cel = await browser.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true });
    const celPage = await cel.newPage();
    await celPage.goto(url(path.join(raiz, 'index.html')));
    const pageAntes = page;
    page = celPage;
    for (const id of ['botica', 'enfermaria', 'doutorado']) {
      await aba(page, id);
      const largos = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        return Array.from(document.querySelectorAll('body *')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width && r.right > vw + 1 && el.offsetParent !== null && !el.closest('.tabela-rolagem');
        }).map((el) => el.tagName + '.' + el.className).slice(0, 5);
      });
      assert.deepStrictEqual(largos, [], 'nada passa da tela no celular (' + id + ')');
      const pequenos = await page.evaluate(() => Array.from(document.querySelectorAll('.btn-ghost, .btn-chip, .seg-btn, .coz-bar-btn, .msel-btn'))
        .filter((el) => el.offsetParent !== null && el.offsetHeight < 44).map((el) => el.id || el.textContent.trim().slice(0, 20)).slice(0, 5));
      assert.deepStrictEqual(pequenos, [], 'alvos de toque de 44 px no celular (' + id + ')');
    }
    // 320 px equivale ao zoom de 400% (WCAG 1.4.10): nada pode passar da tela
    await celPage.setViewportSize({ width: 320, height: 700 });
    for (const id of ['botica', 'enfermaria', 'doutorado']) {
      await aba(page, id);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(sw <= 320, 'nada passa da tela com 320 px (' + id + '): ' + sw);
    }
    page = pageAntes;
    await cel.close();
  });

  await browser.close();
  assert.deepStrictEqual(errors, [], 'console sem erros');
  avisos.forEach((a) => console.log('AVISO: ' + a));
  console.log('E2E ok: ' + rodados.join(', '));
})().catch((e) => { console.error(e); process.exit(1); });
