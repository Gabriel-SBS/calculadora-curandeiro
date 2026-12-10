  // Estado do personagem salvo no navegador, e a faixa de nível e Doutorado acima das abas
  var ESTADO = (function () {
    try { return carregarEstado(JSON.parse(localStorage.getItem(ESTADO_KEY) || 'null')); } catch (e) { return estadoPadrao(); }
  })();
  var ouvintesEstado = [];

  function salvarEstado() {
    safeStorageSet(ESTADO_KEY, JSON.stringify(ESTADO));
    ouvintesEstado.forEach(function (fn) { fn(); });
  }

  function aoMudarEstado(fn) { ouvintesEstado.push(fn); }

  // Para tudo o que a pessoa digita (nomes de paciente, alunos) antes de ir para o HTML
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  }

  (function () {
    var selNivel = document.getElementById('f-nivel');
    var selArq = document.getElementById('f-arquetipo');
    var elBp = document.getElementById('f-bp');

    CURANDEIRO_PROGRESSAO.forEach(function (p) { selNivel.add(new Option(p.nivel + 'º nível', p.nivel)); });
    selArq.add(new Option('Ainda sem doutorado', ''));
    CURANDEIRO_ARQUETIPOS.forEach(function (a) { selArq.add(new Option(a.nome, a.id)); });

    function sync() {
      selNivel.value = ESTADO.nivelCurandeiro;
      selArq.value = ESTADO.arquetipoCurandeiro;
      selArq.disabled = ESTADO.nivelCurandeiro < DOUTORADO_NIVEIS[0];
      elBp.textContent = 'Proficiência +' + bpCurandeiro(ESTADO.nivelCurandeiro) +
        (selArq.disabled ? ' · o Doutorado chega no 3º nível' : '');
    }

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
