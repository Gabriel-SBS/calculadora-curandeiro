  var APP_ID = 'curandeiro';
  var APP_LINK_V = 1;

  var DEFAULTS = {
    aba: 'botica',
    nomePersonagem: '',
    nivelCurandeiro: 1,
    arquetipoCurandeiro: '',
    modoProgressao: true,
    // Regra da Casa, desligada por padrão; ligada, segue o livro (1 PO, troca qualquer cor)
    ramoMarrom: { ativo: false, preco: 1, troca: ['amarelo', 'verde', 'laranja', 'roxo', 'vermelho', 'azul', 'branco', 'preto'] }
  };

  function estadoPadrao() {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
