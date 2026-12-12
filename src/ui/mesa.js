  // Na mesa: Desfazer, Modo Sessão, Modo Combate, busca Ctrl+K, Dividir saque e o Guia com prints.
  // A Botica e a Enfermaria publicam escolher(id) nestas duas funções para o Combate e a busca.
  var BOTICA_ESCOLHER = BOTICA_ESCOLHER || function () {};
  var ENFERMARIA_ESCOLHER = ENFERMARIA_ESCOLHER || function () {};
  var DESFAZER = null;

  function abrirAba(id) { document.querySelector('#abas [data-aba="' + id + '"]').click(); }

  // Guarda o personagem como estava antes de uma ação que gasta kit, ramos ou dinheiro
  function guardarDesfazer(rotulo) {
    DESFAZER = { perfil: PERFIS.ativo, estado: JSON.stringify(ESTADO), rotulo: rotulo };
    var t = document.getElementById('toast');
    document.getElementById('toast-txt').textContent = rotulo + '.';
    t.classList.add('show');
    clearTimeout(guardarDesfazer.timer);
    guardarDesfazer.timer = setTimeout(function () { t.classList.remove('show'); }, 8000);
  }

  function desfazer() {
    var d = DESFAZER;
    document.getElementById('toast').classList.remove('show');
    if (!d) return;
    DESFAZER = null;
    var p = PERFIS.perfis.filter(function (x) { return x.id === d.perfil; })[0];
    if (!p) return;
    p.estado = carregarEstado(JSON.parse(d.estado));
    if (d.perfil === PERFIS.ativo) ESTADO = p.estado;
    salvarEstado();
    document.getElementById('f-dica').textContent = 'Desfeito: ' + d.rotulo + '.';
  }

  function registrarSessao(txt) {
    if (ESTADO.sessao) ESTADO.sessao.log = ESTADO.sessao.log.concat(txt).slice(-200);
  }

  (function () {
    var elDica = document.getElementById('f-dica');
    document.getElementById('toast-desfazer').addEventListener('click', desfazer);

    // Modo Sessão: foto no começo, resumo pronto para o Discord no fim
    var btnSessao = document.getElementById('sessao-btn');
    function syncSessao() {
      btnSessao.textContent = ESTADO.sessao ? 'Encerrar sessão' : 'Iniciar sessão';
      btnSessao.classList.toggle('btn-strong', !!ESTADO.sessao);
      btnSessao.setAttribute('aria-pressed', ESTADO.sessao ? 'true' : 'false');
    }
    btnSessao.addEventListener('click', function () {
      if (!ESTADO.sessao) {
        ESTADO.sessao = fotoSessao(ESTADO);
        elDica.textContent = 'Sessão iniciada. No fim, encerre para copiar o resumo.';
      } else {
        var r = resumoSessao(ESTADO.sessao, ESTADO);
        ESTADO.sessao = null;
        registrarDiario('Sessão de ' + new Date().toLocaleDateString('pt-BR'), r.linha);
        copiarTexto(r.discord, elDica, r.linha + ' Resumo copiado.');
      }
      salvarEstado();
    });
    aoMudarEstado(syncSessao);
    syncSessao();

    // Dividir saque: lança só a sua parte na Carteira
    document.getElementById('x-saque-btn').addEventListener('click', function () {
      var elTotal = document.getElementById('x-saque');
      var n = Number(document.getElementById('x-saque-n').value);
      var d = dividirSaque(num(elTotal.value, 0), n);
      var aviso = document.getElementById('x-aviso') || elDica;
      if (!d.partePc) { aviso.textContent = 'Digite o total do saque.'; return; }
      var r = lancarCarteira(ESTADO.carteira, d.partePc / 100, 'Saque dividido por ' + d.pessoas);
      if (!r.ok) { aviso.textContent = 'Nada a lançar.'; return; }
      guardarDesfazer('Saque dividido por ' + d.pessoas);
      ESTADO.carteira = r.carteira;
      registrarSessao('Saque dividido por ' + d.pessoas + ': +' + fmtMoeda(d.partePc / 100));
      elTotal.value = '';
      aviso.textContent = 'Sua parte: +' + fmtMoeda(d.partePc / 100) + (d.sobraPc ? ' (sobram ' + d.sobraPc + ' PC para o grupo decidir).' : '.');
      salvarEstado();
    });

    // Modo Combate
    var dlgC = document.getElementById('combate-dialog');
    var elCorpo = document.getElementById('combate-body');
    var elCAviso = document.getElementById('combate-aviso');
    var comb = { rodada: 1, hemostasia: false, hemorragia: 1 };
    function libera(n) { return !ESTADO.modoProgressao || ESTADO.nivelCurandeiro >= n; }
    function renderCombate() {
      var pac = ESTADO.pacientes.filter(function (p) { return p.id === ESTADO.pacienteAtual; })[0];
      var rapidos = CURANDEIRO_HABILIDADES.filter(function (h) { return /^Ação/.test(h.tempo) && h.id !== 'consulta_gratis' && libera(h.nivel); });
      var hema = ESTADO.arquetipoCurandeiro === 'hematologista' || !ESTADO.modoProgressao;
      var html =
        '<div class="comb-linha"><span>Rodada <span class="comb-num" id="comb-rodada">' + comb.rodada + '</span></span>' +
        '<span><button type="button" class="btn-ghost" data-c="menos" aria-label="Rodada anterior">−</button> <button type="button" class="btn-ghost btn-strong" data-c="mais">Próxima rodada</button></span></div>' +
        '<div class="comb-linha"><span>Paciente: <strong>' + (pac ? esc(pac.nome) : 'nenhum (escolha na Enfermaria)') + '</strong></span>' +
        '<span>Kit: <span class="comb-num" id="comb-kit">' + ESTADO.kitUsos + '</span> <button type="button" class="btn-ghost" data-c="kit">−1 do kit</button></span></div>' +
        '<h3 class="tut-step-title">Tratamentos de ação e ação bônus</h3><div class="comb-trat">' +
        rapidos.map(function (h) { return '<button type="button" class="btn-ghost" data-hab="' + h.id + '">' + h.nome + ' <small>· ' + h.tempo + '</small></button>'; }).join('') + '</div>';
      if (hema && libera(11)) {
        html += '<h3 class="tut-step-title">Hematologista</h3>' +
          '<label class="comb-linha"><span>Hemostasia mantida (gasta a ação a cada turno)</span><input type="checkbox" data-c="hemostasia"' + (comb.hemostasia ? ' checked' : '') + '></label>';
        if (libera(18)) html += '<div class="comb-linha"><span>Hemorragia: <span class="comb-num" id="comb-hemo">' + danoHemorragia(comb.hemorragia) + '</span> por turno</span>' +
          '<span><button type="button" class="btn-ghost" data-c="hemo-menos" aria-label="Diminuir hemorragia">−</button> <button type="button" class="btn-ghost" data-c="hemo-mais">+1d6 (ação)</button></span></div>';
      }
      html += '<div class="comb-linha"><span></span><button type="button" class="btn-reset" data-c="fim">encerrar combate</button></div>';
      elCorpo.innerHTML = html;
    }
    elCorpo.addEventListener('click', function (ev) {
      var hab = ev.target.closest('[data-hab]');
      if (hab) {
        abrirAba('enfermaria');
        ENFERMARIA_ESCOLHER(hab.getAttribute('data-hab'));
        document.getElementById('e-usar').click();
        elCAviso.textContent = document.getElementById('e-aviso').textContent;
        renderCombate();
        return;
      }
      var c = ev.target.closest('[data-c]');
      if (!c || c.type === 'checkbox') return;
      var a = c.getAttribute('data-c');
      if (a === 'mais') comb.rodada++;
      else if (a === 'menos') comb.rodada = Math.max(1, comb.rodada - 1);
      else if (a === 'kit') { document.getElementById('e-gastar').click(); elCAviso.textContent = 'Gastou 1 uso do kit.'; }
      else if (a === 'hemo-mais') comb.hemorragia = Math.min(5, comb.hemorragia + 1);
      else if (a === 'hemo-menos') comb.hemorragia = Math.max(1, comb.hemorragia - 1);
      else if (a === 'fim') { comb = { rodada: 1, hemostasia: false, hemorragia: 1 }; elCAviso.textContent = 'Combate encerrado.'; registrarSessao('Combate encerrado'); }
      renderCombate();
    });
    elCorpo.addEventListener('change', function (ev) {
      if (ev.target.getAttribute('data-c') === 'hemostasia') comb.hemostasia = ev.target.checked;
    });
    document.getElementById('combate-btn').addEventListener('click', function () {
      elCAviso.textContent = '';
      renderCombate();
      if (!dlgC.open) dlgC.showModal();
    });
    document.getElementById('combate-close').addEventListener('click', function () { dlgC.close(); });

    // Busca Ctrl+K
    var dlgP = document.getElementById('paleta-dialog');
    var elIn = document.getElementById('paleta-input');
    var elList = document.getElementById('paleta-list');
    var achados = [];
    var sel = 0;
    function clicar(id) { return function () { document.getElementById(id).click(); }; }
    function itens() {
      var lista = [];
      CURANDEIRO_RECEITAS.concat(HERBAL_DB).forEach(function (r) {
        lista.push({ nome: r.nome, tipo: 'Receita', fn: function () { abrirAba('botica'); BOTICA_ESCOLHER(r.id); } });
      });
      CURANDEIRO_HABILIDADES.forEach(function (h) {
        lista.push({ nome: h.nome, tipo: 'Tratamento', fn: function () { abrirAba('enfermaria'); ENFERMARIA_ESCOLHER(h.id); } });
      });
      CURANDEIRO_ARQUETIPOS.forEach(function (a) {
        a.caracteristicas.forEach(function (c) {
          lista.push({ nome: c.nome, tipo: a.nome + ', ' + c.nivel + 'º nível', fn: function () { abrirAba('doutorado'); } });
        });
      });
      [['Resumo p/ Mestre', 'resumo-mestre-btn'], [ESTADO.sessao ? 'Encerrar sessão' : 'Iniciar sessão', 'sessao-btn'], ['Modo Combate', 'combate-btn'], ['Enciclopédia', 'enciclopedia-btn'],
        ['Ficha e Carteira', 'ficha-btn'], ['Personagens e Mesas', 'pers-btn'], ['Descanso curto', 'e-curto'], ['Descanso longo', 'e-longo'], ['Guia', 'tutorial-btn'],
        ['Novidades', 'novidades-btn'], ['Diagnóstico', 'diag-btn'], ['Atalhos de teclado', 'atalhos-foot-btn'], ['Trocar tema', 'theme-btn'],
        ['Ficha em Markdown (.md)', 'export-md-btn'], ['Imprimir / PDF', 'print-btn']].forEach(function (x) {
        lista.push({ nome: x[0], tipo: 'Ação', fn: clicar(x[1]) });
      });
      return lista;
    }
    function renderPaleta() {
      var q = normalizeSearch(elIn.value);
      achados = itens().filter(function (it) { return !q || normalizeSearch(it.nome + ' ' + it.tipo).indexOf(q) >= 0; }).slice(0, 30);
      sel = Math.min(sel, Math.max(0, achados.length - 1));
      elList.innerHTML = achados.length ? achados.map(function (it, i) {
        return '<button type="button" class="paleta-item' + (i === sel ? ' is-sel' : '') + '" role="option" aria-selected="' + (i === sel) + '" data-i="' + i + '">' +
          '<span>' + esc(it.nome) + '</span><small>' + esc(it.tipo) + '</small></button>';
      }).join('') : '<p class="mao-obra-note">Nada encontrado.</p>';
    }
    function rodar(i) {
      var it = achados[i];
      if (!it) return;
      dlgP.close();
      it.fn();
    }
    document.getElementById('paleta-btn').addEventListener('click', function () {
      if (dlgP.open) { dlgP.close(); return; }
      elIn.value = '';
      sel = 0;
      renderPaleta();
      dlgP.showModal();
      elIn.focus();
    });
    document.getElementById('paleta-close').addEventListener('click', function () { dlgP.close(); });
    elIn.addEventListener('input', function () { sel = 0; renderPaleta(); });
    elIn.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { sel = Math.min(achados.length - 1, sel + 1); renderPaleta(); ev.preventDefault(); }
      else if (ev.key === 'ArrowUp') { sel = Math.max(0, sel - 1); renderPaleta(); ev.preventDefault(); }
      else if (ev.key === 'Enter') { rodar(sel); ev.preventDefault(); }
    });
    elList.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-i]');
      if (b) rodar(Number(b.getAttribute('data-i')));
    });

    // Guia com prints, no mesmo formato da Oficina e da Cozinha
    var PASSOS = [
      { curto: '1. Botica', titulo: 'Receitas e custo', onde: 'Aba Botica (tecla 1)', img: './assets/tutorial/01-botica.jpg',
        alt: 'Aba Botica com uma receita escolhida e o custo à direita',
        texto: 'Escolha a receita na busca, ajuste a quantidade e as cores de ramo. O custo, a venda e o lucro aparecem à direita. Vender lança o dinheiro na Carteira.', acao: function () { abrirAba('botica'); } },
      { curto: '2. Lista', titulo: 'Lista de compras e estoque', onde: 'Botica, abaixo da receita', img: './assets/tutorial/02-lista.jpg',
        alt: 'Lista de compras com o que falta e o estoque de ramos',
        texto: 'Mande receitas para a lista. Ela soma os ramos, mostra o que falta e quantos dias leva. O visto cria do estoque, e "limpar concluídos" tira o que já foi feito.', acao: function () { abrirAba('botica'); } },
      { curto: '3. Enfermaria', titulo: 'Tratamentos e kit', onde: 'Aba Enfermaria (tecla 2)', img: './assets/tutorial/03-enfermaria.jpg',
        alt: 'Aba Enfermaria com um tratamento, o paciente e os usos do kit',
        texto: 'Escolha o paciente e o tratamento e aperte Usar. O kit e os ramos saem sozinhos, e os limites por criatura e por descanso ficam marcados. Errou? O aviso embaixo da tela tem Desfazer.', acao: function () { abrirAba('enfermaria'); } },
      { curto: '4. Doutorado', titulo: 'Ferramentas do arquétipo', onde: 'Aba Doutorado (tecla 3)', img: './assets/tutorial/04-doutorado.jpg',
        alt: 'Aba Doutorado com as características e as ferramentas do arquétipo',
        texto: 'Cada um dos 5 doutorados tem suas tabelas e contadores: sangue do Hematologista, venenos do Dr. Morte, doses do Farmacêutico, favores do Médico Clandestino e treinos do Personal Trainer.', acao: function () { abrirAba('doutorado'); } },
      { curto: '5. Ficha', titulo: 'Ficha, personagens e mesas', onde: 'Barra do personagem: botão Ficha (Alt+F) e botão do personagem (Alt+P)', img: './assets/tutorial/05-ficha.jpg',
        alt: 'Ficha com a Carteira e os Efeitos no Grupo',
        texto: 'A Ficha guarda o que você usa jogando: a Carteira com Dividir saque, os Efeitos no Grupo, o Caderno, o Diário, a Tabela 1–20 e o Imprimir / PDF. O botão do personagem abre Personagens e Mesas, com a troca de personagem, as Regras da Casa, a Mesa, o Homebrew e o Modo Editor. O backup fica no rodapé e a Ponte, no Diagnóstico.', acao: clicar('ficha-btn') },
      { curto: '6. Mesa', titulo: 'Sessão, Combate e busca', onde: 'Barra do personagem e lupa no topo (Ctrl+K)', img: './assets/tutorial/06-mesa.jpg',
        alt: 'Modo Combate aberto com rodadas e tratamentos rápidos',
        texto: 'Inicie a sessão para ganhar um resumo no fim. O Combate (Alt+B) conta rodadas e usa tratamentos de ação com um clique. Ctrl+K acha qualquer receita, tratamento ou ação, e a Enciclopédia (Alt+E) mostra tudo o que o livro e a mesa têm.', acao: clicar('combate-btn') }
    ];
    var dlgT = document.getElementById('tutorial-dialog');
    var tNav = document.getElementById('tut-nav');
    var tImg = document.getElementById('tut-img');
    var tFallback = document.getElementById('tut-img-fallback');
    var idx = 0;
    function passo(i) {
      idx = Math.max(0, Math.min(PASSOS.length - 1, i));
      var p = PASSOS[idx];
      document.getElementById('tut-step-lbl').textContent = (idx + 1) + ' de ' + PASSOS.length;
      document.getElementById('tut-step-title').textContent = p.titulo;
      document.getElementById('tut-onde').textContent = 'Onde fica: ' + p.onde;
      document.getElementById('tut-texto').textContent = p.texto;
      document.getElementById('tut-prev').disabled = idx === 0;
      document.getElementById('tut-next').disabled = idx === PASSOS.length - 1;
      tFallback.hidden = true;
      tImg.hidden = false;
      tImg.alt = p.alt;
      tImg.src = p.img;
      Array.prototype.forEach.call(tNav.children, function (b, bi) {
        b.classList.toggle('active', bi === idx);
        b.setAttribute('aria-current', bi === idx ? 'step' : 'false');
      });
    }
    PASSOS.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-chip';
      b.textContent = p.curto;
      b.addEventListener('click', function () { passo(i); });
      tNav.appendChild(b);
    });
    tImg.addEventListener('error', function () { tImg.hidden = true; tFallback.hidden = false; });
    document.getElementById('tutorial-btn').addEventListener('click', function () { passo(0); dlgT.showModal(); });
    document.getElementById('tutorial-close').addEventListener('click', function () { dlgT.close(); });
    document.getElementById('tut-prev').addEventListener('click', function () { passo(idx - 1); });
    document.getElementById('tut-next').addEventListener('click', function () { passo(idx + 1); });
    document.getElementById('tut-go').addEventListener('click', function () { dlgT.close(); PASSOS[idx].acao(); });

    [dlgC, dlgP, dlgT].forEach(function (d) {
      d.addEventListener('click', function (ev) { if (ev.target === d) d.close(); });
    });
  })();
