  // Modo Embutido (?embed=1): a Enfermaria dentro do site da Bancada Multiversal, conversando por postMessage
  // no mesmo protocolo bancada:* da Oficina e da Cozinha
  (function () {
    var embutido = /[?&]embed=1(?:&|$)/.test(window.location.search || '');
    if (embutido) document.documentElement.setAttribute('data-embed', '1');

    function abaAtual() {
      var t = document.querySelector('#abas [aria-selected="true"]');
      return t ? t.getAttribute('data-aba') : 'botica';
    }

    function emitir(tipo, dados) {
      if (!embutido || !window.parent || window.parent === window) return;
      try {
        window.parent.postMessage({ fonte: 'bancada-curandeiro', app: APP_ID, tipo: tipo, dados: dados || {}, ts: new Date().toISOString() }, '*');
      } catch (e) {}
    }

    window.addEventListener('message', function (ev) {
      var msg = ev && ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.tipo === 'bancada:tema' && (msg.tema === 'light' || msg.tema === 'dark')) {
        document.documentElement.setAttribute('data-theme', msg.tema);
        safeStorageSet(document.documentElement.getAttribute('data-tema-key') || 'tema', msg.tema);
      } else if (msg.tipo === 'bancada:abrir-aba' && ['botica', 'enfermaria', 'doutorado'].indexOf(msg.aba) >= 0) {
        document.getElementById('tab-' + msg.aba).click();
      } else if (msg.tipo === 'bancada:pedir-resumo') {
        emitir('bancada:resumo', Object.assign({ aba: abaAtual() }, resumoBancada(ESTADO)));
      }
    });

    emitir('bancada:pronto', Object.assign({
      versao: NOVIDADES_VERSAO,
      aba: abaAtual(),
      tema: document.documentElement.getAttribute('data-theme') || 'dark'
    }, resumoBancada(ESTADO)));
  })();
