  // Ponte Bancada Multiversal: troca Carteira, os 8 ramos e as Regras de Economia com a Oficina
  // do Forjador e a Cozinha do Cozinheiro. Copiado do Forjador (v9.6.1); só a mensagem de erro mudou.

  var BANCADA_PACOTE_TIPO = 'bancada-pacote-v1';

  function calcBancadaChecksum(corpo) {
    var str = JSON.stringify(corpo || {});
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  function _sanitizarRamosPonte(obj) {
    var out = {};
    RAMOS_DB.forEach(function (r) {
      var v = obj && typeof obj === 'object' ? Math.max(0, Math.floor(num(obj[r.id], 0))) : 0;
      if (v > 0) out[r.id] = v;
    });
    return out;
  }


  function montarPacoteBancada(ctx) {
    var cart = sanitizarCarteira(ctx && ctx.carteira);
    var est = _sanitizarRamosPonte(ctx && ctx.estoqueRamos);
    var rc = sanitizarRegrasCasa(ctx && ctx.regrasCasa);
    var corpo = {
      carteira: { po: cart.po, pp: cart.pp, pc: cart.pc },
      estoqueRamos: est,
      regrasEconomia: {
        artesaoDescPct: rc.artesaoDesconto,
        multEconomia: rc.economiaMult
      }
    };
    return {
      tipo: BANCADA_PACOTE_TIPO,
      v: 1,
      origem: APP_ID,
      exportadoEm: new Date().toISOString(),
      checksum: calcBancadaChecksum(corpo),
      carteira: corpo.carteira,
      estoqueRamos: corpo.estoqueRamos,
      regrasEconomia: corpo.regrasEconomia
    };
  }

  function validarPacoteBancada(data) {
    if (!data || typeof data !== 'object') {
      return { ok: false, erro: 'Arquivo JSON inválido.' };
    }
    var isPonte = data.tipo === BANCADA_PACOTE_TIPO;
    var isCozinheiro = data.app === 'cozinheiro' || data.origem === 'cozinheiro';
    if (!isPonte && !isCozinheiro) {
      return { ok: false, erro: 'Use um pacote bancada-pacote-v1 da Oficina, da Cozinha ou da Enfermaria.' };
    }

    var rawCart = data.carteira || (data.dados && data.dados.carteira) || null;
    var rawRamos = data.estoqueRamos || (data.dados && data.dados.estoqueRamos) || data.ramos || null;
    var rawEco = data.regrasEconomia || data.regrasCasa || (data.dados && data.dados.regrasCasa) || null;

    if (!rawCart && !rawRamos && !rawEco) {
      return { ok: false, erro: 'O arquivo não traz Carteira, Estoque de Ramos nem Regras de Economia.' };
    }

    var cart = rawCart ? sanitizarCarteira(rawCart) : null;
    var est = rawRamos ? _sanitizarRamosPonte(rawRamos) : null;
    var eco = null;
    if (rawEco && typeof rawEco === 'object') {
      var descRaw = rawEco.artesaoDescPct != null ? rawEco.artesaoDescPct : rawEco.artesaoDesconto;
      var multRaw = rawEco.multEconomia != null ? rawEco.multEconomia : rawEco.economiaMult;
      eco = {
        artesaoDescPct: Math.max(0, Math.min(50, Math.round(num(descRaw, 20)))),
        multEconomia: Math.max(0.5, Math.min(2, Math.round(num(multRaw, 1) * 20) / 20))
      };
    }

    var checksumOk = true;
    if (isPonte && data.checksum) {
      var esperado = calcBancadaChecksum({
        carteira: data.carteira,
        estoqueRamos: data.estoqueRamos,
        regrasEconomia: data.regrasEconomia
      });
      checksumOk = String(data.checksum) === esperado;
    }

    return {
      ok: true,
      origem: String(data.origem || data.app || 'bancada'),
      checksumOk: checksumOk,
      carteira: cart,
      estoqueRamos: est,
      regrasEconomia: eco
    };
  }

  function aplicarPacoteBancada(atual, pacote, modo) {
    var isMerge = modo === 'merge';
    var cartAt = sanitizarCarteira(atual && atual.carteira);
    var estAt = _sanitizarRamosPonte(atual && atual.estoqueRamos);
    var rcAt = sanitizarRegrasCasa(atual && atual.regrasCasa);

    var novaCart = cartAt;
    if (pacote.carteira) {
      novaCart = isMerge
        ? {
            po: cartAt.po + pacote.carteira.po,
            pp: cartAt.pp + pacote.carteira.pp,
            pc: cartAt.pc + pacote.carteira.pc,
            hist: (cartAt.hist || []).slice()
          }
        : {
            po: pacote.carteira.po,
            pp: pacote.carteira.pp,
            pc: pacote.carteira.pc,
            hist: (cartAt.hist || []).slice()
          };
    }

    var novoEst = Object.assign({}, estAt);
    if (pacote.estoqueRamos) {
      RAMOS_DB.forEach(function (r) {
        var vNovo = pacote.estoqueRamos[r.id] || 0;
        var vFinal = isMerge ? ((novoEst[r.id] || 0) + vNovo) : vNovo;
        if (vFinal > 0) novoEst[r.id] = vFinal;
        else delete novoEst[r.id];
      });
    }

    var novoRc = Object.assign({}, rcAt);
    if (pacote.regrasEconomia) {
      novoRc.artesaoDesconto = Math.max(0, Math.min(50, Math.round(num(pacote.regrasEconomia.artesaoDescPct, rcAt.artesaoDesconto))));
      novoRc.economiaMult = sanitizarRegrasCasa({ economiaMult: pacote.regrasEconomia.multEconomia }).economiaMult;
    }

    return {
      carteira: novaCart,
      estoqueRamos: novoEst,
      regrasCasa: novoRc
    };
  }
