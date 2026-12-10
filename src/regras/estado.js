  var APP_ID = 'curandeiro';
  var APP_LINK_V = 1;

  var DEFAULTS = {
    aba: 'botica',
    nomePersonagem: '',
    nivelCurandeiro: 1,
    arquetipoCurandeiro: '',
    modoProgressao: true
  };

  function estadoPadrao() {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
