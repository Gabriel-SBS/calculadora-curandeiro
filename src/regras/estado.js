  var APP_ID = 'curandeiro';
  var APP_LINK_V = 1;

  var DEFAULTS = {
    aba: 'botica',
    nomePersonagem: '',
    nivelCurandeiro: 1,
    arquetipoCurandeiro: '',
    modoProgressao: true,
    // Regra da Casa, desligada por padrão; ligada, segue o livro (1 PO, troca qualquer cor)
    ramoMarrom: { ativo: false, preco: 1, troca: ['amarelo', 'verde', 'laranja', 'roxo', 'vermelho', 'azul', 'branco', 'preto'] },
    // Botica
    estoque: { amarelo: 0, verde: 0, laranja: 0, roxo: 0, vermelho: 0, azul: 0, branco: 0, preto: 0 },
    lista: [], // [{ id, qtd }]
    escolhas: {}, // { idDaReceita: cor } para ramo "qualquer" ou "X ou Y"
    bases: {}, // { idDaReceita: idDaBase } para Diluído e Melhoradas
    filtro: 'todas'
  };

  function estadoPadrao() {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }

  var ESTADO_KEY = 'curandeiro-estado';

  // O que vem do localStorage (ou de um backup) é conferido campo a campo
  function carregarEstado(raw) {
    var e = estadoPadrao();
    if (!raw || typeof raw !== 'object') return e;
    e.nomePersonagem = typeof raw.nomePersonagem === 'string' ? raw.nomePersonagem.slice(0, 80) : '';
    e.nivelCurandeiro = nivelCurandeiro(raw.nivelCurandeiro);
    e.arquetipoCurandeiro = arquetipoById(raw.arquetipoCurandeiro) ? raw.arquetipoCurandeiro : '';
    e.ramoMarrom = sanitizarRamoMarrom(raw.ramoMarrom);
    Object.keys(e.estoque).forEach(function (cor) {
      e.estoque[cor] = Math.max(0, Math.min(99999, Math.floor(num(raw.estoque && raw.estoque[cor], 0))));
    });
    e.lista = (Array.isArray(raw.lista) ? raw.lista : []).filter(function (it) {
      return it && receitaById(it.id);
    }).map(function (it) {
      return { id: it.id, qtd: Math.max(1, Math.min(999, Math.floor(num(it.qtd, 1)))) };
    }).slice(0, 200);
    ['escolhas', 'bases'].forEach(function (campo) {
      var src = raw[campo] && typeof raw[campo] === 'object' ? raw[campo] : {};
      Object.keys(src).forEach(function (id) {
        var ok = campo === 'escolhas' ? RAMOS_MAP[src[id]] : receitaById(src[id]);
        if (receitaById(id) && ok) e[campo][id] = src[id];
      });
    });
    e.filtro = ['todas', 'curandeiro', 'gerais'].indexOf(raw.filtro) >= 0 ? raw.filtro : 'todas';
    return e;
  }
