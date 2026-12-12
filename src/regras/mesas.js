  // Mesas: cada mesa guarda o Homebrew (receitas e tratamentos próprios) e as edições do Modo Editor.
  // aplicarMesa reconstrói as listas do livro no lugar, então receitaById e habilidadeById já enxergam tudo.
  var MESAS_KEY = 'curandeiro-mesas';
  var MESA_PACOTE_TIPO = 'curandeiro-pacote-mesa';
  var MAX_MESAS = 10;
  var MAX_HOMEBREW = 60;

  var _LIVRO = {
    receitas: CURANDEIRO_RECEITAS.slice(),
    habilidades: CURANDEIRO_HABILIDADES.slice(),
    campos: CURANDEIRO_RECEITAS.concat(HERBAL_DB).map(function (r) { return { r: r, preco: r.preco, efeito: r.efeito }; }),
    camposHab: CURANDEIRO_HABILIDADES.map(function (h) { return { h: h, kit: h.kit, ramos: h.ramos, efeito: h.efeito }; })
  };

  var _seqMesa = 0;
  function novoIdMesa(prefixo) {
    _seqMesa++;
    return (prefixo || 'm') + Date.now().toString(36) + _seqMesa.toString(36);
  }

  function mesaVazia(nome) {
    return { id: novoIdMesa('m'), nome: String(nome || 'Mesa principal').slice(0, 40), homebrew: { receitas: [], habilidades: [] }, editor: { receitas: {}, habilidades: {} } };
  }

  // Vem de pacote de outra pessoa e várias telas põem direto no HTML: sem < e > não vira tag
  function _txt(v, n) { return typeof v === 'string' ? v.slice(0, n).replace(/[<>]/g, '').trim() : ''; }
  function _int(v, min, max, padrao) { return Math.max(min, Math.min(max, Math.floor(num(v, padrao)))); }
  function _idHb(id) { return typeof id === 'string' && /^hb[a-z0-9]{1,30}$/.test(id); }
  function _ehDoLivro(id) {
    return _LIVRO.campos.some(function (c) { return c.r.id === id; });
  }

  // "3 azul, 1 branco" vira [{ id: 'azul', qtd: 3 }, { id: 'branco', qtd: 1 }]; cor que não existe derruba tudo
  function lerRamosTexto(t) {
    var partes = String(t || '').split(/[,+;]/).map(function (p) { return p.trim(); }).filter(Boolean);
    var lista = [];
    for (var i = 0; i < partes.length; i++) {
      var m = /^(\d{1,2})?\s*(.+)$/.exec(partes[i]);
      var cor = normalizeSearch(m[2]).replace(/^azuis$/, 'azul').replace(/s$/, '');
      if (!RAMOS_MAP[cor]) return null;
      lista.push({ id: cor, qtd: Math.max(1, Math.min(99, Number(m[1] || 1))) });
    }
    return lista.length && lista.length <= 8 ? lista : null;
  }

  function sanitizarHbReceita(r) {
    if (!r || !_idHb(r.id) || !_txt(r.nome, 60)) return null;
    var ramos = (Array.isArray(r.ramos) ? r.ramos : []).filter(function (x) { return x && RAMOS_MAP[x.id]; })
      .slice(0, 8).map(function (x) { return { id: x.id, qtd: _int(x.qtd, 1, 99, 1) }; });
    if (!ramos.length) return null;
    return { id: r.id, nome: _txt(r.nome, 60), nivel: _int(r.nivel, 1, 20, 1), kit: 'herbalismo', preco: Math.max(0, Math.min(1e6, num(r.preco, 0))),
      ramos: ramos, efeito: _txt(r.efeito, 600), homebrew: true };
  }

  function sanitizarHbHabilidade(h) {
    if (!h || !_idHb(h.id) || !_txt(h.nome, 60)) return null;
    return { id: h.id, nome: _txt(h.nome, 60), nivel: _int(h.nivel, 1, 20, 1), kit: _int(h.kit, 0, 10, 0), ramos: _int(h.ramos, 0, 8, 0),
      tempo: _txt(h.tempo, 40) || 'Ação', efeito: _txt(h.efeito, 600), homebrew: true };
  }

  function sanitizarEditor(ed) {
    var out = { receitas: {}, habilidades: {} };
    var rs = ed && ed.receitas && typeof ed.receitas === 'object' ? ed.receitas : {};
    Object.keys(rs).forEach(function (id) {
      var o = rs[id];
      if (!_ehDoLivro(id) || !o || typeof o !== 'object') return;
      var x = {};
      if (o.preco != null && o.preco !== '' && isFinite(Number(o.preco))) x.preco = Math.max(0, Math.min(1e6, Number(o.preco)));
      if (_txt(o.efeito, 600)) x.efeito = _txt(o.efeito, 600);
      if (Object.keys(x).length) out.receitas[id] = x;
    });
    var hs = ed && ed.habilidades && typeof ed.habilidades === 'object' ? ed.habilidades : {};
    Object.keys(hs).forEach(function (id) {
      var o = hs[id];
      if (!_LIVRO.camposHab.some(function (c) { return c.h.id === id; }) || !o || typeof o !== 'object') return;
      var x = {};
      if (o.kit != null && o.kit !== '' && isFinite(Number(o.kit))) x.kit = _int(o.kit, 0, 10, 0);
      if (o.ramos != null && o.ramos !== '' && isFinite(Number(o.ramos))) x.ramos = _int(o.ramos, 0, 8, 0);
      if (_txt(o.efeito, 600)) x.efeito = _txt(o.efeito, 600);
      if (Object.keys(x).length) out.habilidades[id] = x;
    });
    return out;
  }

  function sanitizarMesa(m) {
    if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !/^m[a-z0-9]{1,30}$/.test(m.id)) return null;
    var hb = m.homebrew && typeof m.homebrew === 'object' ? m.homebrew : {};
    return {
      id: m.id,
      nome: _txt(m.nome, 40) || 'Mesa',
      homebrew: {
        receitas: (Array.isArray(hb.receitas) ? hb.receitas : []).map(sanitizarHbReceita).filter(Boolean).slice(0, MAX_HOMEBREW),
        habilidades: (Array.isArray(hb.habilidades) ? hb.habilidades : []).map(sanitizarHbHabilidade).filter(Boolean).slice(0, MAX_HOMEBREW)
      },
      editor: sanitizarEditor(m.editor)
    };
  }

  function sanitizarMesas(raw) {
    var lista = (raw && Array.isArray(raw.mesas) ? raw.mesas : []).map(sanitizarMesa).filter(function (m, i, a) {
      return m && a.findIndex(function (x) { return x && x.id === m.id; }) === i;
    }).slice(0, MAX_MESAS);
    if (!lista.length) lista = [mesaVazia()];
    var ativa = raw && lista.some(function (m) { return m.id === raw.ativa; }) ? raw.ativa : lista[0].id;
    return { mesas: lista, ativa: ativa, editor: !!(raw && raw.editor === true) };
  }

  function contarEdicoes(m) { return Object.keys(m.editor.receitas).length + Object.keys(m.editor.habilidades).length; }

  // Volta as listas ao livro e põe por cima as edições e o homebrew desta mesa
  function aplicarMesa(m) {
    _LIVRO.campos.forEach(function (c) { c.r.preco = c.preco; c.r.efeito = c.efeito; });
    _LIVRO.camposHab.forEach(function (c) { c.h.kit = c.kit; c.h.ramos = c.ramos; c.h.efeito = c.efeito; });
    CURANDEIRO_RECEITAS.length = 0;
    Array.prototype.push.apply(CURANDEIRO_RECEITAS, _LIVRO.receitas);
    CURANDEIRO_HABILIDADES.length = 0;
    Array.prototype.push.apply(CURANDEIRO_HABILIDADES, _LIVRO.habilidades);
    if (!m) return;
    _LIVRO.campos.forEach(function (c) {
      var o = m.editor.receitas[c.r.id];
      if (!o) return;
      if (o.preco != null) c.r.preco = o.preco;
      if (o.efeito) c.r.efeito = o.efeito;
    });
    _LIVRO.camposHab.forEach(function (c) {
      var o = m.editor.habilidades[c.h.id];
      if (!o) return;
      if (o.kit != null) c.h.kit = o.kit;
      if (o.ramos != null) c.h.ramos = o.ramos;
      if (o.efeito) c.h.efeito = o.efeito;
    });
    Array.prototype.push.apply(CURANDEIRO_RECEITAS, m.homebrew.receitas);
    Array.prototype.push.apply(CURANDEIRO_HABILIDADES, m.homebrew.habilidades);
  }

  function valorDoLivro(id) {
    var c = _LIVRO.campos.filter(function (x) { return x.r.id === id; })[0] || _LIVRO.camposHab.filter(function (x) { return x.h.id === id; })[0];
    return c ? { preco: c.preco, efeito: c.efeito, kit: c.kit, ramos: c.ramos } : null;
  }

  function montarPacoteMesa(m, agora) {
    var corpo = { nome: m.nome, homebrew: m.homebrew, editor: m.editor };
    return { app: APP_ID, tipo: MESA_PACOTE_TIPO, v: 1, exportadoEm: agora || new Date().toISOString(), checksum: calcBancadaChecksum(corpo),
      nome: m.nome, homebrew: m.homebrew, editor: m.editor };
  }

  function validarPacoteMesa(d) {
    if (!d || typeof d !== 'object' || d.app !== APP_ID || d.tipo !== MESA_PACOTE_TIPO) return { ok: false, erro: 'Este arquivo não é um Pacote da Mesa da Enfermaria.' };
    if (d.checksum !== calcBancadaChecksum({ nome: d.nome, homebrew: d.homebrew, editor: d.editor })) return { ok: false, erro: 'O pacote foi alterado ou está corrompido (checksum não bate).' };
    var m = sanitizarMesa({ id: novoIdMesa('m'), nome: d.nome, homebrew: d.homebrew, editor: d.editor });
    return m ? { ok: true, mesa: m } : { ok: false, erro: 'Pacote vazio.' };
  }
