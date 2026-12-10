  // Vários personagens no mesmo navegador e o Backup (.json) de todos eles

  var PERFIS_KEY = 'curandeiro-perfis';
  var BACKUP_TIPO = 'curandeiro-backup';
  var MAX_PERFIS = 20;
  var _seqId = 0;

  function novoIdPerfil() {
    _seqId++;
    return 'c' + Date.now().toString(36) + _seqId.toString(36);
  }

  // raw = o que está salvo; legado = o estado de antes da v1.0 (um personagem só)
  function carregarPerfis(raw, legado) {
    var lista = raw && Array.isArray(raw.perfis) ? raw.perfis : [];
    var vistos = {};
    var perfis = lista.filter(function (p) {
      var ok = p && typeof p.id === 'string' && /^[a-z0-9]{1,20}$/.test(p.id) && !vistos[p.id];
      if (ok) vistos[p.id] = true;
      return ok;
    }).slice(0, MAX_PERFIS).map(function (p) { return { id: p.id, estado: carregarEstado(p.estado) }; });
    if (!perfis.length) perfis.push({ id: novoIdPerfil(), estado: carregarEstado(legado) });
    var ativo = raw && perfis.some(function (p) { return p.id === raw.ativo; }) ? raw.ativo : perfis[0].id;
    return { ativo: ativo, perfis: perfis };
  }

  function nomePerfil(p, i) {
    return p.estado.nomePersonagem || 'Curandeiro ' + (i + 1);
  }

  // Mesmo FNV-1a da Ponte
  function checksumBackup(perfis) {
    return calcBancadaChecksum({ perfis: perfis });
  }

  function montarBackup(dados, agora) {
    return {
      tipo: BACKUP_TIPO,
      app: APP_ID,
      v: 1,
      exportadoEm: agora || new Date().toISOString(),
      checksum: checksumBackup(dados.perfis),
      ativo: dados.ativo,
      perfis: dados.perfis
    };
  }

  // Tudo que vem do arquivo passa por carregarPerfis/carregarEstado antes de valer
  function validarBackup(data) {
    if (!data || typeof data !== 'object' || data.tipo !== BACKUP_TIPO || !Array.isArray(data.perfis) || !data.perfis.length) {
      return { ok: false, erro: 'Este arquivo não é um backup da Enfermaria do Curandeiro.' };
    }
    return {
      ok: true,
      checksumOk: String(data.checksum) === checksumBackup(data.perfis),
      perfis: carregarPerfis({ perfis: data.perfis }).perfis
    };
  }

  // Importar só acrescenta: nada do que já está no navegador é apagado
  function acrescentarPerfis(dados, novos) {
    var perfis = dados.perfis.slice();
    var ids = {};
    perfis.forEach(function (p) { ids[p.id] = true; });
    var entraram = 0;
    novos.forEach(function (p) {
      if (perfis.length >= MAX_PERFIS) return;
      perfis.push({ id: ids[p.id] ? novoIdPerfil() : p.id, estado: p.estado });
      ids[perfis[perfis.length - 1].id] = true;
      entraram++;
    });
    return { dados: { ativo: dados.ativo, perfis: perfis }, entraram: entraram, sobraram: novos.length - entraram };
  }

  // O que o site da Bancada recebe no Modo Embutido (bancada:pronto e bancada:resumo)
  function resumoBancada(e) {
    var arq = arquetipoById(e.arquetipoCurandeiro);
    var ramos = Object.keys(e.estoque).reduce(function (t, c) { return t + e.estoque[c]; }, 0);
    var resumo = (e.nomePersonagem ? e.nomePersonagem + ', Curandeiro ' : 'Curandeiro de nível ') + e.nivelCurandeiro + (arq ? ' (' + arq.nome + ')' : '') +
      ': ' + fmtMoeda(totalPcCarteira(e.carteira) / 100 || 0) + ', ' + ramos + ' ramos' +
      (e.nivelCurandeiro < MAO_FIRME_NIVEL ? ', kit com ' + e.kitUsos + ' usos' : '') + '.';
    return {
      personagem: e.nomePersonagem || 'Curandeiro',
      nivel: e.nivelCurandeiro,
      arquetipo: e.arquetipoCurandeiro || '',
      ouroPo: totalPcCarteira(e.carteira) / 100,
      kitUsos: e.kitUsos,
      ramos: ramos,
      resumoMestre: resumo
    };
  }
