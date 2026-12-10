  // Troca de aba (Botica, Enfermaria, Doutorado); o teclado e a pílula ficam com ui/controles.js
  (function () {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('#abas [role="tab"]'));
    var ABA_KEY = 'curandeiro-aba';

    function abrir(id) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-aba') === id;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        document.getElementById('painel-' + t.getAttribute('data-aba')).hidden = !on;
      });
      safeStorageSet(ABA_KEY, id);
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { abrir(t.getAttribute('data-aba')); });
    });

    var salva = null;
    try { salva = localStorage.getItem(ABA_KEY); } catch (e) {}
    abrir(tabs.some(function (t) { return t.getAttribute('data-aba') === salva; }) ? salva : 'botica');
  })();
