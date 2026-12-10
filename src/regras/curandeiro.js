  // Regras do Curandeiro sem tela: entram números, saem números.

  // O HERBAL_DB guarda essa base só como texto ("+ 1 Poção de Cura Menor")
  var BASE_HERBAL = { cura_maior: 'cura_menor' };

  function nivelCurandeiro(n) {
    return Math.max(1, Math.min(20, Math.floor(num(n, 1))));
  }

  function bpCurandeiro(nivel) {
    return CURANDEIRO_PROGRESSAO[nivelCurandeiro(nivel) - 1].bp;
  }

  function arquetipoById(id) {
    for (var i = 0; i < CURANDEIRO_ARQUETIPOS.length; i++) {
      if (CURANDEIRO_ARQUETIPOS[i].id === id) return CURANDEIRO_ARQUETIPOS[i];
    }
    return null;
  }

  // Tudo o que o personagem tem até o nível, na ordem do livro, com as do arquétipo junto
  function caracteristicasAte(nivel, arquetipo) {
    var n = nivelCurandeiro(nivel);
    var lista = [];
    var arq = arquetipoById(arquetipo);
    CURANDEIRO_PROGRESSAO.forEach(function (p) {
      if (p.nivel > n) return;
      p.caracteristicas.forEach(function (nome) { lista.push({ nivel: p.nivel, nome: nome, origem: 'classe' }); });
      if (!arq) return;
      arq.caracteristicas.forEach(function (c) {
        if (c.nivel === p.nivel) lista.push({ nivel: c.nivel, nome: c.nome, origem: arq.id, efeito: c.efeito, pagina: c.pagina });
      });
    });
    return lista;
  }

  function receitaById(id) {
    var todas = CURANDEIRO_RECEITAS.concat(HERBAL_DB);
    for (var i = 0; i < todas.length; i++) if (todas[i].id === id) return todas[i];
    return null;
  }

  // O Curandeiro conhece todas as receitas gerais (p. 45); as próprias dependem de nível e arquétipo
  function receitasDisponiveis(nivel, arquetipo) {
    var n = nivelCurandeiro(nivel);
    var proprias = CURANDEIRO_RECEITAS.filter(function (r) {
      return r.nivel <= n && (!r.arquetipo || r.arquetipo === arquetipo);
    });
    return proprias.concat(HERBAL_DB);
  }

  function ramoMaisBarato(ids) {
    return ids.reduce(function (melhor, id) {
      return !melhor || RAMOS_MAP[id].preco < RAMOS_MAP[melhor].preco ? id : melhor;
    }, null);
  }

  // Soma os ramos da receita e de toda a cadeia de bases.
  // opts.escolhas: { idDaReceita: cor } para o ramo "qualquer" ou "X ou Y"; sem escolha, usa o mais barato.
  // opts.base: id da poção ou veneno usado nas receitas com baseCategoria (Diluído, Melhorada).
  function ramosDaReceita(id, opts) {
    opts = opts || {};
    var escolhas = opts.escolhas || {};
    var ramos = {};
    var cadeia = [];
    var baseIndefinida = false;
    var atual = receitaById(id);
    var visitados = {};
    while (atual && !visitados[atual.id]) {
      visitados[atual.id] = true;
      cadeia.push(atual.id);
      atual.ramos.forEach(function (ing) {
        var cor = ing.id;
        if (!cor || cor === 'qualquer') {
          // shortcut: "cores diferentes" (Ração Vegetal, Kit de Disfarce) conta tudo numa cor só; o custo é o mesmo, o estoque não
          var possiveis = ing.opcoes || RAMOS_DB.map(function (r) { return r.id; });
          cor = possiveis.indexOf(escolhas[atual.id]) >= 0 ? escolhas[atual.id] : ramoMaisBarato(possiveis);
        }
        ramos[cor] = (ramos[cor] || 0) + ing.qtd;
      });
      var proxima = atual.base || BASE_HERBAL[atual.id];
      if (!proxima && atual.baseCategoria) {
        proxima = cadeia.length === 1 ? opts.base : null;
        if (!proxima) baseIndefinida = true;
      }
      atual = proxima ? receitaById(proxima) : null;
    }
    return { ramos: ramos, cadeia: cadeia, baseIndefinida: baseIndefinida };
  }

  // Ramo marrom como Regra da Casa: vem de backup ou link, então tudo é conferido
  function sanitizarRamoMarrom(rm) {
    var padrao = estadoPadrao().ramoMarrom;
    if (!rm || typeof rm !== 'object') return padrao;
    var troca = Array.isArray(rm.troca) ? rm.troca.filter(function (c, i, a) { return RAMOS_MAP[c] && a.indexOf(c) === i; }) : padrao.troca;
    return {
      ativo: rm.ativo === true,
      preco: Math.max(0, Math.min(1000, num(rm.preco, padrao.preco))),
      troca: troca
    };
  }

  // Custo em PO dos ramos comprados e quanto o ramo marrom economiza.
  // O marrom só entra com a Regra da Casa ligada (opts.marrom) e a Raiz (nível 10).
  function custoReceita(id, opts) {
    opts = opts || {};
    var r = ramosDaReceita(id, opts);
    var mult = getEconomiaMult(opts.rc);
    var marrom = sanitizarRamoMarrom(opts.marrom);
    var usaMarrom = marrom.ativo && nivelCurandeiro(opts.nivel) >= RAMO_MARROM.nivel;
    var custo = 0;
    var trocaveis = 0;
    var custoTrocavel = 0;
    var totalRamos = 0;
    Object.keys(r.ramos).forEach(function (cor) {
      var qtd = r.ramos[cor];
      var preco = RAMOS_MAP[cor].preco * mult;
      totalRamos += qtd;
      custo += preco * qtd;
      if (usaMarrom && marrom.troca.indexOf(cor) >= 0) {
        trocaveis += qtd;
        custoTrocavel += preco * qtd;
      }
    });
    return {
      ramos: r.ramos,
      cadeia: r.cadeia,
      baseIndefinida: r.baseIndefinida,
      totalRamos: totalRamos,
      custoPo: custo,
      marromMax: trocaveis,
      custoComMarrom: custo - custoTrocavel + trocaveis * marrom.preco
    };
  }

  // Mão Firme (nível 7, p. 48): nenhuma habilidade gasta uso do kit
  function custoHabilidade(hab, nivel) {
    var n = nivelCurandeiro(nivel);
    return {
      kit: n >= MAO_FIRME_NIVEL ? 0 : hab.kit,
      ramos: hab.ramos,
      cura: hab.cura === 'nivel' ? n : 0,
      bonusCura: hab.bonusCura === 'nivel' ? n : 0
    };
  }

  // Quantas vezes a habilidade pode ser usada em cada janela; null = sem limite
  function limiteHabilidade(hab) {
    if (!hab.limite) return null;
    return { usos: hab.usosPorCriatura || 1, janela: hab.limite };
  }

  function podeDoarSangue(de, para) {
    for (var i = 0; i < COMPATIBILIDADE_SANGUINEA.length; i++) {
      if (COMPATIBILIDADE_SANGUINEA[i].tipo === de) return COMPATIBILIDADE_SANGUINEA[i].doaPara.indexOf(para) >= 0;
    }
    return false;
  }

  // Hematologia Tóxica (p. 51): cair a 0 PV assim é morte, então sobra pelo menos 1 PV
  function venenosHematologia(pvAtual) {
    var pv = Math.floor(num(pvAtual, 0));
    return HEMATOLOGIA_TOXICA.map(function (l) {
      return Object.assign({}, l, { possivel: pv - l.pv >= 1 });
    });
  }

  // Anestésico (p. 53): 30 minutos de vulnerabilidade, mais 30 a cada dose seguida
  function vulnerabilidadeAnestesico(doses) {
    return 30 * Math.max(1, Math.floor(num(doses, 1)));
  }

  // Consulta Grátis (p. 47): o palpite que corta pela metade o que ainda é possível
  function palpiteConsulta(min, max) {
    return Math.floor((num(min, 0) + num(max, 0)) / 2);
  }

  // Trabalho Honesto (p. 47). Eu Conheço Um Cara (Médico Clandestino, p. 53): metade do ouro e um favor.
  function trabalhoHonesto(nivel, favor) {
    var n = nivelCurandeiro(nivel);
    var faixa = TRABALHO_HONESTO.faixas.filter(function (f) { return n >= f.de && n <= f.ate; })[0];
    return {
      dados: faixa.dados,
      qtdD100: parseInt(faixa.dados, 10),
      custo: TRABALHO_HONESTO.custoMaterial,
      horas: TRABALHO_HONESTO.horas,
      fracaoOuro: favor ? 0.5 : 1
    };
  }

  // Poções ou venenos que podem entrar como base do Diluído e das Melhoradas
  function basesPossiveis(categoria, nivel, arquetipo) {
    return receitasDisponiveis(nivel, arquetipo).filter(function (r) {
      if (r.baseCategoria) return false;
      if (categoria === 'cura') return /^cura_/.test(r.id);
      return r.kit === 'venenos' || r.categoria === 'Venenos';
    });
  }

  // Soma os ramos de todos os itens da lista (cadeia inteira) e compara com o estoque
  function listaCompras(itens, estoque, opts) {
    opts = opts || {};
    var totais = {};
    var baseIndefinida = false;
    (itens || []).forEach(function (it) {
      var r = ramosDaReceita(it.id, { escolhas: opts.escolhas, base: (opts.bases || {})[it.id] });
      if (r.baseIndefinida) baseIndefinida = true;
      Object.keys(r.ramos).forEach(function (cor) {
        totais[cor] = (totais[cor] || 0) + r.ramos[cor] * Math.max(1, Math.floor(num(it.qtd, 1)));
      });
    });
    var mult = getEconomiaMult(opts.rc);
    var custoFalta = 0;
    var linhas = RAMOS_DB.filter(function (r) { return totais[r.id]; }).map(function (r) {
      var tem = Math.max(0, Math.floor(num((estoque || {})[r.id], 0)));
      var falta = Math.max(0, totais[r.id] - tem);
      custoFalta += falta * r.preco * mult;
      return { cor: r.id, precisa: totais[r.id], tem: tem, falta: falta };
    });
    return { linhas: linhas, custoFalta: custoFalta, baseIndefinida: baseIndefinida };
  }

  // Cria a receita gastando os ramos do estoque; se faltar algum, não mexe em nada
  function criarDoEstoque(estoque, item, opts) {
    var l = listaCompras([item], estoque, opts);
    var faltando = l.linhas.filter(function (x) { return x.falta > 0; });
    if (faltando.length) return { ok: false, faltando: faltando, estoque: estoque };
    var novo = Object.assign({}, estoque);
    l.linhas.forEach(function (x) { novo[x.cor] = x.tem - x.precisa; });
    return { ok: true, faltando: [], estoque: novo };
  }
