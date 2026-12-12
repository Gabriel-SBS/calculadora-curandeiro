// Refaz os prints do Guia (assets/tutorial/) com as marcações numeradas.
// Uso: node tools/prints-guia.js   (precisa do index.html montado: python build.py)
const path = require('path');
const marcar = require('./marcas.js');
const abrirNavegador = require('./navegador.js');
const raiz = path.join(__dirname, '..'), destino = path.join(raiz, 'assets', 'tutorial');
const url = 'file:///' + path.join(raiz, 'index.html').replace(/\\/g, '/');
const COR = '#e11d48';
(async () => {
  const b = await abrirNavegador();
  const page = await (await b.newContext({ viewport: { width: 1180, height: 740 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })).newPage();
  page.setDefaultTimeout(15000);
  const foto = async (n, marcas) => { await marcar(page, COR, marcas); await page.waitForTimeout(150); await page.screenshot({ path: path.join(destino, n), type: 'jpeg', quality: 80 }); await page.evaluate(() => document.querySelectorAll('.guia-marca').forEach((e) => e.remove())); };
  await page.goto(url + '#r=folego&q=3', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
  const versao = (await page.textContent('#novidades-ver')).trim();
  await page.evaluate((v) => { localStorage.clear(); localStorage.setItem('curandeiro-novidades-visto', v); }, versao);
  await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1500);
  await page.evaluate(() => { const s = document.getElementById('f-nivel'); s.value = '12'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.evaluate(() => { const i = document.getElementById('f-nome'); i.value = 'Ilsa Verdemar'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(600);
  await page.addStyleTag({ content: 'canvas{display:none!important}' });
  await foto('01-botica.jpg', [
    { sel: '#abas', txt: '1 · Troque entre as 3 abas (teclas 1 a 3)' },
    { sel: '#ficha-barra', txt: '2 · Personagem, Ficha (Alt+F) e Combate', lado: 'baixo' },
    { sel: '#b-result', txt: '3 · Custo, lista e o botão Mais' }]);
  await page.click('#b-add');
  await page.click('#b-estoque-details summary').catch(() => {});
  await page.click('[data-est="azul"][data-d="4"]');
  await page.evaluate(() => { document.getElementById('b-lista-section').scrollIntoView({ block: 'start' }); window.scrollBy(0, -90); });
  await page.waitForTimeout(300);
  await foto('02-lista.jpg', [
    { sel: '#b-lista-section .lista-head', txt: '1 · Lista de compras' },
    { sel: '#b-compras-total', txt: '2 · O que falta comprar' },
    { sel: '#b-estoque-details', txt: '3 · Estoque dos 8 ramos' }]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#tab-enfermaria');
  await page.waitForTimeout(300);
  await page.click('#e-combo-wrap input'); await page.fill('#e-combo-wrap input', 'estabiliza'); await page.keyboard.press('Enter');
  await page.evaluate(() => window.scrollTo(0, 430)); await page.waitForTimeout(400);
  await foto('03-enfermaria.jpg', [
    { sel: '#e-combo-wrap', txt: '1 · Escolha o tratamento' },
    { sel: '#e-paciente', perto: '.field-group', txt: '2 · Paciente', lado: 'baixo' },
    { sel: '#e-usar', txt: '3 · Usar gasta o kit e os ramos', lado: 'baixo' }]);
  await page.evaluate(() => { const s = document.getElementById('f-arquetipo'); s.value = 'farmaceutico'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#tab-doutorado');
  await page.waitForTimeout(400);
  await foto('04-doutorado.jpg', [
    { sel: '#d-painel', txt: '1 · Ferramentas do arquétipo' },
    { sel: '#d-lado', txt: '2 · Tabela e pacientes da característica' }]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#ficha-btn');
  await page.waitForTimeout(600);
  await foto('05-ficha.jpg', [
    { sel: '#dados .ficha-body .magicos-block', txt: '1 · Carteira (PO, PP e PC)' }]);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.click('#combate-btn');
  await page.click('#combate-body [data-c="mais"]');
  await page.waitForTimeout(500);
  await foto('06-mesa.jpg', [
    { sel: '#combate-body', txt: '1 · Combate: rodadas e tratamentos (Alt+B)' }]);
  await page.context().close().catch(() => {});
  console.log('ok'); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
