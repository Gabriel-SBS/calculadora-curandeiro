  // Aba Doutorado: características do arquétipo até o nível e as ferramentas de cada um.
  // O que dura (doses, favores, treinos, frascos, dívida) fica em ESTADO.doutorado; o resto só vale na rodada.
  // Nenhum botão rola dados: a mesa rola e a pessoa digita o resultado.
  (function () {
    var elPainel = document.getElementById('d-painel');
    var elSub = document.getElementById('d-sub');
    var elLado = document.getElementById('d-lado');
    var compAbertos = {};
    var TIPOS = COMPATIBILIDADE_SANGUINEA.map(function (t) { return t.tipo; });
    // Valores da rodada (não são salvos). Os campos de paciente começam no paciente escolhido na Enfermaria
    var tmp = { hemo: 0, comVelocidade: false, entrega: '', guardas: '', guardaDias: '', escDias: '', emprestimo: '',
      doador: '', receptor: '', trQtd: '', placPac: '', placItem: '', cvPac: '', cvDados: '3', cvRes: '', upPac: '',
      rustD10: '', sgPac: '', sgVeneno: '', sgD6: '', acPac: '', acD6: '' };
    // Cor de cada arquétipo na comparação antes do 3º nível (as mesmas das abas)
    var COR_ARQ = { hematologista: '#c8243f', dr_morte: '#5f8f12', farmaceutico: '#0b8aa8', medico_clandestino: '#b9792a', personal_trainer: '#e2581c' };

    var ultimoAviso = '';

    function D() { return ESTADO.doutorado; }

    // Cada ferramenta aparece no painel, embaixo da característica do nível escolhido.
    // ref é a tabela de consulta, que vai para o cartão da direita
    function bloco(titulo, pagina, corpo, ref) {
      return { titulo: titulo, pagina: pagina, corpo: corpo, ref: ref || '' };
    }
    // Ferramentas que não têm o mesmo nome da característica a que pertencem
    var NIVEL_DO_BLOCO = { 'Eu Conheço Um Cara': 3, 'Medicina Rústica': 3, 'Favor dos Grandes e O Cara': 18 };

    function contador(chave, rotulo, extra) {
      return '<div class="d-contador"><span class="d-num">' + D()[chave] + '</span> <span class="d-rot">' + rotulo + '</span></div>' +
        '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-mais="' + chave + '">+1</button>' +
        '<button type="button" class="btn-ghost" data-zerar="' + chave + '">' + (extra || 'Zerar') + '</button></div>';
    }

    function campoNum(id, rotulo, valor, attrs) {
      return '<div class="field-group"><label for="d-' + id + '">' + rotulo + '</label><input type="number" id="d-' + id + '" data-tmp="' + id + '" value="' + esc(valor) + '" step="1" inputmode="numeric" min="0"' + (attrs || '') + '></div>';
    }

    function opcoesTipos(atual) {
      return '<option value="">Não sei</option>' + TIPOS.map(function (t) { return '<option' + (t === atual ? ' selected' : '') + '>' + t + '</option>'; }).join('');
    }

    function pacPor(id) { return ESTADO.pacientes.filter(function (p) { return p.id === id; })[0] || null; }
    function pacTmp(chave) { return pacPor(tmp[chave]) || pacPor(ESTADO.pacienteAtual); }

    // Select de paciente que guarda a escolha em tmp[chave]
    function campoPac(chave, rotulo) {
      var atual = pacTmp(chave);
      return '<div class="field-group"><label for="d-' + chave + '">' + rotulo + '</label><select id="d-' + chave + '" data-tmp="' + chave + '">' +
        '<option value="">Escolha</option>' + ESTADO.pacientes.map(function (p) {
          return '<option value="' + p.id + '"' + (atual && atual.id === p.id ? ' selected' : '') + '>' + esc(p.nome) + (p.pv.atual != null ? ' (' + textoPv(p) + ')' : '') + '</option>';
        }).join('') + '</select></div>';
    }

    // min dados de (max/min) lados: 1 a 6 é 1d6, 3 a 24 é 3d8. Digita o da mesa ou rola aqui.
    function campoDado(chave, rotulo, min, max, nome) {
      var f = min + 'd' + (max / min);
      var html = campoNum(chave, rotulo, tmp[chave], ' min="' + min + '" max="' + max + '" placeholder="' + min + ' a ' + max + '" data-dados="' + f + '"');
      return html.slice(0, -6).replace('<input', '<span class="d-dado"><input') + botaoDado('d-' + chave, 'Rolar', 'Rolar ' + f + ' no app', nome) + '</span></div>';
    }

    var SEM_PACIENTES = '<p class="mao-obra-note">Cadastre os pacientes na aba Enfermaria para usar esta ferramenta.</p>';

    function textoPv(p) { return p.pv.atual == null ? 'PV não anotado' : p.pv.atual + (p.pv.max != null ? '/' + p.pv.max : '') + ' PV'; }

    // Muda o PV anotado sem passar do máximo nem cair abaixo de 0
    function mudarPv(p, delta) {
      var v = Math.max(0, p.pv.atual + delta);
      p.pv.atual = p.pv.max != null ? Math.min(p.pv.max, v) : v;
    }

    function listaAlunos() {
      return '<datalist id="d-alunos">' + ESTADO.pacientes.map(function (p) { return '<option value="' + esc(p.nome) + '">'; }).join('') + '</datalist>';
    }

    var FERRAMENTAS = {
      hematologista: function (n) {
        var out = [];
        var d = D();
        out.push(bloco('Controle Sanguíneo', 50,
          '<p class="mao-obra-note">Moldar Sangue identifica o tipo. Se a mesa sorteia, digite o d8 que saiu ou role aqui: o número vira o tipo da tabela.</p>' +
          (ESTADO.pacientes.length ? '<table class="tabela d-tabela"><thead><tr><th>Paciente</th><th>Tipo</th><th>d8</th></tr></thead><tbody>' +
            ESTADO.pacientes.map(function (p) {
              return '<tr><td>' + esc(p.nome) + '</td><td><label class="sr-only" for="d-tipo-' + p.id + '">Tipo sanguíneo de ' + esc(p.nome) + '</label>' +
                '<select id="d-tipo-' + p.id + '" data-tipo="' + p.id + '">' + opcoesTipos(p.tipo) + '</select></td>' +
                '<td><label class="sr-only" for="d-d8-' + p.id + '">Resultado do d8 de ' + esc(p.nome) + '</label>' +
                '<span class="d-dado"><input type="number" class="pv-input" id="d-d8-' + p.id + '" data-d8="' + p.id + '" min="1" max="8" step="1" inputmode="numeric" placeholder="1 a 8">' +
                botaoDado('d-d8-' + p.id, '', 'Rolar 1d8 para ' + esc(p.nome), 'Tipo sanguíneo de ' + esc(p.nome)) + '</span></td></tr>';
            }).join('') + '</tbody></table>' : SEM_PACIENTES)));
        if (n >= 6) {
          var doa = pacTmp('doador'), rec = pacPor(tmp.receptor);
          var compat = doa && rec && doa !== rec && doa.tipo && rec.tipo ? podeDoarSangue(doa.tipo, rec.tipo) : null;
          out.push(bloco('Transfusão Sanguínea', 50,
            (ESTADO.pacientes.length < 2 ? '<p class="mao-obra-note">A transfusão precisa de dois pacientes na aba Enfermaria.</p>' :
              '<div class="d-linha">' + campoPac('doador', 'Quem doa') + campoPac('receptor', 'Quem recebe') + campoNum('trQtd', 'PV a passar', tmp.trQtd) + '</div>' +
              (compat == null ? '<p class="mao-obra-note">Escolha duas criaturas diferentes e anote o tipo de cada uma no Controle Sanguíneo.</p>'
                : '<p class="d-total"><strong>' + (compat ? 'Compatível' : 'Não compatível') + '</strong>: ' + doa.tipo + (compat ? ' pode' : ' não pode') + ' doar para ' + rec.tipo + '.</p>') +
              '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-acao="transfusao"' + (compat ? '' : ' disabled') + '>Transferir PV</button></div>') +
            '<p class="mao-obra-note">Durante um descanso curto, entre até 5 criaturas, você incluído.</p>',
            '<table class="tabela d-tabela"><thead><tr><th>d8</th><th>Tipo</th><th>Doa para</th><th>Recebe de</th></tr></thead><tbody>' +
            COMPATIBILIDADE_SANGUINEA.map(function (t) {
              return '<tr><td>' + t.dado + '</td><td>' + t.tipo + '</td><td>' + (t.doaPara.length === 8 ? 'Todos' : t.doaPara.join(', ')) + '</td><td>' + (t.recebeDe.length === 8 ? 'Todos' : t.recebeDe.join(', ')) + '</td></tr>';
            }).join('') + '</tbody></table>'));
        }
        if (n >= 11) {
          var alvo = pacPor(d.hemostasia);
          out.push(bloco('Hemostasia', 50,
            (ESTADO.pacientes.length ? '<div class="field-group"><label for="d-hemostasia">Quem está sob a Hemostasia</label><select id="d-hemostasia" data-dsel="hemostasia"><option value="">Ninguém</option>' +
              ESTADO.pacientes.map(function (p) { return '<option value="' + p.id + '"' + (p.id === d.hemostasia ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select></div>' : SEM_PACIENTES) +
            (alvo ? '<p class="d-total"><strong>' + esc(alvo.nome) + '</strong> resiste a cortante, perfurante e concussão e é estabilizado se cair a 0 PV.</p>' +
              '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="hemostasia-fim">Encerrar</button></div>' : '') +
            '<p class="mao-obra-note">Dura até o fim do seu próximo turno; manter gasta sua ação a cada turno. Uma criatura por vez.</p>'));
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
        var d = D();
        out.push(bloco('Patologia Pestilenta', 51,
          '<p class="d-total">' + (d.sintoma ? 'Seu sintoma: <strong>' + SINTOMAS_DR_MORTE[d.sintoma - 1] + '</strong>' : 'Nenhum sintoma escolhido.') + '</p>' +
          '<div class="d-linha"><div class="field-group"><label for="d-sintoma">Número da tabela (escolha ou role 1d20)</label><span class="d-dado"><input type="number" id="d-sintoma" data-sintoma="1" min="1" max="20" step="1" inputmode="numeric" value="' + (d.sintoma || '') + '" placeholder="1 a 20">' + botaoDado('d-sintoma', 'Rolar', 'Rolar 1d20 no app', 'Sintoma do Dr. Morte') + '</span></div></div>' +
          '<p class="mao-obra-note">Só para interpretação: nenhum sintoma dá desvantagem. Você é imune a doenças e venenos e tem desvantagem em Força (Atletismo).</p>',
          '<table class="tabela d-tabela"><thead><tr><th>Nº</th><th>Sintoma</th></tr></thead><tbody>' +
          SINTOMAS_DR_MORTE.map(function (t, i) {
            return '<tr' + (d.sintoma === i + 1 ? ' class="d-sel"' : '') + '><td>' + (i + 1) + '</td><td>' + t + '</td></tr>';
          }).join('') + '</tbody></table>'));
        if (n >= 6) {
          var kitOk = ESTADO.nivelCurandeiro >= MAO_FIRME_NIVEL || ESTADO.kitUsos > 0;
          out.push(bloco('Hematologia Tóxica', 51,
            '<div class="d-linha"><div class="field-group"><label for="d-dpv">Seus PV atuais</label><input type="number" id="d-dpv" data-dpv="1" min="0" max="9999" step="1" inputmode="numeric" value="' + (d.pv == null ? '' : d.pv) + '"></div></div>' +
            (d.pvPresos ? '<p class="d-total"><strong>' + d.pvPresos + ' PV</strong> presos: só voltam com 3 litros de água e um descanso curto.</p>' +
              '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="agua">Bebi a água e descansei</button></div>' : '') +
            '<table class="tabela d-tabela"><thead><tr><th>PV</th><th>CD</th><th>Dano</th><th>Preparo</th><th>Frascos</th><th></th></tr></thead><tbody>' +
            HEMATOLOGIA_TOXICA.map(function (l) {
              var mata = d.pv != null && d.pv - l.pv < 1;
              var q = d.frascos[l.pv] || 0;
              return '<tr' + (mata ? ' class="falta"' : '') + '><td>' + l.pv + '</td><td>' + l.cd + '</td><td>' + l.dano + '</td><td>' + l.tempo + '</td><td>' + q +
                (q ? ' <button type="button" class="btn-reset" data-usar-frasco="' + l.pv + '">usar 1</button>' : '') + '</td>' +
                '<td><button type="button" class="btn-ghost" data-veneno="' + l.pv + '"' + (d.pv == null || mata ? ' disabled' : '') + '>Criar</button></td></tr>';
            }).join('') + '</tbody></table>' +
            '<p class="mao-obra-note">' + (d.pv == null ? 'Anote seus PV para criar. ' : '') + 'Cada frasco gasta também 1 ramo preto ou branco do estoque da Botica e usa o Kit de Venenos. O veneno dura 1 minuto na arma.</p>' +
            '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="antitoxina"' + (d.pv != null && d.pv > 5 && kitOk ? '' : ' disabled') + '>Antitoxina (5 PV e 1 uso do kit)</button></div>'));
        }
        if (n >= 11) {
          out.push(bloco('Arma Endógena', 52,
            '<p class="d-total">' + (d.armaInvocada ? '<strong>Arma invocada.</strong> ' : '') + 'Cada acerto: <strong>+' + danoArmaEndogena(n) + ' de veneno</strong>, que ignora resistência e imunidade.</p>' +
            (d.armaInvocada ? '<div class="d-linha">' + campoDado('aeDano', 'Veneno do acerto (' + danoArmaEndogena(n) + ')', parseInt(danoArmaEndogena(n), 10), parseInt(danoArmaEndogena(n), 10) * 8, 'Arma Endógena') + '</div>' +
              (n >= 18 ? '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="arma-contagio"' + (d.pv == null ? ' disabled' : '') + '>Recuperar metade nos seus PV</button></div>' : '') : '') +
            '<div class="result-actions">' + (d.armaInvocada
              ? '<button type="button" class="btn-ghost" data-acao="arma-recolher">Recolher (ação bônus)</button>'
              : '<button type="button" class="btn-ghost btn-strong" data-acao="arma-invocar"' + (d.pv != null && d.pv > 5 ? '' : ' disabled') + '>Invocar (−5 PV)</button>') + '</div>' +
            '<p class="mao-obra-note">' + (d.pv == null ? 'Anote seus PV na Hematologia Tóxica para descontar os 5 PV. ' : '') + (n >= 18 ? 'Contágio Viral: a arma pode ser marcial e você recupera PV igual à metade do dano de veneno causado.' : 'Arma leve feita do próprio corpo.') + '</p>'));
        }
        return out;
      },

      farmaceutico: function (n) {
        var out = [];
        var d = D();
        var itens = receitasDisponiveis(ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro);
        var pp = pacTmp('placPac');
        var item = receitaById(tmp.placItem) || itens[0];
        var doses = pp && item ? d.placebo[pp.id + '|' + item.id] || 0 : 0;
        var ativos = Object.keys(d.placebo);
        out.push(bloco('Efeito Placebo', 52,
          (ESTADO.pacientes.length ?
            '<div class="d-linha">' + campoPac('placPac', 'Quem toma') +
            '<div class="field-group"><label for="d-placItem">Item herbáceo</label><select id="d-placItem" data-tmp="placItem">' +
              itens.map(function (r) { return '<option value="' + r.id + '"' + (item && r.id === item.id ? ' selected' : '') + '>' + r.nome + '</option>'; }).join('') + '</select></div></div>' +
            '<p class="d-total">' + (doses >= 2 ? '<strong>A próxima dose pode ser placebo</strong>: uma receita falsa com o mesmo efeito.' : 'Doses seguidas: <strong>' + doses + ' de 2</strong>.') + '</p>' +
            '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-acao="placebo-dose"' + (pp && doses < 2 ? '' : ' disabled') + '>Tomou 1 dose</button>' +
            '<button type="button" class="btn-ghost" data-acao="placebo-falso"' + (doses >= 2 ? '' : ' disabled') + '>Dei o placebo</button></div>' +
            (ativos.length ? '<ul class="d-mini">' + ativos.map(function (k) {
              var pt = k.split('|'), pa = pacPor(pt[0]), r = receitaById(pt[1]);
              return '<li>' + esc(pa.nome) + ' · ' + r.nome + ': ' + (d.placebo[k] >= 2 ? 'a próxima pode ser placebo' : d.placebo[k] + ' de 2') + '</li>';
            }).join('') + '</ul>' : '')
            : SEM_PACIENTES) +
          '<p class="mao-obra-note">Depois do placebo, a criatura precisa tomar 2 doses de verdade de novo.</p>'));
        if (n >= 6) {
          var dz = d.anestesicoDoses;
          out.push(bloco('Anestésico da Resistência Inabalável', 52,
            contador('anestesicoDoses', 'doses seguidas', 'Passou o efeito') +
            (dz ? '<p class="d-total">Quando o efeito acabar: <strong>vulnerabilidade por ' + vulnerabilidadeAnestesico(dz) + ' minutos</strong>.</p>' : ''),
            '<table class="tabela d-tabela"><thead><tr><th>Ramo</th><th>Resistência</th></tr></thead><tbody>' + Object.keys(ANESTESICO_RAMOS).map(function (c) {
              return '<tr><td><span class="ramo-pill"><span class="ramo-dot ramo-' + c + '"></span>' + RAMOS_MAP[c].nome + '</span></td><td>' + ANESTESICO_RAMOS[c].join(', ') + '</td></tr>';
            }).join('') + '</tbody></table>'));
        }
        if (n >= 11) {
          var nd = +tmp.cvDados;
          out.push(bloco('Cura Vital Ultrapoderosa', 53,
            (ESTADO.pacientes.length ?
              '<div class="d-linha">' + campoPac('cvPac', 'Quem bebe') +
              '<div class="field-group"><label for="d-cvDados">Dados</label><select id="d-cvDados" data-tmp="cvDados">' + [3, 5, 7, 9].map(function (q) {
                return '<option value="' + q + '"' + (q === nd ? ' selected' : '') + '>' + q + 'd8</option>';
              }).join('') + '</select></div>' + campoDado('cvRes', 'Total dos dados', nd, nd * 8, 'Cura Vital Ultrapoderosa') + '</div>' +
              '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-acao="cura-vital">Aplicar a cura</button></div>' : SEM_PACIENTES) +
            (d.curasVitais.length ? '<ul class="d-mini">' + d.curasVitais.map(function (c, i) {
              return '<li>' + esc(pacPor(c.p).nome) + ': <strong>' + c.v + ' de dano</strong> quando completar 24 horas <button type="button" class="btn-reset" data-cv="' + i + '">passaram 24 h</button></li>';
            }).join('') + '</ul>' : '') +
            '<p class="mao-obra-note">Depois de 24 horas, quem bebeu sofre de dano o que curou, sem resistência nem imunidade.</p>'));
        }
        if (n >= 15) {
          var r = riscoUltra(d.ultraDoses, tmp.comVelocidade);
          out.push(bloco('Ultra Energético Incrível', 53,
            contador('ultraDoses', 'doses hoje', 'Novo dia') +
            '<label class="check"><input type="checkbox" data-tmp="comVelocidade"' + (tmp.comVelocidade ? ' checked' : '') + '> Junto com Velocidade (magia ou poção)</label>' +
            (r.morte ? '<p class="aviso"><strong>Mais de 3 no mesmo dia: morte certa.</strong></p>'
              : r.exaustao ? '<p class="d-total">No fim dos 5 minutos: <strong>exaustão ' + r.exaustao + '</strong>.' + (r.ultimaSegura ? ' Esta foi a última dose segura do dia.' : '') + '</p>' : '')));
        }
        if (n >= 18) {
          var sob = pacPor(d.ultimaPocao);
          out.push(bloco('Última Poção de Poder Supremo', 53,
            (sob ? '<p class="d-total"><strong>' + esc(sob.nome) + '</strong> por 10 minutos: vantagem em todos os ataques, resistência a todo dano, +5 em testes de habilidade e de resistência e +6 m de deslocamento.</p>' +
              '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-acao="ultima-fim">Acabou o efeito</button></div>'
              : ESTADO.pacientes.length ? '<div class="d-linha">' + campoPac('upPac', 'Quem bebe') + '</div><div class="result-actions"><button type="button" class="btn-ghost" data-acao="ultima-bebe">Bebeu a poção</button></div>' : SEM_PACIENTES) +
            '<p class="mao-obra-note">No fim: 0 PV e 5 níveis de exaustão.</p>'));
        }
        return out;
      },

      medico_clandestino: function (n) {
        var out = [];
        var d = D();
        out.push(bloco('Eu Conheço Um Cara', 53,
          contador('favores', 'favores a cobrar', 'Zerar') +
          '<p class="mao-obra-note">No Trabalho Honesto (aba Enfermaria), marque a opção do favor: metade do ouro e 1 favor. Cobrou um? Ajuste aqui.</p>' +
          '<div class="result-actions"><button type="button" class="btn-ghost" data-menos="favores"' + (d.favores ? '' : ' disabled') + '>Cobrei um favor (−1)</button></div>'));
        out.push(bloco('Medicina Rústica', 53,
          '<div class="d-contador"><span class="d-num">' + d.kitRustico + '</span> <span class="d-rot">usos no kit improvisado</span></div>' +
          (d.rusticoHoje ? '<p class="mao-obra-note">Você já montou um kit hoje. O descanso longo libera outro.</p>'
            : '<div class="d-linha">' + campoDado('rustD10', 'Resultado do 1d10', 1, 10, 'Medicina Rústica') + '</div>' +
              '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-acao="rustico">Montar o kit (1 minuto)</button></div>') +
          '<p class="mao-obra-note">O botão Usar da Enfermaria gasta primeiro os usos deste kit.</p>'));
        if (n >= 6) {
          out.push(bloco('Curandeiro do Submundo', 54,
            (ESTADO.pacientes.length ?
              '<h3 class="vant-nome">Sangria Rápida</h3><div class="d-linha">' + campoPac('sgPac', 'Aliado envenenado') + campoNum('sgVeneno', 'Dano de veneno nesta rodada', tmp.sgVeneno) + campoDado('sgD6', 'Resultado do 1d6 cortante', 1, 6, 'Sangria Rápida') + '</div>' +
              '<div class="result-actions"><button type="button" class="btn-ghost btn-strong" data-acao="sangria">Fazer a sangria</button></div>' +
              '<p class="mao-obra-note">Cura o dano de veneno da rodada e tira o envenenado, mas causa o 1d6 cortante. Sem permissão do aliado, precisa de jogada de ataque.</p>' +
              '<h3 class="vant-nome">Acupuntura Agressiva</h3><div class="d-linha">' + campoPac('acPac', 'Criatura paralisada') + campoDado('acD6', 'Resultado do 1d6 perfurante', 1, 6, 'Acupuntura Agressiva') + '</div>' +
              '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="acupuntura">Aplicar</button></div>' +
              '<p class="mao-obra-note">Usa a ação Ajudar: ela refaz o teste contra a paralisia na hora, com vantagem. Uma vez por rodada.</p>'
              : SEM_PACIENTES) +
            '<p class="mao-obra-note">O Bálsamo de Risco já entra sozinho nas curas da Enfermaria.</p>'));
        }
        if (n >= 11) {
          var entrega = custoServico('entrega', tmp.entrega);
          var guarda = tmp.guardas !== '' && tmp.guardaDias !== '' ? custoServico('guarda_costas', 0, tmp.guardas, tmp.guardaDias) : 0;
          var escon = tmp.escDias !== '' ? custoServico('esconderijo', 0, 0, tmp.escDias) : 0;
          out.push(bloco('Fornecimento Ilícito', 54,
            '<div class="d-linha">' + campoNum('entrega', 'Entrega: valor dos itens (PO)', tmp.entrega, ' max="5000"') + '</div>' +
            (tmp.entrega === '' ? '' : entrega == null ? '<p class="aviso">O limite é 5.000 PO por pedido.</p>' : '<p class="d-total">Com 1/4 de frete: <strong>' + htmlMoeda(entrega) + '</strong>, pago depois.</p>' +
              '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="entrega"' + (entrega ? '' : ' disabled') + '>Fazer o pedido (vira dívida)</button></div>') +
            '<div class="d-linha">' + campoNum('guardas', 'Guarda-costas', tmp.guardas) + campoNum('guardaDias', 'Dias', tmp.guardaDias) + '</div>' +
            (guarda ? '<p class="d-total">' + htmlMoeda(guarda) + ' (10 PO por dia cada, ND 1)</p><div class="result-actions"><button type="button" class="btn-ghost" data-pagar="guarda">Pagar com a Carteira</button></div>' : '') +
            '<div class="d-linha">' + campoNum('escDias', 'Esconderijo: dias', tmp.escDias) + '</div>' +
            (escon ? '<p class="d-total">' + htmlMoeda(escon) + ' (250 PO por dia, até 5 pessoas)</p><div class="result-actions"><button type="button" class="btn-ghost" data-pagar="esconderijo">Pagar com a Carteira</button></div>' : '') +
            '<div class="d-linha"><div class="field-group"><label for="d-saldo">Lavagem: saldo na organização (PO)</label><input type="number" id="d-saldo" data-dnum="saldoLavagem" min="0" step="1" inputmode="numeric" value="' + (d.saldoLavagem || '') + '"></div></div>' +
            (d.saldoLavagem ? '<p class="d-total">Rende ' + htmlMoeda(custoServico('lavagem', d.saldoLavagem)) + ' por mês.</p>' : '') +
            '<div class="d-linha">' + campoNum('emprestimo', 'Empréstimo (PO)', tmp.emprestimo) + '</div>' +
            '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="emprestimo"' + (num(tmp.emprestimo, 0) > 0 ? '' : ' disabled') + '>Pegar e lançar na Carteira</button></div>' +
            '<p class="d-total">Dívida com a organização: <strong>' + htmlMoeda(d.divida) + '</strong></p>' +
            '<div class="result-actions"><button type="button" class="btn-ghost" data-acao="pagar-divida"' + (d.divida ? '' : ' disabled') + '>Pagar a dívida com a Carteira</button>' +
            '<button type="button" class="btn-ghost" data-acao="mes"' + (d.saldoLavagem ? '' : ' disabled') + '>Passou 1 mês</button></div>' +
            '<p class="mao-obra-note">O empréstimo é para pagar em 1 mês. Limpeza é a combinar com o Mestre.</p>'));
        }
        if (n >= 18) {
          out.push(bloco('Favor dos Grandes e O Cara', 55,
            '<label class="check"><input type="checkbox" data-flag="favorGrandesUsado"' + (d.favorGrandesUsado ? ' checked' : '') + '> Favor dos Grandes usado este mês</label>' +
            '<label class="check"><input type="checkbox" data-flag="oCaraUsado"' + (d.oCaraUsado ? ' checked' : '') + '> Eu Conheço O Cara já usado (não volta nunca)</label>'));
        }
        return out;
      },

      personal_trainer: function (n) {
        var out = [];
        var d = D();
        var treinos = d.treinos;
        out.push(bloco('Treinamento Intensivo', 55,
          '<form id="d-treino">' + listaAlunos() + '<div class="d-linha">' +
          '<div class="field-group"><label for="d-aluno">Aluno</label><input type="text" id="d-aluno" list="d-alunos" maxlength="40" autocomplete="off"></div>' +
          '<div class="field-group"><label for="d-pericia">Perícia</label><select id="d-pericia">' + PERICIAS.map(function (p) { return '<option>' + p + '</option>'; }).join('') + '</select></div>' +
          '<div class="field-group"><label for="d-modo">Ganha</label><select id="d-modo"><option value="prof">Proficiência</option><option value="esp">Especialização</option></select></div></div>' +
          '<div class="result-actions"><button type="submit" class="btn-ghost btn-strong">Treinar (1 h)</button></div></form>' +
          (treinos.length ? '<ul class="lista-items">' + treinos.map(function (t, i) {
            return '<li class="lista-item d-item"><div class="li-info"><span class="li-nome">' + esc(t.aluno) + '</span><span class="li-sub">' + esc(t.pericia) + ' · ' + (t.modo === 'esp' ? 'especialização' : 'proficiência') + '</span></div>' +
              '<button type="button" class="btn-remove" data-treino="' + i + '" aria-label="Tirar o treino de ' + esc(t.aluno) + '">' + ICON_X + '</button></li>';
          }).join('') + '</ul>' : '<p class="mao-obra-note">Nenhum treino valendo.</p>') +
          '<div class="result-actions"><button type="button" class="btn-ghost" data-novo-dia="1"' + (treinos.length ? '' : ' disabled') + '>Novo dia: quem não treinou perde</button></div>' +
          '<p class="mao-obra-note">Vale 24 horas e só continua se o treino for repetido todo dia com você. Cada perícia é 1 hora.</p>'));
        if (n >= 11) {
          out.push(bloco('Treino Inspirador', 56,
            '<label class="check"><input type="checkbox" data-flag="inspiradorUsado"' + (d.inspiradorUsado ? ' checked' : '') + '> Já usei neste descanso longo</label>' +
            '<p class="mao-obra-note">O aluno ganha 1 talento por 24 horas. O descanso longo da aba Enfermaria desmarca isto.</p>'));
        }
        if (n >= 18) {
          var dias = diasPenalidadeSuco(d.sucoDoses);
          out.push(bloco('O Suco', 56,
            contador('sucoDoses', 'doses seguidas', 'Parou') +
            (dias ? '<p class="d-total">Quando parar: <strong>desvantagem em testes e resistências por ' + dias + (dias > 1 ? ' dias' : ' dia') + '</strong>.</p>' : '') +
            '<p class="mao-obra-note">Força máxima 24 e +4 de Força por 24 horas. Uma semana seguida aumenta o tamanho.</p>'));
          out.push(bloco('Manual do Exercício', 56,
            '<form id="d-manual">' + '<div class="d-linha">' +
            '<div class="field-group"><label for="d-man-aluno">Quem treina</label><input type="text" id="d-man-aluno" list="d-alunos" maxlength="40" autocomplete="off"></div>' +
            '<div class="field-group"><label for="d-man-atr">Atributo</label><select id="d-man-atr">' + ATRIBUTOS.map(function (a) { return '<option>' + a + '</option>'; }).join('') + '</select></div></div>' +
            '<div class="result-actions"><button type="submit" class="btn-ghost btn-strong">Começar</button></div></form>' +
            (d.manuais.length ? '<ul class="lista-items">' + d.manuais.map(function (m, i) {
              var feito = m.horas >= MANUAL_HORAS, perdeu = !feito && m.dias > MANUAL_DIAS;
              return '<li class="lista-item d-item"><div class="li-info"><span class="li-nome">' + esc(m.aluno) + ' · ' + m.atributo + '</span>' +
                '<span class="li-sub">' + (feito ? '<strong>Concluído: +2 em ' + m.atributo + '</strong> (máximo 20)' : perdeu ? 'Passou dos 7 dias: o treino não conta' : m.horas + ' de ' + MANUAL_HORAS + ' horas · dia ' + m.dias + ' de ' + MANUAL_DIAS) + '</span>' +
                (feito || perdeu ? '' : '<span class="result-actions"><button type="button" class="btn-ghost" data-man-h="' + i + '|1">+1 h</button><button type="button" class="btn-ghost" data-man-h="' + i + '|8">+8 h</button><button type="button" class="btn-ghost" data-man-d="' + i + '">Passou 1 dia</button></span>') +
                '</div><button type="button" class="btn-remove" data-man-x="' + i + '" aria-label="Tirar o treino de ' + esc(m.aluno) + '">' + ICON_X + '</button></li>';
            }).join('') + '</ul>' : '') +
            '<p class="mao-obra-note">48 horas em até 7 dias: +2 num atributo, até 20. Cada criatura só ganha uma vez por atributo, e não soma com manual ou tomo do mesmo atributo.</p>'));
        }
        return out;
      }
    };

    function cartaoRef(b) {
      return '<div class="d-ref"><div class="kpi-main"><h2 class="result-label">' + b.titulo + '</h2></div><p class="mao-obra-note">p. ' + b.pagina + '</p>' + b.ref + '</div>';
    }

    function cartao(b) {
      return '<div class="kpi-main"><h2 class="result-label">' + b.titulo + '</h2></div><p class="mao-obra-note">p. ' + b.pagina + '</p>' + b.corpo;
    }

    function render() {
      var arq = arquetipoById(ESTADO.arquetipoCurandeiro);
      var n = ESTADO.nivelCurandeiro;
      // As gavetas são refeitas a cada mudança; guarda quais estavam abertas
      Array.prototype.forEach.call(elPainel.querySelectorAll('details[data-arq]'), function (d) { compAbertos[d.getAttribute('data-arq')] = d.open; });
      if (!arq || n < DOUTORADO_NIVEIS[0]) {
        document.getElementById('d-titulo').textContent = 'Doutorado em Medicina';
        elSub.textContent = n < DOUTORADO_NIVEIS[0] ? 'O Doutorado em Medicina chega no 3º nível (p. 47).' : 'Escolha o Doutorado na barra do personagem.';
        elPainel.innerHTML = '<ul class="d-caracs d-comp">' + CURANDEIRO_ARQUETIPOS.map(function (a) {
          // Fechado mostra só os nomes; aberto mostra o que cada característica faz
          return '<li class="d-carac"><details data-arq="' + a.id + '"' + (compAbertos[a.id] ? ' open' : '') + '><summary><span class="d-carac-topo"><span class="t-name"><span class="d-arq-dot" style="background:' + COR_ARQ[a.id] + '"></span>' + a.nome + '</span><span class="d-nv">p. ' + a.pagina + '</span></span>' +
            '<ul class="d-mini">' + a.caracteristicas.map(function (c) { return '<li><strong>' + c.nivel + 'º ' + c.nome + '</strong><span>' + c.efeito + '</span></li>'; }).join('') + '</ul></summary></details></li>';
        }).join('') + '</ul>';
        elLado.innerHTML = cartao(bloco('Doutorado em Medicina', 47, '<p class="result-empty">' + (n < DOUTORADO_NIVEIS[0]
          ? 'Os cinco arquétipos chegam no 3º nível. Ao lado, o que cada um ganha no 3º, 6º, 11º e 18º.' : 'Escolha um dos cinco arquétipos no campo Doutorado, acima das abas. Ao lado, o que cada um ganha.') + '</p>'));
        return;
      }
      document.getElementById('d-titulo').textContent = arq.nome;
      elSub.textContent = (ESTADO.modoProgressao ? 'Características até o ' + n + 'º nível' : 'Todas as características (Progressão desligada)') + ' · p. ' + arq.pagina;
      var carac = caracteristicasAte(ESTADO.modoProgressao ? n : 20, arq.id).filter(function (c) { return c.origem === arq.id; });
      var blocos = FERRAMENTAS[arq.id](n);
      blocos.forEach(function (b) {
        var c = carac.filter(function (x) { return x.nome === b.titulo; })[0];
        b.nivel = NIVEL_DO_BLOCO[b.titulo] || (c ? c.nivel : DOUTORADO_NIVEIS[0]);
      });
      var niveis = carac.map(function (c) { return c.nivel; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      // O nível escolhido volta para o primeiro quando o arquétipo muda
      if (tmp.arqSel !== arq.id || niveis.indexOf(tmp.nivelSel) < 0) { tmp.arqSel = arq.id; tmp.nivelSel = niveis[0]; }
      var sel = tmp.nivelSel;
      var daqui = carac.filter(function (c) { return c.nivel === sel; });
      var nomes = daqui.map(function (c) { return c.nome; });
      var ferr = blocos.filter(function (b) { return b.nivel === sel; });
      elPainel.innerHTML =
        '<div class="segmented d-niveis" style="--k:' + niveis.length + '" role="group" aria-label="Características por nível">' + niveis.map(function (v) {
          var ns = carac.filter(function (c) { return c.nivel === v; }).map(function (c) { return c.nome; }).join(' e ');
          return '<button type="button" class="seg-btn' + (v === sel ? ' active' : '') + '" data-dnivel="' + v + '" aria-pressed="' + (v === sel) + '">' +
            '<span class="d-seg-nv">' + v + 'º nível</span><span class="d-seg-nome">' + ns + '</span></button>';
        }).join('') + '</div>' +
        '<ul class="d-caracs d-sel-caracs">' + daqui.map(function (c) {
          return '<li class="d-carac' + (c.nivel > n ? ' d-bloqueada' : '') + '"><div class="d-carac-topo"><h3 class="t-name">' + c.nome + '</h3><span class="d-nv">' + c.nivel + 'º nível · p. ' + c.pagina + '</span></div>' +
            '<p class="t-sub">' + c.efeito + '</p>' + (c.nivel > n ? '<p class="mao-obra-note">Chega no ' + c.nivel + 'º nível.</p>' : '') + '</li>';
        }).join('') + '</ul>' +
        ferr.map(function (b) {
          return '<div class="d-ferr">' + (nomes.indexOf(b.titulo) < 0 ? '<h4 class="d-ferr-tit">' + b.titulo + ' <span class="d-nv">p. ' + b.pagina + '</span></h4>' : '') + b.corpo + '</div>';
        }).join('') +
        (sel <= n && !ferr.length ? '<p class="mao-obra-note d-ferr">Esta característica não precisa de conta: é só seguir o texto na mesa.</p>' : '') +
        '<p class="aviso" id="d-aviso" role="status" aria-live="polite">' + esc(ultimoAviso) + '</p>';
      // Cartão da direita: a tabela de consulta do nível, ou os pacientes quando não há tabela
      var comRef = ferr.filter(function (b) { return b.ref; });
      elLado.innerHTML = comRef.length ? comRef.map(cartaoRef).join('') :
        cartao(bloco('Pacientes', 0, ESTADO.pacientes.length ? '<ul class="d-pacs">' + ESTADO.pacientes.map(function (p) {
          return '<li><span>' + esc(p.nome) + '</span><span class="d-nv">' + (p.tipo ? p.tipo + ' · ' : '') + textoPv(p) + '</span></li>';
        }).join('') + '</ul>' : SEM_PACIENTES)).replace('<p class="mao-obra-note">p. 0</p>', '<p class="mao-obra-note">Da aba Enfermaria</p>');
      Array.prototype.forEach.call(document.querySelectorAll('#d-painel select, #d-lado select'), function (sel) { vestirSelect(sel); });
    }

    function avisar(t) { ultimoAviso = t; var el = document.getElementById('d-aviso'); if (el) el.textContent = t; }

    // Ações que mexem em PV, estoque ou Carteira guardam o Desfazer antes
    function feito(rotulo, txt) {
      registrarSessao(rotulo);
      avisar(txt || rotulo + '.');
      salvarEstado();
    }

    function inteiro(v) { var n = Math.floor(parseFloat(v)); return isFinite(n) ? n : null; }

    function dadoOk(v, min, max) { var n = inteiro(v); return n != null && n >= min && n <= max ? n : null; }

    var ACOES = {
      transfusao: function () {
        var doa = pacTmp('doador'), rec = pacPor(tmp.receptor);
        var r = transfusao(doa, rec, tmp.trQtd);
        if (!r.ok) {
          avisar({ pacientes: 'Escolha duas criaturas diferentes.', tipo: 'Anote o tipo sanguíneo dos dois.', incompativel: 'Os tipos não são compatíveis.',
            pv: 'Anote o PV atual dos dois na Enfermaria.', zero: 'Nada a passar: confira os PV e o máximo de quem recebe.' }[r.motivo]);
          return;
        }
        guardarDesfazer('Transfusão de ' + doa.nome + ' para ' + rec.nome);
        doa.pv = r.doador; rec.pv = r.receptor;
        tmp.trQtd = '';
        feito('Transfusão: ' + r.qtd + ' PV de ' + doa.nome + ' para ' + rec.nome);
      },
      'hemostasia-fim': function () { D().hemostasia = ''; salvarEstado(); },
      agua: function () {
        var d = D();
        guardarDesfazer('Água e descanso');
        d.pv = (d.pv || 0) + d.pvPresos;
        var volta = d.pvPresos;
        d.pvPresos = 0;
        feito('Hematologia Tóxica: ' + volta + ' PV de volta');
      },
      antitoxina: function () {
        var d = D();
        if (d.pv == null || d.pv - 5 < 1) { avisar('Com esses PV, a antitoxina mataria você.'); return; }
        var maoFirme = ESTADO.nivelCurandeiro >= MAO_FIRME_NIVEL;
        if (!maoFirme && !ESTADO.kitUsos) { avisar('O kit não tem usos.'); return; }
        guardarDesfazer('Antitoxina');
        d.pv -= 5; d.pvPresos += 5;
        if (!maoFirme) ESTADO.kitUsos--;
        feito('Antitoxina: −5 PV' + (maoFirme ? '' : ' e 1 uso do kit'));
      },
      'arma-invocar': function () {
        var d = D();
        if (d.pv == null || d.pv - 5 < 1) { avisar('Com esses PV, invocar a arma mataria você.'); return; }
        guardarDesfazer('Arma Endógena');
        d.pv -= 5; d.armaInvocada = true;
        feito('Arma Endógena invocada: −5 PV');
      },
      'arma-recolher': function () { D().armaInvocada = false; salvarEstado(); },
      // Contágio Viral (nv. 18, p. 52): recupera PV igual à metade do veneno causado
      'arma-contagio': function () {
        var d = D(), k = parseInt(danoArmaEndogena(ESTADO.nivelCurandeiro), 10), v = dadoOk(tmp.aeDano, k, k * 8);
        if (v == null) { avisar('Digite o veneno do acerto, de ' + k + ' a ' + k * 8 + '.'); return; }
        if (d.pv == null) { avisar('Anote seus PV na Hematologia Tóxica.'); return; }
        guardarDesfazer('Contágio Viral');
        d.pv += Math.floor(v / 2);
        tmp.aeDano = '';
        feito('Contágio Viral: +' + Math.floor(v / 2) + ' PV', 'Contágio Viral: ' + v + ' de veneno, você recupera ' + Math.floor(v / 2) + ' PV e fica com ' + d.pv + '.');
      },
      'placebo-dose': function () {
        var pp = pacTmp('placPac'), item = receitaById(tmp.placItem) || receitasDisponiveis(ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro)[0];
        if (!pp) { avisar('Escolha quem toma.'); return; }
        var k = pp.id + '|' + item.id;
        D().placebo[k] = Math.min(2, (D().placebo[k] || 0) + 1);
        avisar(pp.nome + ' tomou ' + item.nome + '.');
        salvarEstado();
      },
      'placebo-falso': function () {
        var pp = pacTmp('placPac'), item = receitaById(tmp.placItem) || receitasDisponiveis(ESTADO.nivelCurandeiro, ESTADO.arquetipoCurandeiro)[0];
        delete D().placebo[pp.id + '|' + item.id];
        feito('Efeito Placebo: ' + pp.nome + ' tomou ' + item.nome + ' falso');
      },
      'cura-vital': function () {
        var p = pacTmp('cvPac'), nd = +tmp.cvDados, v = dadoOk(tmp.cvRes, nd, nd * 8);
        if (!p) { avisar('Escolha quem bebe.'); return; }
        if (v == null) { avisar('Digite o total dos ' + nd + 'd8, de ' + nd + ' a ' + nd * 8 + '.'); return; }
        guardarDesfazer('Cura Vital em ' + p.nome);
        if (p.pv.atual != null) mudarPv(p, v);
        D().curasVitais.push({ p: p.id, v: v });
        tmp.cvRes = '';
        feito('Cura Vital: ' + p.nome + ' +' + v + ' PV', 'Cura Vital: ' + p.nome + ' +' + v + ' PV' + (p.pv.atual != null ? ', fica com ' + textoPv(p) : '') + '. Em 24 horas, ' + v + ' de dano.');
      },
      'ultima-bebe': function () {
        var p = pacTmp('upPac');
        if (!p) { avisar('Escolha quem bebe.'); return; }
        D().ultimaPocao = p.id;
        feito('Última Poção: ' + p.nome + ' bebeu');
      },
      'ultima-fim': function () {
        var p = pacPor(D().ultimaPocao);
        guardarDesfazer('Fim da Última Poção');
        if (p && p.pv.atual != null) p.pv.atual = 0;
        D().ultimaPocao = '';
        feito('Última Poção acabou' + (p ? ': ' + p.nome + ' fica com 0 PV e exaustão 5' : ''));
      },
      rustico: function () {
        var v = dadoOk(tmp.rustD10, 1, 10);
        if (v == null) { avisar('Digite o resultado do 1d10, de 1 a 10.'); return; }
        var d = D();
        d.kitRustico = Math.min(99, d.kitRustico + v);
        d.rusticoHoje = true;
        tmp.rustD10 = '';
        feito('Medicina Rústica: kit improvisado com ' + v + ' usos');
      },
      sangria: function () {
        var p = pacTmp('sgPac'), veneno = Math.max(0, inteiro(tmp.sgVeneno) || 0), d6 = dadoOk(tmp.sgD6, 1, 6);
        if (!p) { avisar('Escolha o aliado.'); return; }
        if (d6 == null) { avisar('Digite o resultado do 1d6, de 1 a 6.'); return; }
        guardarDesfazer('Sangria Rápida em ' + p.nome);
        if (p.pv.atual != null) mudarPv(p, veneno - d6);
        tmp.sgVeneno = tmp.sgD6 = '';
        feito('Sangria Rápida em ' + p.nome + ': +' + veneno + ' de veneno curado, −' + d6 + ' cortante',
          'Sangria Rápida em ' + p.nome + ': cura ' + veneno + ', sofre ' + d6 + ' cortante e deixa de estar envenenado' + (p.pv.atual != null ? '. Fica com ' + textoPv(p) : '') + '.');
      },
      acupuntura: function () {
        var p = pacTmp('acPac'), d6 = dadoOk(tmp.acD6, 1, 6);
        if (!p) { avisar('Escolha a criatura.'); return; }
        if (d6 == null) { avisar('Digite o resultado do 1d6, de 1 a 6.'); return; }
        guardarDesfazer('Acupuntura Agressiva em ' + p.nome);
        if (p.pv.atual != null) mudarPv(p, -d6);
        tmp.acD6 = '';
        feito('Acupuntura Agressiva em ' + p.nome + ': −' + d6 + ' perfurante', 'Acupuntura Agressiva em ' + p.nome + ': ' + d6 + ' perfurante. Ela refaz o teste contra a paralisia com vantagem.');
      },
      entrega: function () {
        var v = custoServico('entrega', tmp.entrega);
        if (!v) return;
        D().divida = Math.round((D().divida + v) * 100) / 100;
        tmp.entrega = '';
        feito('Entrega pedida: ' + fmtMoeda(v) + ' na dívida');
      },
      emprestimo: function () {
        var v = Math.max(0, num(tmp.emprestimo, 0));
        var r = lancarCarteira(ESTADO.carteira, v, 'Empréstimo do submundo');
        if (!r.ok) { avisar('Digite o valor do empréstimo.'); return; }
        guardarDesfazer('Empréstimo');
        ESTADO.carteira = r.carteira;
        D().divida = Math.round((D().divida + v) * 100) / 100;
        tmp.emprestimo = '';
        feito('Empréstimo: +' + fmtMoeda(v) + ' na Carteira, para pagar em 1 mês');
      },
      'pagar-divida': function () {
        var v = D().divida;
        var r = lancarCarteira(ESTADO.carteira, -v, 'Dívida com o submundo');
        if (!r.ok) { avisar('A Carteira não cobre a dívida de ' + fmtMoeda(v) + '.'); return; }
        guardarDesfazer('Pagou a dívida');
        ESTADO.carteira = r.carteira;
        D().divida = 0;
        feito('Dívida paga: −' + fmtMoeda(v));
      },
      mes: function () {
        var d = D(), rende = custoServico('lavagem', d.saldoLavagem);
        d.saldoLavagem = Math.round((d.saldoLavagem + rende) * 100) / 100;
        feito('Passou 1 mês: a lavagem rendeu ' + fmtMoeda(rende), 'Passou 1 mês: a lavagem rendeu ' + fmtMoeda(rende) + '.' + (d.divida ? ' A dívida de ' + fmtMoeda(d.divida) + ' venceu.' : ''));
      }
    };

    function aoClicar(ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-dnivel')) {
        tmp.nivelSel = +b.getAttribute('data-dnivel');
        render();
        var at = elPainel.querySelector('[data-dnivel="' + tmp.nivelSel + '"]');
        if (at) at.focus();
        return;
      }
      var d = D();
      var a;
      if (b.hasAttribute('data-acao')) { ACOES[b.getAttribute('data-acao')](); return; }
      if (b.hasAttribute('data-mais')) d[b.getAttribute('data-mais')] = Math.min(999, d[b.getAttribute('data-mais')] + 1);
      else if (b.hasAttribute('data-menos')) d[b.getAttribute('data-menos')] = Math.max(0, d[b.getAttribute('data-menos')] - 1);
      else if (b.hasAttribute('data-zerar')) d[b.getAttribute('data-zerar')] = 0;
      else if (b.hasAttribute('data-treino')) d.treinos.splice(+b.getAttribute('data-treino'), 1);
      else if (b.hasAttribute('data-novo-dia')) { d.treinos = []; avisar('Novo dia: os treinos acabaram. Treine de novo quem for continuar.'); }
      else if (b.hasAttribute('data-veneno')) {
        var custo = +b.getAttribute('data-veneno');
        var r = criarVeneno(d.pv, custo, ESTADO.estoque);
        if (!r.ok) { avisar(r.motivo === 'pv' ? 'Esse veneno levaria você a 0 PV, e isso é morte.' : 'Falta 1 ramo preto ou branco no estoque da Botica.'); return; }
        guardarDesfazer('Veneno de ' + custo + ' PV');
        d.pv = r.pv; d.pvPresos += custo; ESTADO.estoque = r.estoque;
        d.frascos[custo] = Math.min(99, (d.frascos[custo] || 0) + 1);
        feito('Hematologia Tóxica: veneno de ' + custo + ' PV com 1 ' + RAMOS_MAP[r.ramo].nome);
        return;
      } else if (b.hasAttribute('data-usar-frasco')) {
        a = b.getAttribute('data-usar-frasco');
        d.frascos[a] = Math.max(0, (d.frascos[a] || 0) - 1);
        if (!d.frascos[a]) delete d.frascos[a];
      } else if (b.hasAttribute('data-cv')) {
        var c = d.curasVitais[+b.getAttribute('data-cv')];
        var p = c && pacPor(c.p);
        if (!p) return;
        guardarDesfazer('Dano da Cura Vital em ' + p.nome);
        if (p.pv.atual != null) mudarPv(p, -c.v);
        d.curasVitais.splice(+b.getAttribute('data-cv'), 1);
        feito('Cura Vital: ' + p.nome + ' sofre ' + c.v + ' de dano', 'Cura Vital: ' + p.nome + ' sofre ' + c.v + ' de dano' + (p.pv.atual != null ? ' e fica com ' + textoPv(p) : '') + '.');
        return;
      } else if (b.hasAttribute('data-pagar')) {
        var qual = b.getAttribute('data-pagar');
        var v = qual === 'guarda' ? custoServico('guarda_costas', 0, tmp.guardas, tmp.guardaDias) : custoServico('esconderijo', 0, 0, tmp.escDias);
        var rc = lancarCarteira(ESTADO.carteira, -v, qual === 'guarda' ? 'Guarda-costas' : 'Esconderijo');
        if (!rc.ok) { avisar('A Carteira não cobre ' + fmtMoeda(v) + '.'); return; }
        guardarDesfazer(qual === 'guarda' ? 'Guarda-costas' : 'Esconderijo');
        ESTADO.carteira = rc.carteira;
        feito((qual === 'guarda' ? 'Guarda-costas' : 'Esconderijo') + ': −' + fmtMoeda(v));
        return;
      } else if (b.hasAttribute('data-man-h')) {
        var ph = b.getAttribute('data-man-h').split('|');
        d.manuais[+ph[0]].horas = Math.min(999, d.manuais[+ph[0]].horas + (+ph[1]));
      } else if (b.hasAttribute('data-man-d')) d.manuais[+b.getAttribute('data-man-d')].dias++;
      else if (b.hasAttribute('data-man-x')) d.manuais.splice(+b.getAttribute('data-man-x'), 1);
      else if (b.hasAttribute('data-hemo')) {
        a = b.getAttribute('data-hemo');
        tmp.hemo = a === 'aplicar' ? 1 : a === 'mais' ? Math.min(5, tmp.hemo + 1) : 0;
        render();
        return;
      } else return;
      salvarEstado();
    }

    function aoMudar(ev) {
      var t = ev.target;
      var d = D();
      var p;
      if (t.hasAttribute('data-tmp')) {
        tmp[t.getAttribute('data-tmp')] = t.type === 'checkbox' ? t.checked : t.value;
        render();
      } else if (t.hasAttribute('data-flag')) {
        d[t.getAttribute('data-flag')] = t.checked;
        salvarEstado();
      } else if (t.hasAttribute('data-tipo')) {
        p = pacPor(t.getAttribute('data-tipo'));
        if (p) { p.tipo = t.value; salvarEstado(); }
      } else if (t.hasAttribute('data-d8')) {
        p = pacPor(t.getAttribute('data-d8'));
        var tipo = tipoPorDado(t.value);
        if (!p) return;
        if (!tipo) { avisar('O d8 vai de 1 a 8.'); return; }
        p.tipo = tipo;
        t.setAttribute('data-resultado', 'tipo ' + tipo);
        avisar(p.nome + ': tipo ' + tipo + '.');
        salvarEstado();
      } else if (t.hasAttribute('data-sintoma')) {
        var s = dadoOk(t.value, 1, SINTOMAS_DR_MORTE.length);
        d.sintoma = s || 0;
        if (s) t.setAttribute('data-resultado', SINTOMAS_DR_MORTE[s - 1]);
        salvarEstado();
      } else if (t.hasAttribute('data-dpv')) {
        var v = inteiro(t.value);
        d.pv = t.value === '' || v == null ? null : Math.max(0, Math.min(9999, v));
        salvarEstado();
      } else if (t.hasAttribute('data-dnum')) {
        d[t.getAttribute('data-dnum')] = Math.max(0, Math.min(1e7, Math.round(num(t.value, 0) * 100) / 100));
        salvarEstado();
      } else if (t.hasAttribute('data-dsel')) {
        d[t.getAttribute('data-dsel')] = t.value;
        salvarEstado();
      }
    }

    function aoEnviar(ev) {
      var d = D();
      var aluno;
      if (ev.target.id === 'd-treino') {
        ev.preventDefault();
        aluno = document.getElementById('d-aluno').value.trim().slice(0, 40);
        var pericia = document.getElementById('d-pericia').value;
        var modo = document.getElementById('d-modo').value === 'esp' ? 'esp' : 'prof';
        if (!aluno || d.treinos.length >= 50) { avisar('Preencha o aluno.'); return; }
        d.treinos.push({ aluno: aluno, pericia: pericia, modo: modo });
        avisar(aluno + ' treinou ' + pericia + ' por 1 hora (' + (modo === 'esp' ? 'especialização' : 'proficiência') + ').');
        salvarEstado();
      } else if (ev.target.id === 'd-manual') {
        ev.preventDefault();
        aluno = document.getElementById('d-man-aluno').value.trim().slice(0, 40);
        var atr = document.getElementById('d-man-atr').value;
        if (!aluno || d.manuais.length >= 30) { avisar('Preencha quem treina.'); return; }
        if (d.manuais.some(function (m) { return m.aluno.toLowerCase() === aluno.toLowerCase() && m.atributo === atr; })) {
          avisar(aluno + ' já tem o Manual do Exercício em ' + atr + '. Cada atributo vale uma vez só.');
          return;
        }
        d.manuais.push({ aluno: aluno, atributo: atr, horas: 0, dias: 1 });
        avisar(aluno + ' começou o Manual do Exercício em ' + atr + '.');
        salvarEstado();
      }
    }

    [elPainel, elLado].forEach(function (el) {
      el.addEventListener('click', aoClicar);
      el.addEventListener('change', aoMudar);
      el.addEventListener('submit', aoEnviar);
    });

    aoMudarEstado(render);
    render();
  })();
