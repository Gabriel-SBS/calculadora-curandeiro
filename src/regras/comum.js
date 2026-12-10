  // Regras que valem para mais de uma classe. Talento Artesão: 20% de desconto
  // na compra de itens não mágicos (a Forja aplica uma ou duas vezes, p. 124).
  var ARTESAO_DESCONTO = 20;

  // Regras da Casa opcionais (100% iguais ao Guia de Xyleff Sualky por padrão)
  var REGRAS_CASA_PADRAO = {
    horasDia: 12,
    artesaoDesconto: 20,
    trabalhoBracalCusto: 25,
    economiaMult: 1,
    sintonizacaoLimite: 'padrao'
  };

  var REGRAS_CASA = Object.assign({}, REGRAS_CASA_PADRAO);

  function sanitizarRegrasCasa(obj) {
    var base = Object.assign({}, REGRAS_CASA_PADRAO);
    if (!obj || typeof obj !== 'object') return base;
    var h = Math.floor(num(obj.horasDia, 12));
    if ([4, 6, 8, 12].indexOf(h) !== -1) base.horasDia = h;
    var desc = Math.round(num(obj.artesaoDesconto, 20));
    base.artesaoDesconto = Math.max(0, Math.min(50, desc));
    var tb = Math.round(num(obj.trabalhoBracalCusto, 25));
    base.trabalhoBracalCusto = Math.max(0, Math.min(500, tb));
    // Mesma faixa do Cozinheiro (0,5× a 2×, passo de 0,05) para a ponte não arredondar valores
    var em = num(obj.economiaMult, 1);
    if (em >= 0.5 && em <= 2) base.economiaMult = Math.round(em * 20) / 20;
    var sint = String(obj.sintonizacaoLimite != null ? obj.sintonizacaoLimite : 'padrao');
    if (['padrao', '3', '4', '5', '6'].indexOf(sint) !== -1) base.sintonizacaoLimite = sint;
    return base;
  }

  function regrasCasaAtivas(rc) {
    var r = rc || REGRAS_CASA;
    return r.horasDia !== REGRAS_CASA_PADRAO.horasDia ||
      r.artesaoDesconto !== REGRAS_CASA_PADRAO.artesaoDesconto ||
      r.trabalhoBracalCusto !== REGRAS_CASA_PADRAO.trabalhoBracalCusto ||
      r.economiaMult !== REGRAS_CASA_PADRAO.economiaMult ||
      r.sintonizacaoLimite !== REGRAS_CASA_PADRAO.sintonizacaoLimite;
  }

  function getHorasDiaTrabalho(rc) {
    var r = rc || REGRAS_CASA;
    return r && [4, 6, 8, 12].indexOf(r.horasDia) !== -1 ? r.horasDia : 12;
  }

  function getArtesaoDesconto(rc) {
    var r = rc || REGRAS_CASA;
    return r && typeof r.artesaoDesconto === 'number' ? Math.max(0, Math.min(50, r.artesaoDesconto)) : ARTESAO_DESCONTO;
  }

  function getTrabalhoBracalCusto(rc) {
    var r = rc || REGRAS_CASA;
    return r && typeof r.trabalhoBracalCusto === 'number' ? Math.max(0, Math.min(500, r.trabalhoBracalCusto)) : 25;
  }

  function getEconomiaMult(rc) {
    var r = rc || REGRAS_CASA;
    return r && typeof r.economiaMult === 'number' && r.economiaMult >= 0.5 && r.economiaMult <= 2 ? r.economiaMult : 1;
  }

  function getLimiteSintonizacao(nivel, modoProgressao, rc) {
    var r = rc || REGRAS_CASA;
    if (r && r.sintonizacaoLimite && r.sintonizacaoLimite !== 'padrao') {
      var fixo = parseInt(r.sintonizacaoLimite, 10);
      if (fixo >= 3 && fixo <= 6) return fixo;
    }
    var nv = Math.max(1, Math.min(20, Math.floor(num(nivel, 1))));
    if (nv >= 18) return 5;
    return (nv >= 10 || modoProgressao === false) ? 4 : 3;
  }
