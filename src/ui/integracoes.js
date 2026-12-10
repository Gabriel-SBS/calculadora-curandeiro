  // Resumo p/ Mestre, Cartão PNG (com JSON para VTT e macros), lista para Discord/CSV/compartilhar e Vender.
  // A Botica e a Enfermaria publicam o que está escolhido nestas duas funções.
  var BOTICA_SEL = BOTICA_SEL || function () { return null; };
  var ENFERMARIA_SEL = ENFERMARIA_SEL || function () { return null; };

  function copiarTexto(txt, elAviso, ok) {
    function falhou() { elAviso.textContent = 'O navegador não deixou copiar. Selecione e copie à mão: ' + txt.slice(0, 120) + (txt.length > 120 ? '…' : ''); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { elAviso.textContent = ok; }, falhou);
    else falhou();
  }

  function nomeArquivo(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'curandeiro'; }

  (function () {
    var elDica = document.getElementById('f-dica');
    var elAvisoB = document.getElementById('b-aviso');
    var elAvisoE = document.getElementById('e-aviso');

    // Resumo p/ Mestre (Alt+R)
    document.getElementById('resumo-mestre-btn').addEventListener('click', function () {
      copiarTexto(resumoMestre(ESTADO), elDica, 'Resumo copiado. Cole no Discord ou mande para o Mestre.');
    });

    // Vender: lança a venda na Carteira, com o mesmo histórico da Oficina e da Cozinha
    document.getElementById('b-vender').addEventListener('click', function () {
      var s = BOTICA_SEL();
      var r = s && receitaById(s.id);
      if (!r || !r.preco) { elAvisoB.textContent = r ? 'Esta receita não tem preço de venda no livro.' : 'Escolha uma receita primeiro.'; return; }
      var res = lancarCarteira(ESTADO.carteira, r.preco * s.qtd, 'Venda: ' + s.qtd + '× ' + r.nome);
      guardarDesfazer('Venda de ' + s.qtd + '× ' + r.nome);
      ESTADO.carteira = res.carteira;
      registrarSessao('Vendeu ' + s.qtd + '× ' + r.nome + ' por ' + fmtMoeda(r.preco * s.qtd));
      salvarEstado();
      elAvisoB.textContent = 'Venda de ' + s.qtd + '× ' + r.nome + ' lançada na Carteira: +' + fmtMoeda(r.preco * s.qtd) + '.';
    });

    // Lista: copiar (formato do Discord), CSV e compartilhar
    function opcoesLista() { return { escolhas: ESTADO.escolhas, bases: ESTADO.bases, marrom: ESTADO.ramoMarrom, nivel: ESTADO.nivelCurandeiro, rc: ESTADO.regrasCasa, artesao: ESTADO.artesao }; }
    function listaVazia() { if (ESTADO.lista.length) return false; elAvisoB.textContent = 'A lista de compras está vazia.'; return true; }
    document.getElementById('b-lista-copiar').addEventListener('click', function () {
      if (!listaVazia()) copiarTexto(textoLista(ESTADO, opcoesLista()), elAvisoB, 'Lista copiada. Cole no Discord.');
    });
    document.getElementById('b-lista-csv').addEventListener('click', function () {
      if (listaVazia()) return;
      baixarArquivo(new Blob(['\ufeff' + csvLista(ESTADO, opcoesLista())], { type: 'text/csv;charset=utf-8' }), 'lista-botica-' + new Date().toISOString().slice(0, 10) + '.csv');
      elAvisoB.textContent = 'Lista baixada em CSV.';
    });
    document.getElementById('b-lista-share').addEventListener('click', function () {
      if (listaVazia()) return;
      var txt = textoLista(ESTADO, opcoesLista()).replace(/\*\*/g, '');
      if (navigator.share) navigator.share({ title: 'Lista da Botica', text: txt }).catch(function () {});
      else copiarTexto(txt, elAvisoB, 'Este navegador não compartilha direto; a lista foi copiada.');
    });

    // Cartão PNG 2× HD
    var dlg = document.getElementById('cartao-dialog');
    var canvas = document.getElementById('cartao-canvas');
    var elSub = document.getElementById('cartao-sub-input');
    var elAvisoC = document.getElementById('cartao-aviso');
    var TEMAS = {
      botica: { bg1: '#0e211a', bg2: '#163428', card: '#122a21', text: '#effaf4', dim: '#9cc8b3', border: 'rgba(120,210,170,0.32)' },
      enfermaria: { bg1: '#0d2224', bg2: '#143437', card: '#11292b', text: '#eefafa', dim: '#9cc9c9', border: 'rgba(120,205,205,0.32)' },
      doutorado: { bg1: '#101c13', bg2: '#1a2d1e', card: '#142418', text: '#f0f8f1', dim: '#a5c2a9', border: 'rgba(140,200,150,0.32)' },
      pergaminho: { bg1: '#efe3c6', bg2: '#e1cfa7', card: '#f7efdc', text: '#2b2013', dim: '#6b563c', border: 'rgba(120,88,44,0.35)' },
      mitica: { bg1: '#18130d', bg2: '#2d2112', card: '#1e1710', text: '#fdf6e7', dim: '#d4be92', border: 'rgba(225,180,85,0.48)' }
    };
    var tema = 'botica', cor = '#1f7a5a', modelo = null;

    function quebrar(ctx, txt, w) {
      var linhas = [], atual = '';
      String(txt || '').split(/\s+/).forEach(function (p) {
        var t = atual ? atual + ' ' + p : p;
        if (ctx.measureText(t).width > w && atual) { linhas.push(atual); atual = p; } else atual = t;
      });
      if (atual) linhas.push(atual);
      return linhas;
    }

    // Desenha uma vez para medir e de novo com a altura do conteúdo (no máximo 1360, como na Cozinha)
    function desenhar() {
      var fim = pintar(1360);
      if (fim + 200 < 1360) pintar(Math.max(900, fim + 200));
    }

    function pintar(H) {
      var tm = TEMAS[tema], W = 1080, pad = 54, x = pad + 56, w = W - 2 * x;
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, tm.bg1); g.addColorStop(1, tm.bg2);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rg = ctx.createRadialGradient(W * 0.18, H * 0.12, 20, W * 0.18, H * 0.12, 540); rg.addColorStop(0, cor + '38'); rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = tm.card; ctx.strokeStyle = tm.border; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(pad, pad, W - 2 * pad, H - 2 * pad, 28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(pad, pad, W - 2 * pad, 14, [28, 28, 0, 0]); ctx.fill();

      var y = pad + 96;
      ctx.fillStyle = cor; ctx.font = '600 26px "JetBrains Mono", monospace';
      ctx.fillText(modelo.kicker.toUpperCase(), x, y);
      y += 92;
      ctx.fillStyle = tm.text; ctx.font = '800 72px "Big Shoulders Display", sans-serif';
      quebrar(ctx, modelo.titulo.toUpperCase(), w).slice(0, 2).forEach(function (l) { ctx.fillText(l, x, y); y += 74; });
      ctx.fillStyle = tm.dim; ctx.font = '400 28px "Work Sans", sans-serif';
      ctx.fillText(modelo.sub, x, y); y += 60;

      // Números de destaque, em até 3 colunas
      var col = w / Math.max(1, modelo.kpis.length);
      modelo.kpis.forEach(function (k, i) {
        ctx.fillStyle = tm.dim; ctx.font = '700 22px "Work Sans", sans-serif';
        ctx.fillText(k[0].toUpperCase(), x + i * col, y);
        ctx.fillStyle = i ? tm.text : cor; ctx.font = '600 52px "JetBrains Mono", monospace';
        ctx.fillText(k[1], x + i * col, y + 62);
      });
      y += 120;
      ctx.strokeStyle = tm.border; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
      y += 56;

      modelo.blocos.forEach(function (b) {
        if (!b[1] || y > H - 220) return;
        ctx.fillStyle = cor; ctx.font = '700 24px "Work Sans", sans-serif'; ctx.fillText(b[0].toUpperCase(), x, y); y += 44;
        ctx.fillStyle = tm.text; ctx.font = '400 32px "Work Sans", sans-serif';
        quebrar(ctx, b[1], w).forEach(function (l) { if (y < H - 200) { ctx.fillText(l, x, y); y += 46; } });
        y += 28;
      });

      ctx.fillStyle = tm.dim; ctx.font = '400 24px "JetBrains Mono", monospace';
      ctx.fillText('Enfermaria do Curandeiro · Guia de Xyleff Sualky', x, H - pad - 56);
      if (elSub.value.trim()) { ctx.textAlign = 'right'; ctx.fillText(elSub.value.trim().slice(0, 50), x + w, H - pad - 56); ctx.textAlign = 'left'; }
      return y;
    }

    function modeloReceita(s) {
      var r = receitaById(s.id);
      var c = custoReceita(s.id, s.opts);
      var ramos = Object.keys(c.ramos).map(function (k) { return c.ramos[k] * s.qtd + ' ' + RAMOS_MAP[k].nome; }).join(', ');
      return {
        kicker: 'Botica' + (s.qtd > 1 ? ' · ' + s.qtd + ' unidades' : ''), titulo: r.nome,
        sub: [r.kit === 'venenos' ? 'Kit de Venenos' : 'Kit de Herbalismo', r.nivel ? r.nivel + 'º nível' : 'Herbalismo geral', 'p. ' + (r.pagina || '149')].join(' · '),
        kpis: [['Custo dos ramos', fmtMoeda(c.custoPo * s.qtd)], ['Vende por', r.preco ? fmtMoeda(r.preco * s.qtd) : '—']].concat(r.cd ? [['CD', String(r.cd)]] : []),
        blocos: [['Efeito', r.efeito], ['Ramos', ramos]],
        vtt: function () { return vttReceita(s.id, s.qtd, s.opts); },
        macros: function () { return macrosReceita(s.id, s.qtd, s.opts); }
      };
    }

    function modeloHabilidade(h) {
      var n = ESTADO.nivelCurandeiro;
      var c = custoHabilidade(h, n);
      return {
        kicker: 'Enfermaria', titulo: h.nome, sub: h.nivel + 'º nível · ' + h.tempo + ' · p. ' + h.pagina,
        kpis: [[c.bonusCura ? 'Bônus de cura' : 'Cura', c.cura ? c.cura + ' PV' : c.bonusCura ? '+' + c.bonusCura : '—'], ['Kit', n >= MAO_FIRME_NIVEL || !h.kit ? '0' : String(c.kit)], ['Ramos', String(h.ramos || 0)]],
        blocos: [['Efeito', h.efeito]],
        vtt: function () { return vttHabilidade(h, n); },
        macros: function () { return macrosHabilidade(h, n); }
      };
    }

    function abrir(m, temaInicial) {
      modelo = m;
      tema = temaInicial;
      sincronizarBotoes();
      elAvisoC.textContent = '';
      desenhar();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (dlg.open) desenhar(); });
      dlg.showModal();
    }

    function sincronizarBotoes() {
      Array.prototype.forEach.call(document.querySelectorAll('[data-cartao-tema]'), function (b) { b.classList.toggle('active', b.getAttribute('data-cartao-tema') === tema); b.setAttribute('aria-pressed', b.classList.contains('active')); });
      Array.prototype.forEach.call(document.querySelectorAll('[data-cartao-cor]'), function (b) { b.classList.toggle('active', b.getAttribute('data-cartao-cor') === cor); b.setAttribute('aria-pressed', b.classList.contains('active')); });
    }

    document.getElementById('b-cartao').addEventListener('click', function () {
      var s = BOTICA_SEL();
      if (!s || !receitaById(s.id)) { elAvisoB.textContent = 'Escolha uma receita primeiro.'; return; }
      abrir(modeloReceita(s), 'botica');
    });
    document.getElementById('e-cartao').addEventListener('click', function () {
      var id = ENFERMARIA_SEL();
      var h = id && habilidadeById(id);
      if (!h) { elAvisoE.textContent = 'Escolha um tratamento primeiro.'; return; }
      abrir(modeloHabilidade(h), 'enfermaria');
    });
    document.getElementById('cartao-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-cartao-tema], [data-cartao-cor]');
      if (!t) return;
      if (t.hasAttribute('data-cartao-tema')) tema = t.getAttribute('data-cartao-tema');
      else cor = t.getAttribute('data-cartao-cor');
      sincronizarBotoes();
      desenhar();
    });
    elSub.addEventListener('input', desenhar);

    document.getElementById('cartao-baixar').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'cartao-' + nomeArquivo(modelo.titulo) + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      elAvisoC.textContent = 'Cartão PNG 2× HD baixado.';
    });
    document.getElementById('cartao-copiar').addEventListener('click', function () {
      if (!canvas.toBlob || !navigator.clipboard || typeof ClipboardItem === 'undefined') { elAvisoC.textContent = 'Este navegador não copia imagem direto. Use "Baixar PNG".'; return; }
      canvas.toBlob(function (blob) {
        navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function () { elAvisoC.textContent = 'Imagem copiada. Cole com Ctrl+V no Discord.'; },
          function () { elAvisoC.textContent = 'Não deu para copiar a imagem. Use "Baixar PNG".'; });
      }, 'image/png');
    });
    document.getElementById('cartao-vtt').addEventListener('click', function () {
      baixarArquivo(new Blob([JSON.stringify(modelo.vtt(), null, 2)], { type: 'application/json;charset=utf-8' }), 'vtt-' + nomeArquivo(modelo.titulo) + '.json');
      elAvisoC.textContent = 'JSON (VTT) baixado. No Foundry, importe como item.';
    });
    document.getElementById('cartao-roll20').addEventListener('click', function () { copiarTexto(modelo.macros().roll20, elAvisoC, 'Macro do Roll20 copiada.'); });
    document.getElementById('cartao-foundry').addEventListener('click', function () { copiarTexto(modelo.macros().foundry, elAvisoC, 'Macro do Foundry copiada.'); });
  })();
