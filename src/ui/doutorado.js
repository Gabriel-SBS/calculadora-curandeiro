  // Aba Doutorado: características do arquétipo até o nível e as ferramentas de cada um.
  // Contadores que duram (doses, favores, treinos) ficam em ESTADO.doutorado; o resto só vale na rodada.
  (function () {
    var elPainel = document.getElementById('d-painel');
    var elSub = document.getElementById('d-sub');
    var elLado = document.getElementById('d-lado');
    var elGavetas = document.getElementById('d-gavetas');
    var TIPOS = COMPATIBILIDADE_SANGUINEA.map(function (t) { return t.tipo; });
    var tmp = { doador: 'O-', receptor: 'A+', hemo: 0, pv: '', curaVital: '', comVelocidade: false, entrega: '', guardas: '', guardaDias: '', escDias: '', saldo: '' };

    var ultimoAviso = '';

    function D() { return ESTADO.doutorado; }

    // Cada ferramenta vira o cartão da direita (a primeira) ou uma gaveta abaixo do painel
    function bloco(titulo, pagina, corpo) {
      return { titulo: titulo, pagina: pagina, corpo: corpo };
    }

    function contador(chave, rotulo, extra) {
      return '<div class="d-contador"><span class="d-num">' + D()[chave] + '</span> <span class="d-rot">' + rotulo + '</span></div>' +
        '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-mais="' + chave + '">+1</button>' +
        '<button type="button" class="btn-ghost" data-zerar="' + chave + '">' + (extra || 'Zerar') + '</button></div>';
    }

    function campoNum(id, rotulo, valor, attrs) {
      return '<div class="field-group"><label for="d-' + id + '">' + rotulo + '</label><input type="number" id="d-' + id + '" data-tmp="' + id + '" value="' + esc(valor) + '" step="1" inputmode="numeric" min="0"' + (attrs || '') + '></div>';
    }

    function opcoesTipos(atual) {
      return TIPOS.map(function (t) { return '<option' + (t === atual ? ' selected' : '') + '>' + t + '</option>'; }).join('');
    }

    var FERRAMENTAS = {
      hematologista: function (n) {
        var out = [];
        if (n >= 6) {
          var pode = podeDoarSangue(tmp.doador, tmp.receptor);
          out.push(bloco('Transfusão Sanguínea', 50,
            '<div class="d-linha"><div class="field-group"><label for="d-doador">Quem doa</label><select id="d-doador" data-tmp="doador">' + opcoesTipos(tmp.doador) + '</select></div>' +
            '<div class="field-group"><label for="d-receptor">Quem recebe</label><select id="d-receptor" data-tmp="receptor">' + opcoesTipos(tmp.receptor) + '</select></div></div>' +
            '<p class="d-total"><strong>' + (pode ? 'Compatível' : 'Não compatível') + '</strong>: ' + tmp.doador + (pode ? ' pode' : ' não pode') + ' doar para ' + tmp.receptor + '.</p>' +
            '<table class="tabela d-tabela"><thead><tr><th>d8</th><th>Tipo</th><th>Doa para</th><th>Recebe de</th></tr></thead><tbody>' +
            COMPATIBILIDADE_SANGUINEA.map(function (t) {
              return '<tr><td>' + t.dado + '</td><td>' + t.tipo + '</td><td>' + (t.doaPara.length === 8 ? 'Todos' : t.doaPara.join(', ')) + '</td><td>' + (t.recebeDe.length === 8 ? 'Todos' : t.recebeDe.join(', ')) + '</td></tr>';
            }).join('') + '</tbody></table>'));
        }
        if (n >= 18) {
          out.push(bloco('Hemorragia', 51,
            '<p class="d-total">' + (tmp.hemo ? 'Sangrando: <strong>' + danoHemorragia(tmp.hemo) + '</strong> no início de cada turno do alvo' : 'Nenhum alvo sangrando.') + '</p>' +
            '<div class="result-actions"><button type="button" class="btn-ghost" data-hemo="aplicar">Aplicar (1d6)</button>' +
            '<button type="button" class="btn-ghost" data-hemo="mais"' + (tmp.hemo && tmp.hemo < 5 ? '' : ' disabled') + '>Intensificar (+1d6)</button>' +
            '<button type="button" class="btn-ghost" data-hemo="fim"' + (tmp.hemo ? '' : ' disabled') + '>Encerrar</button></div>' +
            '<p class="mao-obra-note">Cada intensificação gasta sua ação. Se parar, o efeito acaba no fim do turno do alvo.</p>'));
        }
        return out;
      },

      dr_morte: function (n) {
        var out = [];
        if (n >= 6) {
          var linhas = venenosHematologia(tmp.pv);
          out.push(bloco('Hematologia Tóxica', 51,
            '<div class="d-linha">' + campoNum('pv', 'Seus PV atuais', tmp.pv) + '</div>' +
            '<table class="tabela d-tabela"><thead><tr><th>PV</th><th>CD</th><th>Dano</th><th>Preparo</th><th></th></tr></thead><tbody>' +
            linhas.map(function (l) {
              return '<tr' + (tmp.pv !== '' && !l.possivel ? ' class="falta"' : '') + '><td>' + l.pv + '</td><td>' + l.cd + '</td><td>' + l.dano + '</td><td>' + l.tempo + '</td><td>' +
                (tmp.pv === '' ? '' : l.possivel ? 'dá' : 'mata') + '</td></tr>';
            }).join('') + '</tbody></table>' +
            '<p class="mao-obra-note">Mais 1 ramo preto ou branco por frasco. Antitoxina: 5 PV e 1 uso do kit. Esses PV só voltam com 3 litros de água e um descanso curto.</p>'));
        }
        if (n >= 11) {
          out.push(bloco('Arma Endógena', 52,
            '<p class="d-total">Cada acerto: <strong>+' + danoArmaEndogena(n) + ' de veneno</strong>, que ignora resistência e imunidade.</p>' +
            '<p class="mao-obra-note">Invocar custa 5 PV; recolher é ação bônus.' + (n >= 18 ? ' Contágio Viral: recupera PV igual à metade do dano de veneno causado.' : '') + '</p>'));
        }
        return out;
      },

      farmaceutico: function (n) {
        var out = [];
        if (n >= 6) {
          var doses = D().anestesicoDoses;
          out.push(bloco('Anestésico da Resistência Inabalável', 52,
            contador('anestesicoDoses', 'doses seguidas', 'Passou o efeito') +
            (doses ? '<p class="d-total">Quando o efeito acabar: <strong>vulnerabilidade por ' + vulnerabilidadeAnestesico(doses) + ' minutos</strong>.</p>' : '') +
            '<table class="tabela d-tabela"><tbody>' + Object.keys(ANESTESICO_RAMOS).map(function (c) {
              return '<tr><td><span class="ramo-pill"><span class="ramo-dot ramo-' + c + '"></span>' + RAMOS_MAP[c].nome + '</span></td><td>' + ANESTESICO_RAMOS[c].join(', ') + '</td></tr>';
            }).join('') + '</tbody></table>'));
        }
        if (n >= 11) {
          out.push(bloco('Cura Vital Ultrapoderosa', 53,
            '<p>Escolha entre 3d8, 5d8, 7d8 ou 9d8.</p><div class="d-linha">' + campoNum('curaVital', 'Quanto curou', tmp.curaVital) + '</div>' +
            (tmp.curaVital !== '' ? '<p class="d-total">Daqui a 24 horas: <strong>' + Math.max(0, Math.floor(num(tmp.curaVital, 0))) + ' de dano</strong>, sem resistência.</p>' : '')));
        }
        if (n >= 15) {
          var r = riscoUltra(D().ultraDoses, tmp.comVelocidade);
          out.push(bloco('Ultra Energético Incrível', 53,
            contador('ultraDoses', 'doses hoje', 'Novo dia') +
            '<label class="check"><input type="checkbox" data-tmp="comVelocidade"' + (tmp.comVelocidade ? ' checked' : '') + '> Junto com Velocidade (magia ou poção)</label>' +
            (r.morte ? '<p class="aviso"><strong>Mais de 3 no mesmo dia: morte certa.</strong></p>'
              : r.exaustao ? '<p class="d-total">No fim dos 5 minutos: <strong>exaustão ' + r.exaustao + '</strong>.' + (r.ultimaSegura ? ' Esta foi a última dose segura do dia.' : '') + '</p>' : '')));
        }
        return out;
      },

      medico_clandestino: function (n) {
        var out = [];
        out.push(bloco('Eu Conheço Um Cara', 53,
          contador('favores', 'favores a cobrar', 'Zerar') +
          '<p class="mao-obra-note">No Trabalho Honesto (aba Enfermaria), marque a opção do favor: metade do ouro e 1 favor. Cobrou um? Ajuste aqui.</p>' +
          '<div class="result-actions"><button type="button" class="btn-ghost" data-menos="favores"' + (D().favores ? '' : ' disabled') + '>Cobrei um favor (−1)</button></div>'));
        if (n >= 11) {
          var entrega = custoServico('entrega', tmp.entrega);
          out.push(bloco('Fornecimento Ilícito', 54,
            '<div class="d-linha">' + campoNum('entrega', 'Entrega: valor dos itens (PO)', tmp.entrega, ' max="5000"') + '</div>' +
            (tmp.entrega === '' ? '' : entrega == null ? '<p class="aviso">O limite é 5.000 PO por pedido.</p>' : '<p class="d-total">Com 1/4 de frete: <strong>' + htmlMoeda(entrega) + '</strong>, pago depois.</p>') +
            '<div class="d-linha">' + campoNum('guardas', 'Guarda-costas', tmp.guardas) + campoNum('guardaDias', 'Dias', tmp.guardaDias) + '</div>' +
            (tmp.guardas !== '' && tmp.guardaDias !== '' ? '<p class="d-total">' + htmlMoeda(custoServico('guarda_costas', 0, tmp.guardas, tmp.guardaDias)) + ' (10 PO por dia cada, ND 1)</p>' : '') +
            '<div class="d-linha">' + campoNum('escDias', 'Esconderijo: dias', tmp.escDias) + '</div>' +
            (tmp.escDias !== '' ? '<p class="d-total">' + htmlMoeda(custoServico('esconderijo', 0, 0, tmp.escDias)) + ' (250 PO por dia, até 5 pessoas)</p>' : '') +
            '<div class="d-linha">' + campoNum('saldo', 'Lavagem: saldo na organização (PO)', tmp.saldo) + '</div>' +
            (tmp.saldo !== '' ? '<p class="d-total">Rende ' + htmlMoeda(custoServico('lavagem', tmp.saldo)) + ' por mês.</p>' : '') +
            '<p class="mao-obra-note">Limpeza é a combinar com o Mestre. Empréstimo: qualquer valor, para pagar em 1 mês.</p>'));
        }
        if (n >= 18) {
          out.push(bloco('Favor dos Grandes e O Cara', 55,
            '<label class="check"><input type="checkbox" data-flag="favorGrandesUsado"' + (D().favorGrandesUsado ? ' checked' : '') + '> Favor dos Grandes usado este mês</label>' +
            '<label class="check"><input type="checkbox" data-flag="oCaraUsado"' + (D().oCaraUsado ? ' checked' : '') + '> Eu Conheço O Cara já usado (não volta nunca)</label>'));
        }
        return out;
      },

      personal_trainer: function (n) {
        var out = [];
        var treinos = D().treinos;
        out.push(bloco('Treinamento Intensivo', 55,
          '<form id="d-treino"><div class="d-linha">' +
          '<div class="field-group"><label for="d-aluno">Aluno</label><input type="text" id="d-aluno" maxlength="40" autocomplete="off"></div>' +
          '<div class="field-group"><label for="d-pericia">Perícia</label><input type="text" id="d-pericia" maxlength="40" autocomplete="off"></div></div>' +
          '<div class="result-actions"><button type="submit" class="btn-ghost btn-strong">Treinar (1 h)</button></div></form>' +
          (treinos.length ? '<ul class="lista-items">' + treinos.map(function (t, i) {
            return '<li class="lista-item d-item"><div class="li-info"><span class="li-nome">' + esc(t.aluno) + '</span><span class="li-sub">' + esc(t.pericia) + '</span></div>' +
              '<button type="button" class="btn-remove" data-treino="' + i + '" aria-label="Tirar o treino de ' + esc(t.aluno) + '">' + ICON_X + '</button></li>';
          }).join('') + '</ul>' : '<p class="mao-obra-note">Nenhum treino valendo.</p>') +
          '<div class="result-actions"><button type="button" class="btn-ghost" data-novo-dia="1"' + (treinos.length ? '' : ' disabled') + '>Novo dia: quem não treinou perde</button></div>' +
          '<p class="mao-obra-note">Vale 24 horas e só continua se o treino for repetido todo dia com você.</p>'));
        if (n >= 11) {
          out.push(bloco('Treino Inspirador', 56,
            '<label class="check"><input type="checkbox" data-flag="inspiradorUsado"' + (D().inspiradorUsado ? ' checked' : '') + '> Já usei neste descanso longo</label>' +
            '<p class="mao-obra-note">O aluno ganha 1 talento por 24 horas. O descanso longo da aba Enfermaria desmarca isto.</p>'));
        }
        if (n >= 18) {
          var dias = diasPenalidadeSuco(D().sucoDoses);
          out.push(bloco('O Suco', 56,
            contador('sucoDoses', 'doses seguidas', 'Parou') +
            (dias ? '<p class="d-total">Quando parar: <strong>desvantagem em testes e resistências por ' + dias + (dias > 1 ? ' dias' : ' dia') + '</strong>.</p>' : '') +
            '<p class="mao-obra-note">Força máxima 24 e +4 de Força por 24 horas. Uma semana seguida aumenta o tamanho.</p>'));
        }
        return out;
      }
    };

    function cartao(b) {
      return '<div class="kpi-main"><h2 class="result-label">' + b.titulo + '</h2></div><p class="mao-obra-note">p. ' + b.pagina + '</p>' + b.corpo +
        '<p class="aviso" id="d-aviso" role="status" aria-live="polite">' + esc(ultimoAviso) + '</p>';
    }

    function render() {
      var arq = arquetipoById(ESTADO.arquetipoCurandeiro);
      var n = ESTADO.nivelCurandeiro;
      // As gavetas são refeitas a cada mudança; guarda quais estavam abertas
      var abertas = Array.prototype.map.call(elGavetas.querySelectorAll('details[open]'), function (d) { return d.getAttribute('data-t'); });
      if (!arq || n < DOUTORADO_NIVEIS[0]) {
        document.getElementById('d-titulo').textContent = 'Doutorado em Medicina';
        elSub.textContent = n < DOUTORADO_NIVEIS[0] ? 'O Doutorado em Medicina chega no 3º nível (p. 47).' : 'Escolha o Doutorado na barra do personagem.';
        elPainel.innerHTML = '';
        elLado.innerHTML = cartao(bloco('Doutorado em Medicina', 47, '<p class="result-empty">' + (n < DOUTORADO_NIVEIS[0]
          ? 'Os cinco arquétipos chegam no 3º nível.' : 'Escolha um dos cinco arquétipos no campo Doutorado, acima das abas.') + '</p>'));
        elGavetas.innerHTML = '';
        return;
      }
      document.getElementById('d-titulo').textContent = arq.nome;
      elSub.textContent = (ESTADO.modoProgressao ? 'Características até o ' + n + 'º nível' : 'Todas as características (Progressão desligada)') + ' · p. ' + arq.pagina;
      var carac = caracteristicasAte(ESTADO.modoProgressao ? n : 20, arq.id).filter(function (c) { return c.origem === arq.id; });
      elPainel.innerHTML = '<ul class="d-caracs">' + carac.map(function (c) {
        return '<li class="d-carac' + (c.nivel > n ? ' d-bloqueada' : '') + '"><div class="d-carac-topo"><span class="t-name">' + c.nome + '</span><span class="d-nv">' + c.nivel + 'º nível · p. ' + c.pagina + '</span></div>' +
          '<p class="t-sub">' + c.efeito + '</p></li>';
      }).join('') + '</ul>';
      var blocos = FERRAMENTAS[arq.id](n);
      elLado.innerHTML = cartao(blocos.length ? blocos[0] : bloco(arq.nome, arq.pagina, '<p class="result-empty">As ferramentas deste arquétipo chegam no 6º nível.</p>'));
      elGavetas.innerHTML = blocos.slice(1).map(function (b) {
        return '<details class="magicos" data-t="' + b.titulo + '"' + (abertas.indexOf(b.titulo) >= 0 ? ' open' : '') + '>' +
          '<summary class="magicos-summary">' + b.titulo + ' <span class="magicos-sub">(p. ' + b.pagina + ')</span></summary>' +
          '<div class="magicos-body">' + b.corpo + '</div></details>';
      }).join('');
      Array.prototype.forEach.call(document.querySelectorAll('#d-lado select, #d-gavetas select'), function (sel) { vestirSelect(sel); });
    }

    function avisar(t) { ultimoAviso = t; var el = document.getElementById('d-aviso'); if (el) el.textContent = t; }

    function aoClicar(ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      var d = D();
      if (b.hasAttribute('data-mais')) d[b.getAttribute('data-mais')] = Math.min(999, d[b.getAttribute('data-mais')] + 1);
      else if (b.hasAttribute('data-menos')) d[b.getAttribute('data-menos')] = Math.max(0, d[b.getAttribute('data-menos')] - 1);
      else if (b.hasAttribute('data-zerar')) d[b.getAttribute('data-zerar')] = 0;
      else if (b.hasAttribute('data-treino')) d.treinos.splice(+b.getAttribute('data-treino'), 1);
      else if (b.hasAttribute('data-novo-dia')) { d.treinos = []; avisar('Novo dia: os treinos acabaram. Treine de novo quem for continuar.'); }
      else if (b.hasAttribute('data-hemo')) {
        var a = b.getAttribute('data-hemo');
        tmp.hemo = a === 'aplicar' ? 1 : a === 'mais' ? Math.min(5, tmp.hemo + 1) : 0;
        render();
        return;
      } else return;
      salvarEstado();
    }

    function aoMudar(ev) {
      var t = ev.target;
      if (t.hasAttribute('data-tmp')) {
        tmp[t.getAttribute('data-tmp')] = t.type === 'checkbox' ? t.checked : t.value;
        render();
      } else if (t.hasAttribute('data-flag')) {
        D()[t.getAttribute('data-flag')] = t.checked;
        salvarEstado();
      }
    }

    function aoEnviar(ev) {
      if (ev.target.id !== 'd-treino') return;
      ev.preventDefault();
      var aluno = document.getElementById('d-aluno').value.trim().slice(0, 40);
      var pericia = document.getElementById('d-pericia').value.trim().slice(0, 40);
      if (!aluno || !pericia || D().treinos.length >= 50) { avisar('Preencha o aluno e a perícia.'); return; }
      D().treinos.push({ aluno: aluno, pericia: pericia });
      avisar(aluno + ' treinou ' + pericia + ' por 1 hora.');
      salvarEstado();
    }

    [elLado, elGavetas].forEach(function (el) {
      el.addEventListener('click', aoClicar);
      el.addEventListener('change', aoMudar);
      el.addEventListener('submit', aoEnviar);
    });

    aoMudarEstado(render);
    render();
  })();
