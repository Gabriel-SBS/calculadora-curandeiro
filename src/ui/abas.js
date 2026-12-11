  // Troca de aba (Botica, Enfermaria, Doutorado): cada bloco marcado com data-oficina-panel aparece
  // só na sua aba, e a paleta muda por data-oficina no <html>, igual à Oficina e à Cozinha.
  (function () {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('#abas [role="tab"]'));
    var blocos = document.querySelectorAll('[data-oficina-panel]');
    var ABA_KEY = 'curandeiro-aba';

    function abrir(id) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-aba') === id;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('active', on);
      });
      Array.prototype.forEach.call(blocos, function (el) { el.hidden = el.getAttribute('data-oficina-panel') !== id; });
      document.documentElement.setAttribute('data-oficina', id);
      // Como na Oficina do Forjador: o tema.js ouve isto para pintar a barra do navegador
      window.dispatchEvent(new CustomEvent('oficina-change', { detail: { oficina: id } }));
      safeStorageSet(ABA_KEY, id);
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { abrir(t.getAttribute('data-aba')); });
    });

    var salva = null;
    try { salva = localStorage.getItem(ABA_KEY); } catch (e) {}
    var link = lerLink();
    if (link.r) salva = 'botica';
    if (link.t) salva = 'enfermaria';
    abrir(tabs.some(function (t) { return t.getAttribute('data-aba') === salva; }) ? salva : 'botica');
  })();

  // Selects fixos ganham o menu no tema do site, igual à Oficina e à Cozinha
  vestirSelect(document.getElementById('f-perfil'), { wrap: document.getElementById('f-perfil-wrap'), botao: document.getElementById('pers-btn') });
  ['f-nivel', 'f-arquetipo', 'e-paciente', 'rc-horas', 'x-saque-n', 'ms-mesa'].forEach(function (id) { vestirSelect(document.getElementById(id)); });
  vestirSegmentado(document.getElementById('x-moeda'), { classe: 'msel-moeda' });
