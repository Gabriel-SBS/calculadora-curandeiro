  // Aba Botica: receitas, estoque de ramos, lista de compras, Hemograma e ramo marrom.
  // O HTML montado aqui só usa textos dos arquivos de dados, nunca o que a pessoa digita.
  (function () {
    var elBusca = document.getElementById('b-busca');
    var elFiltro = document.getElementById('b-filtro');
    var elReceitas = document.getElementById('b-receitas');
    var elEstoque = document.getElementById('b-estoque');
    var elCompras = document.getElementById('b-compras');
    var elTotal = document.getElementById('b-compras-total');
    var elAviso = document.getElementById('b-aviso');
    var mAtivo = document.getElementById('m-ativo');
    var mPreco = document.getElementById('m-preco');
    var mTroca = document.getElementById('m-troca');
    var mRaiz = document.getElementById('m-raiz');
    var TODAS_CORES = RAMOS_DB.map(function (r) { return r.id; });

    function opcoesCalculo(id) {
      return {
        nivel: ESTADO.nivelCurandeiro,
        escolhas: ESTADO.escolhas,
        bases: ESTADO.bases,
        base: id ? ESTADO.bases[id] : undefined,
        marrom: ESTADO.ramoMarrom,
        rc: ESTADO.regrasCasa
      };
    }

    function chip(cor, qtd) {
      return '<span class="ramo" data-cor="' + cor + '"><i aria-hidden="true"></i>' + (qtd ? qtd + '× ' : '') + RAMOS_MAP[cor].nome + '</span>';
    }

    function ehDoCurandeiro(r) { return CURANDEIRO_RECEITAS.indexOf(r) >= 0; }

    function ingredientesHtml(r) {
      var partes = r.ramos.map(function (ing) {
        if (ing.id && ing.id !== 'qualquer') return chip(ing.id, ing.qtd);
        var possiveis = ing.opcoes || TODAS_CORES;
        var atual = possiveis.indexOf(ESTADO.escolhas[r.id]) >= 0 ? ESTADO.escolhas[r.id] : ramoMaisBarato(possiveis);
        var ops = possiveis.map(function (c) {
          var rotulo = RAMOS_MAP[c].nome + (r.id === 'anestesico' ? ' (' + ANESTESICO_RAMOS[c].join(', ') + ')' : '');
          return '<option value="' + c + '"' + (c === atual ? ' selected' : '') + '>' + rotulo + '</option>';
        }).join('');
        return '<label class="escolha"><span>' + ing.qtd + '× ' + (ing.label ? ing.label.replace(/^\d+ /, '') : ing.opcoes ? 'à escolha' : 'qualquer cor') + '</span>' +
          '<select data-escolha="' + r.id + '">' + ops + '</select></label>';
      });
      var base = r.base || BASE_HERBAL[r.id];
      if (base) partes.push('<span class="base">+ ' + receitaById(base).nome + '</span>');
      else if (r.extraText) partes.push('<span class="base">' + r.extraText + '</span>');
      if (r.baseCategoria) {
        var ops = basesPossiveis(r.baseCategoria, ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro).map(function (b) {
          return '<option value="' + b.id + '"' + (ESTADO.bases[r.id] === b.id ? ' selected' : '') + '>' + b.nome + '</option>';
        }).join('');
        partes.push('<label class="escolha"><span>+ ' + (r.baseCategoria === 'cura' ? 'poção de cura' : 'veneno') + '</span>' +
          '<select data-base="' + r.id + '"><option value="">Escolha…</option>' + ops + '</select></label>');
      }
      return partes.join(' ');
    }

    function custoHtml(r) {
      var c = custoReceita(r.id, opcoesCalculo(r.id));
      var partes = ['<span>Ramos ' + htmlMoeda(c.custoPo) + '</span>'];
      if (r.preco) partes.push('<span>Vende por ' + htmlMoeda(r.preco) + '</span>');
      else if (r.precoRegra) partes.push('<span>Vende por ' + r.precoRegra + '</span>');
      else partes.push('<span class="fraco">Sem preço no livro</span>');
      if (c.marromMax) partes.push('<span>Com marrom ' + htmlMoeda(c.custoComMarrom) + ' (' + c.marromMax + ' ramos)</span>');
      if (c.baseIndefinida) partes.push('<span class="alerta">Escolha a base para somar o custo dela</span>');
      if (c.cadeia.length > 1) partes.push('<span class="fraco">Cadeia: ' + c.cadeia.slice(1).map(function (id) { return receitaById(id).nome; }).join(' ← ') + '</span>');
      return partes.join('');
    }

    function rotuloOrigem(r) {
      if (r.arquetipo) return arquetipoById(r.arquetipo).nome;
      return ehDoCurandeiro(r) ? 'Curandeiro' : r.categoria;
    }

    function renderReceitas() {
      var termo = normalizeSearch(elBusca.value || '');
      var lista = receitasDisponiveis(ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro).filter(function (r) {
        if (ESTADO.filtro === 'curandeiro' && !ehDoCurandeiro(r)) return false;
        if (ESTADO.filtro === 'gerais' && ehDoCurandeiro(r)) return false;
        return !termo || normalizeSearch(r.nome + ' ' + r.efeito).indexOf(termo) >= 0;
      });
      if (!lista.length) {
        elReceitas.innerHTML = '<li class="vazio">Nenhuma receita com esse nome neste nível.</li>';
        return;
      }
      elReceitas.innerHTML = lista.map(function (r) {
        var meta = [rotuloOrigem(r)];
        if (r.nivel > 1) meta.push(r.nivel + 'º nível');
        if (r.kit === 'venenos') meta.push('Kit de Venenos');
        meta.push(r.pagina ? 'p. ' + r.pagina : 'p. 149 e 150');
        return '<li class="receita">' +
          '<div class="rc-topo"><h3>' + r.nome + '</h3><span class="rc-meta">' + meta.join(' · ') + '</span></div>' +
          '<div class="rc-ramos">' + ingredientesHtml(r) + '</div>' +
          '<p class="rc-efeito">' + r.efeito + '</p>' +
          '<div class="rc-rodape"><div class="rc-custo">' + custoHtml(r) + '</div>' +
          '<button type="button" class="btn" data-add="' + r.id + '">Pôr na lista</button></div>' +
          '</li>';
      }).join('');
    }

    // Os campos do estoque são montados uma vez, para não perder o foco ao digitar
    RAMOS_DB.forEach(function (r) {
      var lb = document.createElement('label');
      lb.className = 'estoque-item';
      lb.innerHTML = '<span class="ramo" data-cor="' + r.id + '"><i aria-hidden="true"></i>' + r.nome + '</span>' +
        '<input type="number" min="0" max="99999" step="1" inputmode="numeric" data-estoque="' + r.id + '">';
      elEstoque.appendChild(lb);
    });

    function renderEstoque() {
      Array.prototype.forEach.call(elEstoque.querySelectorAll('input'), function (inp) {
        if (document.activeElement !== inp) inp.value = ESTADO.estoque[inp.getAttribute('data-estoque')];
      });
    }

    function renderCompras() {
      if (!ESTADO.lista.length) {
        elCompras.innerHTML = '<li class="vazio">Nada na lista. Use "Pôr na lista" numa receita.</li>';
        elTotal.innerHTML = '';
        return;
      }
      elCompras.innerHTML = ESTADO.lista.map(function (it, i) {
        return '<li class="compra">' +
          '<input type="number" min="1" max="999" step="1" inputmode="numeric" value="' + it.qtd + '" data-qtd="' + i + '" aria-label="Quantidade de ' + receitaById(it.id).nome + '">' +
          '<span class="compra-nome">' + receitaById(it.id).nome + '</span>' +
          '<button type="button" class="btn btn-sm" data-criar="' + i + '">Criar</button>' +
          '<button type="button" class="btn btn-sm btn-x" data-rem="' + i + '" aria-label="Tirar ' + receitaById(it.id).nome + ' da lista">×</button>' +
          '</li>';
      }).join('');
      var l = listaCompras(ESTADO.lista, ESTADO.estoque, opcoesCalculo());
      elTotal.innerHTML = '<table class="tabela"><thead><tr><th>Ramo</th><th>Precisa</th><th>Tem</th><th>Falta</th></tr></thead><tbody>' +
        l.linhas.map(function (x) {
          return '<tr' + (x.falta ? ' class="falta"' : '') + '><td>' + chip(x.cor) + '</td><td>' + x.precisa + '</td><td>' + x.tem + '</td><td>' + x.falta + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<p class="total">Para comprar o que falta: ' + (l.custoFalta ? htmlMoeda(l.custoFalta) : 'nada, o estoque cobre tudo') + '</p>' +
        (l.custoFalta ? '<div class="botoes"><button type="button" class="btn btn-sm" id="b-comprar">Comprar o que falta</button></div>' : '') +
        (l.baseIndefinida ? '<p class="alerta">Alguma receita da lista ainda está sem base escolhida.</p>' : '');
    }

    elTotal.addEventListener('click', function (ev) {
      if (ev.target.id !== 'b-comprar') return;
      var r = comprarFaltantes(ESTADO, opcoesCalculo());
      if (!r.ok) {
        avisar(r.motivo === 'saldo' ? 'A Carteira não tem ' + fmtMoeda(r.custo) + '. Lance uma entrada em "Carteira, backup e Ponte".' : 'Nada a comprar.');
        return;
      }
      ESTADO.estoque = r.estoque;
      ESTADO.carteira = r.carteira;
      avisar('Comprados ' + r.comprados.map(function (x) { return x.falta + ' ' + RAMOS_MAP[x.cor].nome; }).join(', ') + ' por ' + fmtMoeda(r.custo) + '.');
      salvarEstado();
    });

    function renderMarrom() {
      var rm = ESTADO.ramoMarrom;
      mAtivo.checked = rm.ativo;
      if (document.activeElement !== mPreco) mPreco.value = rm.preco;
      mPreco.disabled = !rm.ativo;
      Array.prototype.forEach.call(mTroca.querySelectorAll('input'), function (inp) {
        inp.checked = rm.troca.indexOf(inp.value) >= 0;
        inp.disabled = !rm.ativo;
      });
      mRaiz.textContent = rm.ativo && ESTADO.nivelCurandeiro < RAMO_MARROM.nivel
        ? 'Seu Curandeiro ainda não tem a Raiz; o desconto aparece a partir do 10º nível.' : '';
    }

    RAMOS_DB.forEach(function (r) {
      var lb = document.createElement('label');
      lb.className = 'check';
      lb.innerHTML = '<input type="checkbox" value="' + r.id + '"> ' + r.nome;
      mTroca.appendChild(lb);
    });

    function renderTudo() {
      elFiltro.value = ESTADO.filtro;
      renderReceitas();
      renderEstoque();
      renderCompras();
      renderMarrom();
    }

    function avisar(txt) { elAviso.textContent = txt; }

    // Eventos
    elBusca.addEventListener('input', renderReceitas);
    elFiltro.addEventListener('change', function () { ESTADO.filtro = elFiltro.value; salvarEstado(); });

    elReceitas.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.hasAttribute('data-escolha')) ESTADO.escolhas[t.getAttribute('data-escolha')] = t.value;
      else if (t.hasAttribute('data-base')) {
        if (t.value) ESTADO.bases[t.getAttribute('data-base')] = t.value;
        else delete ESTADO.bases[t.getAttribute('data-base')];
      } else return;
      salvarEstado();
    });

    elReceitas.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-add]');
      if (!b) return;
      var id = b.getAttribute('data-add');
      var it = ESTADO.lista.filter(function (x) { return x.id === id; })[0];
      if (it) it.qtd = Math.min(999, it.qtd + 1);
      else ESTADO.lista.push({ id: id, qtd: 1 });
      avisar(receitaById(id).nome + ' entrou na lista.');
      salvarEstado();
    });

    elEstoque.addEventListener('change', function (ev) {
      var cor = ev.target.getAttribute('data-estoque');
      if (!cor) return;
      ESTADO.estoque[cor] = Math.max(0, Math.min(99999, Math.floor(num(ev.target.value, 0))));
      ev.target.value = ESTADO.estoque[cor];
      salvarEstado();
    });

    elCompras.addEventListener('change', function (ev) {
      var i = ev.target.getAttribute('data-qtd');
      if (i == null || !ESTADO.lista[i]) return;
      ESTADO.lista[i].qtd = Math.max(1, Math.min(999, Math.floor(num(ev.target.value, 1))));
      salvarEstado();
    });

    elCompras.addEventListener('click', function (ev) {
      var rem = ev.target.closest('[data-rem]');
      var criar = ev.target.closest('[data-criar]');
      if (rem) {
        ESTADO.lista.splice(+rem.getAttribute('data-rem'), 1);
        salvarEstado();
        return;
      }
      if (!criar) return;
      var i = +criar.getAttribute('data-criar');
      var it = ESTADO.lista[i];
      if (!it) return;
      var nome = receitaById(it.id).nome;
      if (ramosDaReceita(it.id, opcoesCalculo(it.id)).baseIndefinida) {
        avisar('Escolha a base de ' + nome + ' antes de criar.');
        return;
      }
      var res = criarDoEstoque(ESTADO.estoque, it, opcoesCalculo());
      if (!res.ok) {
        avisar('Faltam ramos para ' + nome + ': ' + res.faltando.map(function (f) { return f.falta + ' ' + RAMOS_MAP[f.cor].nome; }).join(', ') + '.');
        return;
      }
      ESTADO.estoque = res.estoque;
      ESTADO.lista.splice(i, 1);
      avisar(it.qtd + '× ' + nome + ' criado. Os ramos saíram do estoque.');
      salvarEstado();
    });

    mAtivo.addEventListener('change', function () { ESTADO.ramoMarrom.ativo = mAtivo.checked; salvarEstado(); });
    mPreco.addEventListener('change', function () {
      ESTADO.ramoMarrom = sanitizarRamoMarrom(Object.assign({}, ESTADO.ramoMarrom, { preco: mPreco.value }));
      salvarEstado();
    });
    mTroca.addEventListener('change', function () {
      ESTADO.ramoMarrom.troca = Array.prototype.filter.call(mTroca.querySelectorAll('input'), function (i) { return i.checked; })
        .map(function (i) { return i.value; });
      salvarEstado();
    });

    // Hemograma: tabela fixa
    document.getElementById('b-hemograma').innerHTML = '<tbody>' + HEMOGRAMA_ANALISES.map(function (h) {
      return '<tr><td>' + chip(h.ramo, 1) + '</td><td>' + h.revela + '</td></tr>';
    }).join('') + '</tbody>';

    aoMudarEstado(renderTudo);
    renderTudo();
  })();
