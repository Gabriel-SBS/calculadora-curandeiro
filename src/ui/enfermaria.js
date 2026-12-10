  // Aba Enfermaria: um tratamento por vez (busca, paciente), kit e cura no painel da direita,
  // pacientes, Consulta Grátis e Trabalho Honesto. Descansos ficam na barra do personagem.
  // Nomes de paciente são digitados pela pessoa: sempre passam por esc() antes de ir para o HTML.
  (function () {
    var elAtalhos = document.getElementById('e-atalhos');
    var elFav = document.getElementById('e-favorito');
    var elInfo = document.getElementById('e-info');
    var elPaciente = document.getElementById('e-paciente');
    var elDetalhe = document.getElementById('e-detalhe');
    var elKitNum = document.getElementById('e-kit-num');
    var elKitNota = document.getElementById('e-kit-nota');
    var elCuraLabel = document.getElementById('e-cura-label');
    var elCura = document.getElementById('e-cura');
    var elCuraSub = document.getElementById('e-cura-sub');
    var elProps = document.getElementById('e-props');
    var elUsar = document.getElementById('e-usar');
    var elGastar = document.getElementById('e-gastar');
    var elRepor = document.getElementById('e-repor');
    document.getElementById('e-link').addEventListener('click', function () {
      if (!atual) { elAviso.textContent = 'Escolha um tratamento primeiro.'; return; }
      copiarLink('t=' + encodeURIComponent(atual), elAviso);
    });
    var elAviso = document.getElementById('e-aviso');
    var elPacientes = document.getElementById('e-pacientes');
    var elForm = document.getElementById('e-novo-paciente');
    var elNome = document.getElementById('e-nome-paciente');
    var elConsulta = document.getElementById('e-consulta');
    var elTrabalho = document.getElementById('e-trabalho');
    var SEL_KEY = 'curandeiro-enfermaria-sel';

    var JANELAS = {
      'dia-criatura': '1 vez por dia em cada criatura',
      'dia': '1 vez por dia',
      'descanso-curto': '1 vez por descanso curto',
      'descanso-curto-aliado': '1 vez por aliado a cada descanso curto',
      'criatura-total': '3 vezes na mesma criatura'
    };
    var trabalho = { rolagem: '', favor: false }; // não é salvo: vale só para a conta da vez
    var atual = null;
    try { atual = localStorage.getItem(SEL_KEY); } catch (e) {}
    if (habilidadeById(lerLink().t)) atual = lerLink().t;
    ENFERMARIA_SEL = function () { return atual; };
    ENFERMARIA_ESCOLHER = function (id) { escolher(id); };

    function tratamentos() {
      return habilidadesDisponiveis(ESTADO.modoProgressao ? ESTADO.nivelCurandeiro : 20).filter(function (h) { return h.id !== 'consulta_gratis'; });
    }

    function habAtual() {
      var h = atual && habilidadeById(atual);
      return h && tratamentos().indexOf(h) >= 0 ? h : null;
    }

    function pacienteAtual() {
      return ESTADO.pacientes.filter(function (p) { return p.id === ESTADO.pacienteAtual; })[0] || null;
    }

    function temBalsamo() {
      return ESTADO.arquetipoCurandeiro === 'medico_clandestino' && ESTADO.nivelCurandeiro >= 6;
    }

    function avisar(txt) { elAviso.textContent = txt; }

    function propChip(k, v) {
      return '<span class="prop-chip"><span class="p-k">' + k + '</span><span class="p-v">' + v + '</span></span>';
    }

    function escolher(id) {
      atual = id;
      safeStorageSet(SEL_KEY, id || '');
      avisar('');
      render();
    }

    var combo = createCombo({
      placeholder: 'Buscar tratamento (ex.: acupuntura, estancar, sutura)',
      labelId: 'e-combo-label',
      openOnFocus: true,
      openEmpty: true,
      search: function (q) {
        var nq = normalizeSearch(q);
        return tratamentos().filter(function (h) { return !nq || normalizeSearch(h.nome + ' ' + h.efeito).indexOf(nq) >= 0; });
      },
      meta: function (h) { return h.nivel + 'º nível · ' + h.tempo; },
      emptyText: 'Nenhum tratamento com esse nome neste nível.',
      restore: function () { var h = habAtual(); return h ? h.nome : ''; },
      onPick: function (h) { escolher(h.id); },
      onClear: function () { escolher(null); }
    });
    document.getElementById('e-combo-wrap').appendChild(combo);

    function renderAtalhos() {
      var favs = ESTADO.favoritos.habilidades;
      var lista = tratamentos();
      var fs = lista.filter(function (h) { return favs.indexOf(h.id) >= 0; });
      var fav = atual && favs.indexOf(atual) >= 0;
      elFav.textContent = fav ? '★ Favorita' : 'Favoritar';
      elFav.setAttribute('aria-pressed', fav ? 'true' : 'false');
      elAtalhos.innerHTML = fs.concat(lista.filter(function (h) { return fs.indexOf(h) < 0; })).slice(0, Math.max(5, fs.length)).map(function (h) {
        return '<button type="button" class="btn-chip' + (h.id === atual ? ' active' : '') + '" data-pick="' + h.id + '">' + (favs.indexOf(h.id) >= 0 ? '★ ' : '') + h.nome + '</button>';
      }).join('');
    }

    function renderPacienteSelect() {
      elPaciente.innerHTML = '<option value="">Nenhum escolhido</option>' + ESTADO.pacientes.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === ESTADO.pacienteAtual ? ' selected' : '') + '>' + esc(p.nome) + '</option>';
      }).join('');
    }

    function renderTratamento() {
      var maoFirme = ESTADO.nivelCurandeiro >= MAO_FIRME_NIVEL;
      elKitNum.textContent = maoFirme ? '∞' : ESTADO.kitUsos;
      elKitNota.textContent = maoFirme
        ? 'Mão Firme (p. 48): as habilidades não gastam mais usos do kit. Só precisa ter um com você.'
        : 'de ' + KIT_SOCORROS_USOS + ' usos. O Guia não diz quantos usos o kit tem; os 10 são do Livro do Jogador.';
      elGastar.hidden = elRepor.hidden = maoFirme;
      elGastar.disabled = !ESTADO.kitUsos;

      var h = habAtual();
      var pac = pacienteAtual();
      elUsar.disabled = !h;
      if (!h) {
        elInfo.textContent = '';
        elCura.textContent = '—';
        elCuraSub.textContent = '';
        elProps.innerHTML = '';
        elDetalhe.innerHTML = '<p class="mao-obra-note">Escolha um tratamento na busca para ver o custo, a cura e o limite de usos.</p>';
        return;
      }
      elInfo.textContent = (h.nivel > ESTADO.nivelCurandeiro ? 'Ainda bloqueado neste nível · ' : '') + h.nivel + 'º nível · ' + h.tempo + ' · p. ' + h.pagina;
      if (h.nivel > ESTADO.nivelCurandeiro) elUsar.disabled = true;
      var custo = custoHabilidade(h, ESTADO.nivelCurandeiro);
      elCuraLabel.textContent = custo.bonusCura ? 'Bônus de cura' : 'Cura';
      elCura.textContent = custo.cura ? custo.cura + ' PV' : custo.bonusCura ? '+' + custo.bonusCura : '—';
      elCuraSub.textContent = temBalsamo() && (custo.cura || custo.bonusCura) ? '(+' + bpCurandeiro(ESTADO.nivelCurandeiro) + ' abaixo da metade dos PV)' : '';

      var props = [];
      if (h.kit) props.push(propChip('Kit', maoFirme ? 'não gasta' : custo.kit + (custo.kit > 1 ? ' usos' : ' uso')));
      if (h.ramos) props.push(propChip('Ramos', h.ramos + (h.ramosDiferentes ? ' de cores diferentes' : ' de qualquer cor')));
      if (h.limite) {
        var porCriatura = habPorCriatura(h);
        var restam = usosRestantes(h, ESTADO.usos, pac ? pac.id : '');
        props.push(propChip('Limite', JANELAS[h.limite]));
        props.push(propChip('Restam', porCriatura && !pac ? 'escolha o paciente' : restam + (porCriatura ? ' para ' + esc(pac.nome) : '')));
        if (restam === 0 && (!porCriatura || pac)) elUsar.disabled = true;
      }
      elProps.innerHTML = props.join('');
      elDetalhe.innerHTML = '<h3 class="vant-nome">' + h.nome + '</h3><p class="vant-efeito">' + h.efeito + '</p>';
    }

    function renderPacientes() {
      if (!ESTADO.pacientes.length) {
        elPacientes.innerHTML = '<li class="mao-obra-note">Ninguém cadastrado ainda.</li>';
        return;
      }
      elPacientes.innerHTML = ESTADO.pacientes.map(function (p) {
        var on = p.id === ESTADO.pacienteAtual;
        return '<li class="lista-item">' +
          '<button type="button" class="li-check' + (on ? ' checked' : '') + '" data-pac="' + p.id + '" aria-pressed="' + on + '" aria-label="Tratar ' + esc(p.nome) + '">' + (on ? ICON_CHECK : '') + '</button>' +
          '<div class="li-info"><span class="li-nome">' + esc(p.nome) + '</span>' +
          '<span class="li-sub">' + (on ? 'Recebendo o tratamento' : 'Toque no círculo para tratar') + '</span></div>' +
          '<div class="li-nums"></div>' +
          '<button type="button" class="btn-remove" data-tirar="' + p.id + '" aria-label="Tirar ' + esc(p.nome) + '">' + ICON_X + '</button></li>';
      }).join('');
    }

    function renderConsulta() {
      var hab = habilidadeById('consulta_gratis');
      if (ESTADO.nivelCurandeiro < hab.nivel) {
        elConsulta.innerHTML = '<p class="mao-obra-note">A Consulta Grátis chega no ' + hab.nivel + 'º nível.</p>';
        return;
      }
      var pac = pacienteAtual();
      if (!pac) {
        elConsulta.innerHTML = '<p class="mao-obra-note">Escolha um paciente (ou um inimigo cadastrado) para palpitar os PV dele.</p>';
        return;
      }
      var c = pac.consulta;
      var faixa = c.max == null ? 'pelo menos ' + c.min : c.min === c.max ? 'exatamente ' + c.min : 'entre ' + c.min + ' e ' + c.max;
      var sugestao = c.max == null ? '' : palpiteConsulta(c.min, c.max);
      var acabou = c.tentativas >= 3;
      elConsulta.innerHTML = '<div class="b-row b-final"><span class="b-label">PV de ' + esc(pac.nome) + '</span><span class="b-value">' + faixa + '</span></div>' +
        '<p class="mao-obra-note">Palpites usados: ' + c.tentativas + ' de 3, um por turno, como ação livre.</p>' +
        (acabou ? '' :
          '<div class="field-group"><label for="e-palpite">Seu palpite</label><input type="number" id="e-palpite" min="0" step="1" inputmode="numeric" value="' + sugestao + '"></div>' +
          '<div class="result-actions"><button type="button" class="btn-ghost" data-consulta="menor">O Mestre disse: menor</button>' +
          '<button type="button" class="btn-ghost" data-consulta="maior">O Mestre disse: maior</button></div>') +
        '<p class="mao-obra-note">Se a criatura sofrer dano ou for curada, a faixa fica velha. <button type="button" class="btn-reset" data-consulta="limpar">limpar faixa</button></p>';
    }

    function renderTrabalho() {
      var t = trabalhoHonesto(ESTADO.nivelCurandeiro, trabalho.favor);
      var podeFavor = ESTADO.arquetipoCurandeiro === 'medico_clandestino' && ESTADO.nivelCurandeiro >= 3;
      if (!podeFavor) trabalho.favor = false;
      var html = '<p class="mao-obra-note">' + t.horas + ' horas e ' + t.custo + ' PO de material numa vila ou cidade. Role <strong>' + t.dados + '</strong> e digite o total.</p>' +
        '<div class="field-group"><label for="e-rolagem">Total dos dados</label><input type="number" id="e-rolagem" min="' + t.qtdD100 + '" max="' + t.qtdD100 * 100 + '" step="1" inputmode="numeric" value="' + esc(trabalho.rolagem) + '"></div>';
      if (podeFavor) html += '<label class="check"><input type="checkbox" id="e-favor"' + (trabalho.favor ? ' checked' : '') + '> Eu Conheço Um Cara: metade do ouro e 1 favor</label>';
      if (trabalho.rolagem !== '') {
        var g = ganhoTrabalho(ESTADO.nivelCurandeiro, trabalho.rolagem, trabalho.favor);
        html += g.valido
          ? '<div class="breakdown">' +
              '<div class="b-row"><span class="b-label">Recebe</span><span class="b-value">' + fmtMoeda(g.bruto) + '</span></div>' +
              '<div class="b-row"><span class="b-label">Material</span><span class="b-value">−' + fmtMoeda(t.custo) + '</span></div>' +
              '<div class="b-row b-final"><span class="b-label">' + (g.liquido < 0 ? 'Prejuízo' : 'Lucro') + (trabalho.favor ? ' (e 1 favor)' : '') + '</span><span class="b-value">' + fmtMoeda(Math.abs(g.liquido)) + '</span></div></div>' +
            '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-lancar="1">Lançar na Carteira</button></div>'
          : '<p class="aviso">Com ' + t.dados + ' o total vai de ' + g.minimo + ' a ' + g.maximo + '.</p>';
      }
      elTrabalho.innerHTML = html;
    }

    function render() {
      renderAtalhos();
      combo._sync();
      renderPacienteSelect();
      renderTratamento();
      renderPacientes();
      renderConsulta();
      renderTrabalho();
    }

    // Eventos
    elAtalhos.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-pick]');
      if (b) escolher(b.getAttribute('data-pick'));
    });
    elPaciente.addEventListener('change', function () { ESTADO.pacienteAtual = elPaciente.value; salvarEstado(); });

    elUsar.addEventListener('click', function () {
      var h = habAtual();
      if (!h) return;
      var pac = pacienteAtual();
      var r = usarHabilidade(ESTADO, h, pac ? pac.id : '');
      if (!r.ok) {
        avisar({
          paciente: 'Escolha o paciente antes: ' + h.nome + ' tem limite por criatura.',
          limite: h.nome + ' já foi usada ' + (pac && habPorCriatura(h) ? 'em ' + pac.nome + ' ' : '') + 'nesta janela. Espere o próximo descanso.',
          kit: 'O kit não tem usos suficientes para ' + h.nome + '.',
          ramos: 'Faltam ramos no estoque da Botica para ' + h.nome + (h.ramosDiferentes ? ' (precisa de cores diferentes).' : '.')
        }[r.motivo]);
        return;
      }
      var gasto = [];
      var kitGasto = ESTADO.kitUsos - r.kitUsos;
      if (kitGasto) gasto.push(kitGasto + (kitGasto > 1 ? ' usos' : ' uso') + ' do kit');
      if (r.ramosUsados.length) gasto.push(r.ramosUsados.map(function (c) { return '1 ' + RAMOS_MAP[c].nome; }).join(', '));
      guardarDesfazer(h.nome + (pac && habPorCriatura(h) ? ' em ' + pac.nome : ''));
      ESTADO.kitUsos = r.kitUsos;
      ESTADO.estoque = r.estoque;
      ESTADO.usos = r.usos;
      registrarSessao(h.nome + (pac && habPorCriatura(h) ? ' em ' + pac.nome : '') + (r.cura ? ' (' + r.cura + ' PV)' : ''));
      avisar(h.nome + (pac && habPorCriatura(h) ? ' em ' + pac.nome : '') + ': ' + (gasto.length ? 'gastou ' + gasto.join(' e ') : 'sem custo') +
        (r.cura ? '. Cura ' + r.cura + ' PV' : '') + (r.bonusCura ? '. Bônus de cura +' + r.bonusCura : '') + '.');
      salvarEstado();
    });

    elGastar.addEventListener('click', function () { guardarDesfazer('Gastou 1 uso do kit'); ESTADO.kitUsos = Math.max(0, ESTADO.kitUsos - 1); salvarEstado(); });
    elFav.addEventListener('click', function () {
      if (!atual) { avisar('Escolha um tratamento primeiro.'); return; }
      var f = ESTADO.favoritos.habilidades;
      var i = f.indexOf(atual);
      if (i >= 0) f.splice(i, 1);
      else if (f.length >= 12) { avisar('Limite de 12 tratamentos favoritos.'); return; }
      else f.push(atual);
      salvarEstado();
    });
    document.getElementById('e-copiar').addEventListener('click', function () {
      var h = habAtual();
      if (!h) { avisar('Escolha um tratamento primeiro.'); return; }
      copiarTexto(textoResultadoHabilidade(h, ESTADO.nivelCurandeiro), elAviso, 'Resultado copiado.');
    });
    elRepor.addEventListener('click', function () { ESTADO.kitUsos = KIT_SOCORROS_USOS; salvarEstado(); });

    document.getElementById('e-curto').addEventListener('click', function () {
      ESTADO.usos = aplicarDescanso(ESTADO.usos, 'curto');
      avisar('Descanso curto: limites por descanso curto zerados.');
      salvarEstado();
    });
    document.getElementById('e-longo').addEventListener('click', function () {
      ESTADO.usos = aplicarDescanso(ESTADO.usos, 'longo');
      ESTADO.doutorado.inspiradorUsado = false; // Treino Inspirador: 1 vez por descanso longo
      avisar('Descanso longo: limites diários e de descanso zerados. A Consulta Grátis não volta.');
      salvarEstado();
    });

    elForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nome = elNome.value.trim().slice(0, 40);
      if (!nome || ESTADO.pacientes.length >= 30) return;
      var id = 'p' + Date.now().toString(36);
      ESTADO.pacientes.push({ id: id, nome: nome, consulta: { min: 0, max: null, tentativas: 0 } });
      ESTADO.pacienteAtual = id;
      elNome.value = '';
      salvarEstado();
    });

    elPacientes.addEventListener('click', function (ev) {
      var pick = ev.target.closest('[data-pac]');
      if (pick) {
        var pid = pick.getAttribute('data-pac');
        ESTADO.pacienteAtual = ESTADO.pacienteAtual === pid ? '' : pid;
        salvarEstado();
        return;
      }
      var b = ev.target.closest('[data-tirar]');
      if (!b) return;
      var id = b.getAttribute('data-tirar');
      ESTADO.pacientes = ESTADO.pacientes.filter(function (p) { return p.id !== id; });
      Object.keys(ESTADO.usos).forEach(function (k) { if (k.split('|')[1] === id) delete ESTADO.usos[k]; });
      if (ESTADO.pacienteAtual === id) ESTADO.pacienteAtual = '';
      salvarEstado();
    });

    elConsulta.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-consulta]');
      var pac = pacienteAtual();
      if (!b || !pac) return;
      var acao = b.getAttribute('data-consulta');
      if (acao === 'limpar') {
        pac.consulta = { min: 0, max: null, tentativas: pac.consulta.tentativas };
      } else {
        var palpite = document.getElementById('e-palpite').value;
        if (palpite === '') { avisar('Digite o palpite antes.'); return; }
        pac.consulta = registrarConsulta(pac.consulta, palpite, acao);
      }
      salvarEstado();
    });

    elTrabalho.addEventListener('click', function (ev) {
      if (!ev.target.closest('[data-lancar]')) return;
      var g = ganhoTrabalho(ESTADO.nivelCurandeiro, trabalho.rolagem, trabalho.favor);
      var r = lancarCarteira(ESTADO.carteira, g.liquido, 'Trabalho Honesto' + (trabalho.favor ? ' (com favor)' : ''));
      if (!r.ok) { avisar(r.motivo === 'saldo' ? 'A Carteira não cobre o prejuízo.' : 'Nada a lançar.'); return; }
      guardarDesfazer('Trabalho Honesto');
      ESTADO.carteira = r.carteira;
      registrarSessao('Trabalho Honesto: ' + (g.liquido < 0 ? '−' : '+') + fmtMoeda(Math.abs(g.liquido)));
      if (trabalho.favor) ESTADO.doutorado.favores = Math.min(999, ESTADO.doutorado.favores + 1);
      trabalho.rolagem = '';
      avisar('Trabalho Honesto lançado na Carteira: ' + (g.liquido < 0 ? '−' : '+') + fmtMoeda(Math.abs(g.liquido)) + (trabalho.favor ? ', e mais um favor a cobrar.' : '.'));
      salvarEstado();
    });

    elTrabalho.addEventListener('change', function (ev) {
      if (ev.target.id === 'e-rolagem') trabalho.rolagem = ev.target.value;
      else if (ev.target.id === 'e-favor') trabalho.favor = ev.target.checked;
      else return;
      renderTrabalho();
    });

    aoMudarEstado(render);
    render();
  })();
