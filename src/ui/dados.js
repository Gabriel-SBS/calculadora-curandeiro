  // Carteira (Ficha), Backup (rodapé, .json de todos os personagens) e Ponte com o Forjador e o Cozinheiro (Diagnóstico)
  (function () {
    var elSaldo = document.getElementById('x-saldo');
    var elHist = document.getElementById('x-hist');
    var elForm = document.getElementById('x-lancar');
    var elValor = document.getElementById('x-valor');
    var elMoeda = document.getElementById('x-moeda');
    var elMotivo = document.getElementById('x-motivo');
    var elAviso = document.getElementById('x-aviso');
    var campo = campoMoeda(elValor, elMoeda);
    var sinal = 1;

    function avisar(t) { elAviso.textContent = t; }
    var elPonteAviso = document.getElementById('ponte-aviso');
    function avisarPonte(t) { elPonteAviso.textContent = t; }
    // O backup mexe nos personagens: o resultado aparece em Personagens e Mesas
    function avisarBackup(t) {
      var dlg = document.getElementById('perfis-dialog');
      if (!dlg.open) document.getElementById('pers-btn').click();
      document.getElementById('p-aviso').textContent = t;
    }

    function render() {
      var total = totalPcCarteira(ESTADO.carteira);
      elSaldo.innerHTML = 'Saldo: ' + (total ? htmlMoeda(total / 100) : '0 PO');
      elHist.innerHTML = ESTADO.carteira.hist.length ? ESTADO.carteira.hist.map(function (h) {
        var neg = h.deltaPc < 0;
        var data = h.ts ? new Date(h.ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
        return '<li class="compra"><span class="compra-nome">' + esc(h.motivo || (neg ? 'Gasto' : 'Recebido')) + (data ? ' <span class="hist-data">' + data + '</span>' : '') + '</span>' +
          '<span class="hist-delta' + (neg ? ' neg' : '') + '">' + (neg ? '−' : '+') + fmtMoeda(Math.abs(h.deltaPc) / 100) + '</span></li>';
      }).join('') : '<li class="vazio">Nenhum lançamento ainda.</li>';
    }

    elMoeda.addEventListener('change', function () { elValor.step = MOEDA_PASSO[moedaValida(elMoeda.value)]; });
    elForm.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-sinal]');
      if (b) sinal = +b.getAttribute('data-sinal');
    });
    elForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var po = num(campo.lerPo(), 0);
      var r = lancarCarteira(ESTADO.carteira, sinal * po, elMotivo.value.trim() || (sinal > 0 ? 'Entrada' : 'Saída'));
      if (!r.ok) { avisar(r.motivo === 'saldo' ? 'Não há saldo para essa saída.' : 'Digite um valor.'); return; }
      guardarDesfazer((sinal > 0 ? 'Entrada' : 'Saída') + ' de ' + fmtMoeda(po));
      ESTADO.carteira = r.carteira;
      registrarSessao((sinal > 0 ? 'Entrada' : 'Saída') + ' de ' + fmtMoeda(po) + ' na Carteira');
      elValor.value = '';
      elMotivo.value = '';
      avisar((sinal > 0 ? 'Entrada' : 'Saída') + ' de ' + fmtMoeda(po) + ' lançada.');
      salvarEstado();
    });

    function lerArquivo(input, fn, avisar) {
      var f = input.files && input.files[0];
      input.value = '';
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { avisar('Arquivo grande demais (mais de 5 MB).'); return; }
      f.text().then(function (txt) {
        var data;
        try { data = JSON.parse(txt); } catch (e) { avisar('Esse arquivo não é um JSON válido.'); return; }
        fn(data);
      });
    }

    function dataArquivo() { return new Date().toISOString().slice(0, 10); }

    // Backup fica no rodapé, como nas irmãs
    document.getElementById('backup-export-btn').addEventListener('click', function () {
      var json = JSON.stringify(montarBackup(PERFIS), null, 2);
      baixarArquivo(new Blob([json], { type: 'application/json' }), 'enfermaria-backup-' + dataArquivo() + '.json');
    });
    document.getElementById('backup-import-btn').addEventListener('click', function () { document.getElementById('x-importar').click(); });

    document.getElementById('x-importar').addEventListener('change', function (ev) {
      lerArquivo(ev.target, function (data) {
        var v = validarBackup(data);
        if (!v.ok) { avisarBackup(v.erro); return; }
        if (!v.checksumOk && !window.confirm('O arquivo foi alterado depois de exportado (o checksum não bate). Importar mesmo assim?')) return;
        salvarPonto('Antes de importar um backup');
        var r = acrescentarPerfis(PERFIS, v.perfis);
        substituirPerfis(r.dados);
        avisarBackup(r.entraram + (r.entraram === 1 ? ' personagem entrou' : ' personagens entraram') + ' pelo backup.' +
          (r.sobraram ? ' ' + r.sobraram + ' ficaram de fora: o limite é ' + MAX_PERFIS + '.' : ''));
      }, avisarBackup);
    });

    document.getElementById('x-ponte-exportar').addEventListener('click', function () {
      var pac = montarPacoteBancada({ carteira: ESTADO.carteira, estoqueRamos: ESTADO.estoque, regrasCasa: ESTADO.regrasCasa });
      baixarArquivo(new Blob([JSON.stringify(pac, null, 2)], { type: 'application/json' }), 'bancada-pacote-curandeiro-' + dataArquivo() + '.json');
      avisarPonte('Pacote da Ponte baixado. Importe na Oficina do Forjador ou na Cozinha do Cozinheiro.');
    });

    document.getElementById('x-ponte-importar').addEventListener('change', function (ev) {
      lerArquivo(ev.target, function (data) {
        var v = validarPacoteBancada(data);
        if (!v.ok) { avisarPonte(v.erro); return; }
        if (!v.checksumOk && !window.confirm('O pacote foi alterado depois de exportado (o checksum não bate). Importar mesmo assim?')) return;
        var modo = document.querySelector('input[name="x-modo"]:checked').value;
        salvarPonto('Antes de importar um pacote da Ponte');
        var r = aplicarPacoteBancada({ carteira: ESTADO.carteira, estoqueRamos: ESTADO.estoque, regrasCasa: ESTADO.regrasCasa }, v, modo);
        ESTADO.carteira = sanitizarCarteira(r.carteira);
        ESTADO.estoque = Object.assign(estadoPadrao().estoque, r.estoqueRamos, { marrom: ESTADO.estoque.marrom }); // o marrom não viaja na Ponte
        ESTADO.regrasCasa = sanitizarRegrasCasa(r.regrasCasa);
        avisarPonte('Pacote de ' + v.origem + (modo === 'merge' ? ' somado' : ' aplicado') + ': Carteira, ramos e economia atualizados.');
        salvarEstado();
      }, avisarPonte);
    });


    aoMudarEstado(render);
    render();
  })();
