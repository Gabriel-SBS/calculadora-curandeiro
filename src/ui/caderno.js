  // Na Ficha: Efeitos no Grupo, Caderno, Diário e a folha de impressão da aba aberta.
  function registrarDiario(titulo, notas) {
    ESTADO.diario = [{ ts: Date.now(), titulo: String(titulo).slice(0, 120), notas: String(notas || '').slice(0, 2000) }].concat(ESTADO.diario).slice(0, 200);
  }

  (function () {
    var elAviso = document.getElementById('x-aviso');
    function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

    // Efeitos no Grupo
    var elGNome = document.getElementById('g-nome');
    var elGLista = document.getElementById('g-lista');
    var editandoEfeito = false; // o change do efeito chega no blur: redesenhar a lista nessa hora derruba o campo
    function renderGrupo() {
      document.getElementById('g-count').textContent = plural(ESTADO.grupo.length, 'aliado', 'aliados');
      if (editandoEfeito) return;
      elGLista.innerHTML = ESTADO.grupo.map(function (g) {
        return '<li class="cad-ck-item"><strong>' + esc(g.nome) + '</strong>' +
          '<input type="text" maxlength="120" data-g-efeito="' + g.id + '" value="' + esc(g.efeito) + '" placeholder="Efeito ativo (ex.: Pré-Medicação +12)" aria-label="Efeito ativo em ' + esc(g.nome) + '">' +
          '<button type="button" class="btn-remove" data-g-rm="' + g.id + '" aria-label="Tirar ' + esc(g.nome) + ' do grupo" title="Tirar do grupo">' + ICON_X + '</button></li>';
      }).join('');
    }
    function addAliado() {
      var nome = elGNome.value.trim();
      if (!nome) { elAviso.textContent = 'Digite o nome do aliado.'; return; }
      if (ESTADO.grupo.length >= 20) { elAviso.textContent = 'Limite de 20 aliados.'; return; }
      ESTADO.grupo.push({ id: novoIdPerfil(), nome: nome.slice(0, 40), efeito: '' });
      elGNome.value = '';
      salvarEstado();
    }
    document.getElementById('g-add').addEventListener('click', addAliado);
    elGNome.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addAliado(); } });
    elGLista.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-g-rm]');
      if (!b) return;
      ESTADO.grupo = ESTADO.grupo.filter(function (g) { return g.id !== b.getAttribute('data-g-rm'); });
      salvarEstado();
    });
    elGLista.addEventListener('change', function (ev) {
      var id = ev.target.getAttribute('data-g-efeito');
      var g = id && ESTADO.grupo.filter(function (x) { return x.id === id; })[0];
      if (!g) return;
      g.efeito = ev.target.value.slice(0, 120);
      editandoEfeito = true;
      salvarEstado();
      editandoEfeito = false;
    });

    // Caderno: notas com a mesma formatação da Oficina e da Cozinha, e um checklist
    var elNotas = document.getElementById('c-notas');
    var elCkIn = document.getElementById('c-ck-input');
    var elCkLista = document.getElementById('c-ck-lista');
    ligarEditorNotas({ textarea: elNotas, toolbar: document.getElementById('c-toolbar'), preview: document.getElementById('c-preview'), toggleBtn: document.getElementById('c-preview-btn') });
    elNotas.addEventListener('input', function () { ESTADO.caderno.notas = elNotas.value.slice(0, 20000); salvarEstado(); });
    function renderCaderno() {
      if (document.activeElement !== elNotas) elNotas.value = ESTADO.caderno.notas;
      var ck = ESTADO.caderno.checklist;
      document.getElementById('c-count').textContent = plural(ck.length, 'item', 'itens');
      elCkLista.innerHTML = ck.map(function (c, i) {
        return '<li class="cad-ck-item' + (c.ok ? ' is-done' : '') + '"><label><input type="checkbox" data-ck="' + i + '"' + (c.ok ? ' checked' : '') + '> ' + esc(c.t) + '</label>' +
          '<button type="button" class="btn-remove" data-ck-rm="' + i + '" aria-label="Apagar ' + esc(c.t) + '" title="Apagar">' + ICON_X + '</button></li>';
      }).join('');
    }
    function addCk() {
      var t = elCkIn.value.trim();
      if (!t) return;
      if (ESTADO.caderno.checklist.length >= 100) { elAviso.textContent = 'Limite de 100 itens no checklist.'; return; }
      ESTADO.caderno.checklist.push({ t: t.slice(0, 120), ok: false });
      elCkIn.value = '';
      salvarEstado();
    }
    document.getElementById('c-ck-add').addEventListener('click', addCk);
    elCkIn.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addCk(); } });
    elCkLista.addEventListener('change', function (ev) {
      var i = ev.target.getAttribute('data-ck');
      if (i == null || !ESTADO.caderno.checklist[i]) return;
      ESTADO.caderno.checklist[i].ok = ev.target.checked;
      salvarEstado();
    });
    elCkLista.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ck-rm]');
      if (!b) return;
      ESTADO.caderno.checklist.splice(Number(b.getAttribute('data-ck-rm')), 1);
      salvarEstado();
    });

    // Diário
    var elDTit = document.getElementById('di-titulo');
    var elDNotas = document.getElementById('di-notas');
    var elDLista = document.getElementById('di-lista');
    function dataCurta(ts) { return ts ? new Date(ts).toLocaleDateString('pt-BR') : ''; }
    function renderDiario() {
      document.getElementById('di-count').textContent = plural(ESTADO.diario.length, 'registro', 'registros');
      elDLista.innerHTML = ESTADO.diario.map(function (d, i) {
        return '<li class="cad-ck-item"><span><strong>' + esc(d.titulo) + '</strong> <span class="d-data">' + dataCurta(d.ts) + '</span>' +
          (d.notas ? '<br>' + esc(d.notas) : '') + '</span>' +
          '<button type="button" class="btn-remove" data-d-rm="' + i + '" aria-label="Apagar o registro ' + esc(d.titulo) + '" title="Apagar">' + ICON_X + '</button></li>';
      }).join('');
    }
    function addDiario() {
      var t = elDTit.value.trim();
      if (!t) { elAviso.textContent = 'Dê um título ao registro.'; return; }
      registrarDiario(t, elDNotas.value.trim());
      elDTit.value = '';
      elDNotas.value = '';
      salvarEstado();
    }
    document.getElementById('di-add').addEventListener('click', addDiario);
    [elDTit, elDNotas].forEach(function (el) { el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addDiario(); } }); });
    elDLista.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-d-rm]');
      if (!b) return;
      ESTADO.diario.splice(Number(b.getAttribute('data-d-rm')), 1);
      salvarEstado();
    });

    // Folha de impressão: só a aba aberta, mais o grupo, o caderno e o diário
    var elFolha = document.getElementById('print-sheet');
    function lista(itens, vazio) { return itens.length ? '<ul>' + itens.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '<p>' + vazio + '</p>'; }
    function montarFolha() {
      var e = ESTADO;
      var aba = document.documentElement.getAttribute('data-oficina') || 'botica';
      var arq = arquetipoById(e.arquetipoCurandeiro);
      var ramos = RAMOS_DB.filter(function (r) { return e.estoque[r.id] > 0; }).map(function (r) { return esc(r.nome) + ': <strong>' + e.estoque[r.id] + '</strong>'; });
      var html = '<h1>' + esc(e.nomePersonagem || 'Curandeiro') + ', ' + e.nivelCurandeiro + 'º nível' + (arq ? ' · ' + esc(arq.nome) : '') + '</h1>' +
        '<p><strong>BP:</strong> +' + bpCurandeiro(e.nivelCurandeiro) + ' · <strong>Carteira:</strong> ' + esc(fmtMoeda(totalPcCarteira(e.carteira) / 100)) +
        ' · <strong>Kit:</strong> ' + e.kitUsos + ' usos</p><div class="print-cols"><div>';
      if (aba === 'botica') {
        var s = BOTICA_SEL();
        html += '<h2>Receita</h2><p>' + (s ? esc(textoResultadoReceita(s.id, s.qtd, s.opts)) : 'Nenhuma receita escolhida.') + '</p>' +
          '<h2>Lista de compras</h2>' + lista(e.lista.map(function (it) { return '[' + (it.feito ? 'x' : ' ') + '] ' + esc(receitaById(it.id).nome) + ' ×' + it.qtd; }), 'Lista vazia.') +
          '<h2>Estoque de ramos</h2>' + lista(ramos, 'Nenhum ramo em estoque.');
      } else if (aba === 'enfermaria') {
        var h = ENFERMARIA_SEL() && habilidadeById(ENFERMARIA_SEL());
        html += '<h2>Tratamento</h2><p>' + (h ? esc(textoResultadoHabilidade(h, e.nivelCurandeiro)) : 'Nenhum tratamento escolhido.') + '</p>' +
          '<h2>Pacientes</h2>' + lista(e.pacientes.map(function (p) { return esc(p.nome); }), 'Nenhum paciente.') +
          '<h2>Usos nesta janela</h2>' + lista(Object.keys(e.usos).map(function (k) {
            var pr = k.split('|');
            var pac = e.pacientes.filter(function (p) { return p.id === pr[1]; })[0];
            return esc(habilidadeById(pr[0]).nome) + (pac ? ' em ' + esc(pac.nome) : '') + ': ' + e.usos[k] + '×';
          }), 'Nada usado desde o último descanso.');
      } else {
        html += '<h2>' + (arq ? esc(arq.nome) : 'Doutorado') + '</h2>' + (arq ? lista(arq.caracteristicas.filter(function (c) { return !e.modoProgressao || c.nivel <= e.nivelCurandeiro; })
          .map(function (c) { return '<strong>' + esc(c.nome) + '</strong> (' + c.nivel + 'º, p. ' + c.pagina + '): ' + esc(c.efeito); }), 'Nenhuma característica até este nível.') : '<p>Ainda sem doutorado.</p>') +
          '<h2>Contadores</h2><p>Anestésico: ' + e.doutorado.anestesicoDoses + ' · Ultra Energético: ' + e.doutorado.ultraDoses + ' · O Suco: ' + e.doutorado.sucoDoses +
          ' · Favores: ' + e.doutorado.favores + ' · Treinos: ' + e.doutorado.treinos.length + '</p>';
      }
      html += '</div><div><h2>Efeitos no Grupo</h2>' + lista(e.grupo.map(function (g) { return '<strong>' + esc(g.nome) + ':</strong> ' + esc(g.efeito || 'sem efeito'); }), 'Nenhum aliado.') +
        '<h2>Caderno</h2><p>' + (e.caderno.notas ? esc(e.caderno.notas).replace(/\n/g, '<br>') : 'Sem anotações.') + '</p>' +
        lista(e.caderno.checklist.map(function (c) { return '[' + (c.ok ? 'x' : ' ') + '] ' + esc(c.t); }), '') +
        '<h2>Diário</h2>' + lista(e.diario.slice(0, 5).map(function (d) { return '<strong>' + esc(d.titulo) + '</strong> ' + dataCurta(d.ts) + (d.notas ? ': ' + esc(d.notas) : ''); }), 'Nenhum registro.') +
        '</div></div>';
      elFolha.innerHTML = html;
    }
    document.getElementById('print-btn').addEventListener('click', function () {
      montarFolha();
      setTimeout(function () { window.print(); }, 60);
    });
    window.addEventListener('beforeprint', montarFolha);

    function render() { renderGrupo(); renderCaderno(); renderDiario(); }
    aoMudarEstado(render);
    render();
  })();
