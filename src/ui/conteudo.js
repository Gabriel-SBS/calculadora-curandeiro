  // Mesas, Homebrew, Modo Editor e Enciclopédia, no mesmo esquema da Cozinha.
  (function () {
    var elAviso = document.getElementById('p-aviso');
    function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

    // Mesas
    var selMesa = document.getElementById('ms-mesa');
    var inNome = document.getElementById('ms-nome');
    var swEditor = document.getElementById('ms-editor');
    function renderMesas() {
      var m = mesaAtiva();
      selMesa.innerHTML = MESAS.mesas.map(function (x) { return '<option value="' + x.id + '"' + (x.id === m.id ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; }).join('');
      if (selMesa._sync) selMesa._sync();
      if (document.activeElement !== inNome) inNome.value = m.nome;
      var hb = m.homebrew.receitas.length + m.homebrew.habilidades.length;
      document.getElementById('ms-info').textContent = plural(hb, 'homebrew', 'homebrews') + ' · ' + plural(contarEdicoes(m), 'edição', 'edições');
      document.getElementById('ms-excluir').disabled = MESAS.mesas.length < 2;
      swEditor.setAttribute('aria-checked', MESAS.editor ? 'true' : 'false');
      document.getElementById('b-editar').hidden = !MESAS.editor;
      document.getElementById('e-editar').hidden = !MESAS.editor;
    }
    selMesa.addEventListener('change', function () { MESAS.ativa = selMesa.value; mesaMudou(); });
    document.getElementById('ms-renomear').addEventListener('click', function () {
      var n = inNome.value.trim();
      if (!n) { elAviso.textContent = 'Digite o nome da mesa.'; return; }
      mesaAtiva().nome = n.slice(0, 40);
      mesaMudou();
      elAviso.textContent = 'Mesa renomeada.';
    });
    document.getElementById('ms-nova').addEventListener('click', function () {
      if (MESAS.mesas.length >= MAX_MESAS) { elAviso.textContent = 'Limite de ' + MAX_MESAS + ' mesas.'; return; }
      var m = mesaVazia('Mesa ' + (MESAS.mesas.length + 1));
      MESAS.mesas.push(m);
      MESAS.ativa = m.id;
      mesaMudou();
      elAviso.textContent = 'Mesa nova criada, sem homebrew e sem edições.';
    });
    document.getElementById('ms-excluir').addEventListener('click', function () {
      var m = mesaAtiva();
      if (MESAS.mesas.length < 2) return;
      if (!confirm('Excluir a mesa "' + m.nome + '" com o homebrew e as edições dela?')) return;
      MESAS.mesas = MESAS.mesas.filter(function (x) { return x.id !== m.id; });
      MESAS.ativa = MESAS.mesas[0].id;
      mesaMudou();
    });
    document.getElementById('ms-exportar').addEventListener('click', function () {
      var m = mesaAtiva();
      baixarArquivo(new Blob([JSON.stringify(montarPacoteMesa(m), null, 2)], { type: 'application/json' }), 'mesa-' + nomeArquivo(m.nome) + '.json');
      elAviso.textContent = 'Pacote da mesa baixado.';
    });
    var elArq = document.getElementById('ms-arquivo');
    document.getElementById('ms-importar').addEventListener('click', function () { elArq.click(); });
    elArq.addEventListener('change', function () {
      var f = elArq.files[0];
      elArq.value = '';
      if (!f) return;
      f.text().then(function (txt) {
        var d = null;
        try { d = JSON.parse(txt); } catch (e) {}
        var r = validarPacoteMesa(d);
        if (!r.ok) { elAviso.textContent = r.erro; return; }
        if (MESAS.mesas.length >= MAX_MESAS) { elAviso.textContent = 'Limite de ' + MAX_MESAS + ' mesas. Exclua uma antes.'; return; }
        MESAS.mesas.push(r.mesa);
        MESAS.ativa = r.mesa.id;
        mesaMudou();
        elAviso.textContent = 'Mesa "' + r.mesa.nome + '" importada e ativa.';
      });
    });
    swEditor.addEventListener('click', function () { MESAS.editor = !MESAS.editor; mesaMudou(); });

    // Homebrew
    var tipo = 'receita';
    var elHbLista = document.getElementById('hb-lista');
    function campo(id) { return document.getElementById(id); }
    document.getElementById('hb-tipo').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-hb-tipo]');
      if (!b) return;
      tipo = b.getAttribute('data-hb-tipo');
      Array.prototype.forEach.call(this.querySelectorAll('[data-hb-tipo]'), function (x) {
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-hb-campo]'), function (el) { el.hidden = el.getAttribute('data-hb-campo') !== tipo; });
    });
    document.getElementById('hb-add').addEventListener('click', function () {
      var m = mesaAtiva();
      var base = { id: novoIdMesa('hb'), nome: campo('hb-nome').value, nivel: campo('hb-nivel').value, efeito: campo('hb-efeito').value };
      var item;
      if (tipo === 'receita') {
        var ramos = lerRamosTexto(campo('hb-ramos').value);
        if (!ramos) { elAviso.textContent = 'Escreva os ramos como "3 azul, 1 branco", com as 8 cores do Herbalismo.'; return; }
        item = sanitizarHbReceita(Object.assign(base, { preco: campo('hb-preco').value, ramos: ramos }));
      } else {
        item = sanitizarHbHabilidade(Object.assign(base, { kit: campo('hb-kit').value, ramos: campo('hb-ramos-n').value, tempo: campo('hb-tempo').value }));
      }
      if (!item) { elAviso.textContent = 'Dê um nome ao homebrew.'; return; }
      var alvo = tipo === 'receita' ? m.homebrew.receitas : m.homebrew.habilidades;
      if (alvo.length >= MAX_HOMEBREW) { elAviso.textContent = 'Limite de ' + MAX_HOMEBREW + ' por tipo.'; return; }
      alvo.push(item);
      ['hb-nome', 'hb-efeito', 'hb-ramos', 'hb-preco', 'hb-tempo'].forEach(function (id) { campo(id).value = ''; });
      mesaMudou();
      elAviso.textContent = item.nome + ' entrou na mesa ' + m.nome + '.';
    });
    function renderHomebrew() {
      var m = mesaAtiva();
      var itens = m.homebrew.receitas.map(function (r) {
        return { id: r.id, txt: '<strong>' + esc(r.nome) + '</strong> <span class="d-data">Receita · ' + r.nivel + 'º · ' + r.ramos.map(function (x) { return x.qtd + ' ' + RAMOS_MAP[x.id].nome; }).join(', ') + '</span>' };
      }).concat(m.homebrew.habilidades.map(function (h) {
        return { id: h.id, txt: '<strong>' + esc(h.nome) + '</strong> <span class="d-data">Tratamento · ' + h.nivel + 'º · ' + esc(h.tempo) + '</span>' };
      }));
      document.getElementById('hb-count').textContent = plural(itens.length, 'item', 'itens');
      elHbLista.innerHTML = itens.map(function (it) {
        return '<li class="cad-ck-item"><span>' + it.txt + '</span><button type="button" class="btn-remove" data-hb-rm="' + it.id + '" aria-label="Apagar este homebrew" title="Apagar">' + ICON_X + '</button></li>';
      }).join('');
    }
    elHbLista.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-hb-rm]');
      if (!b) return;
      var id = b.getAttribute('data-hb-rm');
      var m = mesaAtiva();
      m.homebrew.receitas = m.homebrew.receitas.filter(function (r) { return r.id !== id; });
      m.homebrew.habilidades = m.homebrew.habilidades.filter(function (h) { return h.id !== id; });
      mesaMudou();
    });

    // Modo Editor
    var dlgEd = document.getElementById('editor-dialog');
    var ed = null; // { tipo, id, obj }
    function abrirEditor(tp, obj) {
      if (!obj) return;
      ed = { tipo: tp, id: obj.id, obj: obj };
      document.getElementById('editor-title').textContent = 'Editar ' + obj.nome;
      document.getElementById('editor-sub').textContent = obj.homebrew ? 'Homebrew da mesa ' + mesaAtiva().nome : 'Vale só para a mesa ' + mesaAtiva().nome;
      Array.prototype.forEach.call(dlgEd.querySelectorAll('[data-ed]'), function (el) { el.hidden = el.getAttribute('data-ed') !== tp; });
      campo('ed-preco').value = obj.preco || 0;
      campo('ed-kit').value = obj.kit || 0;
      campo('ed-ramos').value = obj.ramos && typeof obj.ramos === 'number' ? obj.ramos : 0;
      campo('ed-efeito').value = obj.efeito || '';
      var livro = !obj.homebrew && valorDoLivro(obj.id);
      document.getElementById('ed-livro').hidden = !livro;
      document.getElementById('ed-livro-txt').textContent = livro ? 'No livro: ' + (tp === 'receita' ? 'venda ' + fmtMoeda(livro.preco || 0) : livro.kit + ' do kit, ' + livro.ramos + ' ramo(s)') + '.' : '';
      dlgEd.showModal();
    }
    document.getElementById('b-editar').addEventListener('click', function () {
      var s = BOTICA_SEL();
      if (s) abrirEditor('receita', receitaById(s.id));
    });
    document.getElementById('e-editar').addEventListener('click', function () {
      var id = ENFERMARIA_SEL();
      if (id) abrirEditor('tratamento', habilidadeById(id));
    });
    document.getElementById('ed-salvar').addEventListener('click', function () {
      var m = mesaAtiva();
      var novo = ed.tipo === 'receita'
        ? { preco: campo('ed-preco').value, efeito: campo('ed-efeito').value }
        : { kit: campo('ed-kit').value, ramos: campo('ed-ramos').value, efeito: campo('ed-efeito').value };
      if (ed.obj.homebrew) {
        var lista = ed.tipo === 'receita' ? m.homebrew.receitas : m.homebrew.habilidades;
        var i = lista.findIndex(function (x) { return x.id === ed.id; });
        var limpo = (ed.tipo === 'receita' ? sanitizarHbReceita : sanitizarHbHabilidade)(Object.assign({}, lista[i], novo));
        if (limpo) lista[i] = limpo;
      } else {
        var chave = ed.tipo === 'receita' ? 'receitas' : 'habilidades';
        var tudo = JSON.parse(JSON.stringify(m.editor));
        tudo[chave][ed.id] = novo;
        m.editor = sanitizarEditor(tudo);
      }
      dlgEd.close();
      mesaMudou();
    });
    document.getElementById('ed-livro').addEventListener('click', function () {
      var m = mesaAtiva();
      delete m.editor[ed.tipo === 'receita' ? 'receitas' : 'habilidades'][ed.id];
      dlgEd.close();
      mesaMudou();
    });
    document.getElementById('editor-close').addEventListener('click', function () { dlgEd.close(); });

    // Enciclopédia
    var dlgEnc = document.getElementById('enciclopedia-dialog');
    var inBusca = document.getElementById('enc-busca');
    var elEncLista = document.getElementById('enc-lista');
    var filtro = 'todas';
    function entradas() {
      var lista = [];
      CURANDEIRO_RECEITAS.forEach(function (r) {
        lista.push({ cat: 'receita', id: r.id, nome: r.nome, efeito: r.efeito, meta: (r.homebrew ? 'Homebrew' : 'Receita do Curandeiro') + ' · ' + r.nivel + 'º' + (r.pagina ? ' · p. ' + r.pagina : '') + (r.preco ? ' · vende por ' + fmtMoeda(r.preco) : '') });
      });
      HERBAL_DB.forEach(function (r) {
        lista.push({ cat: 'receita', id: r.id, nome: r.nome, efeito: r.efeito, meta: 'Receita geral · ' + (r.categoria || 'Herbalismo') + (r.preco ? ' · vende por ' + fmtMoeda(r.preco) : '') });
      });
      CURANDEIRO_HABILIDADES.forEach(function (h) {
        lista.push({ cat: 'tratamento', id: h.id, nome: h.nome, efeito: h.efeito, meta: (h.homebrew ? 'Homebrew' : 'Tratamento') + ' · ' + h.nivel + 'º · ' + h.tempo + (h.pagina ? ' · p. ' + h.pagina : '') });
      });
      CURANDEIRO_ARQUETIPOS.forEach(function (a) {
        a.caracteristicas.forEach(function (c) {
          lista.push({ cat: 'doutorado', nome: c.nome, efeito: c.efeito, meta: a.nome + ' · ' + c.nivel + 'º · p. ' + c.pagina });
        });
      });
      RAMOS_DB.forEach(function (r) {
        lista.push({ cat: 'ramo', nome: 'Ramo ' + r.nome, efeito: r.desc, meta: 'Herbalismo · ' + fmtMoeda(r.preco) + ' · p. 148' });
      });
      return lista;
    }
    function renderEnc() {
      var q = normalizeSearch(inBusca.value);
      var achados = entradas().filter(function (e) {
        return (filtro === 'todas' || e.cat === filtro) && (!q || normalizeSearch(e.nome + ' ' + e.efeito + ' ' + e.meta).indexOf(q) >= 0);
      });
      document.getElementById('enc-count').textContent = plural(achados.length, 'resultado', 'resultados');
      elEncLista.innerHTML = achados.slice(0, 200).map(function (e) {
        return '<li class="enc-item"><h3>' + esc(e.nome) + ' <span class="enc-meta">' + esc(e.meta) + '</span></h3>' +
          (e.efeito ? '<p>' + esc(e.efeito) + '</p>' : '') +
          (e.id ? '<button type="button" class="btn-reset" data-enc-abrir="' + e.cat + '|' + e.id + '">abrir na ' + (e.cat === 'receita' ? 'Botica' : 'Enfermaria') + '</button>' : '') + '</li>';
      }).join('') || '<li class="mao-obra-note">Nada encontrado.</li>';
    }
    inBusca.addEventListener('input', renderEnc);
    document.getElementById('enc-filtro').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-enc]');
      if (!b) return;
      filtro = b.getAttribute('data-enc');
      Array.prototype.forEach.call(this.querySelectorAll('[data-enc]'), function (x) {
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      renderEnc();
    });
    elEncLista.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-enc-abrir]');
      if (!b) return;
      var p = b.getAttribute('data-enc-abrir').split('|');
      dlgEnc.close();
      if (p[0] === 'receita') { abrirAba('botica'); BOTICA_ESCOLHER(p[1]); }
      else { abrirAba('enfermaria'); ENFERMARIA_ESCOLHER(p[1]); }
    });
    document.getElementById('enciclopedia-btn').addEventListener('click', function () {
      renderEnc();
      dlgEnc.showModal();
      inBusca.focus();
    });
    document.getElementById('enciclopedia-close').addEventListener('click', function () { dlgEnc.close(); });
    [dlgEd, dlgEnc].forEach(function (d) { d.addEventListener('click', function (ev) { if (ev.target === d) d.close(); }); });

    function render() { renderMesas(); renderHomebrew(); }
    aoMudarEstado(render);
    render();
  })();
