  // Aba Enfermaria: tratamentos, kit, pacientes, descansos, Consulta Grátis e Trabalho Honesto.
  // Nomes de paciente são digitados pela pessoa: sempre passam por esc() antes de ir para o HTML.
  (function () {
    var elPaciente = document.getElementById('e-paciente');
    var elHabs = document.getElementById('e-habilidades');
    var elAviso = document.getElementById('e-aviso');
    var elKit = document.getElementById('e-kit');
    var elPacientes = document.getElementById('e-pacientes');
    var elForm = document.getElementById('e-novo-paciente');
    var elNome = document.getElementById('e-nome-paciente');
    var elConsultaBloco = document.getElementById('e-consulta-bloco');
    var elConsulta = document.getElementById('e-consulta');
    var elTrabalho = document.getElementById('e-trabalho');

    var JANELAS = {
      'dia-criatura': '1 vez por dia em cada criatura',
      'dia': '1 vez por dia',
      'descanso-curto': '1 vez por descanso curto',
      'descanso-curto-aliado': '1 vez por aliado a cada descanso curto',
      'criatura-total': '3 vezes na mesma criatura'
    };
    var trabalho = { rolagem: '', favor: false }; // não é salvo: vale só para a conta da vez

    function pacienteAtual() {
      return ESTADO.pacientes.filter(function (p) { return p.id === ESTADO.pacienteAtual; })[0] || null;
    }

    function temBalsamo() {
      return ESTADO.arquetipoCurandeiro === 'medico_clandestino' && ESTADO.nivelCurandeiro >= 6;
    }

    function avisar(txt) { elAviso.textContent = txt; }

    function renderPacienteSelect() {
      elPaciente.innerHTML = '<option value="">Nenhum escolhido</option>' + ESTADO.pacientes.map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === ESTADO.pacienteAtual ? ' selected' : '') + '>' + esc(p.nome) + '</option>';
      }).join('');
    }

    function renderHabilidades() {
      var pac = pacienteAtual();
      var maoFirme = ESTADO.nivelCurandeiro >= MAO_FIRME_NIVEL;
      elHabs.innerHTML = habilidadesDisponiveis(ESTADO.nivelCurandeiro).filter(function (h) {
        return h.id !== 'consulta_gratis'; // tem rastreador próprio ao lado
      }).map(function (h) {
        var custo = custoHabilidade(h, ESTADO.nivelCurandeiro);
        var itens = [];
        if (h.kit) itens.push(maoFirme ? '<span class="fraco">Kit: não gasta (Mão Firme)</span>' : '<span>Kit: ' + custo.kit + (custo.kit > 1 ? ' usos' : ' uso') + '</span>');
        if (h.ramos) itens.push('<span>Ramos: ' + h.ramos + (h.ramosDiferentes ? ' de cores diferentes' : ' de qualquer cor') + '</span>');
        if (custo.cura) itens.push('<span>Cura ' + custo.cura + ' PV</span>');
        if (custo.bonusCura) itens.push('<span>Bônus de cura +' + custo.bonusCura + '</span>');
        if (temBalsamo() && (custo.cura || custo.bonusCura)) itens.push('<span>+' + bpCurandeiro(ESTADO.nivelCurandeiro) + ' se o alvo estiver abaixo da metade dos PV (Bálsamo de Risco)</span>');

        var restam = usosRestantes(h, ESTADO.usos, pac ? pac.id : '');
        var limite = '';
        if (h.limite) {
          var quem = habPorCriatura(h) ? (pac ? ' para ' + esc(pac.nome) : '; escolha um paciente') : '';
          var mostraRestam = !habPorCriatura(h) || pac;
          limite = '<span class="restam' + (mostraRestam && restam === 0 ? ' zero' : '') + '">' + JANELAS[h.limite] +
            (mostraRestam ? ' · restam ' + restam : '') + quem + '</span>';
        }
        var bloqueado = restam === 0 && (!habPorCriatura(h) || pac);
        return '<li class="receita">' +
          '<div class="rc-topo"><h3>' + h.nome + '</h3><span class="rc-meta">' + h.nivel + 'º nível · ' + h.tempo + ' · p. ' + h.pagina + '</span></div>' +
          '<p class="rc-efeito">' + h.efeito + '</p>' +
          '<div class="rc-rodape"><div class="rc-custo">' + itens.join('') + limite + '</div>' +
          '<button type="button" class="btn" data-usar="' + h.id + '"' + (bloqueado ? ' disabled' : '') + '>Usar</button></div>' +
          '</li>';
      }).join('');
    }

    function renderKit() {
      if (ESTADO.nivelCurandeiro >= MAO_FIRME_NIVEL) {
        elKit.innerHTML = '<p class="nota">Mão Firme (p. 48): suas habilidades não gastam mais usos do kit. Só precisa ter um com você.</p>';
        return;
      }
      elKit.innerHTML = '<p><span class="kit-num">' + ESTADO.kitUsos + '</span> de ' + KIT_SOCORROS_USOS + ' usos</p>' +
        '<div class="botoes"><button type="button" class="btn btn-sm" data-kit="-1"' + (ESTADO.kitUsos ? '' : ' disabled') + '>Gastar 1</button>' +
        '<button type="button" class="btn btn-sm" data-kit="repor">Kit novo (' + KIT_SOCORROS_USOS + ')</button></div>' +
        '<p class="nota">O Guia não diz quantos usos o kit tem; os 10 são do Livro do Jogador.</p>';
    }

    function renderPacientes() {
      if (!ESTADO.pacientes.length) {
        elPacientes.innerHTML = '<li class="vazio">Ninguém cadastrado ainda.</li>';
        return;
      }
      elPacientes.innerHTML = ESTADO.pacientes.map(function (p) {
        return '<li class="compra"><span class="compra-nome">' + esc(p.nome) + '</span>' +
          '<button type="button" class="btn btn-sm btn-x" data-tirar="' + p.id + '" aria-label="Tirar ' + esc(p.nome) + '">×</button></li>';
      }).join('');
    }

    function renderConsulta() {
      var hab = habilidadeById('consulta_gratis');
      elConsultaBloco.hidden = ESTADO.nivelCurandeiro < hab.nivel;
      if (elConsultaBloco.hidden) return;
      var pac = pacienteAtual();
      if (!pac) {
        elConsulta.innerHTML = '<p class="nota">Escolha um paciente (ou um inimigo cadastrado) para palpitar os PV dele.</p>';
        return;
      }
      var c = pac.consulta;
      var faixa = c.max == null ? 'pelo menos ' + c.min : c.min === c.max ? 'exatamente ' + c.min : 'entre ' + c.min + ' e ' + c.max;
      var sugestao = c.max == null ? '' : palpiteConsulta(c.min, c.max);
      var acabou = c.tentativas >= 3;
      elConsulta.innerHTML = '<p class="consulta-faixa">PV de ' + esc(pac.nome) + ': <strong>' + faixa + '</strong></p>' +
        '<p class="restam' + (acabou ? ' zero' : '') + '">Palpites usados: ' + c.tentativas + ' de 3, um por turno, como ação livre</p>' +
        (acabou ? '' :
          '<div class="linha"><label class="campo">Seu palpite<input type="number" id="e-palpite" min="0" step="1" inputmode="numeric" value="' + sugestao + '"></label></div>' +
          '<div class="botoes"><button type="button" class="btn btn-sm" data-consulta="menor">O Mestre disse: menor</button>' +
          '<button type="button" class="btn btn-sm" data-consulta="maior">O Mestre disse: maior</button></div>') +
        '<p class="nota">Se a criatura sofrer dano ou for curada, a faixa fica velha: <button type="button" class="btn btn-sm btn-x" data-consulta="limpar">limpar faixa</button></p>';
    }

    function renderTrabalho() {
      var t = trabalhoHonesto(ESTADO.nivelCurandeiro, trabalho.favor);
      var podeFavor = ESTADO.arquetipoCurandeiro === 'medico_clandestino' && ESTADO.nivelCurandeiro >= 3;
      if (!podeFavor) trabalho.favor = false;
      var html = '<p>' + t.horas + ' horas e ' + t.custo + ' PO de material numa vila ou cidade. Role <strong>' + t.dados + '</strong> e digite o total.</p>' +
        '<div class="linha"><label class="campo">Total dos dados<input type="number" id="e-rolagem" min="' + t.qtdD100 + '" max="' + t.qtdD100 * 100 + '" step="1" inputmode="numeric" value="' + esc(trabalho.rolagem) + '"></label></div>';
      if (podeFavor) html += '<label class="check"><input type="checkbox" id="e-favor"' + (trabalho.favor ? ' checked' : '') + '> Eu Conheço Um Cara: metade do ouro e 1 favor</label>';
      if (trabalho.rolagem !== '') {
        var g = ganhoTrabalho(ESTADO.nivelCurandeiro, trabalho.rolagem, trabalho.favor);
        html += g.valido
          ? '<p class="total">Recebe ' + htmlMoeda(g.bruto) + ', menos ' + htmlMoeda(t.custo) + ' de material: <strong>' + (g.liquido < 0 ? 'prejuízo de ' + htmlMoeda(-g.liquido) : htmlMoeda(g.liquido) + ' de lucro') + '</strong>' + (trabalho.favor ? ' e um NPC passa a lhe dever um favor.' : '') + '</p>' +
            '<div class="botoes"><button type="button" class="btn btn-sm" data-lancar="1">Lançar na Carteira</button></div>'
          : '<p class="alerta">Com ' + t.dados + ' o total vai de ' + g.minimo + ' a ' + g.maximo + '.</p>';
      }
      elTrabalho.innerHTML = html;
    }

    function renderTudo() {
      renderPacienteSelect();
      renderHabilidades();
      renderKit();
      renderPacientes();
      renderConsulta();
      renderTrabalho();
    }

    // Eventos
    elPaciente.addEventListener('change', function () { ESTADO.pacienteAtual = elPaciente.value; salvarEstado(); });

    elHabs.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-usar]');
      if (!b) return;
      var h = habilidadeById(b.getAttribute('data-usar'));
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
      ESTADO.kitUsos = r.kitUsos;
      ESTADO.estoque = r.estoque;
      ESTADO.usos = r.usos;
      avisar(h.nome + (pac && habPorCriatura(h) ? ' em ' + pac.nome : '') + ': ' + (gasto.length ? 'gastou ' + gasto.join(' e ') : 'sem custo') +
        (r.cura ? '. Cura ' + r.cura + ' PV' : '') + (r.bonusCura ? '. Bônus de cura +' + r.bonusCura : '') + '.');
      salvarEstado();
    });

    elKit.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-kit]');
      if (!b) return;
      ESTADO.kitUsos = b.getAttribute('data-kit') === 'repor' ? KIT_SOCORROS_USOS : Math.max(0, ESTADO.kitUsos - 1);
      salvarEstado();
    });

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
      ESTADO.carteira = r.carteira;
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

    aoMudarEstado(renderTudo);
    renderTudo();
  })();
