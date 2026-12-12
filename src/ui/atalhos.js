  // Atalhos de teclado, os mesmos da Oficina e da Cozinha onde a função existe aqui
  (function () {
    var dlg = document.getElementById('atalhos-dialog');

    function abrirAtalhos() { if (!dlg.open) dlg.showModal(); }
    document.getElementById('atalhos-foot-btn').addEventListener('click', abrirAtalhos);
    document.getElementById('atalhos-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });

    function abaAtiva() { return document.documentElement.getAttribute('data-oficina') || 'botica'; }

    function abrirFicha(foco) {
      var d = document.getElementById('dados');
      if (!d.open) document.getElementById('ficha-btn').click();
      if (foco) document.getElementById(foco).focus({ preventScroll: true });
    }

    document.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k' && !ev.altKey) {
        var aberto = document.querySelector('dialog[open]');
        if (!aberto || aberto.id === 'paleta-dialog') { ev.preventDefault(); document.getElementById('paleta-btn').click(); }
        return;
      }
      if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey) return;
      var alvo = ev.target;
      var digitando = alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));
      if (document.querySelector('dialog[open]') && ev.key !== 'Escape') return;
      // Esc dentro de uma gaveta aberta fecha a gaveta e devolve o foco ao título dela
      if (ev.key === 'Escape' && !document.querySelector('dialog[open]')) {
        var gaveta = alvo && alvo.closest && alvo.closest('details[open]');
        if (gaveta) { gaveta.open = false; gaveta.querySelector('summary').focus(); ev.preventDefault(); }
        return;
      }

      if (ev.altKey) {
        var k = ev.key.toLowerCase();
        var acao = { f: function () { abrirFicha(); }, c: function () { abrirFicha('x-valor'); },
          p: function () { document.getElementById('pers-btn').click(); },
          r: function () { document.getElementById('resumo-mestre-btn').click(); },
          b: function () { document.getElementById('combate-btn').click(); },
          e: function () { document.getElementById('enciclopedia-btn').click(); },
          s: function () { document.getElementById('e-curto').click(); }, l: function () { document.getElementById('e-longo').click(); } }[k];
        if (acao) { ev.preventDefault(); acao(); }
        return;
      }
      if (digitando) return;
      if (ev.key === '1' || ev.key === '2' || ev.key === '3') {
        ev.preventDefault();
        document.getElementById('tab-' + ['botica', 'enfermaria', 'doutorado'][+ev.key - 1]).click();
      } else if (ev.key === '/') {
        var busca = document.querySelector('#' + (abaAtiva() === 'enfermaria' ? 'e' : 'b') + '-combo-wrap input');
        if (abaAtiva() === 'doutorado') busca = document.querySelector('#d-lado input, #d-lado button');
        if (busca) { ev.preventDefault(); busca.focus(); }
      } else if (ev.key === '?') {
        ev.preventDefault();
        abrirAtalhos();
      }
    });
  })();
