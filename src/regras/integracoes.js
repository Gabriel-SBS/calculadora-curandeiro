  // Textos para fora da página: Resumo p/ Mestre, lista em texto e CSV, JSON para VTT e macros de Roll20 e Foundry.
  // Mesmo formato da Oficina e da Cozinha (template default do Roll20, ChatMessage do Foundry, item dnd5e).

  function resumoMestre(e) {
    var arq = arquetipoById(e.arquetipoCurandeiro);
    var linhas = [
      '**' + (e.nomePersonagem || 'Curandeiro') + '**, Curandeiro ' + e.nivelCurandeiro + 'º nível' + (arq ? ' (' + arq.nome + ')' : '') + ' · BP +' + bpCurandeiro(e.nivelCurandeiro),
      'Carteira: ' + fmtMoeda(totalPcCarteira(e.carteira) / 100 || 0),
      'Kit de primeiros socorros: ' + (e.nivelCurandeiro >= MAO_FIRME_NIVEL ? 'não gasta (Mão Firme)' : e.kitUsos + ' usos')
    ];
    var ramos = RAMOS_DB.filter(function (r) { return e.estoque[r.id]; }).map(function (r) { return e.estoque[r.id] + ' ' + r.nome; });
    if (e.estoque.marrom) ramos.push(e.estoque.marrom + ' Marrom');
    linhas.push('Ramos: ' + (ramos.length ? ramos.join(', ') : 'nenhum'));
    var usados = Object.keys(e.usos || {}).map(function (k) {
      var partes = k.split('|');
      var h = habilidadeById(partes[0]);
      if (!h) return null;
      var pac = e.pacientes.filter(function (p) { return p.id === partes[1]; })[0];
      return h.nome + (pac ? ' em ' + pac.nome : '') + ' (' + e.usos[k] + '×)';
    }).filter(Boolean);
    if (usados.length) linhas.push('Usos gastos: ' + usados.join(', '));
    if (e.lista.length) linhas.push('Na lista: ' + e.lista.map(function (it) { var r = receitaById(it.id); return it.qtd + '× ' + r.nome; }).join(', '));
    return linhas.join('\n');
  }

  function textoLista(e, opts) {
    var pendentes = e.lista.filter(function (it) { return !it.feito; });
    if (!pendentes.length) return '';
    var l = listaCompras(pendentes, e.estoque, opts);
    var faltam = l.linhas.filter(function (x) { return x.falta; });
    return ['**Lista de compras da Botica**'].concat(pendentes.map(function (it) {
      var r = receitaById(it.id);
      return '- ' + it.qtd + '× ' + r.nome + ' (' + fmtMoeda(custoReceita(it.id, Object.assign({}, opts, { base: (e.bases || {})[it.id] })).custoPo * it.qtd) + ')';
    }), [
      'Para comprar o que falta: ' + fmtMoeda(l.custoFalta),
      faltam.length ? 'Falta: ' + faltam.map(function (x) { return x.falta + ' ' + RAMOS_MAP[x.cor].nome; }).join(', ') : 'O estoque cobre tudo.'
    ]).join('\n');
  }

  function csvCampo(v) {
    var s = String(v == null ? '' : v);
    return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  // Separado por ponto e vírgula, igual ao CSV da Cozinha (abre direto no Excel em português)
  function csvLista(e, opts) {
    var linhas = [['Receita', 'Quantidade', 'Ramos', 'Custo_PO', 'Venda_PO'].join(';')];
    e.lista.forEach(function (it) {
      if (it.feito) return;
      var r = receitaById(it.id);
      var c = custoReceita(it.id, Object.assign({}, opts, { base: (e.bases || {})[it.id] }));
      linhas.push([
        csvCampo(r.nome), it.qtd,
        csvCampo(Object.keys(c.ramos).map(function (cor) { return c.ramos[cor] * it.qtd + ' ' + RAMOS_MAP[cor].nome; }).join(', ')),
        String(c.custoPo * it.qtd).replace('.', ','),
        r.preco ? String(r.preco * it.qtd).replace('.', ',') : ''
      ].join(';'));
    });
    return linhas.join('\n') + '\n';
  }

  function aspasFoundry(s) { return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }

  function vttReceita(id, qtd, opts) {
    var r = receitaById(id);
    var c = custoReceita(id, opts);
    var veneno = r.kit === 'venenos' || r.categoria === 'Venenos';
    return {
      name: r.nome,
      type: 'consumable',
      system: {
        description: { value: '<p>' + (r.efeito || '') + '</p>' + (r.cd ? '<p><strong>CD:</strong> ' + r.cd + '</p>' : '') },
        quantity: Math.max(1, qtd || 1),
        price: { value: r.preco || 0, denomination: 'gp' },
        consumableType: veneno ? 'poison' : 'potion'
      },
      flags: { 'enfermaria-do-curandeiro': { versao: NOVIDADES_VERSAO, id: r.id, pagina: r.pagina || 149, ramos: c.ramos, custoRamosPo: c.custoPo } }
    };
  }

  function vttHabilidade(h, nivel) {
    var c = custoHabilidade(h, nivel);
    return {
      name: h.nome,
      type: 'feat',
      system: {
        description: { value: '<p>' + h.efeito + '</p>' + (c.cura ? '<p><strong>Cura:</strong> ' + c.cura + ' PV</p>' : '') },
        activation: { type: /bônus/i.test(h.tempo) ? 'bonus' : /descanso/i.test(h.tempo) ? 'special' : 'action', cost: 1 },
        requirements: 'Curandeiro ' + h.nivel
      },
      flags: { 'enfermaria-do-curandeiro': { versao: NOVIDADES_VERSAO, id: h.id, pagina: h.pagina, kit: c.kit, ramos: h.ramos || 0 } }
    };
  }

  function macrosReceita(id, qtd, opts) {
    var r = receitaById(id);
    var c = custoReceita(id, opts);
    var ramos = Object.keys(c.ramos).map(function (cor) { return c.ramos[cor] * qtd + ' ' + RAMOS_MAP[cor].nome; }).join(', ');
    var roll20 = '&{template:default} {{name=' + r.nome + (qtd > 1 ? ' ×' + qtd : '') + '}}' +
      (r.efeito ? ' {{Efeito=' + r.efeito + '}}' : '') + (r.cd ? ' {{CD=' + r.cd + '}}' : '') +
      ' {{Ramos=' + ramos + '}}' + (r.preco ? ' {{Vende por=' + fmtMoeda(r.preco * qtd) + '}}' : '');
    var foundry = 'ChatMessage.create({ content: "<h3>' + aspasFoundry(r.nome) + (qtd > 1 ? ' ×' + qtd : '') + '</h3>' +
      (r.efeito ? '<p>' + aspasFoundry(r.efeito) + '</p>' : '') + (r.cd ? '<p><strong>CD:</strong> ' + aspasFoundry(r.cd) + '</p>' : '') +
      '<p><strong>Ramos:</strong> ' + aspasFoundry(ramos) + '</p>" });';
    return { roll20: roll20, foundry: foundry };
  }

  function macrosHabilidade(h, nivel) {
    var c = custoHabilidade(h, nivel);
    var cura = c.cura ? c.cura + ' PV' : c.bonusCura ? '+' + c.bonusCura + ' na próxima cura' : '';
    var roll20 = '&{template:default} {{name=' + h.nome + '}} {{Tempo=' + h.tempo + '}} {{Efeito=' + h.efeito + '}}' + (cura ? ' {{Cura=' + cura + '}}' : '');
    var foundry = 'ChatMessage.create({ content: "<h3>' + aspasFoundry(h.nome) + '</h3><p><strong>' + aspasFoundry(h.tempo) + '</strong></p><p>' + aspasFoundry(h.efeito) + '</p>' +
      (cura ? '<p><strong>Cura:</strong> ' + aspasFoundry(cura) + '</p>' : '') + '" });';
    return { roll20: roll20, foundry: foundry };
  }

  // Copiar resultado: uma linha com o que está na tela, pronta para colar no chat
  function textoResultadoReceita(id, qtd, opts) {
    var r = receitaById(id);
    var c = custoReceita(id, opts);
    var ramos = Object.keys(c.ramos).map(function (cor) { return c.ramos[cor] * qtd + ' ' + RAMOS_MAP[cor].nome; }).join(', ');
    return r.nome + (qtd > 1 ? ' ×' + qtd : '') + ': ' + fmtMoeda(c.custoPo * qtd) + ' em ramos (' + ramos + ')' +
      (r.preco ? ', vende por ' + fmtMoeda(r.preco * qtd) : '') + '.' + (r.efeito ? ' ' + r.efeito : '');
  }

  function textoResultadoHabilidade(h, nivel) {
    var c = custoHabilidade(h, nivel);
    var partes = [h.tempo];
    if (c.cura) partes.push('cura ' + c.cura + ' PV');
    if (c.bonusCura) partes.push('+' + c.bonusCura + ' na próxima cura');
    if (h.kit) partes.push(c.kit ? c.kit + (c.kit > 1 ? ' usos' : ' uso') + ' do kit' : 'não gasta o kit');
    if (h.ramos) partes.push(h.ramos + (h.ramos > 1 ? ' ramos' : ' ramo'));
    return h.nome + ' (' + partes.join(', ') + '). ' + h.efeito;
  }

  // Modo Sessão: foto do começo; no fim, a diferença vira o resumo
  function fotoSessao(e, agora) {
    return {
      ts: agora || new Date().toISOString(),
      ouroPc: totalPcCarteira(e.carteira),
      kit: e.kitUsos,
      ramos: Object.keys(e.estoque).reduce(function (t, c) { return t + e.estoque[c]; }, 0),
      log: []
    };
  }

  function sanitizarSessao(s) {
    if (!s || typeof s !== 'object' || typeof s.ts !== 'string' || isNaN(Date.parse(s.ts))) return null;
    return {
      ts: s.ts,
      ouroPc: Math.round(num(s.ouroPc, 0)),
      kit: Math.max(0, Math.floor(num(s.kit, 0))),
      ramos: Math.max(0, Math.floor(num(s.ramos, 0))),
      log: (Array.isArray(s.log) ? s.log : []).filter(function (x) { return typeof x === 'string'; }).map(function (x) { return x.slice(0, 120); }).slice(-100)
    };
  }

  function resumoSessao(inicio, e, agora) {
    var fim = fotoSessao(e, agora);
    var min = Math.max(0, Math.round((Date.parse(fim.ts) - Date.parse(inicio.ts)) / 60000));
    var dOuro = fim.ouroPc - inicio.ouroPc;
    var dRamos = fim.ramos - inicio.ramos;
    var dKit = fim.kit - inicio.kit;
    var partes = [];
    if (inicio.log.length) partes.push(inicio.log.length + (inicio.log.length > 1 ? ' ações' : ' ação'));
    if (dOuro) partes.push((dOuro > 0 ? '+' : '−') + fmtMoeda(Math.abs(dOuro) / 100));
    if (dRamos) partes.push((dRamos > 0 ? '+' : '') + dRamos + (Math.abs(dRamos) > 1 ? ' ramos' : ' ramo'));
    if (dKit) partes.push((dKit > 0 ? '+' : '') + dKit + ' no kit');
    if (!partes.length) partes.push('nada mudou no ouro, nos ramos ou no kit');
    var dur = min >= 60 ? Math.floor(min / 60) + ' h ' + (min % 60) + ' min' : min + ' min';
    var linha = 'Sessão de ' + dur + ': ' + partes.join(' · ');
    var discord = ['**' + (e.nomePersonagem || 'Curandeiro') + ': resumo da sessão**', linha].concat(inicio.log.slice(0, 30).map(function (x) { return '- ' + x; })).join('\n');
    return { linha: linha, discord: discord, minutos: min };
  }

  // Dividir saque: parte igual em PC para cada um; o que não divide fica de sobra
  function dividirSaque(totalPo, pessoas) {
    var n = Math.max(1, Math.min(20, Math.floor(num(pessoas, 1))));
    var pc = Math.max(0, Math.round(num(totalPo, 0) * 100));
    return { pessoas: n, partePc: Math.floor(pc / n), sobraPc: pc % n };
  }
