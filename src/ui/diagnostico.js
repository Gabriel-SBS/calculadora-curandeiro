  // Link da receita ou do tratamento, Ponto de Recuperação, diagnóstico, restaurar padrão e ficha .md.
  // As funções ficam soltas no pacote para a Botica, a Enfermaria e a Ficha chamarem.
  var SNAP_KEY = 'curandeiro-ponto-recuperacao';
  var SESSAO_KEYS = ['curandeiro-aba', 'curandeiro-botica-sel', 'curandeiro-botica-recentes', 'curandeiro-enfermaria-sel'];
  var ERROS_PAGINA = [];
  window.addEventListener('error', function (ev) {
    ERROS_PAGINA.push((ev.message || 'Erro') + (ev.lineno ? ' (linha ' + ev.lineno + ')' : ''));
    if (ERROS_PAGINA.length > 20) ERROS_PAGINA.shift();
  });

  // #r=folego&q=3 abre a receita na Botica; #t=estabilizacao abre o tratamento na Enfermaria
  function lerLink() {
    var o = {};
    String(location.hash || '').replace(/^#/, '').split('&').forEach(function (par) {
      var i = par.indexOf('=');
      if (i > 0) o[par.slice(0, i)] = decodeURIComponent(par.slice(i + 1));
    });
    return o;
  }

  function copiarLink(hash, elAviso) {
    var url = location.href.split('#')[0] + '#' + hash;
    function mostrar() { elAviso.textContent = 'Link: ' + url; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { elAviso.textContent = 'Link copiado.'; }, mostrar);
    } else mostrar();
  }

  function salvarPonto(motivo) {
    safeStorageSet(SNAP_KEY, JSON.stringify({ ts: new Date().toISOString(), motivo: motivo, perfis: PERFIS }));
  }

  function lerPonto() {
    try {
      var s = JSON.parse(localStorage.getItem(SNAP_KEY) || 'null');
      return s && s.perfis && Array.isArray(s.perfis.perfis) ? s : null;
    } catch (e) { return null; }
  }

  function fichaMd(est) {
    var arq = arquetipoById(est.arquetipoCurandeiro);
    var linhas = [
      '# ' + (est.nomePersonagem || 'Curandeiro'),
      '',
      '- Nível: ' + est.nivelCurandeiro,
      '- Doutorado: ' + (arq ? arq.nome : 'nenhum'),
      '- Carteira: ' + fmtMoeda(totalPcCarteira(est.carteira) / 100),
      '- Kit de primeiros socorros: ' + est.kitUsos + ' usos',
      '',
      '## Estoque de ramos',
      ''
    ];
    RAMOS_DB.forEach(function (r) { linhas.push('- ' + r.nome + ': ' + (est.estoque[r.id] || 0)); });
    linhas.push('', '## Lista de compras', '');
    if (!est.lista.length) linhas.push('Vazia.');
    est.lista.forEach(function (it) { var r = receitaById(it.id); if (r) linhas.push('- ' + it.qtd + '× ' + r.nome); });
    linhas.push('', '## Pacientes', '');
    if (!est.pacientes.length) linhas.push('Nenhum.');
    est.pacientes.forEach(function (p) { linhas.push('- ' + p.nome); });
    return linhas.join('\n') + '\n';
  }

  (function () {
    var dlg = document.getElementById('diag-dialog');
    var elStorage = document.getElementById('diag-storage');
    var elSnap = document.getElementById('diag-snap');
    var elErros = document.getElementById('diag-errors');
    var elAviso = document.getElementById('diag-aviso');

    function tamanho(k) { try { return (localStorage.getItem(k) || '').length; } catch (e) { return 0; } }

    function render() {
      var chaves = [[PERFIS_KEY, 'Personagens'], [SNAP_KEY, 'Ponto de Recuperação']].concat(SESSAO_KEYS.map(function (k) { return [k, 'Sessão']; }));
      var total = 0;
      elStorage.innerHTML = '<h3>Armazenamento local</h3>' + chaves.map(function (c) {
        var n = tamanho(c[0]);
        total += n;
        return '<div class="diag-row"><span>' + c[1] + ' <code>' + c[0] + '</code></span><span>' + (n / 1024).toFixed(1) + ' KB</span></div>';
      }).join('') + '<div class="diag-row"><strong>Total</strong><strong>' + (total / 1024).toFixed(1) + ' KB</strong></div>';

      var s = lerPonto();
      elSnap.innerHTML = '<h3>Ponto de Recuperação</h3>' +
        (s ? '<p class="mao-obra-note">' + esc(s.motivo) + ' (' + esc(new Date(s.ts).toLocaleString('pt-BR')) + '), ' + s.perfis.perfis.length + (s.perfis.perfis.length === 1 ? ' personagem.' : ' personagens.') + '</p>'
          : '<p class="mao-obra-note">Nenhum ainda. Ele é salvo sozinho antes de importar, reparar ou restaurar o padrão.</p>') +
        '<div class="result-actions"><button type="button" class="btn-ghost" id="diag-snap-salvar">Salvar agora</button>' +
        (s ? '<button type="button" class="btn-ghost" id="diag-snap-voltar">Voltar para ele</button>' : '') + '</div>';

      elErros.innerHTML = '<h3>Erros desta visita</h3>' + (ERROS_PAGINA.length
        ? '<ul class="lista-items">' + ERROS_PAGINA.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>'
        : '<p class="mao-obra-note">Nenhum erro.</p>');
    }

    function abrir() { elAviso.textContent = ''; render(); dlg.showModal(); }

    document.getElementById('diag-btn').addEventListener('click', abrir);
    document.getElementById('diag-close').addEventListener('click', function () { dlg.close(); });

    elSnap.addEventListener('click', function (ev) {
      if (ev.target.id === 'diag-snap-salvar') { salvarPonto('Salvo à mão'); elAviso.textContent = 'Ponto de Recuperação salvo.'; render(); }
      if (ev.target.id === 'diag-snap-voltar') {
        var s = lerPonto();
        if (!s || !window.confirm('Voltar todos os personagens para o Ponto de Recuperação? O que mudou depois dele se perde.')) return;
        substituirPerfis(carregarPerfis(s.perfis));
        elAviso.textContent = 'Personagens restaurados do Ponto de Recuperação.';
        render();
      }
    });

    document.getElementById('diag-repair-btn').addEventListener('click', function () {
      salvarPonto('Antes de reparar');
      var antes = JSON.stringify(PERFIS);
      substituirPerfis(carregarPerfis(JSON.parse(antes)));
      elAviso.textContent = antes === JSON.stringify(PERFIS) ? 'Tudo certo, nada precisou de reparo.' : 'Dados reparados. O que estava inválido voltou ao padrão.';
      render();
    });

    document.getElementById('diag-clear-sess-btn').addEventListener('click', function () {
      SESSAO_KEYS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      elAviso.textContent = 'Sessão limpa (aba, receita e tratamento escolhidos). Os personagens não foram tocados.';
      render();
    });

    document.getElementById('reset-btn').addEventListener('click', function () {
      if (!window.confirm('Restaurar o padrão apaga todos os personagens deste navegador. Um Ponto de Recuperação é salvo antes. Continuar?')) return;
      salvarPonto('Antes de restaurar o padrão');
      substituirPerfis(carregarPerfis(null));
    });

    document.getElementById('export-md-btn').addEventListener('click', function () {
      var nome = (ESTADO.nomePersonagem || 'curandeiro').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'curandeiro';
      baixarArquivo(new Blob([fichaMd(ESTADO)], { type: 'text/markdown' }), 'ficha-' + nome + '.md');
    });
  })();
