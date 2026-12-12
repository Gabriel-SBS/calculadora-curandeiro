  // Personagens salvos no navegador e a faixa acima das abas (personagem, nível, Doutorado, Carteira).
  // ESTADO é sempre o estado do personagem ativo; trocar de personagem troca a referência.
  var PERFIS = (function () {
    var raw = null;
    var legado = null;
    try { raw = JSON.parse(localStorage.getItem(PERFIS_KEY) || 'null'); } catch (e) {}
    if (!raw) { try { legado = JSON.parse(localStorage.getItem(ESTADO_KEY) || 'null'); } catch (e) {} }
    return carregarPerfis(raw, legado);
  })();
  var ESTADO = perfilAtivo().estado;
  var ouvintesEstado = [];

  function perfilAtivo() {
    return PERFIS.perfis.filter(function (p) { return p.id === PERFIS.ativo; })[0];
  }

  function salvarEstado() {
    safeStorageSet(PERFIS_KEY, JSON.stringify(PERFIS));
    ouvintesEstado.forEach(function (fn) { fn(); });
  }

  function aoMudarEstado(fn) { ouvintesEstado.push(fn); }

  function trocarPerfil(id) {
    PERFIS.ativo = id;
    ESTADO = perfilAtivo().estado;
    salvarEstado();
  }

  // Outra aba (ou o app instalado) salvou: usa o que ela gravou, senão a próxima gravação daqui apagaria aquilo
  window.addEventListener('storage', function (ev) {
    if (ev.key !== PERFIS_KEY || !ev.newValue) return;
    var raw = null;
    try { raw = JSON.parse(ev.newValue); } catch (e) { return; }
    PERFIS = carregarPerfis({ ativo: PERFIS.ativo, perfis: raw && raw.perfis });
    ESTADO = perfilAtivo().estado;
    ouvintesEstado.forEach(function (fn) { fn(); });
  });

  // Troca a lista inteira (importar backup); o ativo continua o mesmo
  function substituirPerfis(dados) {
    PERFIS = dados;
    ESTADO = perfilAtivo().estado;
    salvarEstado();
  }

  // Para tudo o que a pessoa digita (nomes de paciente, alunos) antes de ir para o HTML
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  }

  (function () {
    var selPerfil = document.getElementById('f-perfil');
    var inpNome = document.getElementById('f-nome');
    var selNivel = document.getElementById('f-nivel');
    var selArq = document.getElementById('f-arquetipo');
    var elBp = document.getElementById('f-bp');
    var elCarteira = document.getElementById('f-carteira');

    CURANDEIRO_PROGRESSAO.forEach(function (p) { selNivel.add(new Option(p.nivel + 'º nível', p.nivel)); });
    selArq.add(new Option('Ainda sem doutorado', ''));
    CURANDEIRO_ARQUETIPOS.forEach(function (a) { selArq.add(new Option(a.nome, a.id)); });

    function sync() {
      selPerfil.innerHTML = PERFIS.perfis.map(function (p, i) {
        return '<option value="' + p.id + '"' + (p.id === PERFIS.ativo ? ' selected' : '') + '>' + esc(nomePerfil(p, i)) + '</option>';
      }).join('');
      // Não atropela quem está digitando, a não ser que o personagem tenha mudado
      if (document.activeElement !== inpNome || inpNome.getAttribute('data-perfil') !== PERFIS.ativo) {
        inpNome.value = ESTADO.nomePersonagem;
        inpNome.setAttribute('data-perfil', PERFIS.ativo);
      }
      selNivel.value = ESTADO.nivelCurandeiro;
      selArq.value = ESTADO.arquetipoCurandeiro;
      // A cor e o fundo do Doutorado seguem o arquétipo (styles.css e particulas.js leem este atributo)
      if (document.documentElement.getAttribute('data-arquetipo') !== (ESTADO.arquetipoCurandeiro || '')) {
        document.documentElement.setAttribute('data-arquetipo', ESTADO.arquetipoCurandeiro || '');
        window.dispatchEvent(new CustomEvent('oficina-change', { detail: { oficina: document.documentElement.getAttribute('data-oficina') } }));
      }
      selArq.disabled = ESTADO.nivelCurandeiro < DOUTORADO_NIVEIS[0];
      document.getElementById('f-excluir').disabled = PERFIS.perfis.length < 2;
      elBp.textContent = 'BP +' + bpCurandeiro(ESTADO.nivelCurandeiro);
      document.getElementById('f-dica').textContent = selArq.disabled ? 'O Doutorado chega no 3º nível.' : '';
      var nome = ESTADO.nomePersonagem || nomePerfil(perfilAtivo(), PERFIS.perfis.indexOf(perfilAtivo()));
      var arq = arquetipoById(ESTADO.arquetipoCurandeiro);
      document.getElementById('f-dot').textContent = nome.charAt(0).toUpperCase();
      document.getElementById('pers-btn-nome').textContent = nome;
      document.getElementById('pers-btn-meta').textContent = 'Nv ' + ESTADO.nivelCurandeiro + (arq ? ' · ' + arq.nome : '');
      elCarteira.textContent = fmtMoeda(totalPcCarteira(ESTADO.carteira) / 100);
    }

    selPerfil.addEventListener('change', function () { trocarPerfil(selPerfil.value); });
    inpNome.addEventListener('change', function () {
      ESTADO.nomePersonagem = inpNome.value.trim().slice(0, 40);
      salvarEstado();
    });
    document.getElementById('f-novo').addEventListener('click', function () {
      if (PERFIS.perfis.length >= MAX_PERFIS) return;
      var p = { id: novoIdPerfil(), estado: estadoPadrao() };
      PERFIS.perfis.push(p);
      trocarPerfil(p.id);
      inpNome.focus();
    });
    document.getElementById('f-excluir').addEventListener('click', function () {
      if (PERFIS.perfis.length < 2) return;
      var i = PERFIS.perfis.indexOf(perfilAtivo());
      if (!window.confirm('Excluir ' + nomePerfil(perfilAtivo(), i) + ' de vez? Carteira, estoque e listas dele somem deste navegador.')) return;
      PERFIS.perfis.splice(i, 1);
      trocarPerfil(PERFIS.perfis[0].id);
    });
    // Ficha (o que se usa jogando) e Personagens e Mesas (o que se configura), janelas como nas irmãs:
    // o botão abre; o X, o Esc e o clique fora fecham e devolvem o foco ao botão
    [['ficha-btn', 'dados', 'ficha-close'], ['pers-btn', 'perfis-dialog', 'perfis-close']].forEach(function (t) {
      var dlg = document.getElementById(t[1]);
      var focoAntes = null;
      document.getElementById(t[0]).addEventListener('click', function () {
        if (dlg.open) return;
        focoAntes = document.activeElement;
        dlg.showModal();
      });
      document.getElementById(t[2]).addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
      dlg.addEventListener('close', function () { if (focoAntes && focoAntes.focus) focoAntes.focus(); });
    });
    selNivel.addEventListener('change', function () {
      ESTADO.nivelCurandeiro = nivelCurandeiro(selNivel.value);
      salvarEstado();
    });
    selArq.addEventListener('change', function () {
      ESTADO.arquetipoCurandeiro = arquetipoById(selArq.value) ? selArq.value : '';
      salvarEstado();
    });

    aoMudarEstado(sync);
    sync();
  })();

  // Chave de Progressão, Regras da Casa (Personagens e Mesas) e Tabela 1–20 (Ficha)
  (function () {
    var sw = document.getElementById('prog-switch');
    var elEco = document.getElementById('rc-economia');
    var elHoras = document.getElementById('rc-horas');
    var elArt = document.getElementById('rc-artesao-desc');
    var elTab = document.getElementById('t-niveis');
    sw.addEventListener('click', function () { ESTADO.modoProgressao = !ESTADO.modoProgressao; salvarEstado(); });
    function mudarRc(campo, valor) {
      var rc = Object.assign({}, ESTADO.regrasCasa);
      rc[campo] = valor;
      ESTADO.regrasCasa = sanitizarRegrasCasa(rc);
      salvarEstado();
    }
    elEco.addEventListener('change', function () { mudarRc('economiaMult', num(elEco.value, 1)); });
    elArt.addEventListener('change', function () { mudarRc('artesaoDesconto', num(elArt.value, 20)); elArt.value = ESTADO.regrasCasa.artesaoDesconto; });
    elHoras.addEventListener('change', function () { mudarRc('horasDia', num(elHoras.value, 12)); });
    document.getElementById('rc-padrao').addEventListener('click', function () { ESTADO.regrasCasa = sanitizarRegrasCasa(null); salvarEstado(); });
    function lista(xs) { return xs.length ? xs.map(esc).join(', ') : '—'; }
    function render() {
      sw.setAttribute('aria-checked', ESTADO.modoProgressao ? 'true' : 'false');
      if (document.activeElement !== elEco) elEco.value = ESTADO.regrasCasa.economiaMult;
      elHoras.value = String(ESTADO.regrasCasa.horasDia);
      if (document.activeElement !== elArt) elArt.value = ESTADO.regrasCasa.artesaoDesconto;
      elTab.innerHTML = '<thead><tr><th>Nível</th><th>BP</th><th>Características</th><th>Receitas</th><th>Habilidades</th></tr></thead><tbody>' +
        tabelaNiveis(ESTADO.arquetipoCurandeiro).map(function (l) {
          return '<tr' + (l.nivel === ESTADO.nivelCurandeiro ? ' class="t-atual"' : '') + '><td>' + l.nivel + 'º</td><td>+' + l.bp + '</td><td>' + lista(l.caracteristicas) + '</td><td>' + lista(l.receitas) + '</td><td>' + lista(l.habilidades) + '</td></tr>';
        }).join('') + '</tbody>';
    }
    aoMudarEstado(render);
    render();
  })();
