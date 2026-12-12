  // Aba Botica: uma receita por vez (busca, quantidade, escolhas), custo no painel da direita,
  // lista de compras, estoque (com o ramo marrom da Raiz) e Hemograma. O HTML montado aqui só usa textos dos
  // arquivos de dados, nunca o que a pessoa digita.
  (function () {
    var elAtalhos = document.getElementById('b-atalhos');
    var elFav = document.getElementById('b-favorito');
    var elInfo = document.getElementById('b-info');
    var elFiltro = document.getElementById('b-filtro');
    var elQtd = document.getElementById('b-qtd');
    var elEscWrap = document.getElementById('b-escolhas-wrap');
    var elEsc = document.getElementById('b-escolhas');
    var elDetalhe = document.getElementById('b-detalhe');
    var elCusto = document.getElementById('b-custo');
    var elCustoRotulo = elCusto.parentNode.querySelector('.result-label');
    var elVazio = document.getElementById('b-vazio');
    var elVenda = document.getElementById('b-venda');
    var elVendaSub = document.getElementById('b-venda-sub');
    var elProps = document.getElementById('b-props');
    var elConta = document.getElementById('b-conta');
    var elRecibo = elConta.parentNode;
    var elAdd = document.getElementById('b-add');
    var elCriar = document.getElementById('b-criar');
    var elAviso = document.getElementById('b-aviso');
    var elEstoque = document.getElementById('b-estoque');
    var elEstoqueTotal = document.getElementById('b-estoque-total');
    var elCompras = document.getElementById('b-compras');
    var elTotal = document.getElementById('b-compras-total');
    var TODAS_CORES = RAMOS_DB.map(function (r) { return r.id; });
    var SEL_KEY = 'curandeiro-botica-sel';
    var REC_KEY = 'curandeiro-botica-recentes';

    var atual = null;
    var qtd = 1;
    var recentes = [];
    try {
      atual = localStorage.getItem(SEL_KEY);
      recentes = JSON.parse(localStorage.getItem(REC_KEY) || '[]').filter(function (id) { return receitaById(id); }).slice(0, 5);
    } catch (e) {}
    var link = lerLink();
    if (receitaById(link.r)) { atual = link.r; qtd = Math.max(1, Math.min(999, Math.floor(num(link.q, 1)))); elQtd.value = qtd; }
    if (!receitaById(atual)) atual = null;
    BOTICA_ESCOLHER = function (id) { escolher(id); };
    BOTICA_SEL = function () { return atual ? { id: atual, qtd: qtd, opts: opcoesCalculo(atual) } : null; };
    var elPlano = document.getElementById('b-plano');
    var elOrc = document.getElementById('b-orcamento');
    var elOrcTxt = document.getElementById('b-orc-txt');
    var elDias = document.getElementById('b-dias');
    elOrc.addEventListener('change', function () { ESTADO.orcamento = Math.max(0, Math.min(1e7, num(elOrc.value, 0))); salvarEstado(); });

    function opcoesCalculo(id) {
      return {
        nivel: ESTADO.nivelCurandeiro,
        escolhas: ESTADO.escolhas,
        bases: ESTADO.bases,
        base: id ? ESTADO.bases[id] : undefined,
        rc: ESTADO.regrasCasa,
        artesao: ESTADO.artesao
      };
    }

    function pill(cor, n) {
      return '<span class="ramo-pill"><span class="ramo-dot ramo-' + cor + '"></span>' + (n ? n + '× ' : '') + RAMOS_MAP[cor].nome + '</span>';
    }

    function ehDoCurandeiro(r) { return CURANDEIRO_RECEITAS.indexOf(r) >= 0; }

    function rotuloOrigem(r) {
      if (r.homebrew) return 'Homebrew da mesa';
      if (r.arquetipo) return arquetipoById(r.arquetipo).nome;
      return ehDoCurandeiro(r) ? 'Curandeiro' : 'Herbalismo geral';
    }

    function disponiveis() {
      var base = ESTADO.modoProgressao ? receitasDisponiveis(ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro) : CURANDEIRO_RECEITAS.concat(HERBAL_DB);
      return base.filter(function (r) {
        if (ESTADO.filtro === 'curandeiro') return ehDoCurandeiro(r);
        if (ESTADO.filtro === 'gerais') return !ehDoCurandeiro(r);
        return true;
      });
    }

    function escolher(id) {
      atual = id;
      safeStorageSet(SEL_KEY, id || '');
      if (id) {
        recentes = [id].concat(recentes.filter(function (x) { return x !== id; })).slice(0, 5);
        safeStorageSet(REC_KEY, JSON.stringify(recentes));
      }
      avisar('');
      render();
    }

    var combo = createCombo({
      placeholder: 'Buscar receita (ex.: fôlego, cura, veneno, antídoto)',
      labelId: 'b-combo-label',
      openOnFocus: true,
      openEmpty: true,
      search: function (q) {
        var nq = normalizeSearch(q);
        return disponiveis().filter(function (r) {
          return !nq || normalizeSearch(r.nome + ' ' + r.efeito + ' ' + (r.categoria || '')).indexOf(nq) >= 0;
        });
      },
      group: function (r) {
        return { key: rotuloOrigem(r), tier: r.arquetipo ? 'A' : ehDoCurandeiro(r) ? 'B' : 'C' };
      },
      meta: function (r) {
        var c = custoReceita(r.id, opcoesCalculo(r.id));
        return fmtMoeda(c.custoPo) + (r.nivel > 1 ? ' · ' + r.nivel + 'º nível' : '');
      },
      emptyText: 'Nenhuma receita com esse nome neste nível.',
      restore: function () { return atual ? receitaById(atual).nome : ''; },
      onPick: function (r) { escolher(r.id); },
      onClear: function () { escolher(null); }
    });
    document.getElementById('b-combo-wrap').appendChild(combo);

    // Escolhas da receita: cor de "qualquer"/"X ou Y" e a base do Diluído e das Melhoradas
    function renderEscolhas(r) {
      var html = [];
      r.ramos.forEach(function (ing) {
        if ((ing.id && ing.id !== 'qualquer') || coresDiferentes(ing)) return;
        var possiveis = ing.opcoes || TODAS_CORES;
        var sel = possiveis.indexOf(ESTADO.escolhas[r.id]) >= 0 ? ESTADO.escolhas[r.id] : ramoMaisBarato(possiveis);
        var ops = possiveis.map(function (c) {
          var rotulo = RAMOS_MAP[c].nome + (r.id === 'anestesico' ? ' (' + ANESTESICO_RAMOS[c].join(', ') + ')' : '');
          return '<option value="' + c + '"' + (c === sel ? ' selected' : '') + '>' + rotulo + '</option>';
        }).join('');
        html.push('<div class="field-group"><label>' + ing.qtd + '× ' + (ing.label ? ing.label.replace(/^\d+ /, '') : ing.opcoes ? 'ramo à escolha' : 'ramo de qualquer cor') + '</label>' +
          '<select data-escolha="' + r.id + '">' + ops + '</select></div>');
      });
      if (r.baseCategoria) {
        var ops = basesPossiveis(r.baseCategoria, ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro).map(function (b) {
          return '<option value="' + b.id + '"' + (ESTADO.bases[r.id] === b.id ? ' selected' : '') + '>' + b.nome + '</option>';
        }).join('');
        html.push('<div class="field-group"><label>' + (r.baseCategoria === 'cura' ? 'Poção de cura usada como base' : 'Veneno usado como base') + '</label>' +
          '<select data-base="' + r.id + '"><option value="">Escolha…</option>' + ops + '</select></div>');
      }
      elEsc.innerHTML = html.join('');
      elEscWrap.hidden = !html.length;
      Array.prototype.forEach.call(elEsc.querySelectorAll('select'), function (s) { vestirSelect(s); });
    }

    function renderAtalhos() {
      var favs = ESTADO.favoritos.receitas;
      var ids = favs.concat(recentes.length ? recentes : disponiveis().slice(0, 4).map(function (r) { return r.id; }))
        .filter(function (id, i, a) { return a.indexOf(id) === i && receitaById(id); }).slice(0, Math.max(6, favs.length));
      elAtalhos.innerHTML = ids.map(function (id) {
        return '<button type="button" class="btn-chip' + (id === atual ? ' active' : '') + '" data-pick="' + id + '">' + (favs.indexOf(id) >= 0 ? '★ ' : '') + receitaById(id).nome + '</button>';
      }).join('');
      var fav = atual && favs.indexOf(atual) >= 0;
      elFav.textContent = fav ? '★ Favorita' : 'Favoritar';
      elFav.setAttribute('aria-pressed', fav ? 'true' : 'false');
    }

    function renderFiltro() {
      Array.prototype.forEach.call(elFiltro.querySelectorAll('[data-filtro]'), function (b) {
        var on = b.getAttribute('data-filtro') === ESTADO.filtro;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }

    function propChip(k, v) {
      return '<span class="prop-chip"><span class="p-k">' + k + '</span><span class="p-v">' + v + '</span></span>';
    }

    function bRow(label, valor, total) {
      return '<div class="b-row' + (total ? ' b-final' : '') + '"><span class="b-label">' + label + '</span><span class="b-value">' + valor + '</span></div>';
    }

    function renderReceita() {
      var r = atual && receitaById(atual);
      var livre = r && receitasDisponiveis(ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro).indexOf(r) >= 0;
      elAdd.disabled = elCriar.disabled = !r;
      renderArtesao();
      if (!r) {
        renderOrigem(null);
        elInfo.textContent = '';
        elEscWrap.hidden = true;
        elDetalhe.innerHTML = '<p class="mao-obra-note">Escolha uma receita na busca para ver os ramos e o efeito.</p>';
        elCusto.innerHTML = htmlMoeda(0);
        elVazio.textContent = 'Nenhuma receita escolhida.';
        elVazio.hidden = false;
        elVenda.textContent = '—';
        elVendaSub.textContent = '';
        elProps.innerHTML = '';
        elConta.innerHTML = '';
        elRecibo.hidden = true;
        return;
      }
      elVazio.hidden = true;
      elRecibo.hidden = false;
      var c = custoReceita(r.id, opcoesCalculo(r.id));
      var mult = multCompra(opcoesCalculo(r.id));
      var info = [rotuloOrigem(r), r.kit === 'venenos' ? 'Kit de Venenos' : 'Kit de Herbalismo', r.pagina ? 'p. ' + r.pagina : 'p. 149 e 150'];
      if (!livre) info.unshift('Ainda bloqueada neste nível');
      elInfo.textContent = info.join(' · ');
      renderEscolhas(r);

      // Painel da direita
      var custo = custoPorOrigem(r, c.custoPo, qtd, ESTADO.origemRamos, mult);
      if (custo === null) elCusto.textContent = 'sem preço no livro';
      else elCusto.innerHTML = htmlMoeda(custo);
      renderOrigem(r);
      if (r.preco) { elVenda.innerHTML = htmlMoeda(r.preco * qtd); elVendaSub.textContent = qtd > 1 ? '(' + qtd + ' unidades)' : ''; }
      else if (r.precoRegra) { elVenda.textContent = r.precoRegra; elVendaSub.textContent = ''; }
      else { elVenda.textContent = 'sem preço no livro'; elVendaSub.textContent = ''; }
      var props = [propChip('Ramos', c.totalRamos * qtd)];
      if (r.nivel) props.push(propChip('Nível', r.nivel + 'º'));
      if (r.tipo) props.push(propChip('Tipo', r.tipo));
      if (r.cd) props.push(propChip('CD', r.cd));
      elProps.innerHTML = props.join('');

      var linhas = Object.keys(c.ramos).map(function (cor) {
        var n = c.ramos[cor] * qtd;
        return bRow(n + '× ' + RAMOS_MAP[cor].nome + ' (' + fmtMoeda(RAMOS_MAP[cor].preco * mult) + ' cada)', fmtMoeda(n * RAMOS_MAP[cor].preco * mult));
      });
      if (c.cadeia.length > 1) linhas.push(bRow('Inclui a base', c.cadeia.slice(1).map(function (id) { return receitaById(id).nome; }).join(' ← ')));
      linhas.push(bRow('Total em ramos', fmtMoeda(c.custoPo * qtd), true));
      elConta.innerHTML = linhas.join('') + (c.baseIndefinida ? '<p class="mao-obra-note">Escolha a base para somar o custo dela.</p>' : '');

      // Detalhe abaixo do painel
      var ing = r.ramos.map(function (x) {
        if (x.id && x.id !== 'qualquer') return pill(x.id, x.qtd);
        if (coresDiferentes(x)) return '<span class="ramo-pill">' + x.qtd + ' cores diferentes</span>';
        var cor = (x.opcoes || TODAS_CORES).indexOf(ESTADO.escolhas[r.id]) >= 0 ? ESTADO.escolhas[r.id] : ramoMaisBarato(x.opcoes || TODAS_CORES);
        return pill(cor, x.qtd);
      });
      var base = r.base || BASE_HERBAL[r.id] || (r.baseCategoria && ESTADO.bases[r.id]);
      if (base) ing.push('<span class="ramo-pill">+ ' + receitaById(base).nome + '</span>');
      else if (r.extraText) ing.push('<span class="ramo-pill">' + r.extraText + '</span>');
      elDetalhe.innerHTML = '<h3 class="vant-nome">' + r.nome + '</h3><div class="b-pills">' + ing.join('') + '</div><p class="vant-efeito">' + r.efeito + '</p>';
    }

    // Estoque igual ao da Oficina e da Cozinha: − / + / +2 (forragear) por cor e filtros
    var filtroEstoque = 'todos';
    function temRaiz() { return ESTADO.nivelCurandeiro >= RAMO_MARROM.nivel; }
    function mudarEstoque(cor, d) {
      ESTADO.estoque[cor] = Math.max(0, Math.min(99999, (ESTADO.estoque[cor] || 0) + d));
      salvarEstado();
    }
    function renderEstoque() {
      var total = 0;
      var faltam = {};
      if (filtroEstoque === 'faltam') {
        listaCompras(ESTADO.lista, ESTADO.estoque, opcoesCalculo()).linhas.forEach(function (x) { if (x.falta) faltam[x.cor] = x.falta; });
      }
      var html = '';
      RAMOS_DB.forEach(function (r) {
        var v = ESTADO.estoque[r.id] || 0;
        total += v;
        if (filtroEstoque === 'mochila' && v <= 0) return;
        if (filtroEstoque === 'faltam' && !faltam[r.id]) return;
        html += '<div class="forj-ramo-stock"><span class="forj-ramo-stock-name"><span class="ramo-dot ramo-' + r.id + '"></span>' + r.nome + '</span>' +
          '<span class="forj-ramo-stock-ctrl">' +
          '<button type="button" class="li-qty-btn" data-est="' + r.id + '" data-d="-1" aria-label="Remover 1 ramo ' + r.nome + '"' + (v <= 0 ? ' disabled' : '') + '>−</button>' +
          '<span class="forj-ramo-stock-val">' + v + '</span>' +
          '<button type="button" class="li-qty-btn" data-est="' + r.id + '" data-d="1" aria-label="Adicionar 1 ramo ' + r.nome + '">+</button>' +
          '<button type="button" class="li-qty-btn li-qty-btn-wide" data-est="' + r.id + '" data-d="' + HERBALISMO_CURANDEIRO.ramosPorForrageio + '" title="Forragear: +' + HERBALISMO_CURANDEIRO.ramosPorForrageio + ' ramos por sucesso (Curandeiro, p. 45)' + (temRaiz() ? ' e +1 Marrom (Raiz, p. 48)' : '') + '" aria-label="Forragear +' + HERBALISMO_CURANDEIRO.ramosPorForrageio + ' ramos ' + r.nome + '">+' + HERBALISMO_CURANDEIRO.ramosPorForrageio + '</button>' +
          '</span></div>';
      });
      var vm = ESTADO.estoque.marrom || 0;
      total += vm;
      if ((temRaiz() || vm) && (filtroEstoque === 'todos' || (filtroEstoque === 'mochila' && vm))) {
        html += '<div class="forj-ramo-stock"><span class="forj-ramo-stock-name" title="Raiz (p. 48): 1 por forrageio bem-sucedido, substitui qualquer cor numa receita, não se compra"><span class="ramo-dot ramo-marrom"></span>Marrom</span>' +
          '<span class="forj-ramo-stock-ctrl">' +
          '<button type="button" class="li-qty-btn" data-est="marrom" data-d="-1" aria-label="Remover 1 ramo Marrom"' + (vm <= 0 ? ' disabled' : '') + '>−</button>' +
          '<span class="forj-ramo-stock-val">' + vm + '</span>' +
          '<button type="button" class="li-qty-btn" data-est="marrom" data-d="1" aria-label="Adicionar 1 ramo Marrom">+</button>' +
          '</span></div>';
      }
      elEstoque.innerHTML = html || '<p class="mao-obra-note" style="grid-column:1/-1">' +
        (filtroEstoque === 'mochila' ? 'Nenhum ramo na mochila ainda.' : 'Nenhum ramo faltando para a Lista.') + '</p>';
      elEstoqueTotal.textContent = total + (total === 1 ? ' ramo' : ' ramos');
    }
    elEstoque.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-est]');
      if (!b) return;
      var d = Number(b.getAttribute('data-d'));
      // o +4 é um forrageio: com a Raiz ele também traz 1 marrom
      if (d === HERBALISMO_CURANDEIRO.ramosPorForrageio && temRaiz()) ESTADO.estoque.marrom = Math.min(99999, (ESTADO.estoque.marrom || 0) + 1);
      mudarEstoque(b.getAttribute('data-est'), d);
    });
    document.getElementById('b-estoque-chips').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-herbf]');
      if (!b) return;
      filtroEstoque = b.getAttribute('data-herbf');
      Array.prototype.forEach.call(this.querySelectorAll('[data-herbf]'), function (x) {
        var on = x === b;
        x.classList.toggle('active', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      renderEstoque();
    });
    montarRamosMesa(document.getElementById('b-ramos-mesa'), function (lista, texto, forrageio) {
      var raiz = forrageio && temRaiz();
      guardarDesfazer(texto + (raiz ? ' e 1 Marrom' : ''));
      lista.forEach(function (x) { ESTADO.estoque[x.id] = Math.min(99999, (ESTADO.estoque[x.id] || 0) + x.qtd); });
      if (raiz) ESTADO.estoque.marrom = Math.min(99999, (ESTADO.estoque.marrom || 0) + 1);
      salvarEstado();
      return raiz ? ' A Raiz trouxe também 1 ramo Marrom.' : '';
    }, { qtd: HERBALISMO_CURANDEIRO.ramosPorForrageio, teste: 'Medicina, Natureza ou Sobrevivência', pagina: HERBALISMO_CURANDEIRO.pagina });
    desenharTabelaRamos(document.getElementById('b-ramos-tabela'));
    document.getElementById('b-estoque-zerar').addEventListener('click', function () {
      if (!Object.keys(ESTADO.estoque).some(function (c) { return ESTADO.estoque[c]; })) return;
      guardarDesfazer('Zerou o estoque de ramos');
      Object.keys(ESTADO.estoque).forEach(function (c) { ESTADO.estoque[c] = 0; });
      salvarEstado();
    });

    // Origem dos ramos
    var elOrigem = document.getElementById('b-origem');
    var elOrigemBar = document.getElementById('b-origem-bar');
    var elOrigemMsg = document.getElementById('b-origem-msg');
    var ROTULO_ORIGEM = { 'comprar-ramos': 'Custo dos ramos', forragear: 'Custo (ramos forrageados)', estoque: 'Custo (ramos do estoque)', 'comprar-pronto': 'Comprar pronto' };
    elOrigem.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-origem]');
      if (!b) return;
      ESTADO.origemRamos = b.getAttribute('data-origem');
      salvarEstado();
    });
    document.getElementById('b-descontar').addEventListener('click', function () { if (atual) criar({ id: atual, qtd: qtd }); });
    var elArtesao = document.getElementById('b-artesao');
    elArtesao.addEventListener('click', function () { ESTADO.artesao = !ESTADO.artesao; salvarEstado(); });
    function renderArtesao() {
      elArtesao.setAttribute('aria-checked', ESTADO.artesao ? 'true' : 'false');
      document.getElementById('b-artesao-nome').textContent = 'Talento Artesão (−' + getArtesaoDesconto(ESTADO.regrasCasa) + '%)';
    }

    function renderOrigem(r) {
      Array.prototype.forEach.call(elOrigem.querySelectorAll('[data-origem]'), function (b) {
        var on = b.getAttribute('data-origem') === ESTADO.origemRamos;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      elCustoRotulo.textContent = ROTULO_ORIGEM[ESTADO.origemRamos];
      elOrigemBar.hidden = !(r && ESTADO.origemRamos === 'estoque');
      if (elOrigemBar.hidden) return;
      var f = criarDoEstoque(ESTADO.estoque, { id: r.id, qtd: qtd }, opcoesCalculo()).faltando || [];
      elOrigemBar.classList.toggle('is-warn', f.length > 0);
      elOrigemMsg.textContent = f.length
        ? (f.length === 1 && f[0].falta === 1 ? 'Falta ' : 'Faltam ') + f.map(function (x) { return x.falta + ' ' + RAMOS_MAP[x.cor].nome; }).join(', ') + ' no estoque.'
        : 'O estoque tem os ramos para ' + qtd + '× ' + r.nome + '.';
      document.getElementById('b-descontar').disabled = f.length > 0;
    }

    function renderCompras() {
      if (!ESTADO.lista.length) {
        elCompras.innerHTML = '<li class="mao-obra-note">Nada na lista. Escolha uma receita e use "Adicionar à lista".</li>';
        elTotal.innerHTML = '';
        elPlano.hidden = true;
        return;
      }
      elCompras.innerHTML = ESTADO.lista.map(function (it, i) {
        var r = receitaById(it.id);
        var c = custoReceita(it.id, opcoesCalculo(it.id));
        return '<li class="lista-item' + (it.feito ? ' done' : '') + '">' +
          (it.feito ? '<button type="button" class="li-check" aria-pressed="true" disabled aria-label="' + r.nome + ' já criado" title="Já criado">' + ICON_CHECK + '</button>'
            : '<button type="button" class="li-check" data-criar="' + i + '" aria-pressed="false" aria-label="Criar ' + r.nome + ' com os ramos do estoque" title="Criar do estoque"></button>') +
          '<div class="li-info"><span class="li-nome">' + r.nome + '</span>' +
          '<span class="li-sub">' + c.totalRamos * it.qtd + ' ramos · ' + rotuloOrigem(r) + '</span>' +
          '<span class="li-qty"><button type="button" class="li-qty-btn" data-menos="' + i + '" aria-label="Menos uma"' + (it.qtd <= 1 ? ' disabled' : '') + '>−</button>' +
          '<span class="li-qty-val">' + it.qtd + '</span>' +
          '<button type="button" class="li-qty-btn" data-mais="' + i + '" aria-label="Mais uma"' + (it.qtd >= 999 ? ' disabled' : '') + '>+</button></span></div>' +
          '<div class="li-nums"><span class="li-valor">' + fmtMoeda(c.custoPo * it.qtd) + '</span></div>' +
          '<button type="button" class="btn-remove" data-rem="' + i + '" aria-label="Tirar ' + r.nome + ' da lista">' + ICON_X + '</button>' +
          '</li>';
      }).join('');
      var l = listaCompras(ESTADO.lista, ESTADO.estoque, opcoesCalculo());
      var faltam = l.linhas.filter(function (x) { return x.falta; });
      elTotal.innerHTML = '<span class="lt-label">Para comprar o que falta</span><span class="lt-valor">' + fmtMoeda(l.custoFalta) + '</span>' +
        '<span class="lt-horas">' + (faltam.length ? 'Falta: ' + faltam.map(function (x) { return x.falta + ' ' + RAMOS_MAP[x.cor].nome; }).join(', ') : 'O estoque cobre tudo.') + '</span>' +
        (l.marromUsado ? '<span class="lt-horas">O ramo marrom do estoque cobre ' + l.marromUsado + (l.marromUsado > 1 ? ' ramos' : ' ramo') + ' (Raiz, p. 48).</span>' : '') +
        (l.baseIndefinida ? '<span class="lt-horas">Alguma receita da lista ainda está sem base escolhida.</span>' : '');
      renderPlano(l.custoFalta);
    }

    // Orçamento (ou o saldo da Carteira, sem orçamento) e quantos dias de preparo a lista pede
    function renderPlano(custo) {
      elPlano.hidden = false;
      if (document.activeElement !== elOrc) elOrc.value = ESTADO.orcamento || '';
      var usaCarteira = !ESTADO.orcamento;
      var o = orcamentoLista(usaCarteira ? totalPcCarteira(ESTADO.carteira) / 100 : ESTADO.orcamento, custo);
      var fonte = usaCarteira ? 'A Carteira' : 'O orçamento';
      elOrcTxt.textContent = !custo ? 'Nada para comprar.' : o.cabe ? fonte + ' cobre a compra e sobram ' + fmtMoeda(o.sobra) + '.' : fonte + ' não cobre: faltam ' + fmtMoeda(o.falta) + '.';
      var d = planejarDias(ESTADO.lista, ESTADO.regrasCasa);
      elDias.textContent = 'Preparo: ' + d.unidades + (d.unidades > 1 ? ' itens' : ' item') + ' × 1 minuto = ' + (d.minutos >= 60 ? Math.floor(d.minutos / 60) + ' h ' + (d.minutos % 60 ? d.minutos % 60 + ' min' : '') : d.minutos + ' min') +
        ', ' + d.dias + (d.dias > 1 ? ' dias' : ' dia') + ' de ' + d.horasDia + ' horas.';
    }

    function render() {
      renderFiltro();
      renderAtalhos();
      combo._sync();
      renderReceita();
      renderEstoque();
      renderCompras();
    }

    function avisar(txt) { elAviso.textContent = txt; }

    // Eventos
    elAtalhos.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-pick]');
      if (b) escolher(b.getAttribute('data-pick'));
    });
    elFiltro.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-filtro]');
      if (!b) return;
      ESTADO.filtro = b.getAttribute('data-filtro');
      salvarEstado();
    });
    function mudarQtd(v) {
      qtd = Math.max(1, Math.min(999, Math.floor(num(v, 1))));
      elQtd.value = qtd;
      renderReceita();
    }
    elQtd.addEventListener('change', function () { mudarQtd(elQtd.value); });
    document.getElementById('b-qtd-presets').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-qtd]');
      if (b) mudarQtd(b.getAttribute('data-qtd'));
    });
    document.getElementById('b-link').addEventListener('click', function () {
      if (!atual) { elAviso.textContent = 'Escolha uma receita primeiro.'; return; }
      copiarLink('r=' + encodeURIComponent(atual) + '&q=' + qtd, elAviso);
    });
    // Comparar A vs B: A fica fixa enquanto a pessoa troca a receita atual (B)
    var compA = null;
    var compDlg = document.getElementById('comparador-dialog');
    var compGrid = document.getElementById('comp-grid');
    function resumoComp(id) {
      var r = receitaById(id);
      var c = custoReceita(id, opcoesCalculo(id));
      var venda = r.preco ? r.preco * qtd : null;
      return { r: r, c: c, venda: venda, lucro: venda == null ? null : venda - c.custoPo * qtd };
    }
    function colunaComp(rotulo, x) {
      var ramos = Object.keys(x.c.ramos).map(function (cor) { return pill(cor, x.c.ramos[cor] * qtd); }).join(' ');
      return '<div class="diag-box"><h3>' + rotulo + ': ' + x.r.nome + '</h3>' +
        bRow('Custo dos ramos', fmtMoeda(x.c.custoPo * qtd)) +
        bRow('Vende por', x.venda == null ? 'sem preço no livro' : fmtMoeda(x.venda)) +
        bRow('Lucro', x.lucro == null ? '—' : (x.lucro < 0 ? '−' : '') + fmtMoeda(Math.abs(x.lucro))) +
        bRow('Ramos', '<span class="b-pills">' + ramos + '</span>') +
        (x.r.nivel ? bRow('Nível', x.r.nivel + 'º') : '') + '</div>';
    }
    function renderComp() {
      if (!compA || !receitaById(compA)) { compGrid.innerHTML = '<p class="mao-obra-note">Escolha uma receita e fixe como A. Depois troque a receita na busca para comparar.</p>'; return; }
      compGrid.innerHTML = colunaComp('A', resumoComp(compA)) + (atual ? colunaComp('B', resumoComp(atual)) : '<p class="mao-obra-note">Escolha outra receita na busca para ser a B.</p>');
    }
    document.getElementById('b-comparar').addEventListener('click', function () { if (!compA) compA = atual; renderComp(); compDlg.showModal(); });
    document.getElementById('comparador-close').addEventListener('click', function () { compDlg.close(); });
    document.getElementById('comp-fixar-a').addEventListener('click', function () { compA = atual; renderComp(); });

    document.getElementById('b-limpar').addEventListener('click', function () { qtd = 1; elQtd.value = 1; escolher(null); });

    elEsc.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.hasAttribute('data-escolha')) ESTADO.escolhas[t.getAttribute('data-escolha')] = t.value;
      else if (t.hasAttribute('data-base')) {
        if (t.value) ESTADO.bases[t.getAttribute('data-base')] = t.value;
        else delete ESTADO.bases[t.getAttribute('data-base')];
      } else return;
      salvarEstado();
    });

    elAdd.addEventListener('click', function () {
      if (!atual) return;
      var it = ESTADO.lista.filter(function (x) { return x.id === atual; })[0];
      if (it) it.qtd = Math.min(999, it.qtd + qtd);
      else ESTADO.lista.push({ id: atual, qtd: qtd });
      avisar(qtd + '× ' + receitaById(atual).nome + ' entrou na lista.');
      salvarEstado();
    });

    function criar(item, depois) {
      var nome = receitaById(item.id).nome;
      if (ramosDaReceita(item.id, opcoesCalculo(item.id)).baseIndefinida) { avisar('Escolha a base de ' + nome + ' antes de criar.'); return; }
      var res = criarDoEstoque(ESTADO.estoque, item, opcoesCalculo());
      if (!res.ok) {
        avisar('Faltam ramos para ' + nome + ': ' + res.faltando.map(function (f) { return f.falta + ' ' + RAMOS_MAP[f.cor].nome; }).join(', ') + '.');
        return;
      }
      guardarDesfazer('Criou ' + item.qtd + '× ' + nome);
      ESTADO.estoque = res.estoque;
      if (depois) depois();
      registrarSessao('Criou ' + item.qtd + '× ' + nome);
      avisar(item.qtd + '× ' + nome + ' criado. Os ramos saíram do estoque.');
      salvarEstado();
    }
    elCriar.addEventListener('click', function () { if (atual) criar({ id: atual, qtd: qtd }); });

    document.getElementById('b-comprar').addEventListener('click', function () {
      var r = comprarFaltantes(ESTADO, opcoesCalculo());
      if (!r.ok) {
        avisar(r.motivo === 'saldo' ? 'A Carteira não tem ' + fmtMoeda(r.custo) + '. Lance uma entrada na Carteira, na Ficha.' : 'Nada a comprar.');
        return;
      }
      guardarDesfazer('Comprou ramos por ' + fmtMoeda(r.custo));
      ESTADO.estoque = r.estoque;
      ESTADO.carteira = r.carteira;
      registrarSessao('Comprou ramos por ' + fmtMoeda(r.custo));
      avisar('Comprados ' + r.comprados.map(function (x) { return x.falta + ' ' + RAMOS_MAP[x.cor].nome; }).join(', ') + ' por ' + fmtMoeda(r.custo) + '.');
      salvarEstado();
    });
    elFav.addEventListener('click', function () {
      if (!atual) { avisar('Escolha uma receita primeiro.'); return; }
      var f = ESTADO.favoritos.receitas;
      var i = f.indexOf(atual);
      if (i >= 0) f.splice(i, 1);
      else if (f.length >= 12) { avisar('Limite de 12 receitas favoritas.'); return; }
      else f.push(atual);
      salvarEstado();
    });
    document.getElementById('b-limpar-feitos').addEventListener('click', function () {
      var n = ESTADO.lista.filter(function (it) { return it.feito; }).length;
      if (!n) { avisar('Nada concluído na lista.'); return; }
      ESTADO.lista = ESTADO.lista.filter(function (it) { return !it.feito; });
      avisar(n + (n > 1 ? ' receitas concluídas saíram' : ' receita concluída saiu') + ' da lista.');
      salvarEstado();
    });
    document.getElementById('b-copiar').addEventListener('click', function () {
      if (!atual) { avisar('Escolha uma receita primeiro.'); return; }
      copiarTexto(textoResultadoReceita(atual, qtd, opcoesCalculo(atual)), elAviso, 'Resultado copiado.');
    });
    document.getElementById('b-limpar-lista').addEventListener('click', function () {
      if (!ESTADO.lista.length) return;
      ESTADO.lista = [];
      salvarEstado();
    });

    elCompras.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      var i;
      if (b.hasAttribute('data-rem')) { ESTADO.lista.splice(+b.getAttribute('data-rem'), 1); salvarEstado(); return; }
      if (b.hasAttribute('data-mais') || b.hasAttribute('data-menos')) {
        i = +(b.getAttribute('data-mais') || b.getAttribute('data-menos'));
        ESTADO.lista[i].qtd = Math.max(1, Math.min(999, ESTADO.lista[i].qtd + (b.hasAttribute('data-mais') ? 1 : -1)));
        salvarEstado();
        return;
      }
      if (b.hasAttribute('data-criar')) {
        i = +b.getAttribute('data-criar');
        if (ESTADO.lista[i] && !ESTADO.lista[i].feito) criar(ESTADO.lista[i], function () { ESTADO.lista[i].feito = true; });
      }
    });

    // Hemograma: tabela fixa
    document.getElementById('b-hemograma').innerHTML = HEMOGRAMA_ANALISES.map(function (h) {
      return bRow(pill(h.ramo, 1), h.revela);
    }).join('');

    aoMudarEstado(render);
    render();
  })();
