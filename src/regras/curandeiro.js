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

  // O arquivo das receitas gerais é o mesmo do Forjador, então a marca vem do texto do ingrediente
  function coresDiferentes(ing) { return /cores diferentes/.test(ing.label || ''); }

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
        var possiveis = ing.opcoes || RAMOS_DB.map(function (r) { return r.id; });
        if ((!cor || cor === 'qualquer') && coresDiferentes(ing)) {
          // Ração Vegetal e Kit de Disfarce: um ramo de cada cor, das mais baratas
          possiveis.slice().sort(function (a, b) { return RAMOS_MAP[a].preco - RAMOS_MAP[b].preco; }).slice(0, ing.qtd).forEach(function (c) {
            ramos[c] = (ramos[c] || 0) + 1;
          });
          return;
        }
        if (!cor || cor === 'qualquer') cor = possiveis.indexOf(escolhas[atual.id]) >= 0 ? escolhas[atual.id] : ramoMaisBarato(possiveis);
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
  // Preço de compra de ramos e itens: economia da mesa e, com o talento Artesão, o desconto dele
  function multCompra(opts) {
    opts = opts || {};
    return getEconomiaMult(opts.rc) * (opts.artesao ? 1 - getArtesaoDesconto(opts.rc) / 100 : 1);
  }

  var ORIGENS_RAMOS = ['comprar-ramos', 'forragear', 'estoque', 'comprar-pronto'];

  // Quanto a receita custa conforme a origem: comprando os ramos, forrageando ou tirando do
  // estoque (grátis), ou comprando o item pronto pelo preço do livro. null = sem preço no livro.
  function custoPorOrigem(r, custoPo, qtd, origem, mult) {
    if (origem === 'forragear' || origem === 'estoque') return 0;
    if (origem === 'comprar-pronto') return r.preco ? r.preco * qtd * mult : null;
    return custoPo * qtd;
  }

  function custoReceita(id, opts) {
    opts = opts || {};
    var r = ramosDaReceita(id, opts);
    var mult = multCompra(opts);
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
      if (it.feito) return; // já criado: fica na lista até "limpar concluídos", mas não pede mais ramos
      var r = ramosDaReceita(it.id, { escolhas: opts.escolhas, base: (opts.bases || {})[it.id] });
      if (r.baseIndefinida) baseIndefinida = true;
      Object.keys(r.ramos).forEach(function (cor) {
        totais[cor] = (totais[cor] || 0) + r.ramos[cor] * Math.max(1, Math.floor(num(it.qtd, 1)));
      });
    });
    var mult = multCompra(opts);
    var marrom = sanitizarRamoMarrom(opts.marrom);
    var usaMarrom = marrom.ativo && nivelCurandeiro(opts.nivel) >= RAMO_MARROM.nivel;
    var custoFalta = 0;
    var custoComMarrom = 0;
    var marromNecessario = 0;
    var linhas = RAMOS_DB.filter(function (r) { return totais[r.id]; }).map(function (r) {
      var tem = Math.max(0, Math.floor(num((estoque || {})[r.id], 0)));
      var falta = Math.max(0, totais[r.id] - tem);
      var troca = usaMarrom && marrom.troca.indexOf(r.id) >= 0;
      custoFalta += falta * r.preco * mult;
      custoComMarrom += falta * (troca ? marrom.preco : r.preco * mult);
      if (troca) marromNecessario += falta;
      return { cor: r.id, precisa: totais[r.id], tem: tem, falta: falta, trocaMarrom: troca };
    });
    return {
      linhas: linhas, custoFalta: custoFalta, baseIndefinida: baseIndefinida,
      usaMarrom: usaMarrom, marromNecessario: marromNecessario, custoComMarrom: custoComMarrom
    };
  }

  // O Curandeiro cria cada item em 1 minuto (p. 45); o dia de trabalho vem das Regras da Casa
  function planejarDias(itens, rc) {
    var unidades = (itens || []).reduce(function (t, it) { return it.feito ? t : t + Math.max(1, Math.floor(num(it.qtd, 1))); }, 0);
    var minutos = unidades * HERBALISMO_CURANDEIRO.minutosPorItem;
    var horasDia = sanitizarRegrasCasa(rc).horasDia;
    return { unidades: unidades, minutos: minutos, horasDia: horasDia, dias: minutos ? Math.ceil(minutos / (horasDia * 60)) : 0 };
  }

  // Orçamento contra o que falta comprar: quanto sobra ou quanto falta
  function orcamentoLista(orcamentoPo, custoPo) {
    var o = Math.max(0, num(orcamentoPo, 0));
    return { cabe: custoPo <= o + 1e-9, sobra: Math.max(0, o - custoPo), falta: Math.max(0, custoPo - o) };
  }

  // Tabela 1–20 do Curandeiro: características da classe e do Doutorado, receitas e habilidades novas em cada nível
  function tabelaNiveis(arquetipo) {
    var arq = arquetipoById(arquetipo);
    return CURANDEIRO_PROGRESSAO.map(function (p) {
      return {
        nivel: p.nivel,
        bp: p.bp,
        caracteristicas: p.caracteristicas.concat(arq ? arq.caracteristicas.filter(function (c) { return c.nivel === p.nivel; }).map(function (c) { return c.nome; }) : []),
        receitas: CURANDEIRO_RECEITAS.filter(function (r) { return r.nivel === p.nivel && (!r.arquetipo || r.arquetipo === arquetipo); }).map(function (r) { return r.nome; }),
        habilidades: CURANDEIRO_HABILIDADES.filter(function (h) { return h.nivel === p.nivel; }).map(function (h) { return h.nome; })
      };
    });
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

  // Enfermaria

  var LIMITES_POR_CRIATURA = ['dia-criatura', 'criatura-total', 'descanso-curto-aliado'];

  function habilidadeById(id) {
    for (var i = 0; i < CURANDEIRO_HABILIDADES.length; i++) if (CURANDEIRO_HABILIDADES[i].id === id) return CURANDEIRO_HABILIDADES[i];
    return null;
  }

  function habilidadesDisponiveis(nivel) {
    var n = nivelCurandeiro(nivel);
    return CURANDEIRO_HABILIDADES.filter(function (h) { return h.nivel <= n; });
  }

  function habPorCriatura(hab) { return LIMITES_POR_CRIATURA.indexOf(hab.limite) >= 0; }

  function chaveUso(hab, pacienteId) { return hab.id + '|' + (habPorCriatura(hab) ? pacienteId : '*'); }

  // null = sem limite
  function usosRestantes(hab, usos, pacienteId) {
    var lim = limiteHabilidade(hab);
    if (!lim) return null;
    return Math.max(0, lim.usos - ((usos || {})[chaveUso(hab, pacienteId)] || 0));
  }

  // Tira do estoque os ramos mais baratos que houver (guarda os raros); "diferentes" = uma cor de cada
  function pegarRamos(estoque, qtd, diferentes) {
    var novo = Object.assign({}, estoque);
    var cores = [];
    var ordem = RAMOS_DB.slice().sort(function (a, b) { return a.preco - b.preco; });
    for (var i = 0; i < ordem.length && cores.length < qtd; i++) {
      var cor = ordem[i].id;
      while ((novo[cor] || 0) > 0 && cores.length < qtd) {
        novo[cor]--;
        cores.push(cor);
        if (diferentes) break;
      }
    }
    return cores.length === qtd ? { ok: true, cores: cores, estoque: novo } : { ok: false, cores: [], estoque: estoque };
  }

  // Gasta kit, ramos e o limite de uma vez; se algo faltar, nada muda
  function usarHabilidade(est, hab, pacienteId) {
    if (habPorCriatura(hab) && !pacienteId) return { ok: false, motivo: 'paciente' };
    if (usosRestantes(hab, est.usos, pacienteId) === 0) return { ok: false, motivo: 'limite' };
    var custo = custoHabilidade(hab, est.nivelCurandeiro);
    if (custo.kit > est.kitUsos) return { ok: false, motivo: 'kit' };
    var ramos = pegarRamos(est.estoque, custo.ramos, hab.ramosDiferentes);
    if (!ramos.ok) return { ok: false, motivo: 'ramos' };
    var usos = Object.assign({}, est.usos);
    if (hab.limite) usos[chaveUso(hab, pacienteId)] = (usos[chaveUso(hab, pacienteId)] || 0) + 1;
    return { ok: true, kitUsos: est.kitUsos - custo.kit, estoque: ramos.estoque, usos: usos, ramosUsados: ramos.cores, cura: custo.cura, bonusCura: custo.bonusCura };
  }

  // Cura no PV anotado do paciente. O Bálsamo soma o BP se ele estava abaixo da metade;
  // sem PV anotado não dá para saber, então o Bálsamo fica de fora e o PV continua em branco
  function curarPaciente(pv, cura, balsamo) {
    var atual = pv && pv.atual != null ? pv.atual : null, max = pv && pv.max != null ? pv.max : null;
    var extra = balsamo && atual != null && max != null && atual < max / 2 ? balsamo : 0;
    var total = cura ? cura + extra : 0;
    var novo = atual == null ? null : max == null ? atual + total : Math.max(atual, Math.min(max, atual + total));
    return { total: total, extra: extra, pv: { atual: novo, max: max } };
  }

  // Descanso curto zera os limites "por descanso curto"; o longo zera também os diários
  function aplicarDescanso(usos, tipo) {
    var zera = tipo === 'longo'
      ? ['descanso-curto', 'descanso-curto-aliado', 'dia', 'dia-criatura']
      : ['descanso-curto', 'descanso-curto-aliado'];
    var novo = {};
    Object.keys(usos || {}).forEach(function (k) {
      var hab = habilidadeById(k.split('|')[0]);
      if (hab && zera.indexOf(hab.limite) < 0) novo[k] = usos[k];
    });
    return novo;
  }

  // Consulta Grátis: o Mestre diz se os PV são maiores ou menores que o palpite (máx. 3 por criatura)
  function registrarConsulta(c, palpite, resposta) {
    var p = Math.max(0, Math.floor(num(palpite, 0)));
    var novo = { min: c.min, max: c.max, tentativas: Math.min(3, c.tentativas + 1) };
    if (resposta === 'menor') novo.max = Math.max(novo.min, p - 1);
    else if (resposta === 'maior') novo.min = novo.max == null ? p + 1 : Math.min(novo.max, p + 1);
    return novo;
  }

  // Trabalho Honesto: o jogador rola e digita; aqui só confere e faz a conta
  function ganhoTrabalho(nivel, rolagem, favor) {
    var t = trabalhoHonesto(nivel, favor);
    var r = Math.floor(num(rolagem, 0));
    var valido = r >= t.qtdD100 && r <= t.qtdD100 * 100;
    var bruto = valido ? Math.floor(r * t.fracaoOuro) : 0;
    return { valido: valido, bruto: bruto, liquido: bruto - t.custo, minimo: t.qtdD100, maximo: t.qtdD100 * 100 };
  }

  // Doutorado

  // Hemorragia (Hematologista, p. 51): começa em 1d6 e cada ação soma 1d6, até 5d6
  function danoHemorragia(intensidade) {
    return Math.max(1, Math.min(5, Math.floor(num(intensidade, 1)))) + 'd6';
  }

  // Arma Endógena (Dr. Morte, p. 52): 1d8 de veneno, 2d8 no 15º nível, 3d8 no 20º
  function danoArmaEndogena(nivel) {
    var n = nivelCurandeiro(nivel);
    return (n >= 20 ? 3 : n >= 15 ? 2 : 1) + 'd8';
  }

  // Controle Sanguíneo (Hematologista, p. 50): o número do d8 da tabela dá o tipo
  function tipoPorDado(d8) {
    var n = Math.floor(num(d8, 0));
    var t = COMPATIBILIDADE_SANGUINEA.filter(function (x) { return x.dado === n; })[0];
    return t ? t.tipo : '';
  }

  // Transfusão Sanguínea (p. 50): passa PV entre pacientes de sangue compatível.
  // Não tira mais do que o doador tem nem passa do máximo de quem recebe
  function transfusao(doador, receptor, qtd) {
    if (!doador || !receptor || doador.id === receptor.id) return { ok: false, motivo: 'pacientes' };
    if (!doador.tipo || !receptor.tipo) return { ok: false, motivo: 'tipo' };
    if (!podeDoarSangue(doador.tipo, receptor.tipo)) return { ok: false, motivo: 'incompativel' };
    if (doador.pv.atual == null || receptor.pv.atual == null) return { ok: false, motivo: 'pv' };
    var espaco = receptor.pv.max == null ? Infinity : Math.max(0, receptor.pv.max - receptor.pv.atual);
    var q = Math.min(Math.max(0, Math.floor(num(qtd, 0))), doador.pv.atual, espaco);
    if (!q) return { ok: false, motivo: 'zero' };
    return { ok: true, qtd: q, doador: { atual: doador.pv.atual - q, max: doador.pv.max }, receptor: { atual: receptor.pv.atual + q, max: receptor.pv.max } };
  }

  // Hematologia Tóxica (Dr. Morte, p. 51): gasta PV e 1 ramo preto ou branco (o mais barato que tiver).
  // Cair a 0 PV assim é morte, então a conta recusa
  function criarVeneno(pvAtual, custoPv, estoque) {
    var pv = Math.floor(num(pvAtual, 0));
    if (pv - custoPv < 1) return { ok: false, motivo: 'pv' };
    var cor = ramoMaisBarato(['preto', 'branco'].filter(function (c) { return (estoque[c] || 0) > 0; }));
    if (!cor) return { ok: false, motivo: 'ramo' };
    var novo = Object.assign({}, estoque);
    novo[cor]--;
    return { ok: true, pv: pv - custoPv, estoque: novo, ramo: cor };
  }

  // Medicina Rústica (Médico Clandestino, p. 53): o kit improvisado gasta primeiro, porque dá para montar outro no dia seguinte
  function gastarKits(kit, rustico, qtd) {
    var r = Math.min(rustico, qtd);
    return { kit: kit - (qtd - r), rustico: rustico - r };
  }

  // Ultra Energético (Farmacêutico, p. 53): exaustão 2 no fim (3 junto com Velocidade); mais de 3 no dia mata
  function riscoUltra(dosesHoje, comVelocidade) {
    var d = Math.max(0, Math.floor(num(dosesHoje, 0)));
    return { exaustao: d ? (comVelocidade ? 3 : 2) : 0, morte: d > 3, ultimaSegura: d === 3 };
  }

  // O Suco (Personal Trainer, p. 56): a penalidade dura um dia por dose seguida
  function diasPenalidadeSuco(dosesSeguidas) {
    return Math.max(0, Math.floor(num(dosesSeguidas, 0)));
  }

  // Fornecimento Ilícito (Médico Clandestino, p. 54 e 55)
  function custoServico(id, valor, qtd, dias) {
    var s = SERVICOS_ILICITOS.filter(function (x) { return x.id === id; })[0];
    var v = Math.max(0, num(valor, 0));
    if (!s) return null;
    if (id === 'entrega') return v > s.limite ? null : v + v * s.frete;
    if (id === 'guarda_costas') return Math.max(0, Math.floor(num(qtd, 0))) * Math.max(0, Math.floor(num(dias, 0))) * s.custoDia;
    if (id === 'esconderijo') return Math.max(0, Math.floor(num(dias, 0))) * s.custoDia;
    if (id === 'lavagem') return Math.floor(v * s.rendimentoMes * 100) / 100;
    return null;
  }
