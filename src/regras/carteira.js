  // Carteira em PO/PP/PC, no mesmo formato do Forjador e do Cozinheiro (a Ponte troca isso entre os três)

  function sanitizarCarteira(c) {
    if (!c || typeof c !== 'object') return { po: 0, pp: 0, pc: 0, hist: [] };
    var hist = [];
    if (Array.isArray(c.hist)) {
      c.hist.slice(0, 20).forEach(function (h) {
        if (!h || typeof h !== 'object') return;
        hist.push({
          id: typeof h.id === 'string' ? h.id : '',
          deltaPc: Math.round(num(h.deltaPc, 0)),
          motivo: typeof h.motivo === 'string' ? h.motivo.slice(0, 80) : '',
          ts: typeof h.ts === 'string' ? h.ts : ''
        });
      });
    }
    return {
      po: Math.max(0, Math.floor(num(c.po, 0))),
      pp: Math.max(0, Math.floor(num(c.pp, 0))),
      pc: Math.max(0, Math.floor(num(c.pc, 0))),
      hist: hist
    };
  }

  function totalPcCarteira(c) { return c.po * 100 + c.pp * 10 + c.pc; }

  // Entrada (positivo) ou saída (negativo) em PO. Sem saldo, recusa e não mexe em nada.
  // Depois de um lançamento as moedas ficam "trocadas" (15 PP viram 1 PO e 5 PP): a mesa decidiu manter assim, o total em PO não muda
  function lancarCarteira(c, deltaPo, motivo, agora) {
    var delta = Math.round(num(deltaPo, 0) * 100);
    var total = totalPcCarteira(c) + delta;
    if (!delta) return { ok: false, motivo: 'zero', carteira: c };
    if (total < 0) return { ok: false, motivo: 'saldo', carteira: c };
    var ts = agora || new Date().toISOString();
    return {
      ok: true,
      carteira: {
        po: Math.floor(total / 100),
        pp: Math.floor((total % 100) / 10),
        pc: total % 10,
        hist: [{ id: 'h' + Date.parse(ts).toString(36), deltaPc: delta, motivo: String(motivo || '').slice(0, 80), ts: ts }].concat(c.hist).slice(0, 20)
      }
    };
  }

  // Botica: compra os ramos que faltam na lista e lança a saída na Carteira, tudo ou nada
  function comprarFaltantes(est, opts) {
    var l = listaCompras(est.lista, est.estoque, opts);
    var falta = l.linhas.filter(function (x) { return x.falta > 0; });
    if (!falta.length) return { ok: false, motivo: 'nada' };
    var pago = lancarCarteira(est.carteira, -l.custoFalta, 'Ramos para a lista da Botica', opts && opts.agora);
    if (!pago.ok) return { ok: false, motivo: pago.motivo, custo: l.custoFalta };
    var estoque = Object.assign({}, est.estoque);
    falta.forEach(function (x) { estoque[x.cor] = (estoque[x.cor] || 0) + x.falta; });
    return { ok: true, estoque: estoque, carteira: pago.carteira, custo: l.custoFalta, comprados: falta };
  }
