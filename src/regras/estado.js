  var APP_ID = 'curandeiro';
  var APP_LINK_V = 1;

  var DEFAULTS = {
    aba: 'botica',
    nomePersonagem: '',
    nivelCurandeiro: 1,
    arquetipoCurandeiro: '',
    modoProgressao: true, // desligado, a Botica, a Enfermaria e o Doutorado mostram tudo, com o nível que cada coisa pede
    orcamento: 0, // PO para a lista de compras; 0 = sem orçamento
    sessao: null, // Modo Sessão: foto do começo e o que foi feito, até encerrar
    carteira: { po: 0, pp: 0, pc: 0, hist: [] },
    favoritos: { receitas: [], habilidades: [] }, // aparecem primeiro nos atalhos da Botica e da Enfermaria
    grupo: [], // [{ id, nome, efeito }] efeitos ativos nos aliados
    caderno: { notas: '', checklist: [] }, // checklist: [{ t, ok }]
    diario: [], // [{ ts, titulo, notas }], o mais novo primeiro
    regrasCasa: null, // preenchido com REGRAS_CASA_PADRAO em estadoPadrao(); a Ponte traz o multiplicador de economia
    // Regra da Casa, desligada por padrão; ligada, segue o livro (1 PO, troca qualquer cor)
    ramoMarrom: { ativo: false, preco: 1, troca: ['amarelo', 'verde', 'laranja', 'roxo', 'vermelho', 'azul', 'branco', 'preto'] },
    // Botica
    estoque: { amarelo: 0, verde: 0, laranja: 0, roxo: 0, vermelho: 0, azul: 0, branco: 0, preto: 0 },
    lista: [], // [{ id, qtd }]
    escolhas: {}, // { idDaReceita: cor } para ramo "qualquer" ou "X ou Y"
    bases: {}, // { idDaReceita: idDaBase } para Diluído e Melhoradas
    filtro: 'todas',
    artesao: false, // talento Artesão: desconto na compra de ramos e itens prontos
    origemRamos: 'comprar-ramos', // de onde vêm os ramos da receita escolhida (como na Oficina e na Cozinha)
    // Enfermaria
    kitUsos: KIT_SOCORROS_USOS,
    pacientes: [], // [{ id, nome, tipo, consulta: { min, max, tentativas }, pv: { atual, max }, historico: [{ h, cura }] }]
    pacienteAtual: '',
    usos: {}, // { 'idHabilidade|idPaciente': vezes } dentro da janela atual
    // Doutorado: só contadores que duram mais que uma rodada
    doutorado: {
      anestesicoDoses: 0, ultraDoses: 0, sucoDoses: 0,
      favores: 0, favorGrandesUsado: false, oCaraUsado: false,
      inspiradorUsado: false,
      treinos: [], // [{ aluno, pericia, modo: 'prof' | 'esp' }]
      hemostasia: '', // paciente protegido pela Hemostasia
      sintoma: 0, // Patologia Pestilenta: 1 a 20, 0 = nenhum
      pv: null, pvPresos: 0, frascos: {}, armaInvocada: false, // Dr. Morte: seus PV, os que só voltam com água e descanso, venenos por custo em PV
      placebo: {}, // Efeito Placebo: 'paciente|receita' -> doses seguidas
      curasVitais: [], // [{ p: paciente, v: dano que chega em 24 h }]
      ultimaPocao: '', // paciente sob a Última Poção
      kitRustico: 0, rusticoHoje: false, // Medicina Rústica
      divida: 0, saldoLavagem: 0, // Fornecimento Ilícito, em PO
      manuais: [] // [{ aluno, atributo, horas, dias }]
    }
  };

  function estadoPadrao() {
    var e = JSON.parse(JSON.stringify(DEFAULTS));
    e.regrasCasa = Object.assign({}, REGRAS_CASA_PADRAO);
    return e;
  }

  var ESTADO_KEY = 'curandeiro-estado';

  // O que vem do localStorage (ou de um backup) é conferido campo a campo
  function carregarEstado(raw) {
    var e = estadoPadrao();
    if (!raw || typeof raw !== 'object') return e;
    e.nomePersonagem = typeof raw.nomePersonagem === 'string' ? raw.nomePersonagem.slice(0, 80) : '';
    e.nivelCurandeiro = nivelCurandeiro(raw.nivelCurandeiro);
    e.arquetipoCurandeiro = arquetipoById(raw.arquetipoCurandeiro) ? raw.arquetipoCurandeiro : '';
    e.ramoMarrom = sanitizarRamoMarrom(raw.ramoMarrom);
    e.modoProgressao = raw.modoProgressao !== false;
    e.orcamento = Math.max(0, Math.min(1e7, num(raw.orcamento, 0)));
    e.sessao = sanitizarSessao(raw.sessao);
    e.carteira = sanitizarCarteira(raw.carteira);
    var fav = raw.favoritos && typeof raw.favoritos === 'object' ? raw.favoritos : {};
    e.favoritos.receitas = (Array.isArray(fav.receitas) ? fav.receitas : []).filter(function (id, i, a) { return receitaById(id) && a.indexOf(id) === i; }).slice(0, 12);
    e.favoritos.habilidades = (Array.isArray(fav.habilidades) ? fav.habilidades : []).filter(function (id, i, a) { return habilidadeById(id) && a.indexOf(id) === i; }).slice(0, 12);
    var txt = function (v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; };
    e.grupo = (Array.isArray(raw.grupo) ? raw.grupo : []).filter(function (g) {
      return g && typeof g.id === 'string' && /^[a-z0-9]{1,20}$/.test(g.id) && txt(g.nome, 40).trim();
    }).slice(0, 20).map(function (g) { return { id: g.id, nome: txt(g.nome, 40), efeito: txt(g.efeito, 120) }; });
    var cad = raw.caderno && typeof raw.caderno === 'object' ? raw.caderno : {};
    e.caderno.notas = txt(cad.notas, 20000);
    e.caderno.checklist = (Array.isArray(cad.checklist) ? cad.checklist : []).filter(function (c) { return c && txt(c.t, 120).trim(); })
      .slice(0, 100).map(function (c) { return { t: txt(c.t, 120), ok: c.ok === true }; });
    e.diario = (Array.isArray(raw.diario) ? raw.diario : []).filter(function (d) { return d && txt(d.titulo, 120).trim(); })
      .slice(0, 200).map(function (d) { return { ts: Math.max(0, Math.floor(num(d.ts, 0))), titulo: txt(d.titulo, 120), notas: txt(d.notas, 2000) }; });
    e.regrasCasa = sanitizarRegrasCasa(raw.regrasCasa);
    Object.keys(e.estoque).forEach(function (cor) {
      e.estoque[cor] = Math.max(0, Math.min(99999, Math.floor(num(raw.estoque && raw.estoque[cor], 0))));
    });
    e.lista = (Array.isArray(raw.lista) ? raw.lista : []).filter(function (it) {
      return it && receitaById(it.id);
    }).map(function (it) {
      var item = { id: it.id, qtd: Math.max(1, Math.min(999, Math.floor(num(it.qtd, 1)))) };
      if (it.feito === true) item.feito = true;
      return item;
    }).slice(0, 200);
    ['escolhas', 'bases'].forEach(function (campo) {
      var src = raw[campo] && typeof raw[campo] === 'object' ? raw[campo] : {};
      Object.keys(src).forEach(function (id) {
        var ok = campo === 'escolhas' ? RAMOS_MAP[src[id]] : receitaById(src[id]);
        if (receitaById(id) && ok) e[campo][id] = src[id];
      });
    });
    e.filtro = ['todas', 'curandeiro', 'gerais'].indexOf(raw.filtro) >= 0 ? raw.filtro : 'todas';
    e.artesao = raw.artesao === true;
    e.origemRamos = ORIGENS_RAMOS.indexOf(raw.origemRamos) >= 0 ? raw.origemRamos : 'comprar-ramos';
    e.kitUsos = Math.max(0, Math.min(KIT_SOCORROS_USOS, Math.floor(num(raw.kitUsos, KIT_SOCORROS_USOS))));
    // PV em branco fica null; o resto vira inteiro entre o mínimo e 9999
    function pvCampo(v, min) {
      if (v == null || v === '') return null;
      var n = Math.floor(parseFloat(v));
      return isFinite(n) ? Math.max(min, Math.min(9999, n)) : null;
    }
    e.pacientes = (Array.isArray(raw.pacientes) ? raw.pacientes : []).filter(function (pc) {
      return pc && typeof pc.id === 'string' && /^[a-z0-9]{1,20}$/.test(pc.id) && typeof pc.nome === 'string';
    }).slice(0, 30).map(function (pc) {
      var c = pc.consulta || {};
      return {
        id: pc.id,
        nome: pc.nome.slice(0, 40),
        tipo: COMPATIBILIDADE_SANGUINEA.some(function (t) { return t.tipo === pc.tipo; }) ? pc.tipo : '',
        consulta: {
          min: Math.max(0, Math.floor(num(c.min, 0))),
          max: c.max == null || c.max === '' ? null : Math.max(0, Math.floor(num(c.max, 0))),
          tentativas: Math.max(0, Math.min(3, Math.floor(num(c.tentativas, 0))))
        },
        pv: { atual: pvCampo(pc.pv && pc.pv.atual, 0), max: pvCampo(pc.pv && pc.pv.max, 1) },
        historico: (Array.isArray(pc.historico) ? pc.historico : []).filter(function (x) {
          return x && habilidadeById(x.h);
        }).slice(-20).map(function (x) { return { h: x.h, cura: Math.max(0, Math.min(9999, Math.floor(num(x.cura, 0)))) }; })
      };
    });
    e.pacienteAtual = e.pacientes.some(function (pc) { return pc.id === raw.pacienteAtual; }) ? raw.pacienteAtual : '';
    var usos = raw.usos && typeof raw.usos === 'object' ? raw.usos : {};
    Object.keys(usos).forEach(function (k) {
      var hab = habilidadeById(k.split('|')[0]);
      var n = Math.floor(num(usos[k], 0));
      if (hab && n > 0) e.usos[k] = Math.min(99, n);
    });
    var d = raw.doutorado && typeof raw.doutorado === 'object' ? raw.doutorado : {};
    ['anestesicoDoses', 'ultraDoses', 'sucoDoses', 'favores'].forEach(function (k) {
      e.doutorado[k] = Math.max(0, Math.min(999, Math.floor(num(d[k], 0))));
    });
    ['favorGrandesUsado', 'oCaraUsado', 'inspiradorUsado', 'armaInvocada', 'rusticoHoje'].forEach(function (k) { e.doutorado[k] = d[k] === true; });
    e.doutorado.treinos = (Array.isArray(d.treinos) ? d.treinos : []).filter(function (t) {
      return t && typeof t.aluno === 'string' && typeof t.pericia === 'string';
    }).slice(0, 50).map(function (t) { return { aluno: t.aluno.slice(0, 40), pericia: t.pericia.slice(0, 40), modo: t.modo === 'esp' ? 'esp' : 'prof' }; });
    var ids = e.pacientes.map(function (pc) { return pc.id; });
    e.doutorado.hemostasia = ids.indexOf(d.hemostasia) >= 0 ? d.hemostasia : '';
    e.doutorado.ultimaPocao = ids.indexOf(d.ultimaPocao) >= 0 ? d.ultimaPocao : '';
    e.doutorado.sintoma = Math.max(0, Math.min(SINTOMAS_DR_MORTE.length, Math.floor(num(d.sintoma, 0))));
    e.doutorado.pv = pvCampo(d.pv, 0);
    ['pvPresos', 'kitRustico'].forEach(function (k) { e.doutorado[k] = Math.max(0, Math.min(9999, Math.floor(num(d[k], 0)))); });
    e.doutorado.kitRustico = Math.min(99, e.doutorado.kitRustico);
    ['divida', 'saldoLavagem'].forEach(function (k) { e.doutorado[k] = Math.max(0, Math.min(1e7, Math.round(num(d[k], 0) * 100) / 100)); });
    e.doutorado.frascos = {};
    HEMATOLOGIA_TOXICA.forEach(function (l) {
      var q = Math.floor(num(d.frascos && d.frascos[l.pv], 0));
      if (q > 0) e.doutorado.frascos[l.pv] = Math.min(99, q);
    });
    e.doutorado.placebo = {};
    Object.keys(d.placebo && typeof d.placebo === 'object' ? d.placebo : {}).forEach(function (k) {
      var partes = k.split('|');
      var q = Math.floor(num(d.placebo[k], 0));
      if (ids.indexOf(partes[0]) >= 0 && receitaById(partes[1]) && q > 0) e.doutorado.placebo[k] = Math.min(2, q);
    });
    e.doutorado.curasVitais = (Array.isArray(d.curasVitais) ? d.curasVitais : []).filter(function (c) {
      return c && ids.indexOf(c.p) >= 0;
    }).slice(0, 30).map(function (c) { return { p: c.p, v: Math.max(0, Math.min(999, Math.floor(num(c.v, 0)))) }; });
    e.doutorado.manuais = (Array.isArray(d.manuais) ? d.manuais : []).filter(function (m) {
      return m && typeof m.aluno === 'string' && ATRIBUTOS.indexOf(m.atributo) >= 0;
    }).slice(0, 30).map(function (m) {
      return { aluno: m.aluno.slice(0, 40), atributo: m.atributo, horas: Math.max(0, Math.min(999, Math.floor(num(m.horas, 0)))), dias: Math.max(1, Math.min(99, Math.floor(num(m.dias, 1)))) };
    });
    return e;
  }
