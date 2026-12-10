  // A mesa ativa entra antes dos personagens: o homebrew precisa existir quando a lista e os favoritos são conferidos.
  var MESAS = (function () {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(MESAS_KEY) || 'null'); } catch (e) {}
    return sanitizarMesas(raw);
  })();

  function mesaAtiva() {
    return MESAS.mesas.filter(function (m) { return m.id === MESAS.ativa; })[0];
  }

  aplicarMesa(mesaAtiva());

  // Depois de mexer na mesa: refaz as listas e confere de novo os personagens, porque um homebrew pode ter saído
  function mesaMudou() {
    safeStorageSet(MESAS_KEY, JSON.stringify(MESAS));
    aplicarMesa(mesaAtiva());
    PERFIS.perfis.forEach(function (p) { p.estado = carregarEstado(JSON.parse(JSON.stringify(p.estado))); });
    ESTADO = perfilAtivo().estado;
    var s = BOTICA_SEL();
    if (s && !receitaById(s.id)) BOTICA_ESCOLHER(null);
    var h = ENFERMARIA_SEL();
    if (h && !habilidadeById(h)) ENFERMARIA_ESCOLHER(null);
    salvarEstado();
  }
