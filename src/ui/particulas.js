  // Animação ambiente atrás da página (vinda do estúdio teste-animacoes.html, fora do git):
  // - Botica: Modo infusão, os 8 ramos caindo como plantas, com vento, pólen e lufadas
  // - Enfermaria: Modo bálsamo, cruzes de cura que acendem, sobem e se apagam
  // - Doutorado: Modo laboratório, uma cena por arquétipo (sem arquétipo: gotas de reagente)
  // Regra: nada pisca nem corre; o fundo não pode roubar a atenção dos números.
  (function () {
    var KEY = 'curandeiro-modo-ambiente';
    var canvas = document.getElementById('embers');
    var sw = document.getElementById('forja-switch');
    var lbl = document.getElementById('forja-label');
    if (!canvas || !canvas.getContext || !sw) return;
    var ctx = canvas.getContext('2d');
    var root = document.documentElement;
    var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mqEscuro = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    var ativo = false, rodando = false, laco = 0, ultimo = 0;

    var ROTULOS = { botica: 'Modo infusão', enfermaria: 'Modo bálsamo', doutorado: 'Modo laboratório' };
    var CENA_DO_ARQ = { hematologista: 'H', dr_morte: 'M', farmaceutico: 'F', medico_clandestino: 'C', personal_trainer: 'P' };

    // Estado que o motor do estúdio lê; vem da página
    var aba = 'botica', dark = false, emberCor = '#b88c1a', accentCor = '#755500';
    var varSel = { doutorado: 'A' };
    var parts = [];

    function lerPagina() {
      aba = root.getAttribute('data-oficina') || 'botica';
      var t = root.getAttribute('data-theme');
      dark = t === 'dark' || (t !== 'light' && !!(mqEscuro && mqEscuro.matches));
      varSel.doutorado = CENA_DO_ARQ[root.getAttribute('data-arquetipo')] || 'A';
      var cs = getComputedStyle(root);
      emberCor = cs.getPropertyValue('--ember').trim() || emberCor;
      accentCor = cs.getPropertyValue('--accent').trim() || accentCor;
    }

    // Os 8 ramos da p. 148: cor do app, planta escolhida pelo efeito e peso pelo d20 (quantos números cada um tem)
    var RAMOS_PLANTAS = [
      { id: 'amarelo', planta: 'camomila', nome: 'Amarelo · camomila', cor: '#e6b800', peso: 4 },
      { id: 'verde', planta: 'hortela', nome: 'Verde · hortelã', cor: '#2e9e5b', peso: 4 },
      { id: 'laranja', planta: 'ginkgo', nome: 'Laranja · ginkgo', cor: '#e67322', peso: 3 },
      { id: 'roxo', planta: 'lavanda', nome: 'Roxo · lavanda', cor: '#8a4cc7', peso: 3 },
      { id: 'vermelho', planta: 'bagas', nome: 'Vermelho · bagas', cor: '#cf3434', peso: 2 },
      { id: 'azul', planta: 'borragem', nome: 'Azul · borragem', cor: '#2e78cf', peso: 2 },
      { id: 'branco', planta: 'dente', nome: 'Branco · dente-de-leão', cor: '#f5f5f2', peso: 1 },
      { id: 'preto', planta: 'trevo', nome: 'Preto · trevo', cor: '#242228', peso: 1 }
    ];
    function sortearRamo() {
      var tot = 20, x = Math.random() * tot;
      for (var i = 0; i < RAMOS_PLANTAS.length; i++) { x -= RAMOS_PLANTAS[i].peso; if (x < 0) return RAMOS_PLANTAS[i]; }
      return RAMOS_PLANTAS[0];
    }
    // Plantas em SVG (viewBox -50..50). Cada uma vira imagem em cache para o fundo animado.
    function folhaSerr(len, w, n) {
      var dir = [], esq = [], i, t, hw, y, dente;
      for (i = 0; i <= n; i++) {
        t = i / n; y = -len * t; hw = w * Math.pow(Math.sin(Math.PI * t), 0.85);
        dente = (i % 2 && i < n) ? w * 0.13 : 0;
        dir.push((hw + dente).toFixed(1) + ',' + y.toFixed(1));
        esq.unshift((-hw - dente).toFixed(1) + ',' + y.toFixed(1));
      }
      return 'M0,0 L' + dir.join(' L') + ' L' + esq.join(' L') + ' Z';
    }
    function nervuras(len, w, pares, cor) {
      var d = 'M0,-2 L0,' + (-len * 0.92).toFixed(1), i, y;
      for (i = 1; i <= pares; i++) { y = -len * i / (pares + 1); d += ' M0,' + y.toFixed(1) + ' Q' + (w * 0.4).toFixed(1) + ',' + (y - len * 0.08).toFixed(1) + ' ' + (w * 0.72).toFixed(1) + ',' + (y - len * 0.16).toFixed(1) + ' M0,' + y.toFixed(1) + ' Q' + (-w * 0.4).toFixed(1) + ',' + (y - len * 0.08).toFixed(1) + ' ' + (-w * 0.72).toFixed(1) + ',' + (y - len * 0.16).toFixed(1); }
      return '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="0.9" stroke-linecap="round"/>';
    }
    // Cada planta em 3 camadas (0 = fundo, 1 = meio, 2 = frente). As defs vão em todas.
    function svgPlanta(tipo, escuro, camada) {
      var id = tipo + (escuro ? 'E' : 'C'), df = '', c = ['', '', ''], k, a;
      if (tipo === 'camomila') {
        df = '<defs><linearGradient id="p' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="-44" x2="0" y2="-10"><stop offset="0" stop-color="#ffe98a"/><stop offset="1" stop-color="#d9a400"/></linearGradient>'
          + '<radialGradient id="c' + id + '" cx="-.25" cy="-.3" r="1.1"><stop offset="0" stop-color="#ffcf4a"/><stop offset=".55" stop-color="#d48a10"/><stop offset="1" stop-color="#8a4f00"/></radialGradient></defs>';
        for (k = 0; k < 16; k++) c[k % 2 ? 0 : 1] += '<g transform="rotate(' + (k * 22.5 + (k % 2 ? 6 : 0)) + ')"><path d="M0,-11 C7,-19 7,-37 0,-' + (k % 2 ? 40 : 45) + ' C-7,-37 -7,-19 0,-11Z" fill="url(#p' + id + ')" stroke="#b8860b" stroke-opacity=".35" stroke-width=".6"/><path d="M0,-15 L0,-' + (k % 2 ? 34 : 39) + '" stroke="#a67c00" stroke-opacity=".4" stroke-width=".7"/></g>';
        c[2] += '<circle r="14" fill="url(#c' + id + ')"/>';
        for (k = 0; k < 22; k++) { a = k * 2.4; var rr = 2.5 + 0.5 * k; if (rr > 12) break; c[2] += '<circle cx="' + (Math.cos(a) * rr).toFixed(1) + '" cy="' + (Math.sin(a) * rr).toFixed(1) + '" r=".9" fill="#5e3400" opacity=".45"/>'; }
        c[2] += '<ellipse cx="-4" cy="-5" rx="4" ry="2.5" fill="#fff" opacity=".35"/>';
      } else if (tipo === 'hortela') {
        df = '<defs><linearGradient id="f' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-30"><stop offset="0" stop-color="#1d7a43"/><stop offset="1" stop-color="#5ad08e"/></linearGradient></defs>';
        c[0] += '<path d="M0,48 C2,24 -2,2 0,-42" fill="none" stroke="#2a6b3d" stroke-width="2.6" stroke-linecap="round"/>';
        [[16, 58, 30, 15], [-8, 52, 25, 13], [-28, 44, 18, 9.5]].forEach(function (f, i) {
          [-1, 1].forEach(function (lado) {
            c[i] += '<g transform="translate(0,' + f[0] + ') rotate(' + (lado * f[1]) + ')"><path d="' + folhaSerr(f[2], f[3], 14) + '" fill="url(#f' + id + ')" stroke="#155c32" stroke-width=".6"/>' + nervuras(f[2], f[3], 3, 'rgba(225,255,235,.55)') + '</g>';
          });
        });
        c[2] += '<path d="' + folhaSerr(12, 6, 8) + '" transform="translate(0,-38)" fill="url(#f' + id + ')"/>';
      } else if (tipo === 'ginkgo') {
        df = '<defs><radialGradient id="g' + id + '" gradientUnits="userSpaceOnUse" cx="0" cy="14" r="58"><stop offset="0" stop-color="#b9500c"/><stop offset=".6" stop-color="#e67322"/><stop offset="1" stop-color="#ffb45e"/></radialGradient></defs>';
        c[0] += '<path d="M0,48 C1,36 0,24 0,13" fill="none" stroke="#8a4a14" stroke-width="2.4" stroke-linecap="round"/>';
        c[1] += '<path d="M0,15 C-12,6 -38,-4 -43,-20 Q-40,-30 -32,-34 Q-28,-40 -20,-40 Q-12,-44 -6,-40 L0,-27 L6,-40 Q12,-44 20,-40 Q28,-40 32,-34 Q40,-30 43,-20 C38,-4 12,6 0,15Z" fill="url(#g' + id + ')" stroke="#a5480c" stroke-width=".7"/>';
        for (k = -6; k <= 6; k++) { if (k === 0) continue; a = (-90 + k * 10.5) * Math.PI / 180; c[2] += '<path d="M0,13 L' + (Math.cos(a) * 46).toFixed(1) + ',' + (13 + Math.sin(a) * 50).toFixed(1) + '" stroke="#fff0d8" stroke-opacity=".38" stroke-width=".7"/>'; }
        c[2] += '<path d="M-30,-28 Q-18,-38 -8,-34" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-linecap="round"/>';
      } else if (tipo === 'lavanda') {
        df = '<defs><radialGradient id="l' + id + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#c9a2f2"/><stop offset=".5" stop-color="#8a4cc7"/><stop offset="1" stop-color="#4f2386"/></radialGradient></defs>';
        c[0] += '<path d="M0,48 C1,20 -1,0 0,-30" fill="none" stroke="#6f8a5c" stroke-width="2.2" stroke-linecap="round"/>';
        c[0] += '<path d="M0,40 Q-16,22 -24,2 Q-10,20 0,36Z" fill="#7c9a6a"/><path d="M0,44 Q16,26 22,8 Q10,24 0,40Z" fill="#6c8c5c"/>';
        for (k = 0; k < 12; k++) {
          var by = -2 - k * 4, bx = (k % 2 ? 4.2 : -4.2) * (1 - k / 16), br = 6 - k * 0.28, rot = k % 2 ? 22 : -22;
          c[k % 2 ? 1 : 2] += '<g transform="translate(' + bx.toFixed(1) + ',' + by + ') rotate(' + rot + ')"><ellipse rx="' + (br * 0.72).toFixed(1) + '" ry="' + br.toFixed(1) + '" fill="url(#l' + id + ')"/><ellipse cx="-1" cy="-1.5" rx="1.1" ry="1.8" fill="#fff" opacity=".35"/></g>';
        }
      } else if (tipo === 'bagas') {
        df = '<defs><radialGradient id="b' + id + '" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ff9a8f"/><stop offset=".45" stop-color="#cf3434"/><stop offset="1" stop-color="#6e1010"/></radialGradient>'
          + '<linearGradient id="v' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-22"><stop offset="0" stop-color="#2f6b37"/><stop offset="1" stop-color="#6cbf62"/></linearGradient></defs>';
        c[0] += '<path d="M-6,-44 C-2,-30 0,-20 0,-12" fill="none" stroke="#6b4a2a" stroke-width="2.6" stroke-linecap="round"/>';
        c[0] += '<g transform="translate(-4,-36) rotate(-62)"><path d="' + folhaSerr(24, 9, 12) + '" fill="url(#v' + id + ')" stroke="#1f5226" stroke-width=".6"/>' + nervuras(24, 9, 3, 'rgba(230,255,225,.5)') + '</g>';
        c[0] += '<g transform="translate(-3,-30) rotate(48)"><path d="' + folhaSerr(19, 7.5, 10) + '" fill="url(#v' + id + ')" stroke="#1f5226" stroke-width=".6"/>' + nervuras(19, 7.5, 2, 'rgba(230,255,225,.5)') + '</g>';
        // [x, y, camada]: as de trás no fundo, as do meio e as da frente saltam mais
        var bg = [[13, 2, 0], [-20, 28, 0], [-17, 6, 1], [14, 26, 1], [-2, 14, 2], [-1, 36, 2]];
        bg.forEach(function (b) { c[0] += '<path d="M0,-12 Q' + (b[0] * 0.4).toFixed(1) + ',' + ((b[1] - 12) / 2 - 6).toFixed(1) + ' ' + b[0] + ',' + (b[1] - 10) + '" fill="none" stroke="#5a3d22" stroke-width="1.1"/>'; });
        bg.forEach(function (b) { c[b[2]] += '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="10.5" fill="url(#b' + id + ')"/><ellipse cx="' + (b[0] - 3.6) + '" cy="' + (b[1] - 3.8) + '" rx="2.8" ry="1.9" fill="#fff" opacity=".7" transform="rotate(-30 ' + (b[0] - 3.6) + ' ' + (b[1] - 3.8) + ')"/><circle cx="' + b[0] + '" cy="' + (b[1] + 8.8) + '" r="1.3" fill="#3a0a0a" opacity=".6"/>'; });
      } else if (tipo === 'borragem') {
        df = '<defs><linearGradient id="o' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="-6" x2="0" y2="-44"><stop offset="0" stop-color="#1d4f9c"/><stop offset=".55" stop-color="#2e78cf"/><stop offset="1" stop-color="#8fc0ff"/></linearGradient></defs>';
        for (k = 0; k < 5; k++) c[0] += '<path d="M0,-4 C4,-16 3,-26 0,-32 C-3,-26 -4,-16 0,-4Z" transform="rotate(' + (k * 72 + 36) + ')" fill="#4f7a45"/>';
        for (k = 0; k < 5; k++) c[1] += '<g transform="rotate(' + (k * 72) + ')"><path d="M0,-5 C11,-12 11,-30 0,-45 C-11,-30 -11,-12 0,-5Z" fill="url(#o' + id + ')" stroke="#174483" stroke-width=".6"/><path d="M0,-8 L0,-38" stroke="#bcd8ff" stroke-opacity=".5" stroke-width=".8"/><path d="M-3,-28 Q0,-34 3,-28" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/></g>';
        c[2] += '<circle r="9.5" fill="#eaf1ff"/><circle r="9.5" fill="none" stroke="#9db8e6" stroke-width=".8"/>';
        for (k = 0; k < 5; k++) c[2] += '<path d="M0,0 L-2.4,-8 L2.4,-8Z" transform="rotate(' + (k * 72) + ')" fill="#2a1f3a"/>';
        c[2] += '<circle r="2.6" fill="#120c1c"/>';
      } else if (tipo === 'dente') {
        var haste = escuro ? '#c9d4c5' : '#6f8f6c', raio = escuro ? 'rgba(245,245,242,.85)' : '#8e9890', tufo = escuro ? '#ffffff' : '#7a857d';
        df = '<defs><radialGradient id="h' + id + '"><stop offset="0" stop-color="#fff" stop-opacity="' + (escuro ? '.18' : '.0') + '"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
        c[0] += '<circle r="40" fill="url(#h' + id + ')"/>';
        c[0] += '<path d="M0,48 C3,30 -2,14 0,4" fill="none" stroke="' + haste + '" stroke-width="1.8" stroke-linecap="round"/>';
        for (k = 0; k < 30; k++) {
          a = k * Math.PI * 2 / 30 + (k % 2) * 0.05; var len = 28 + (k % 3) * 3;
          var x = Math.cos(a) * len, y = Math.sin(a) * len, alvo = k % 2 ? 1 : 2;
          c[alvo] += '<path d="M0,0 L' + x.toFixed(1) + ',' + y.toFixed(1) + '" stroke="' + raio + '" stroke-width=".55"/>';
          for (var j = -1; j <= 1; j++) { var aa = a + j * 0.45; c[alvo] += '<path d="M' + x.toFixed(1) + ',' + y.toFixed(1) + ' l' + (Math.cos(aa) * 5.5).toFixed(1) + ',' + (Math.sin(aa) * 5.5).toFixed(1) + '" stroke="' + tufo + '" stroke-width=".7" stroke-linecap="round"/>'; }
        }
        c[2] += '<circle r="4.2" fill="' + (escuro ? '#d8d0b4' : '#b3a988') + '"/>';
      } else if (tipo === 'trevo') {
        df = '<defs><radialGradient id="t' + id + '" gradientUnits="userSpaceOnUse" cx="0" cy="-8" r="34"><stop offset="0" stop-color="#4c4656"/><stop offset="1" stop-color="#17141d"/></radialGradient></defs>';
        c[0] += '<path d="M0,2 C6,20 8,34 2,48" fill="none" stroke="' + (escuro ? '#8a8494' : '#2a2730') + '" stroke-width="2.6" stroke-linecap="round"/>';
        for (k = 0; k < 3; k++) c[k === 0 ? 2 : 1] += '<g transform="rotate(' + (k * 120) + ')"><path d="M0,0 C-4,-6 -22,-14 -22,-27 C-22,-38 -8,-41 0,-31 C8,-41 22,-38 22,-27 C22,-14 4,-6 0,0Z" fill="url(#t' + id + ')"' + (escuro ? ' stroke="rgba(230,235,230,.6)" stroke-width=".9"' : ' stroke="#0d0b11" stroke-width=".6"') + '/><path d="M-11,-24 Q0,-15 11,-24" fill="none" stroke="#a39dad" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/><path d="M0,-3 L0,-29" stroke="#fff" stroke-opacity=".16" stroke-width=".9"/><path d="M-14,-32 Q-10,-37 -5,-35" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.4" stroke-linecap="round"/></g>';
      }
      return df + (camada == null ? c.join('') : c[camada]);
    }
    // ===== Doutorado: uma cena por arquétipo =====
    var ARQ_IDS = ['H', 'M', 'F', 'C', 'P'], cena = { id: null, a: [], b: [], c: [] };
    function cenaArqAtiva() { return aba === 'doutorado' && ARQ_IDS.indexOf(varSel.doutorado) >= 0; }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function montarCena() {
      if (!montarCena.feito) { montarCena.feito = true; preaquecerDout(); }
      var id = varSel.doutorado, area = W * H, i;
      cena = { id: id, a: [], b: [], c: [] };
      if (id === 'H') {
        for (i = 0; i < Math.min(46, area / 22000); i++) cena.a.push(novaHemacia(true));
        for (i = 0; i < 3; i++) cena.b.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(13, 18), vx: rnd(10, 18), fase: rnd(0, 6.28), z: rnd(0.6, 1) });
        for (i = 0; i < 26; i++) cena.c.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.2, 2.4), vx: rnd(30, 60), fase: rnd(0, 6.28) });
      } else if (id === 'M') {
        for (i = 0; i < 26; i++) cena.a.push(novaBolhaToxica(true));
        for (i = 0; i < 10; i++) cena.b.push(novaGota(true));
      } else if (id === 'F') {
        for (i = 0; i < Math.min(34, area / 30000); i++) cena.a.push(novoRemedio(true));
        for (i = 0; i < 40; i++) cena.c.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.8, 1.6), fase: rnd(0, 6.28) });
      } else if (id === 'C') {
        for (i = 0; i < 18; i++) cena.a.push(novaFumaca(true));
        for (i = 0; i < 14; i++) cena.b.push(novaMoeda(true));
        cena.d = []; cena.luz = rnd(0, 6.28);
        for (i = 0; i < 70; i++) cena.c.push({ x: rnd(0, W), y: rnd(0, H), len: rnd(10, 22), v: rnd(380, 520), z: rnd(0.4, 1) });
      } else if (id === 'P') {
        var faixas = Math.max(2, Math.round(H / 260));
        for (i = 0; i < faixas; i++) cena.a.push({ base: H * (i + 0.6) / (faixas + 0.2), x: rnd(0, W), v: rnd(170, 240), beatW: rnd(170, 230), amp: rnd(30, 42), ultimo: -1, z: i % 2 ? 0.65 : 1 });
        for (i = 0; i < 16; i++) cena.c.push(novaFaisca(true));
        cena.fb = 0;
      }
    }
    function novaHemacia(qualquer) { var z = rnd(0.45, 1); return natural({ x: qualquer ? rnd(0, W) : -30, y0: rnd(0, H), r: rnd(6, 12) * z, vx: rnd(16, 30) * z, amp: rnd(8, 26), k: rnd(0.004, 0.009), fase: rnd(0, 6.28), giro: rnd(0, 6.28), vg: rnd(0.6, 1.8), rot: rnd(0, 3.14), vr: rnd(0.2, 0.9), vy: 0, z: z }); }
    function novaBolhaToxica(qualquer) { var z = rnd(0.5, 1); return { x: rnd(0, W), y: qualquer ? rnd(0, H) : H + 20, r: rnd(4, 12) * z, vy: rnd(22, 45) * z, fase: rnd(0, 6.28), estoura: rnd(H * 0.05, H * 0.85), z: z }; }
    function novaGota(qualquer) { var z = rnd(0.5, 1); return { x: rnd(0, W), y: qualquer ? rnd(-H, H) : -20, r: rnd(3.5, 6) * z, vy: rnd(40, 70) * z, z: z }; }
    // Movimento natural de um objeto caindo: cada um tem o próprio ritmo, as velocidades de giro e de
    // deriva mudam devagar ao longo do tempo (nada é constante), e uma parte só balança em vez de tombar.
    function natural(p) {
      p.n = { f1: rnd(0.15, 0.5), f2: rnd(0.12, 0.45), f3: rnd(0.2, 0.6), f4: rnd(0.07, 0.2), p1: rnd(0, 6.28), p2: rnd(0, 6.28), p3: rnd(0, 6.28), p4: rnd(0, 6.28),
        balanca: Math.random() < 0.35, amp: rnd(0.5, 1.3), deriva: rnd(-12, 12), vx: 0 };
      p.vr *= Math.random() < 0.5 ? -1 : 1;
      return p;
    }
    function moverNatural(p, dt, t) {
      var n = p.n;
      // giro no plano: acelera, desacelera e às vezes quase para
      p.rot += p.vr * (0.35 + 0.9 * (0.5 + 0.5 * Math.sin(t * n.f1 + n.p1))) * dt;
      // tombar: velocidade que varia, ou balanço de ida e volta com amplitude própria
      if (n.balanca) p.giro = n.p2 + n.amp * Math.sin(t * p.vg * 0.7 + n.p3) + 0.25 * Math.sin(t * n.f3 + n.p4);
      else p.giro += p.vg * (0.4 + 1.2 * (0.5 + 0.5 * Math.sin(t * n.f2 + n.p2))) * dt;
      // deriva lateral que muda aos poucos (como corrente de ar), mais duas oscilações de ritmos diferentes
      n.vx += ((n.deriva + 18 * Math.sin(t * n.f4 + n.p4)) - n.vx) * Math.min(1, dt * 0.6);
      p.x += (n.vx + 9 * Math.sin(t * n.f3 * 2.3 + n.p1) * (p.z || 1)) * dt;
      // queda com leve arrasto: o objeto desacelera quando está de lado e acelera de frente
      p.y += p.vy * (0.85 + 0.25 * Math.abs(Math.cos(p.giro))) * dt;
    }
    function novoRemedio(qualquer) { var z = rnd(0.5, 1); var sorteio = Math.random(); return natural({ tipo: sorteio < 0.5 ? 'capsula' : sorteio < 0.8 ? 'comprimido' : 'gel', x: rnd(0, W), y: qualquer ? rnd(0, H) : -30, r: rnd(9, 15) * z, vy: rnd(18, 34) * z, rot: rnd(0, 6.28), vr: rnd(0.3, 1.4), giro: rnd(0, 6.28), vg: rnd(0.6, 2.2), fase: rnd(0, 6.28), cor2: Math.random() < 0.5, z: z }); }
    function novaFumaca(qualquer) { return { x: rnd(0, W), y: qualquer ? rnd(0, H) : H + 60, r: rnd(30, 60), vy: rnd(10, 22), cresce: rnd(4, 9), fase: rnd(0, 6.28), vida: qualquer ? rnd(0, 10) : 0, dur: rnd(9, 15) }; }
    function novaMoeda(qualquer) {
      var z = rnd(0.55, 1), u = Math.random();
      var tipo = u < 0.25 ? 'moeda' : u < 0.5 ? 'moeda_pp' : u < 0.74 ? 'moeda_pc' : u < 0.83 ? 'envelope' : u < 0.92 ? 'seringa' : 'bisturi';
      var leve = tipo === 'envelope', moeda = tipo.indexOf('moeda') === 0;
      // cobre é a maior, prata a menor
      var tamMoeda = tipo === 'moeda_pc' ? rnd(11, 15) : tipo === 'moeda_pp' ? rnd(6.5, 9.5) : rnd(8, 12);
      return natural({ tipo: tipo, x: rnd(0, W), y: qualquer ? rnd(0, H) : -40, r: (moeda ? tamMoeda : rnd(15, 21)) * z,
        vy: (leve ? rnd(14, 26) : rnd(25, 45)) * z, giro: rnd(0, 6.28), vg: leve ? rnd(0.8, 1.6) : rnd(2, 4.5),
        rot: rnd(0, 6.28), vr: leve ? 0 : rnd(0.3, 1.4), fase: rnd(0, 6.28), z: z, leve: leve });
    }
    function novaFaisca(qualquer) {
      var lista = ['halter', 'halter', 'anilha', 'anilha', 'kettlebell', 'coracao', 'coracao', 'raio', 'cronometro', 'garrafa'];
      var ic = lista[Math.floor(Math.random() * lista.length)], z = rnd(0.6, 1);
      var esc = { halter: 1.5, anilha: 1.15, kettlebell: 1.1, coracao: 1, raio: 0.95, cronometro: 1.05, garrafa: 1.15 }[ic];
      return natural({ icone: ic, x: rnd(0, W), y: qualquer ? rnd(0, H) : H + 40, vy: rnd(18, 40) * z, tam: rnd(22, 31) * esc * z, z: z,
        fase: rnd(0, 6.28), rot: rnd(-0.4, 0.4), vr: rnd(0.2, 0.9), giro: rnd(0, 6.28), vg: rnd(0.8, 2.2) });
    }
    // forma do eletrocardiograma numa batida (u de 0 a 1): onda P, complexo QRS e onda T
    function ecg(u) {
      function g(c, l) { return Math.exp(-Math.pow((u - c) / l, 2)); }
      return 0.12 * g(0.14, 0.035) - 0.14 * g(0.27, 0.012) + 1 * g(0.30, 0.012) - 0.25 * g(0.33, 0.014) + 0.22 * g(0.52, 0.06);
    }
    // ---- Desenhos vetoriais do Doutorado (viewBox -50..50), viram bitmap uma vez só ----
    function svgDout(tipo, escuro, A, E) {
      var d = '', k, a, x, y;
      if (tipo === 'hemacia') {
        d = '<defs><radialGradient id="ha"><stop offset="0" stop-color="#e86a78"/><stop offset=".5" stop-color="#d23447"/><stop offset=".82" stop-color="#b21c32"/><stop offset="1" stop-color="#6f0c1d"/></radialGradient>'
          + '<radialGradient id="hb" cx=".42" cy=".4"><stop offset="0" stop-color="#f6a3ad"/><stop offset=".7" stop-color="#d24a5c"/><stop offset="1" stop-color="#b52338"/></radialGradient></defs>'
          + '<circle r="46" fill="url(#ha)"/><circle r="23" fill="url(#hb)" opacity=".92"/>'
          + '<path d="M-14,16 A21,21 0 0 0 18,10" fill="none" stroke="#7a0d1f" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>'
          + '<path d="M-36,-18 A40,40 0 0 1 -6,-40" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>'
          + '<path d="M30,28 A40,40 0 0 1 12,40" fill="none" stroke="#ffd0d6" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>';
      } else if (tipo === 'leucocito') {
        d = '<defs><radialGradient id="la" cx=".4" cy=".38"><stop offset="0" stop-color="#fff7f9"/><stop offset=".75" stop-color="#f0d6dc"/><stop offset="1" stop-color="#d9adb7"/></radialGradient>'
          + '<radialGradient id="lb" cx=".35" cy=".3"><stop offset="0" stop-color="#b57cc2"/><stop offset="1" stop-color="#5f2c6e"/></radialGradient></defs>';
        var borda = '';
        for (k = 0; k <= 48; k++) { a = k / 48 * 6.283; var rr = 44 + 2.2 * Math.sin(a * 7) + 1.4 * Math.sin(a * 3 + 1); borda += (k ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ',' + (Math.sin(a) * rr).toFixed(1); }
        d += '<path d="' + borda + 'Z" fill="url(#la)" fill-opacity=".9" stroke="#c18f9b" stroke-width="1.5"/>';
        for (k = 0; k < 34; k++) { a = k * 2.399; var rg = 8 + (k * 37 % 30); d += '<circle cx="' + (Math.cos(a) * rg).toFixed(1) + '" cy="' + (Math.sin(a) * rg).toFixed(1) + '" r="1.4" fill="#c68aa0" opacity=".55"/>'; }
        d += '<path d="M-20,-6 C-26,-22 -6,-26 -4,-12 C0,-20 18,-20 16,-4 C28,-2 26,18 10,16 C6,26 -12,24 -12,12 C-26,12 -28,0 -20,-6Z" fill="url(#lb)" opacity=".85"/>'
          + '<path d="M-14,-16 C-10,-20 -6,-18 -6,-14" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>'
          + '<ellipse cx="-18" cy="-24" rx="10" ry="5" fill="#fff" opacity=".55" transform="rotate(-30 -18 -24)"/>';
      } else if (tipo === 'plaqueta') {
        d = '<path d="M-30,-8 C-26,-30 6,-34 22,-20 C40,-6 34,20 14,28 C-6,36 -36,20 -30,-8Z" fill="#c98aa6" stroke="#9a5a78" stroke-width="2"/>'
          + '<circle cx="-6" cy="-4" r="4" fill="#8f4a6e" opacity=".6"/><circle cx="8" cy="6" r="3" fill="#8f4a6e" opacity=".6"/><circle cx="-4" cy="12" r="2.5" fill="#8f4a6e" opacity=".5"/>'
          + '<path d="M-20,-14 C-14,-24 0,-26 8,-22" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>';
      } else if (tipo === 'bolha') {
        if (!escuro) {
          // claro: borda na cor escura de destaque, veneno mais denso e reflexo com contorno, para não sumir no fundo claro
          d = '<defs><radialGradient id="ba" cx=".5" cy=".55"><stop offset="0" stop-color="' + E + '" stop-opacity=".18"/><stop offset=".7" stop-color="' + E + '" stop-opacity=".4"/><stop offset="1" stop-color="' + A + '" stop-opacity=".85"/></radialGradient>'
            + '<linearGradient id="bb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + E + '" stop-opacity=".2"/><stop offset="1" stop-color="' + A + '" stop-opacity=".8"/></linearGradient></defs>'
            + '<circle r="45" fill="url(#ba)" stroke="' + A + '" stroke-width="3"/>'
            + '<path d="M-38,14 A40,40 0 0 0 38,14 Q0,26 -38,14Z" fill="url(#bb)"/>'
            + '<ellipse cx="-17" cy="-21" rx="13" ry="7" fill="#fff" stroke="' + A + '" stroke-opacity=".25" stroke-width="1" transform="rotate(-35 -17 -21)"/><circle cx="-4" cy="-31" r="2.6" fill="#fff"/>'
            + '<path d="M22,30 A38,38 0 0 0 36,12" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/>'
            + '<circle cx="10" cy="18" r="4" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="1.4"/><circle cx="-8" cy="26" r="2.6" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="1.2"/><circle cx="20" cy="2" r="2" fill="none" stroke="' + A + '" stroke-opacity=".6" stroke-width="1"/>';
          return d;
        }
        d = '<defs><radialGradient id="ba" cx=".5" cy=".55"><stop offset="0" stop-color="' + E + '" stop-opacity=".08"/><stop offset=".72" stop-color="' + E + '" stop-opacity=".22"/><stop offset="1" stop-color="' + E + '" stop-opacity=".75"/></radialGradient>'
          + '<linearGradient id="bb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + E + '" stop-opacity="0"/><stop offset="1" stop-color="' + E + '" stop-opacity=".5"/></linearGradient></defs>'
          + '<circle r="45" fill="url(#ba)" stroke="' + E + '" stroke-opacity=".8" stroke-width="2"/>'
          + '<path d="M-38,14 A40,40 0 0 0 38,14 Q0,26 -38,14Z" fill="url(#bb)"/>'
          + '<ellipse cx="-17" cy="-21" rx="13" ry="7" fill="#fff" opacity=".85" transform="rotate(-35 -17 -21)"/><circle cx="-4" cy="-31" r="2.6" fill="#fff" opacity=".8"/>'
          + '<path d="M22,30 A38,38 0 0 0 36,12" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>'
          + '<circle cx="10" cy="18" r="4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/><circle cx="-8" cy="26" r="2.6" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1"/><circle cx="20" cy="2" r="2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>';
      } else if (tipo === 'gota') {
        d = '<defs><linearGradient id="ga" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#e2ff9e"/><stop offset=".45" stop-color="' + E + '"/><stop offset="1" stop-color="#2f5a06"/></linearGradient></defs>'
          + '<path d="M0,-46 C10,-28 30,-6 30,16 C30,34 16,46 0,46 C-16,46 -30,34 -30,16 C-30,-6 -10,-28 0,-46Z" fill="url(#ga)" stroke="#2f5a06" stroke-opacity=".5" stroke-width="1.5"/>'
          + '<path d="M-16,10 C-18,24 -10,34 -2,36" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/><ellipse cx="-10" cy="-6" rx="4" ry="8" fill="#fff" opacity=".7" transform="rotate(20 -10 -6)"/>';
      } else if (tipo === 'caveira') {
        var o1 = escuro ? '#eef0e2' : '#f6f1e2', o2 = escuro ? '#c9cdb6' : '#d9d1b9', o3 = escuro ? '#8d957a' : '#a39a80', oco = '#141a0c';
        d = '<defs><radialGradient id="ka1" cx=".4" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="' + o1 + '"/><stop offset=".8" stop-color="' + o2 + '"/><stop offset="1" stop-color="' + o3 + '"/></radialGradient>'
          + '<radialGradient id="ka2" cx=".5" cy=".42"><stop offset="0" stop-color="#000"/><stop offset=".7" stop-color="#05070a"/><stop offset="1" stop-color="#22281a"/></radialGradient>'
          + '<linearGradient id="ka3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + o1 + '"/><stop offset="1" stop-color="' + o3 + '"/></linearGradient></defs>'
          // crânio: testa larga, têmporas afundadas e maçãs do rosto salientes
          + '<path d="M0,-46 C24,-46 38,-30 38,-10 C38,0 35,7 31,11 C29,14 30,19 27,22 L20,24 L-20,24 L-27,22 C-30,19 -29,14 -31,11 C-35,7 -38,0 -38,-10 C-38,-30 -24,-46 0,-46Z" fill="url(#ka1)" stroke="' + o3 + '" stroke-width="1.8"/>'
          + '<path d="M-34,-6 C-30,-2 -30,6 -26,10 M34,-6 C30,-2 30,6 26,10" fill="none" stroke="' + o3 + '" stroke-opacity=".6" stroke-width="2"/>'
          + '<path d="M-24,-38 C-14,-44 4,-45 14,-41" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="5" stroke-linecap="round"/>'
          // rachadura na testa
          + '<path d="M9,-44 L6,-35 L11,-30 L7,-22" fill="none" stroke="' + o3 + '" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>'
          // órbitas fundas com brilho de veneno
          + '<path d="M-26,-4 C-26,-15 -7,-16 -5,-6 C-4,3 -10,8 -16,8 C-23,8 -26,3 -26,-4Z" fill="url(#ka2)"/>'
          + '<path d="M26,-4 C26,-15 7,-16 5,-6 C4,3 10,8 16,8 C23,8 26,3 26,-4Z" fill="url(#ka2)"/>'
          + '<path d="M-25,-9 C-20,-15 -10,-15 -6,-9" fill="none" stroke="' + o3 + '" stroke-width="2.2" stroke-linecap="round"/><path d="M25,-9 C20,-15 10,-15 6,-9" fill="none" stroke="' + o3 + '" stroke-width="2.2" stroke-linecap="round"/>'
          + '<path d="M-24,0 C-22,6 -16,8 -10,6 M24,0 C22,6 16,8 10,6" fill="none" stroke="' + o3 + '" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>'
          // nariz em coração invertido
          + '<path d="M0,8 C-3,10 -6,15 -4,18 C-2,19 -1,17 0,15 C1,17 2,19 4,18 C6,15 3,10 0,8Z" fill="' + oco + '"/>'
          // maxilar superior com dentes
          + '<path d="M-20,22 L20,22 L18,30 L-18,30Z" fill="url(#ka3)" stroke="' + o3 + '" stroke-width="1.4"/>';
        for (k = -3; k <= 3; k++) d += '<rect x="' + (k * 5.2 - 2.2) + '" y="22.5" width="4.4" height="7.5" rx="1.6" fill="' + o1 + '" stroke="' + o3 + '" stroke-width=".9"/>';
        // mandíbula separada, um pouco aberta
        d += '<path d="M-22,33 C-24,40 -16,46 0,46 C16,46 24,40 22,33 L17,32 L-17,32Z" fill="url(#ka3)" stroke="' + o3 + '" stroke-width="1.6"/>';
        for (k = -3; k <= 3; k++) d += '<rect x="' + (k * 5.2 - 2.2) + '" y="31.5" width="4.4" height="6.5" rx="1.6" fill="' + o1 + '" stroke="' + o3 + '" stroke-width=".9"/>';
        d += '<path d="M-14,43 C-6,45 6,45 14,43" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>';
      } else if (tipo === 'capsula' || tipo === 'capsula2') {
        var cor = tipo === 'capsula' ? E : A;
        d = '<defs><linearGradient id="ca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".25" stop-color="' + cor + '"/><stop offset="1" stop-color="' + cor + '"/></linearGradient>'
          + '<linearGradient id="cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef4f6"/><stop offset="1" stop-color="#c9d8de"/></linearGradient></defs>'
          + '<path d="M2,-20 L-28,-20 A20,20 0 0 0 -28,20 L2,20Z" fill="url(#ca)" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>'
          + '<path d="M-2,-20 L28,-20 A20,20 0 0 1 28,20 L-2,20Z" fill="url(#cb)" stroke="rgba(20,50,60,.3)" stroke-width="1.2"/>'
          + '<rect x="-3" y="-21" width="6" height="42" rx="2" fill="url(#cb)" stroke="rgba(20,50,60,.35)" stroke-width="1"/>'
          + '<path d="M-36,-10 L30,-10" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>'
          + '<path d="M-38,10 A20,20 0 0 0 -28,19 L28,19 A20,20 0 0 0 38,10" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="3"/>';
      } else if (tipo === 'comprimido') {
        d = '<defs><radialGradient id="pa" cx=".38" cy=".34"><stop offset="0" stop-color="#ffffff"/><stop offset=".8" stop-color="#e7eff2"/><stop offset="1" stop-color="#c3d3d9"/></radialGradient>'
          + '<radialGradient id="pb" cx=".4" cy=".36"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9f1f4"/></radialGradient></defs>'
          + '<circle r="44" fill="url(#pa)" stroke="rgba(20,50,60,.35)" stroke-width="1.5"/><circle r="34" fill="url(#pb)" stroke="rgba(20,50,60,.12)" stroke-width="1.5"/>'
          + '<path d="M-30,-1 L30,-1" stroke="rgba(20,50,60,.45)" stroke-width="3" stroke-linecap="round"/><path d="M-29,3 L29,3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'
          + '<path d="M-28,-22 A36,36 0 0 1 -4,-36" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
          + '<circle cx="0" cy="-17" r="5" fill="none" stroke="' + A + '" stroke-opacity=".45" stroke-width="2"/>';
      } else if (tipo === 'gel') {
        d = '<defs><radialGradient id="ea" cx=".42" cy=".4"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset=".55" stop-color="#f0b429" stop-opacity=".85"/><stop offset="1" stop-color="#a8650a" stop-opacity=".95"/></radialGradient></defs>'
          + '<ellipse rx="44" ry="27" fill="url(#ea)" stroke="#8a5208" stroke-opacity=".5" stroke-width="1.5"/>'
          + '<ellipse cx="-12" cy="-12" rx="18" ry="6" fill="#fff" opacity=".7" transform="rotate(-8 -12 -12)"/><ellipse cx="14" cy="10" rx="14" ry="6" fill="#ffe08a" opacity=".45"/>';
      } else if (tipo === 'moeda' || tipo === 'moeda_pp' || tipo === 'moeda_pc') {
        // ouro (PO), prata (PP) e cobre (PC): mesmo desenho, metais diferentes
        var M = tipo === 'moeda_pp' ? ['#ffffff', '#c9d0d6', '#6e7a84', '#e6ebef', '#9aa5ae', '#4c5862', 'PP']
              : tipo === 'moeda_pc' ? ['#ffd2b0', '#c8743f', '#6e3214', '#e3955f', '#a9592a', '#5a2a10', 'PC']
              : ['#fff1b8', '#e3b23c', '#8f5c14', '#f7d36a', '#b9832a', '#7a4b10', 'PO'];
        d = '<defs><radialGradient id="ma" cx=".38" cy=".34"><stop offset="0" stop-color="' + M[0] + '"/><stop offset=".45" stop-color="' + M[1] + '"/><stop offset="1" stop-color="' + M[2] + '"/></radialGradient>'
          + '<radialGradient id="mb" cx=".6" cy=".62"><stop offset="0" stop-color="' + M[3] + '"/><stop offset="1" stop-color="' + M[4] + '"/></radialGradient></defs>'
          + '<circle r="47" fill="url(#ma)" stroke="' + M[5] + '" stroke-width="2"/>';
        for (k = 0; k < 60; k++) { a = k / 60 * 6.283; d += '<line x1="' + (Math.cos(a) * 42).toFixed(1) + '" y1="' + (Math.sin(a) * 42).toFixed(1) + '" x2="' + (Math.cos(a) * 46).toFixed(1) + '" y2="' + (Math.sin(a) * 46).toFixed(1) + '" stroke="' + M[5] + '" stroke-opacity=".55" stroke-width="1.2"/>'; }
        d += '<circle r="35" fill="url(#mb)" stroke="' + M[5] + '" stroke-opacity=".6" stroke-width="2"/><circle r="30" fill="none" stroke="' + M[0] + '" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2 3"/>'
          + '<text x="0" y="10" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="28" fill="' + M[5] + '" opacity=".85">' + M[6] + '</text>'
          + '<text x="0" y="9" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="28" fill="' + M[0] + '" opacity=".35">' + M[6] + '</text>'
          + '<path d="M-32,-20 A38,38 0 0 1 -10,-38" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>';
      } else if (tipo === 'seringa') {
        d = '<defs><linearGradient id="sa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".45" stop-color="#e5ecef" stop-opacity=".55"/><stop offset="1" stop-color="#b8c6cc" stop-opacity=".8"/></linearGradient>'
          + '<linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c2"/><stop offset="1" stop-color="' + A + '"/></linearGradient>'
          + '<linearGradient id="sc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6f7"/><stop offset="1" stop-color="#8d9aa1"/></linearGradient></defs>'
          + '<rect x="-48" y="-9" width="4" height="18" rx="1.5" fill="url(#sc)" stroke="#5b666c" stroke-width=".8"/>'
          + '<rect x="-44" y="-2.2" width="16" height="4.4" fill="url(#sc)" stroke="#5b666c" stroke-width=".6"/>'
          + '<rect x="-30" y="-12" width="3" height="24" rx="1" fill="url(#sc)" stroke="#5b666c" stroke-width=".7"/>'
          + '<rect x="-27" y="-8" width="44" height="16" rx="2" fill="url(#sa)" stroke="#6d7d84" stroke-width="1"/>'
          + '<rect x="-8" y="-6.5" width="24" height="13" rx="1.5" fill="url(#sb)" opacity=".9"/>'
          + '<rect x="-10" y="-7" width="3" height="14" fill="#2c3438" opacity=".85"/>';
        for (k = 0; k < 9; k++) d += '<line x1="' + (-22 + k * 4.6) + '" y1="-8" x2="' + (-22 + k * 4.6) + '" y2="' + (k % 2 ? -4.5 : -2.5) + '" stroke="#3d484d" stroke-width=".7"/>';
        d += '<path d="M17,-4 L22,-2 L22,2 L17,4Z" fill="url(#sc)" stroke="#5b666c" stroke-width=".7"/>'
          + '<path d="M22,-0.8 L48,0 L22,0.8Z" fill="#c9d3d8" stroke="#6d7d84" stroke-width=".5"/>'
          + '<path d="M-25,-5.5 L15,-5.5" stroke="#fff" stroke-opacity=".9" stroke-width="1.6" stroke-linecap="round"/>';
      } else if (tipo === 'bisturi') {
        d = '<defs><linearGradient id="ta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7f8"/><stop offset=".5" stop-color="#b5c0c5"/><stop offset="1" stop-color="#6f7c82"/></linearGradient>'
          + '<linearGradient id="tb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#d4dde1"/><stop offset="1" stop-color="#8d9aa1"/></linearGradient></defs>'
          + '<path d="M-48,-4 L8,-5 L10,0 L8,5 L-48,4 Q-50,0 -48,-4Z" fill="url(#ta)" stroke="#55626a" stroke-width=".9"/>';
        for (k = 0; k < 7; k++) d += '<line x1="' + (-40 + k * 4) + '" y1="-3" x2="' + (-40 + k * 4) + '" y2="3" stroke="#55626a" stroke-opacity=".6" stroke-width=".8"/>';
        d += '<rect x="8" y="-3" width="6" height="6" fill="#8d9aa1" stroke="#55626a" stroke-width=".7"/>'
          + '<path d="M14,-3 L30,-6 Q44,-6 49,1 Q36,4 14,3Z" fill="url(#tb)" stroke="#6d7d84" stroke-width=".8"/>'
          + '<path d="M16,2.4 Q36,3.4 48,0.6" fill="none" stroke="#fff" stroke-width="1"/>'
          + '<path d="M-46,-2 L6,-3" stroke="#fff" stroke-opacity=".8" stroke-width="1.2" stroke-linecap="round"/>';
      } else if (tipo === 'envelope') {
        d = '<defs><linearGradient id="ea2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3ead2"/><stop offset="1" stop-color="#c8b98f"/></linearGradient>'
          + '<radialGradient id="eb2" cx=".38" cy=".34"><stop offset="0" stop-color="#e0574a"/><stop offset=".6" stop-color="#a5221b"/><stop offset="1" stop-color="#6b0f0b"/></radialGradient></defs>'
          + '<rect x="-42" y="-28" width="84" height="56" rx="2.5" fill="url(#ea2)" stroke="#8a7a52" stroke-width="1.2"/>'
          + '<path d="M-42,28 L-6,2 M42,28 L6,2" stroke="#9c8b60" stroke-width="1" fill="none"/>'
          + '<path d="M-42,-28 L0,8 L42,-28" fill="#e6dab9" stroke="#8a7a52" stroke-width="1.2"/>'
          + '<path d="M-38,-26 L0,4" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>'
          + '<path d="M0,-3 C6,-6 12,-2 12,4 C14,10 8,15 2,14 C-4,17 -12,12 -11,5 C-14,-1 -6,-6 0,-3Z" fill="url(#eb2)"/>'
          + '<circle cx="0" cy="5" r="6.5" fill="none" stroke="#5a0b08" stroke-opacity=".6" stroke-width="1.2"/>'
          + '<path d="M-3,8 L0,1 L3,8 M-2,5.5 L2,5.5" fill="none" stroke="#f3b3a8" stroke-opacity=".7" stroke-width="1.1"/>'
          + '<ellipse cx="-4" cy="-1" rx="3" ry="1.6" fill="#fff" opacity=".45"/>';
      } else if (tipo === 'halter') {
        var ferro = escuro ? '#5d6470' : '#3d434c', brilho2 = escuro ? '#a3aab5' : '#8b939e';
        d = '<rect x="-30" y="-4" width="60" height="8" rx="3" fill="' + brilho2 + '" stroke="' + ferro + '" stroke-width="1.5"/>';
        [-1, 1].forEach(function (lado) {
          d += '<rect x="' + (lado < 0 ? -44 : 30) + '" y="-24" width="14" height="48" rx="4" fill="' + ferro + '"/>'
            + '<rect x="' + (lado < 0 ? -30 : 24) + '" y="-17" width="6" height="34" rx="2" fill="' + A + '"/>'
            + '<rect x="' + (lado < 0 ? -42 : 32) + '" y="-21" width="4" height="40" rx="2" fill="#fff" opacity=".28"/>';
        });
        d += '<rect x="-12" y="-4" width="24" height="8" fill="' + ferro + '" opacity=".35"/>';
        for (k = -10; k <= 10; k += 4) d += '<line x1="' + k + '" y1="-4" x2="' + (k + 2) + '" y2="4" stroke="' + ferro + '" stroke-opacity=".6" stroke-width="1"/>';
      } else if (tipo === 'anilha') {
        var ar = escuro ? ['#6b727c', '#3a3f46', '#9aa2ad'] : ['#4a5058', '#262a30', '#7d858f'];
        d = '<defs><radialGradient id="aa" cx=".38" cy=".34"><stop offset="0" stop-color="' + ar[2] + '"/><stop offset=".6" stop-color="' + ar[0] + '"/><stop offset="1" stop-color="' + ar[1] + '"/></radialGradient></defs>'
          + '<circle r="47" fill="url(#aa)" stroke="' + ar[1] + '" stroke-width="2"/><circle r="40" fill="none" stroke="' + ar[1] + '" stroke-opacity=".6" stroke-width="2"/>'
          + '<circle r="33" fill="none" stroke="' + ar[2] + '" stroke-opacity=".5" stroke-width="1"/>';
        // três pegadores vazados
        for (k = 0; k < 3; k++) { a = k * 2.094 - 1.5708; d += '<ellipse cx="' + (Math.cos(a) * 25).toFixed(1) + '" cy="' + (Math.sin(a) * 25).toFixed(1) + '" rx="9" ry="5" transform="rotate(' + (a * 57.3 + 90).toFixed(0) + ' ' + (Math.cos(a) * 25).toFixed(1) + ' ' + (Math.sin(a) * 25).toFixed(1) + ')" fill="' + ar[1] + '" stroke="' + ar[2] + '" stroke-opacity=".4" stroke-width="1"/>'; }
        d += '<circle r="12" fill="#c9ced4" stroke="' + ar[1] + '" stroke-width="2"/><circle r="7" fill="' + ar[1] + '"/>'
          + '<text x="0" y="40" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="11" fill="' + A + '">20 KG</text>'
          + '<path d="M-36,-24 A44,44 0 0 1 -10,-44" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>';
      } else if (tipo === 'kettlebell') {
        var kf = escuro ? ['#5d646e', '#2e3238', '#9aa2ad'] : ['#3f454d', '#1f2328', '#7d858f'];
        d = '<defs><radialGradient id="kb" cx=".36" cy=".4"><stop offset="0" stop-color="' + kf[2] + '"/><stop offset=".55" stop-color="' + kf[0] + '"/><stop offset="1" stop-color="' + kf[1] + '"/></radialGradient></defs>'
          + '<path d="M-20,-14 C-22,-40 22,-40 20,-14" fill="none" stroke="' + kf[1] + '" stroke-width="11" stroke-linecap="round"/>'
          + '<path d="M-20,-14 C-22,-40 22,-40 20,-14" fill="none" stroke="' + kf[0] + '" stroke-width="7" stroke-linecap="round"/>'
          + '<path d="M-14,-34 C-6,-38 6,-38 12,-35" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>'
          + '<path d="M-34,14 C-36,-12 -18,-20 0,-20 C18,-20 36,-12 34,14 C33,32 18,42 0,42 C-18,42 -33,32 -34,14Z" fill="url(#kb)" stroke="' + kf[1] + '" stroke-width="2"/>'
          + '<rect x="-22" y="38" width="44" height="6" rx="2" fill="' + kf[1] + '"/>'
          + '<circle cx="0" cy="12" r="12" fill="' + A + '" opacity=".9"/><text x="0" y="16.5" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="12" fill="#fff">16</text>'
          + '<path d="M-24,-4 C-20,-12 -10,-16 -2,-16" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>';
      } else if (tipo === 'cronometro') {
        d = '<defs><radialGradient id="cr" cx=".4" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe3e6"/></radialGradient>'
          + '<linearGradient id="cr2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0b0"/><stop offset="1" stop-color="' + A + '"/></linearGradient></defs>'
          + '<rect x="-7" y="-48" width="14" height="9" rx="2" fill="url(#cr2)" stroke="#5a2a10" stroke-opacity=".5"/><rect x="-3" y="-41" width="6" height="6" fill="#8a929b"/>'
          + '<path d="M24,-34 L31,-41 L36,-36 L29,-29Z" fill="url(#cr2)" stroke="#5a2a10" stroke-opacity=".5"/>'
          + '<circle cy="4" r="40" fill="url(#cr2)" stroke="#5a2a10" stroke-opacity=".5" stroke-width="2"/>'
          + '<circle cy="4" r="33" fill="url(#cr)" stroke="#5a2a10" stroke-opacity=".35" stroke-width="1.5"/>';
        for (k = 0; k < 60; k += 5) { a = k / 60 * 6.283; var l1 = k % 15 ? 28 : 24; d += '<line x1="' + (Math.sin(a) * l1).toFixed(1) + '" y1="' + (4 - Math.cos(a) * l1).toFixed(1) + '" x2="' + (Math.sin(a) * 31).toFixed(1) + '" y2="' + (4 - Math.cos(a) * 31).toFixed(1) + '" stroke="#30363c" stroke-width="' + (k % 15 ? 1.2 : 2.4) + '"/>'; }
        d += '<path d="M-22,-16 A28,28 0 0 1 -4,-24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
      } else if (tipo === 'garrafa') {
        d = '<defs><linearGradient id="gf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + A + '"/><stop offset=".35" stop-color="' + E + '"/><stop offset="1" stop-color="' + A + '"/></linearGradient>'
          + '<linearGradient id="gf2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b3036"/><stop offset=".4" stop-color="#5d646e"/><stop offset="1" stop-color="#2b3036"/></linearGradient></defs>'
          + '<rect x="-5" y="-48" width="10" height="10" rx="2" fill="url(#gf2)"/>'
          + '<path d="M-14,-38 L14,-38 L16,-28 L-16,-28Z" fill="url(#gf2)"/>'
          + '<path d="M-17,-28 L17,-28 L19,40 Q19,46 13,46 L-13,46 Q-19,46 -19,40Z" fill="url(#gf)" stroke="' + A + '" stroke-width="1.5"/>'
          + '<rect x="-19" y="-6" width="38" height="18" fill="#fff" opacity=".9"/><path d="M-12,3 L-6,3 L-3,-2 L1,8 L4,0 L6,3 L12,3" fill="none" stroke="' + A + '" stroke-width="2" stroke-linejoin="round"/>';
        for (k = 0; k < 4; k++) d += '<line x1="12" y1="' + (18 + k * 6) + '" x2="18" y2="' + (18 + k * 6) + '" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>';
        d += '<path d="M-12,-24 L-12,40" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>';
      } else if (tipo === 'coracao') {
        d = '<defs><radialGradient id="ka" cx=".35" cy=".3"><stop offset="0" stop-color="#ffb08a"/><stop offset=".5" stop-color="' + E + '"/><stop offset="1" stop-color="' + A + '"/></radialGradient></defs>'
          + '<path d="M0,40 C-30,18 -46,2 -46,-16 C-46,-32 -34,-42 -22,-42 C-12,-42 -4,-36 0,-28 C4,-36 12,-42 22,-42 C34,-42 46,-32 46,-16 C46,2 30,18 0,40Z" fill="url(#ka)" stroke="' + A + '" stroke-width="2"/>'
          + '<path d="M-32,-20 C-32,-30 -24,-34 -16,-32" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/>'
          + '<path d="M-30,2 L-14,2 L-8,-10 L0,16 L8,-4 L12,2 L30,2" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
      } else if (tipo === 'raio') {
        d = '<defs><linearGradient id="ra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="' + E + '"/></linearGradient></defs>'
          + '<path d="M10,-46 L-26,6 L-4,6 L-12,46 L28,-10 L6,-10Z" fill="url(#ra)" stroke="' + A + '" stroke-width="2.5" stroke-linejoin="round"/>'
          + '<path d="M6,-36 L-16,0" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>';
      }
      return d;
    }
    var DOUT_IMG = {}, DSPR = 160, ESCALA_DOUT = 1.4, MARGEM_DOUT = 1.25; // o desenho ocupa 80% do bitmap; a borda guarda a sombra
    function sprDout(tipo) {
      var key = tipo + (dark ? 'E' : 'C') + accentCor + emberCor, e = DOUT_IMG[key];
      if (!e) {
        e = DOUT_IMG[key] = { im: new Image() };
        var escuroAgora = dark; e.im.onload = function () { var cv = document.createElement('canvas'); cv.width = cv.height = DSPR; var gc = cv.getContext('2d'); var m = DSPR * (1 - 1 / MARGEM_DOUT) / 2; if (!escuroAgora) { gc.shadowColor = 'rgba(30, 20, 10, 0.2)'; gc.shadowBlur = DSPR * 0.05; gc.shadowOffsetY = DSPR * 0.03; } gc.drawImage(e.im, m, m, DSPR - 2 * m, DSPR - 2 * m); e.bmp = cv; var ce = document.createElement('canvas'); ce.width = ce.height = DSPR; var ge = ce.getContext('2d'); ge.drawImage(cv, 0, 0); ge.globalCompositeOperation = 'source-atop'; ge.fillStyle = 'rgba(0,0,0,.42)'; ge.fillRect(0, 0, DSPR, DSPR); e.esc = ce; };
        e.im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="' + DSPR + '" height="' + DSPR + '">' + svgDout(tipo, dark, accentCor, emberCor) + '</svg>');
      }
      return e.bmp;
    }
    function sprDoutEsc(tipo) { sprDout(tipo); return (DOUT_IMG[tipo + (dark ? 'E' : 'C') + accentCor + emberCor] || {}).esc; }
    // desenha o bitmap centrado com tamanho "tam" (já com transformações aplicadas no ctx)
    function pinta(tipo, tam) { var b = sprDout(tipo); if (b) { tam *= ESCALA_DOUT * MARGEM_DOUT; ctx.drawImage(b, -tam / 2, -tam / 2, tam, tam); } }
    // item inteiro, sem achatar; um brilho passa pela face de vez em quando
    function pinta3d(tipo, tam, eixo, giro) {
      var b = sprDout(tipo); if (!b) return;
      tam *= ESCALA_DOUT * MARGEM_DOUT;
      var a0 = ctx.globalAlpha;
      ctx.save(); ctx.drawImage(b, -tam / 2, -tam / 2, tam, tam); ctx.shadowColor = 'transparent';
      var luz = Math.pow(Math.max(0, Math.sin(giro + 0.6)), 20);
      if (luz > 0.05) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a0 * luz * 0.25; ctx.drawImage(b, -tam / 2, -tam / 2, tam, tam); }
      ctx.restore(); ctx.globalAlpha = a0;
    }
    var NOIR = {};
    function noirCache() {
      var k = (dark ? 'E' : 'C') + W + 'x' + H;
      if (!NOIR[k]) {
        var luz = document.createElement('canvas'); luz.width = luz.height = 256; var gl = luz.getContext('2d'), gr = gl.createRadialGradient(128, 128, 0, 128, 128, 128);
        gr.addColorStop(0, dark ? 'rgba(224,164,88,0.16)' : 'rgba(224,164,88,0.14)'); gr.addColorStop(0.55, dark ? 'rgba(224,164,88,0.04)' : 'rgba(224,164,88,0.03)'); gr.addColorStop(1, 'rgba(224,164,88,0)');
        gl.fillStyle = gr; gl.fillRect(0, 0, 256, 256);
        var vw = Math.max(64, Math.round(W / 4)), vh = Math.max(64, Math.round(H / 4)), vin = document.createElement('canvas'); vin.width = vw; vin.height = vh;
        var gv = vin.getContext('2d'), rv = gv.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.35, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
        rv.addColorStop(0, 'rgba(0,0,0,0)'); rv.addColorStop(1, dark ? 'rgba(0,0,0,0.45)' : 'rgba(60,48,36,0.12)'); gv.fillStyle = rv; gv.fillRect(0, 0, vw, vh);
        NOIR = {}; NOIR[k] = { luz: luz, vinheta: vin };
      }
      return NOIR[k];
    }
    // pré-carrega os desenhos do Doutorado no tempo ocioso, para não engasgar na troca de cena
    function preaquecerDout() {
      var tipos = ['hemacia', 'leucocito', 'plaqueta', 'bolha', 'gota', 'caveira', 'capsula', 'capsula2', 'comprimido', 'gel', 'moeda', 'moeda_pp', 'moeda_pc', 'envelope', 'seringa', 'bisturi', 'halter', 'anilha', 'kettlebell', 'cronometro', 'garrafa', 'coracao', 'raio'];
      var fila = tipos.slice(), ocioso = window.requestIdleCallback || function (f) { return setTimeout(f, 60); };
      (function um() { if (!fila.length) return; sprDout(fila.shift()); ocioso(um); })();
    }
    var TUFO = {};
    function tufoFumaca() {
      var k = dark ? 'E' : 'C';
      if (!TUFO[k]) { var c = document.createElement('canvas'); c.width = c.height = 128; var gg = c.getContext('2d'), gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, dark ? 'rgba(190,190,195,1)' : 'rgba(110,105,100,1)'); gr.addColorStop(1, 'rgba(128,128,128,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128); TUFO[k] = c; }
      return TUFO[k];
    }

    function desenharCena(dt, t) {
      var id = cena.id; if (id !== varSel.doutorado) { montarCena(); id = cena.id; }
      var q, g = ctx;
      if (id === 'H') {
        // sinal da batida, discreto de propósito: nada pisca (~50 BPM)
        var batH = (t * 0.85) % 1, forca = Math.exp(-Math.pow((batH - 0.1) / 0.12, 2)) + 0.5 * Math.exp(-Math.pow((batH - 0.38) / 0.12, 2));
        g.save();
        // só uma linha fina e ondulada passando, como o pulso correndo pela artéria (sem faixa vermelha)
        // a linha brilha (halo largo e fraco + núcleo forte), mas só ela: a tela em volta não muda de brilho.
        // A intensidade fica constante enquanto atravessa; só entra e sai suave nas bordas da tela.
        var ox = -W * 0.05 + batH * W * 1.1, entra = Math.min(1, batH / 0.12, (1 - batH) / 0.12);
        g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = emberCor;
        g.beginPath(); for (var yy = 0; yy <= H; yy += 8) { var xx = ox + Math.sin(yy * 0.015 + t * 0.8) * 12; if (!yy) g.moveTo(xx, yy); else g.lineTo(xx, yy); }
        [[18, dark ? 0.05 : 0.04], [8, dark ? 0.1 : 0.08], [3, dark ? 0.3 : 0.24], [1.4, dark ? 0.6 : 0.5]].forEach(function (cam) {
          g.lineWidth = cam[0]; g.globalAlpha = cam[1] * entra; g.stroke();
        });
        if (dark) { g.strokeStyle = '#ffd0d6'; g.lineWidth = 0.7; g.globalAlpha = 0.35 * entra; g.stroke(); }
        g.restore();
        cena.c.forEach(function (p) {
          p.x += p.vx * dt; if (p.x > W + 5) { p.x = -5; p.y = rnd(0, H); }
          g.save(); g.translate(p.x, p.y + Math.sin(t + p.fase) * 4); g.rotate(p.fase + t * 0.6); g.globalAlpha = dark ? 0.7 : 0.75; pinta('plaqueta', p.r * 4); g.restore();
        });
        cena.a.forEach(function (p, k) {
          // o sangue anda em pulsos: todas aceleram juntas a cada batida do coração, cada uma no seu ritmo
          var bat = (t * 0.85) % 1, pulso = 1 + 0.35 * Math.exp(-Math.pow((bat - 0.1) / 0.12, 2)) + 0.15 * Math.exp(-Math.pow((bat - 0.38) / 0.12, 2));
          var n = p.n;
          p.x += p.vx * (0.55 + 0.45 * pulso) * (0.8 + 0.4 * (0.5 + 0.5 * Math.sin(t * n.f1 + n.p1))) * dt;
          // giro e tombo variando como nos outros arquétipos (parte só balança)
          p.rot += p.vr * (0.3 + 0.9 * (0.5 + 0.5 * Math.sin(t * n.f2 + n.p2))) * dt * (n.p3 > 3.14 ? 1 : -1);
          if (n.balanca) p.giro = n.p2 + n.amp * Math.sin(t * p.vg * 0.7 + n.p3);
          else p.giro += p.vg * (0.4 + 1.2 * (0.5 + 0.5 * Math.sin(t * n.f3 + n.p4))) * (0.7 + 0.3 * pulso) * dt;
          // sobe e desce no fluxo com deriva própria que muda aos poucos
          n.vx += ((n.deriva * 0.6 + 10 * Math.sin(t * n.f4 + n.p4)) - n.vx) * Math.min(1, dt * 0.6);
          p.y0 += n.vx * dt;
          if (p.x > W + 30 || p.y0 < -40 || p.y0 > H + 40) { cena.a[k] = novaHemacia(false); return; }
          var y = p.y0 + Math.sin(p.x * p.k + p.fase) * p.amp;
          g.save(); g.translate(p.x, y); g.rotate(p.rot); 
          g.globalAlpha = (dark ? 0.9 : 0.85) * (0.55 + 0.45 * p.z);
          g.rotate(p.giro * 0.3); pinta3d('hemacia', p.r * 2.2 * (1 + 0.03 * forca), 'x', p.giro);
          g.restore();
        });
        cena.b.forEach(function (p) {
          p.x += p.vx * dt; if (p.x > W + 30) { p.x = -30; p.y = rnd(0, H); }
          var resp = 1 + 0.04 * Math.sin(t * 1.3 + p.fase);
          g.save(); g.translate(p.x, p.y + Math.sin(t * 0.7 + p.fase) * 10); g.rotate(t * 0.15 + p.fase); g.scale(resp, 1 / resp);
          g.globalAlpha = (dark ? 0.6 : 0.8) * p.z; pinta('leucocito', p.r * 2.3); g.restore();
        });
      } else if (id === 'M') {
        cena.b.forEach(function (p, k) {
          p.vy += 30 * dt; p.y += p.vy * dt; if (p.y > H + 20) cena.b[k] = novaGota(false);
          // a gota estica um pouco conforme acelera
          var est = 1 + Math.min(0.35, p.vy / 400);
          g.save(); g.translate(p.x, p.y); g.scale(1 / Math.sqrt(est), est); g.globalAlpha = (dark ? 0.85 : 0.8) * p.z; pinta('gota', p.r * 2.6); g.restore();
        });
        cena.a.forEach(function (p, k) {
          if (p.estourou != null) {
            p.estourou += dt; var e = p.estourou / 0.45;
            if (e >= 1) { cena.a[k] = novaBolhaToxica(false); return; }
            g.save(); g.strokeStyle = emberCor; g.lineWidth = 1.2; g.globalAlpha = (1 - e) * 0.7 * p.z;
            g.beginPath(); g.arc(p.x, p.y, p.r * (1 + e * 1.6), 0, 6.283); g.stroke();
            g.fillStyle = emberCor; for (q = 0; q < 6; q++) { var aa = q * 1.047 + p.fase, dd = p.r * (1 + e * 2.4); g.beginPath(); g.arc(p.x + Math.cos(aa) * dd, p.y + Math.sin(aa) * dd + e * e * 10, 1.6 * (1 - e * 0.5), 0, 6.283); g.fill(); }
            g.restore(); return;
          }
          p.y -= p.vy * dt; p.x += Math.sin(t * 1.6 + p.fase) * 12 * dt;
          if (p.y < p.estoura) { p.estourou = 0; return; }
          // a bolha balança e se deforma de leve enquanto sobe
          var wob = 1 + 0.05 * Math.sin(t * 5 + p.fase);
          g.save(); g.translate(p.x, p.y); g.scale(wob, 1 / wob); g.globalAlpha = dark ? 0.85 * p.z : 0.55 + 0.45 * p.z; pinta('bolha', p.r * 2.2); g.restore();
        });
        // caveiras de vapor tóxico: até 3 na tela, uma nova a cada poucos segundos
        var xCav = rnd(W * 0.08, W * 0.92), longe = cena.c.every(function (q) { return Math.abs(q.x - xCav) > W * 0.22 || q.y < H * 0.45; });
        if (cena.c.length < 3 && longe && Math.random() < dt * 0.4) cena.c.push({ x: xCav, y: H + 30, vida: 0, dur: rnd(6, 9), fase: rnd(0, 6.28), r: rnd(14, 24), vy: rnd(24, 40), boca: rnd(0, 6.28) });
        cena.c = cena.c.filter(function (p) { return p.vida <= p.dur; });
        cena.c.forEach(function (p) {
          p.vida += dt; p.y -= p.vy * dt; p.x += Math.sin(t * 0.7 + p.fase) * 14 * dt;
          var al = Math.sin(Math.PI * Math.min(1, p.vida / p.dur)), bri = 0.6 + 0.4 * Math.sin(t * 3 + p.fase);
          g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(t * 0.8 + p.fase) * 0.18);
          // halo verde de vapor atrás
          var hr = p.r * 2.6, hg = g.createRadialGradient(0, 0, 0, 0, 0, hr);
          hg.addColorStop(0, emberCor); hg.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = al * (dark ? 0.22 : 0.16); g.fillStyle = hg; g.beginPath(); g.arc(0, 0, hr, 0, 6.283); g.fill();
          // a caveira se forma do vapor: começa esticada e se firma, e o maxilar bate de leve
          var forma = Math.min(1, p.vida / 1.2), est = 1 + (1 - forma) * 0.25;
          g.scale(1 / est, est); g.globalAlpha = al * (dark ? 0.7 : 0.62);
          pinta('caveira', p.r * 2.4);
          g.shadowColor = 'transparent';
          g.restore();
        });
      } else if (id === 'F') {
        g.fillStyle = emberCor;
        cena.c.forEach(function (p) { p.y += 6 * dt; p.x += Math.sin(t * 0.5 + p.fase) * 5 * dt; if (p.y > H) p.y = 0; g.globalAlpha = 0.3; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill(); });
        cena.a.forEach(function (p, k) {
          moverNatural(p, dt, t);
          if (p.y > H + 30) cena.a[k] = novoRemedio(false);
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
          g.globalAlpha = (dark ? 0.85 : 0.9) * (0.6 + 0.4 * p.z);
          pinta3d(p.tipo === 'capsula' ? (p.cor2 ? 'capsula2' : 'capsula') : p.tipo, p.r * (p.tipo === 'capsula' ? 3.2 : 2.2), p.tipo === 'comprimido' ? 'y' : 'x', p.giro, p.tipo === 'comprimido' ? 0.16 : 0, p.tipo === 'capsula' ? 0.55 : p.tipo === 'gel' ? 0.62 : 0);
          g.restore();
        });
      } else if (id === 'C') {
        // luz quente de um lampião pendurado, balançando devagar, e cantos escuros (clima noir)
        var lx = W * 0.5 + Math.sin(t * 0.35 + cena.luz) * W * 0.12, ly = -H * 0.08, lr = Math.max(W, H) * 0.75;
        // luz e cantos escuros saem de imagens prontas (feitas uma vez por tema/tamanho), não de degradês a cada quadro
        var nb = noirCache();
        g.drawImage(nb.luz, lx - lr, ly - lr, lr * 2, lr * 2);
        g.drawImage(nb.vinheta, 0, 0, W, H);
        // chuva fina; os pingos da metade de baixo podem bater no chão e respingar
        g.save(); g.lineCap = 'round';
        var perto = [], longe = [];
        cena.c.forEach(function (p) {
          p.y += p.v * dt * p.z; p.x -= p.v * 0.25 * dt * p.z;
          if (p.y > H + 20 || (p.y > H * 0.7 && Math.random() < dt * 0.8)) {
            if (p.y <= H + 20) cena.d.push({ x: p.x, y: p.y, v: 0, z: p.z });
            p.y = -20; p.x = rnd(0, W + 100);
          }
          (p.z > 0.7 ? perto : longe).push(p);
        });
        // chuva em dois traços por quadro (perto e longe), em vez de um degradê por pingo
        var corChuva = dark ? '200,205,215' : '70,75,85';
        [[longe, dark ? 0.13 : 0.11, 0.8], [perto, dark ? 0.24 : 0.2, 1.1]].forEach(function (cam) {
          g.strokeStyle = 'rgba(' + corChuva + ',' + cam[1] + ')'; g.lineWidth = cam[2]; g.beginPath();
          cam[0].forEach(function (p) { g.moveTo(p.x, p.y); g.lineTo(p.x + p.len * 0.25, p.y - p.len); });
          g.stroke();
        });
        g.strokeStyle = dark ? 'rgba(200,205,215,1)' : 'rgba(70,75,85,1)';
        cena.d.forEach(function (sp) {
          sp.v += dt; var e = sp.v / 0.5; if (e >= 1) return;
          g.globalAlpha = (1 - e) * (dark ? 0.35 : 0.28) * sp.z; g.lineWidth = 0.8;
          g.beginPath(); g.ellipse(sp.x, sp.y, 2 + e * 10 * sp.z, (2 + e * 10 * sp.z) * 0.3, 0, 0, 6.283); g.stroke();
          for (var q2 = -1; q2 <= 1; q2 += 2) { g.beginPath(); g.arc(sp.x + q2 * e * 7 * sp.z, sp.y - Math.sin(e * Math.PI) * 6 * sp.z, 0.8, 0, 6.283); g.stroke(); }
        });
        cena.d = cena.d.filter(function (sp) { return sp.v < 0.5; }); if (cena.d.length > 60) cena.d.splice(0, cena.d.length - 60);
        g.restore();
        // fumaça em tufos que se abrem e torcem enquanto sobem
        cena.a.forEach(function (p, k) {
          p.vida += dt; if (p.vida > p.dur) { cena.a[k] = novaFumaca(false); return; }
          p.y -= p.vy * dt; p.x += Math.sin(t * 0.4 + p.fase) * 8 * dt;
          var r = p.r + p.cresce * p.vida, al = Math.sin(Math.PI * p.vida / p.dur) * (dark ? 0.09 : 0.075);
          var tufo = tufoFumaca();
          for (var tf = 0; tf < 3; tf++) {
            var ang = p.fase + tf * 2.09 + p.vida * 0.25, ox = Math.cos(ang) * r * 0.35, oy = Math.sin(ang) * r * 0.2, rr2 = r * (0.7 + 0.15 * tf);
            g.globalAlpha = al; g.drawImage(tufo, p.x + ox - rr2, p.y + oy - rr2, rr2 * 2, rr2 * 2);
          }
        });
        cena.b.forEach(function (p, k) {
          if (p.leve) { p.y += p.vy * dt; p.giro += p.vg * dt; } else moverNatural(p, dt, t);
          if (p.y > H + 40) { cena.b[k] = novaMoeda(false); return; }
          var g2 = g; g2.save();
          if (p.tipo === 'envelope') {
            // papel: plana em zigue-zague, inclinando para o lado que desliza
            var bal = Math.sin(t * 0.9 + p.fase);
            g2.translate(p.x + bal * 26, p.y); g2.rotate(bal * 0.45 + Math.sin(p.fase) * 0.4);
            g2.globalAlpha = (dark ? 0.85 : 0.88) * (0.6 + 0.4 * p.z);
            pinta3d(p.tipo, p.r * 2.8, 'y', p.giro, 0.02);
          } else if (p.tipo.indexOf('moeda') === 0) {
            g2.translate(p.x, p.y); g2.rotate(Math.sin(p.rot) * 0.5); g2.globalAlpha = (dark ? 0.9 : 0.88) * p.z;
            g2.rotate(p.giro * 0.4); pinta3d(p.tipo, p.r * 2.2, 'x', p.giro, p.tipo === 'moeda_pc' ? 0.12 : 0.1);
          } else {
            // seringa e bisturi caem girando, e o metal brilha quando passa de frente para a luz
            g2.translate(p.x, p.y); g2.rotate(p.rot); g2.globalAlpha = (dark ? 0.88 : 0.9) * (0.6 + 0.4 * p.z);
            pinta3d(p.tipo, p.r * (p.tipo === 'seringa' ? 3 : 2.6), 'x', p.giro * 0.5, 0, p.tipo === 'seringa' ? 0.24 : 0.16);
            var bri = Math.pow(Math.max(0, Math.cos(p.giro * 0.5)), 14);
            if (bri > 0.05) { g2.globalAlpha = bri * 0.5; g2.fillStyle = '#fff'; g2.beginPath(); g2.arc(p.r * 0.5, 0, p.r * 0.35, 0, 6.283); g2.fill(); }
          }
          g2.restore();
        });
      } else if (id === 'P') {
        // o treino tem ritmo: o batimento sobe até ~145 BPM e volta ao descanso num ciclo de 36 s
        var bpm = 70 + 40 * (0.5 - 0.5 * Math.cos(t * 6.283 / 40));
        cena.fb = (cena.fb || 0) + bpm / 60 * dt;
        var fb = cena.fb % 1, batida = Math.exp(-Math.pow((fb - 0.06) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((fb - 0.24) / 0.05, 2));
        // grade de monitor cardíaco, que pisca de leve a cada batida
        g.save(); g.strokeStyle = accentCor; g.lineWidth = 1;
        var passo = 26;
        for (var gx = 0; gx <= W; gx += passo) { g.globalAlpha = (gx / passo) % 5 ? (dark ? 0.035 : 0.03) : (dark ? 0.08 : 0.065); g.beginPath(); g.moveTo(gx + 0.5, 0); g.lineTo(gx + 0.5, H); g.stroke(); }
        for (var gy = 0; gy <= H; gy += passo) { g.globalAlpha = (gy / passo) % 5 ? (dark ? 0.035 : 0.03) : (dark ? 0.08 : 0.065); g.beginPath(); g.moveTo(0, gy + 0.5); g.lineTo(W, gy + 0.5); g.stroke(); }
        g.restore();
        cena.c.forEach(function (p, k) {
          var n = p.n;
          p.y -= p.vy * dt;
          n.vx += ((n.deriva + 14 * Math.sin(t * n.f4 + n.p4)) - n.vx) * Math.min(1, dt * 0.6);
          p.x += (n.vx + 8 * Math.sin(t * n.f3 * 2.1 + n.p1)) * dt;
          p.rot += p.vr * (0.3 + 0.9 * (0.5 + 0.5 * Math.sin(t * n.f1 + n.p1))) * dt * (n.p3 > 3.14 ? 1 : -1);
          if (n.balanca) p.giro = n.p2 + n.amp * Math.sin(t * p.vg * 0.7 + n.p3); else p.giro += p.vg * (0.4 + 1.2 * (0.5 + 0.5 * Math.sin(t * n.f2 + n.p2))) * dt;
          if (p.y < -40) { cena.c[k] = novaFaisca(false); return; }
          g.save(); g.translate(p.x, p.y);
          g.globalAlpha = (dark ? 0.7 : 0.75) * (0.6 + 0.4 * p.z) * Math.min(1, (H + 40 - p.y) / 120, (p.y + 40) / 90);
          if (p.icone === 'anilha') { g.rotate(p.giro * 0.4); pinta3d('anilha', p.tam, 'x', p.giro); }
          else if (p.icone === 'halter') { g.rotate(p.rot); pinta3d('halter', p.tam, 'x', p.giro, 0, 0.45); }
          else if (p.icone === 'garrafa') { g.rotate(Math.sin(p.rot) * 0.6); pinta3d('garrafa', p.tam, 'y', p.giro, 0, 0.7); }
          else if (p.icone === 'kettlebell') {
            // balança pendurada pela alça, como um pêndulo
            g.rotate(Math.sin(t * 1.6 + p.fase) * 0.35); pinta('kettlebell', p.tam);
          } else if (p.icone === 'coracao') {
            // bate no ritmo do treino, junto com o monitor
            var pu = 1 + 0.07 * batida; g.rotate(Math.sin(p.rot) * 0.2); g.scale(pu, pu); pinta('coracao', p.tam);
          } else if (p.icone === 'raio') {
            g.rotate(Math.sin(p.rot) * 0.3); pinta('raio', p.tam);
          } else if (p.icone === 'cronometro') {
            g.rotate(Math.sin(p.rot) * 0.3); pinta('cronometro', p.tam);
            // ponteiro correndo
            var es = p.tam * ESCALA_DOUT / 100, ang = t * 6.283 / 3 + p.fase;
            g.shadowColor = 'transparent'; g.strokeStyle = accentCor; g.lineWidth = Math.max(1, 2.4 * es); g.lineCap = 'round';
            g.beginPath(); g.moveTo(0, 4 * es); g.lineTo(Math.sin(ang) * 26 * es, (4 - Math.cos(ang) * 26) * es); g.stroke();
            g.fillStyle = '#30363c'; g.beginPath(); g.arc(0, 4 * es, 3 * es, 0, 6.283); g.fill();
          }
          g.restore();
        });
        // as linhas do monitor batem no mesmo ritmo do treino
        cena.a.forEach(function (L) { L.v = L.beatW * bpm / 60; });
        cena.a.forEach(function (L) {
          L.x += L.v * dt;
          var rastro = Math.min(W * 0.7, 640);
          if (L.x - rastro > W) { L.x = 0; L.ultimo = -1; }
          var bat = Math.floor((L.x - 0.30 * L.beatW) / L.beatW);
          if (bat !== L.ultimo && L.x <= W) { L.ultimo = bat; (L.pulsos = L.pulsos || []).push({ x: L.x, y: L.base - L.amp, v: 0 }); }
          g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
          var x0 = Math.max(0, L.x - rastro), x1 = Math.min(W, L.x);
          var gr = g.createLinearGradient(L.x - rastro, 0, L.x, 0); gr.addColorStop(0, accentCor + '00'); gr.addColorStop(0.5, accentCor + '99'); gr.addColorStop(1, accentCor);
          // brilho largo e fraco por baixo + linha fina por cima, como monitor de hospital
          [[7 * L.z, dark ? 0.16 : 0.1], [2.2 * L.z, dark ? 0.85 : 0.7]].forEach(function (cam) {
            g.lineWidth = cam[0]; g.strokeStyle = gr; g.globalAlpha = cam[1] * L.z; g.beginPath();
            for (var x = x0; x <= x1; x += 2) { var y = L.base - L.amp * ecg(((x / L.beatW) % 1 + 1) % 1); if (x === x0) g.moveTo(x, y); else g.lineTo(x, y); }
            g.stroke();
          });
          if (L.x <= W) { var yh = L.base - L.amp * ecg(((L.x / L.beatW) % 1 + 1) % 1); g.fillStyle = accentCor;
            g.globalAlpha = 0.25 * L.z; g.beginPath(); g.arc(L.x, yh, 9 * L.z, 0, 6.283); g.fill();
            g.globalAlpha = 0.95 * L.z; g.beginPath(); g.arc(L.x, yh, 3.2 * L.z, 0, 6.283); g.fill();
            g.fillStyle = '#fff'; g.globalAlpha = 0.8 * L.z; g.beginPath(); g.arc(L.x - 0.8, yh - 0.8, 1.2 * L.z, 0, 6.283); g.fill(); }
          (L.pulsos || []).forEach(function (pp) { pp.v += dt; var e = pp.v / 0.8; if (e >= 1) return; g.globalAlpha = (1 - e) * 0.45 * L.z; g.strokeStyle = accentCor; g.lineWidth = 1.5 * (1 - e) + 0.5; g.beginPath(); g.arc(pp.x, pp.y, 6 + e * 34, 0, 6.283); g.stroke(); });
          L.pulsos = (L.pulsos || []).filter(function (pp) { return pp.v < 0.8; });
          g.restore();
        });
      }
      g.globalAlpha = 1; g.shadowColor = 'transparent';
    }

    var PLANTA_IMG = {};
    // Vento: um número só (px/s). O alvo muda de tempos em tempos e o vento chega nele aos poucos, com rajadas por cima.
    // Fundo que mostra o vento: linhas onduladas que nascem, correm no rumo do vento e somem; e pólen solto.
    var fundoVento = { linhas: true, polen: true }, lufadas = [], polen = [], acumLufada = 0;
    function desenharFundoVento(dt, t) {
      var f = Math.abs(ventoEf), dir = ventoEf >= 0 ? 1 : -1;
      if (fundoVento.linhas) {
        // mais vento, mais linhas: ~0,6 por segundo na brisa, ~5 por segundo no vento forte
        acumLufada += dt * (0.5 + f / 16);
        while (acumLufada >= 1) {
          acumLufada -= 1;
          // caminho fixo: entra quase reto e, em parte das linhas, termina enrolando numa espiral
          var espiral = Math.random() < 0.45, len = espiral ? 90 + Math.random() * 120 : 170 + Math.random() * 220;
          var curva = (Math.random() - 0.5) * 30, pts = [], w = [], x0 = Math.random() * W, y0 = Math.random() * H, nR = 36, q, u;
          for (q = 0; q <= nR; q++) {
            u = q / nR;
            pts.push([x0 + dir * len * u, y0 + curva * Math.sin(Math.PI * u) * (espiral ? 1 - u : 1)]);
            // traço de pincel: fino no rabo, engrossa até onde a espiral começa
            w.push(espiral ? 0.2 + 0.8 * u : 0.25 + 0.75 * Math.sin(Math.PI * u));
          }
          if (espiral) {
            // espiral que enrola para cima, no rumo do vento, e afina até o centro
            var P = pts[pts.length - 1], R0 = 16 + Math.random() * 16, voltas = 1.6 + Math.random() * 0.6, total = Math.PI * 2 * voltas, nE = 80;
            var Cx = P[0], Cy = P[1] - R0;
            for (q = 1; q <= nE; q++) {
              var fi = total * q / nE, R = R0 * (1 - fi / (total * 1.06));
              pts.push([Cx + dir * R * Math.sin(fi), Cy + R * Math.cos(fi)]);
              w.push(1 - 0.82 * (q / nE));
            }
          }
          lufadas.push({ pts: pts, w: w, vida: 0, dur: espiral ? 2 + Math.random() * 0.8 : 1.4 + Math.random() * 1.2, larg: espiral ? 2 + Math.random() * 1.4 : 1.2 + Math.random() * 1.1 });
        }
        ctx.save(); ctx.strokeStyle = accentCor; ctx.lineCap = 'round';
        for (var i = lufadas.length - 1; i >= 0; i--) {
          var L = lufadas[i]; L.vida += dt;
          if (L.vida >= L.dur) { lufadas.splice(i, 1); continue; }
          // a linha corre um pouco com o vento, mas não ondula
          for (var m2 = 0; m2 < L.pts.length; m2++) L.pts[m2][0] += ventoEf * 0.6 * dt;
          // traço que se desenha: a cabeça avança primeiro, o rabo vem apagando atrás
          var tt = L.vida / L.dur, cabeca = Math.min(1, tt * 1.6), rabo = Math.max(0, tt * 1.6 - 0.6);
          var N = L.pts.length - 1, a0 = Math.floor(rabo * N), a1 = Math.ceil(cabeca * N);
          ctx.globalAlpha = (dark ? 0.3 : 0.34) * Math.min(1, 0.45 + f / 45);
          if (a1 - a0 < 2) continue;
          // uma forma só (fita): borda de um lado e volta pela borda do outro, preenchida de uma vez.
          // Sem pedaços separados, não aparecem as "contas" de corda; as pontas afinam até zero, como pincel.
          var esq = [], dirB = [];
          for (var j = a0; j <= a1; j++) {
            var pa = L.pts[Math.max(a0, j - 1)], pb = L.pts[Math.min(a1, j + 1)];
            var tx = pb[0] - pa[0], ty = pb[1] - pa[1], tl = Math.hypot(tx, ty) || 1;
            var pos = (j - a0) / (a1 - a0), hw = L.larg * L.w[Math.min(j, L.w.length - 1)] * Math.pow(Math.sin(Math.PI * pos), 0.7) / 2;
            var nx2 = -ty / tl * hw, ny2 = tx / tl * hw;
            esq.push([L.pts[j][0] + nx2, L.pts[j][1] + ny2]); dirB.push([L.pts[j][0] - nx2, L.pts[j][1] - ny2]);
          }
          ctx.fillStyle = accentCor; ctx.beginPath(); ctx.moveTo(esq[0][0], esq[0][1]);
          for (j = 1; j < esq.length; j++) ctx.lineTo(esq[j][0], esq[j][1]);
          for (j = dirB.length - 1; j >= 0; j--) ctx.lineTo(dirB[j][0], dirB[j][1]);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      if (fundoVento.polen) {
        var alvo = Math.round(Math.min(70, W * H / 16000));
        while (polen.length < alvo) polen.push({ x: Math.random() * W, y: Math.random() * H, r: 1.1 + Math.random() * 1.6, fase: Math.random() * 6.28, z: 0.4 + Math.random() * 0.6, fofo: Math.random() < 0.2, gira: Math.random() * 6.28 });
        ctx.save(); ctx.fillStyle = emberCor;
        polen.forEach(function (q) {
          q.x += (ventoEf * 1.5 * q.z + Math.sin(t * 0.8 + q.fase) * 6) * dt;
          q.y += (Math.cos(t * 0.6 + q.fase) * 8 + 3) * dt;
          if (q.x < -10) q.x = W + 10; else if (q.x > W + 10) q.x = -10;
          if (q.y > H + 10) q.y = -10; else if (q.y < -10) q.y = H + 10;
          var brilho = 0.7 + 0.3 * Math.sin(t * 2 + q.fase);
          if (q.fofo) {
            // semente de dente-de-leão: cabinho e um tufo de fios, inclinada a favor do vento
            var esc = 0.75 + 0.5 * q.z, ang = q.gira * 0.15 + ventoEf * 0.008 + Math.sin(t * 1.4 + q.fase) * 0.35;
            ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang); ctx.scale(esc, esc);
            ctx.globalAlpha = q.z * (dark ? 0.75 : 0.7) * brilho;
            ctx.strokeStyle = dark ? 'rgba(245,238,215,1)' : '#c49a45'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -2); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(0, 6, 1, 1.6, 0, 0, 6.283); ctx.fill();
            for (var h = -3; h <= 3; h++) { var aa = -Math.PI / 2 + h * 0.36; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(Math.cos(aa) * 5.5, -2 + Math.sin(aa) * 5.5); ctx.stroke(); }
            ctx.restore();
            return;
          }
          var rq = q.r * q.z * (dark ? 1 : 1.2);
          if (!dark) {
            // no claro: grão claro e vivo com relevo (sombra leve embaixo e brilho branco), em vez de ponto escuro
            ctx.globalAlpha = q.z * 0.16 * brilho; ctx.fillStyle = '#6b4a0c';
            ctx.beginPath(); ctx.arc(q.x + 0.3, q.y + rq * 0.55, rq * 1.05, 0, 6.283); ctx.fill();
            ctx.globalAlpha = q.z * 0.8 * brilho; ctx.fillStyle = '#e8b947';
            ctx.beginPath(); ctx.arc(q.x, q.y, rq, 0, 6.283); ctx.fill();
            ctx.globalAlpha = q.z * 0.75 * brilho; ctx.fillStyle = '#fff8e0';
            ctx.beginPath(); ctx.arc(q.x - rq * 0.3, q.y - rq * 0.3, rq * 0.38, 0, 6.283); ctx.fill();
          } else {
            ctx.fillStyle = emberCor; ctx.globalAlpha = q.z * 0.7 * brilho;
            ctx.beginPath(); ctx.arc(q.x, q.y, rq, 0, 6.283); ctx.fill();
          }
        });
        ctx.restore();
      }
    }
    var vento = 0, ventoAlvo = 35, ventoTroca = 0, ventoEf = 0;
    var PESO_VENTO = { dente: 1.7, hortela: 1.1, ginkgo: 1.1, trevo: 1.0, camomila: 0.85, borragem: 0.85, lavanda: 0.7, bagas: 0.35 };
    function atualizarVento(dt, t) {
      if (t >= ventoTroca) {
        // às vezes calmaria, às vezes vira para o outro lado
        ventoAlvo = Math.random() < 0.2 ? (Math.random() - 0.5) * 12 : (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 50);
        ventoTroca = t + 8 + Math.random() * 8;
      }
      vento += (ventoAlvo - vento) * Math.min(1, dt * 0.5);
      var rajada = 1 + 0.4 * Math.sin(t * 1.3) * Math.sin(t * 0.37 + 1);
      ventoEf = vento * rajada;
    }
    // Cada planta vira um bitmap pequeno uma vez só (SVG redesenhado a cada quadro é o que pesava).
    // A sombra do tema claro também fica pronta num bitmap, em vez de shadowBlur por quadro.
    var SPR = 72, sombraProx = false;
    function bitmapDe(im, pinta) { var cv = document.createElement('canvas'); cv.width = cv.height = SPR; var c2 = cv.getContext('2d'); c2.drawImage(im, 0, 0, SPR, SPR); if (pinta) pinta(c2); return cv; }
    function desenharPlanta(g, tipo, r, cor, escuroBg, escuroCopia, camada) {
      var key = tipo + (escuroBg ? 'E' : 'C') + (camada == null ? '' : camada), e = PLANTA_IMG[key];
      if (!e) {
        e = PLANTA_IMG[key] = { im: new Image() };
        e.im.onload = function () {
          e.bmp = bitmapDe(e.im);
          e.esc = bitmapDe(e.im, function (c2) { c2.globalCompositeOperation = 'source-atop'; c2.fillStyle = 'rgba(0,0,0,.5)'; c2.fillRect(0, 0, SPR, SPR); });
          var sb = document.createElement('canvas'); sb.width = sb.height = SPR; var c3 = sb.getContext('2d');
          c3.filter = 'blur(2px)'; c3.drawImage(e.im, 0, 0, SPR, SPR); c3.filter = 'none';
          c3.globalCompositeOperation = 'source-in'; c3.fillStyle = 'rgba(40,35,20,.22)'; c3.fillRect(0, 0, SPR, SPR);
          e.sombra = sb;
        };
        e.im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="' + SPR + '" height="' + SPR + '">' + svgPlanta(tipo, escuroBg, camada) + '</svg>');
      }
      if (!e.bmp) { sombraProx = false; return; }
      var tam = r * 2.4;
      if (sombraProx) { sombraProx = false; g.drawImage(e.sombra, -tam / 2, -tam / 2 + 2, tam, tam); }
      g.drawImage(escuroCopia ? e.esc : e.bmp, -tam / 2, -tam / 2, tam, tam);
    }
    // distância entre as camadas, em fração do tamanho: quanto o miolo e a frente saltam quando a planta inclina
    var SEPARA = { camomila: 0.13, borragem: 0.12, bagas: 0.15, lavanda: 0.1, hortela: 0.1, ginkgo: 0.05, trevo: 0.08, dente: 0.12 };
    var ESPESSURA = { camomila: 0.16, borragem: 0.13, bagas: 0.24, lavanda: 0.2, hortela: 0.07, ginkgo: 0.06, trevo: 0.07, dente: 0.1 };

    function nova(y) {
      var z = 0.55 + Math.random() * 0.45;
      if (aba === 'botica') {
        // os 8 ramos; com vento forte, nascem também do lado de onde ele vem
        var rp = sortearRamo();
        var folga = Math.min(W * 0.5, Math.abs(ventoEf) * 6);
        return { t: 'planta', planta: rp.planta, cor: rp.cor, x: Math.random() * (W + folga) - (ventoEf > 0 ? folga : 0), y: y != null ? y : -30, r: (8 + Math.random() * 6) * (0.6 + 0.4 * z), vx: (Math.random() - 0.5) * 12, vy: 12 + Math.random() * 14, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.8, giro: Math.random() * 6.28, vg: 0.6 + Math.random() * 1.2, fase: Math.random() * 10, z: z,
          ax: Math.random() * 6.28, ay: Math.random() * 6.28, fq: 0.9 + Math.random() * 0.7, amp: 0.7 + Math.random() * 0.6, vyBase: 12 + Math.random() * 14 };
      }
      if (aba === 'enfermaria') {
        // de vez em quando, no lugar da cruz: gota de soro descendo ou atadura flutuando de lado
        var sorte = Math.random();
        if (sorte < 0.22) {
          var ehSoro = sorte < 0.16, edur = 7 + Math.random() * 5;
          var e = { t: ehSoro ? 'soro' : 'atadura', x: Math.random() * W, y: Math.random() * H, z: z, fase: Math.random() * 10, rot: ehSoro ? 0 : Math.random() * 6.28, vr: 0, vx: (Math.random() - 0.5) * 6, vy: 0, dur: edur, vida: y != null ? Math.random() * edur : 0 };
          if (ehSoro) { e.r = (6 + Math.random() * 4) * (0.6 + 0.4 * z); e.vy = 8 + Math.random() * 8; }
          else { e.r = (22 + Math.random() * 10) * (0.6 + 0.4 * z); e.vx = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 6); e.vy = -2 + Math.random() * 4; e.vr = (Math.random() - 0.5) * 0.25; }
          return e;
        }
        // cruzes nascem em qualquer altura, longe umas das outras, acendem, sobem um trecho e se apagam
        var ehHalo = dark && Math.random() < 0.3; // no claro o halo vira mancha; a luz de fundo já faz esse papel
        var dur = 5 + Math.random() * 4;
        var nx = Math.random() * W, ny = Math.random() * H;
        for (var tent = 0; !ehHalo && tent < 12; tent++) {
          if (!parts.some(function (q) { return q.t === 'cruz_verde' && Math.hypot(q.x - nx, q.y - ny) < 90; })) break;
          nx = Math.random() * W; ny = Math.random() * H;
        }
        // as de trás (z menor) são menores, além de mais lentas e apagadas
        var rBase = ehHalo ? 30 + Math.random() * 38 : (13 + Math.random() * 10) * (0.55 + 0.45 * ((z - 0.55) / 0.45));
        return { t: ehHalo ? 'halo' : 'cruz_verde', x: nx, y: ny, r: rBase, vx: (Math.random() - 0.5) * 8, vy: -(12 + Math.random() * 16), rot: 0, vr: 0, fase: Math.random() * 10, z: z,
          dur: dur, vida: y != null ? Math.random() * dur : 0, selo: !ehHalo && Math.random() < 0.33 };
      }
      // Doutorado sem arquétipo: gotas de reagente descendo e micro-bolhas subindo
      var ehM = Math.random() < 0.45;
      return { t: ehM ? 'bolha' : 'gota', x: Math.random() * W, y: y != null ? y : (ehM ? H + 28 : -36), r: ehM ? 6 + Math.random() * 9 : 11 + Math.random() * 9, vx: (Math.random() - 0.5) * 7, vy: ehM ? -(16 + Math.random() * 22) : (18 + Math.random() * 24), rot: 0, vr: 0, fase: Math.random() * 10, z: z };
    }

    function semear() {
      parts = [];
      if (cenaArqAtiva()) { montarCena(); return; }
      var n = Math.round(Math.min(34, W * H / 42000));
      // os 8 ramos são menores, então cabem mais: uns 64 numa tela de 1280×900, no máximo 80
      if (aba === 'botica') n = Math.round(Math.min(80, W * H / 18000));
      for (var i = 0; i < n; i++) parts.push(nova(Math.random() * H));
    }

    function caminhoCruz(L, h) {
      ctx.beginPath();
      ctx.moveTo(-h, -L); ctx.lineTo(h, -L);
      ctx.lineTo(h, -h);  ctx.lineTo(L, -h);
      ctx.lineTo(L, h);   ctx.lineTo(h, h);
      ctx.lineTo(h, L);   ctx.lineTo(-h, L);
      ctx.lineTo(-h, h);  ctx.lineTo(-L, h);
      ctx.lineTo(-L, -h); ctx.lineTo(-h, -h);
      ctx.closePath();
    }

    function draw(dt, t) {
      ctx.clearRect(0, 0, W, H);
      if (cenaArqAtiva()) { desenharCena(dt, t); return; }
      var comVento = aba === 'botica';
      if (comVento) { atualizarVento(dt, t); desenharFundoVento(dt, t); }
      var baseAlpha = dark ? 0.5 : 0.36;
      if (aba === 'enfermaria') {
        // luz de fundo: intensidade fixa, só a posição anda, bem devagar (uma volta leva uns 3 minutos)
        var RL = Math.max(W, H) * 0.42;
        for (var lk = 0; lk < 3; lk++) {
          var lx = W * (0.5 + 0.38 * Math.sin(t * 0.035 + lk * 2.1)), ly = H * (0.5 + 0.34 * Math.cos(t * 0.028 + lk * 1.7));
          var gl = ctx.createRadialGradient(lx, ly, 0, lx, ly, RL);
          gl.addColorStop(0, emberCor); gl.addColorStop(1, 'transparent');
          ctx.globalAlpha = dark ? 0.09 : 0.08; ctx.fillStyle = gl;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.globalAlpha = 1;
      }
      parts.forEach(function (p, i) {
        p.x += (p.vx + Math.sin(t * 0.7 + p.fase) * (p.t === 'gota' ? 3 : 9)) * dt * p.z;
        p.y += p.vy * dt * p.z;
        p.rot += p.vr * dt;
        if (comVento) p.x += ventoEf * (PESO_VENTO[p.planta] || 1) * dt * p.z;
        if (p.y > H + 50 || p.y < -60 || p.x < -60 || p.x > W + 60) parts[i] = nova();
        if (p.dur) { p.vida += dt; if (p.vida >= p.dur) parts[i] = nova(); }
        var c = (aba === 'botica' && p.cor) ? p.cor : emberCor;
        var claro = !dark && aba === 'enfermaria';
        ctx.fillStyle = c;
        ctx.strokeStyle = c;
        ctx.lineWidth = p.t === 'bolha' ? 1.8 : 1.3;
        var alpha = p.z * baseAlpha;
        // no claro tudo fica mais forte: as de trás também aparecem, em vez de sumir no fundo
        if (p.t === 'cruz_verde') {
          alpha = (dark ? p.z * 0.68 : 0.45 + 0.5 * p.z) * (0.85 + 0.15 * Math.sin(t * 1.8 + p.fase));
        } else if (p.t === 'soro' || p.t === 'atadura') {
          alpha = dark ? p.z * 0.62 : 0.45 + 0.5 * p.z;
        }
        var aceso = 1;
        if (p.dur) {
          var prog = Math.min(1, p.vida / p.dur);
          if (p.t === 'cruz_verde') {
            var u = prog < 0.25 ? prog / 0.25 : 1 - (prog - 0.25) / 0.75;
            aceso = u * u * (3 - 2 * u); // suave nas pontas
          } else {
            aceso = Math.sin(Math.PI * prog); // acende e apaga
          }
          alpha *= aceso;
        }
        ctx.globalAlpha = alpha;

        if (p.t === 'planta') {
          p.giro += p.vg * dt;
          var luz = 1;
          ctx.save(); ctx.translate(p.x, p.y);
            var ax, ay, az;
            {
              // queda natural: cada tipo cai de um jeito (fase avança no próprio ritmo)
              p.fase += p.fq * dt; var f = p.fase, sw = Math.sin(f), cw = Math.cos(f);
              if (p.planta === 'hortela' || p.planta === 'ginkgo' || p.planta === 'trevo') {
                // folha em pêndulo: balança de lado, inclina para o lado do balanço e freia nas pontas
                p.vx = cw * 38 * p.amp; p.vy = p.vyBase * (0.45 + 0.75 * cw * cw); p.vr = 0;
                az = sw * 0.75 * p.amp; ax = 0.5 + Math.abs(sw) * 0.55; ay = sw * 0.9;
              } else if (p.planta === 'camomila' || p.planta === 'borragem') {
                // flor em hélice: gira no próprio eixo, deitada, descendo quase reta
                p.ay += p.vg * 3 * dt; p.vx = sw * 6; p.vy = p.vyBase * 1.1; p.vr = 0;
                ax = 1.05 + sw * 0.15; ay = 0; az = p.ay;
              } else if (p.planta === 'bagas') {
                // pesada: cai mais rápido, só balança um pouco
                p.vx = sw * 5; p.vy = p.vyBase * 1.9; p.vr = 0;
                ax = sw * 0.25; ay = cw * 0.3; az = p.rot * 0.2 + sw * 0.2;
              } else if (p.planta === 'lavanda') {
                // espiga tomba de ponta a ponta, devagar
                p.ax += 1.2 * p.amp * dt; p.vx = sw * 10; p.vy = p.vyBase; p.vr = 0;
                ax = p.ax; ay = sw * 0.4; az = 0.4 * cw;
              } else {
                // dente-de-leão: flutua com o vento, quase parado, às vezes sobe um pouco
                p.vx = (Math.sin(f * 0.6) * 22 + 8) * p.amp; p.vy = 5 + Math.sin(f * 0.9) * 7; p.vr = 0;
                ax = sw * 0.35; ay = Math.sin(f * 0.7) * 0.5; az = cw * 0.25;
              }
            }
            az += ventoEf * 0.006 * (PESO_VENTO[p.planta] || 1);
            // limite: a planta nunca fica de perfil (no máximo ~49° por eixo), então não vira um risco
            ax = 0.85 * Math.sin(ax); ay = 0.85 * Math.sin(ay);
            var cx_ = Math.cos(ax), sx_ = Math.sin(ax), cy_ = Math.cos(ay), sy_ = Math.sin(ay), cz_ = Math.cos(az), sz_ = Math.sin(az);
            // R = Rz·Ry·Rx projetada (ortográfica): a parte 2×2 entra no canvas; a 3ª coluna dá a direção da espessura
            var m = [cz_ * cy_, sz_ * cy_, cz_ * sy_ * sx_ - sz_ * cx_, sz_ * sy_ * sx_ + cz_ * cx_];
            var nx = cz_ * sy_ * cx_ + sz_ * sx_, ny = sz_ * sy_ * cx_ - cz_ * sx_, nz = cy_ * cx_;
            luz = (0.55 + 0.45 * Math.abs(nz)) * (nz < 0 ? 0.8 : 1);
            var alfa = Math.min(0.92, p.z * (dark ? 0.8 : 0.78)) * luz;
            {
              var esp = p.r * (ESPESSURA[p.planta] || 0.1), n = 2;
              for (var k = n; k >= 1; k--) {
                ctx.save(); ctx.translate(-nx * esp * k / n, -ny * esp * k / n); ctx.transform(m[0], m[1], m[2], m[3], 0, 0);
                ctx.globalAlpha = alfa;
                if (!dark && k === n) sombraProx = true;
                desenharPlanta(ctx, p.planta, p.r, p.cor, dark, true);
                ctx.restore();
              }
            }
            {
              // camadas: fundo parado, meio e frente andam na direção para onde a planta vira (paralaxe)
              var sep = p.r * (SEPARA[p.planta] || 0.1);
              for (var cm = 0; cm < 3; cm++) {
                ctx.save(); ctx.translate(nx * sep * cm, ny * sep * cm); ctx.transform(m[0], m[1], m[2], m[3], 0, 0);
                ctx.globalAlpha = alfa;
                desenharPlanta(ctx, p.planta, p.r, p.cor, dark, false, cm);
                ctx.restore();
              }
              ctx.restore();
            }
        } else if (p.t === 'bolha') {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, Math.max(0.9, p.r * 0.24), 0, Math.PI * 2); ctx.fill();
        } else if (p.t === 'cruz_verde') {
          // cresce um pouco ao acender; brilho atrás só no escuro, sombra leve no claro
          var L = p.r * 0.95 * (0.85 + 0.15 * aceso);
          var h = Math.max(3.2, L * 0.34);
          ctx.save();
          ctx.translate(p.x, p.y);
          if (!claro) {
            var gb = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 2.4);
            gb.addColorStop(0, c); gb.addColorStop(1, 'transparent');
            ctx.save(); ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = gb;
            ctx.beginPath(); ctx.arc(0, 0, L * 2.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
          ctx.fillStyle = c;
          if (claro) { ctx.shadowColor = 'rgba(10, 40, 25, 0.28)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; }
          if (p.selo) {
            // selo de kit: quadrado de cantos redondos em volta, como a tampa de um kit
            var S = L * 1.62, rs = S * 0.32;
            ctx.lineWidth = Math.max(1.2, L * 0.09); ctx.strokeStyle = c;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(-S, -S, 2 * S, 2 * S, rs); else ctx.rect(-S, -S, 2 * S, 2 * S);
            ctx.stroke();
          }
          caminhoCruz(L, h);
          ctx.fill();
          // relevo: luz em cima, sombra embaixo e um filete claro na borda
          ctx.shadowColor = 'transparent';
          var gv = ctx.createLinearGradient(0, -L, 0, L);
          gv.addColorStop(0, claro ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.42)'); gv.addColorStop(0.45, 'rgba(255,255,255,0.04)'); gv.addColorStop(1, claro ? 'rgba(0,30,10,0.28)' : 'rgba(0,0,0,0.22)');
          ctx.fillStyle = gv; ctx.fill();
          ctx.save(); ctx.clip();
          ctx.lineWidth = Math.max(1, L * 0.12); ctx.strokeStyle = 'rgba(255,255,255,0.35)';
          ctx.translate(0, L * 0.06); caminhoCruz(L, h); ctx.translate(0, -L * 0.06);
          ctx.stroke(); ctx.restore();
          ctx.restore();
        } else if (p.t === 'soro') {
          ctx.save(); ctx.translate(p.x, p.y);
          if (claro) { ctx.shadowColor = 'rgba(10, 40, 25, 0.22)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5; }
          var R = p.r;
          ctx.beginPath(); ctx.moveTo(0, -R * 1.5);
          ctx.bezierCurveTo(R * 0.9, -R * 0.3, R, R * 0.95, 0, R);
          ctx.bezierCurveTo(-R, R * 0.95, -R * 0.9, -R * 0.3, 0, -R * 1.5);
          var gs = ctx.createLinearGradient(-R, -R, R, R);
          gs.addColorStop(0, 'rgba(255,255,255,0.55)'); gs.addColorStop(0.35, c); gs.addColorStop(1, c);
          ctx.fillStyle = gs; ctx.globalAlpha = alpha * (claro ? 0.95 : 0.75); ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.globalAlpha = alpha; ctx.lineWidth = 1; ctx.strokeStyle = c; ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-R * 0.35, -R * 0.05, R * 0.16, R * 0.32, -0.4, 0, 6.283); ctx.fill();
          ctx.restore();
        } else if (p.t === 'atadura') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + Math.sin(t * 0.5 + p.fase) * 0.25);
          if (claro) { ctx.shadowColor = 'rgba(10, 40, 25, 0.22)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; }
          var A = p.r, hb = A * 0.22, onda = Math.sin(t * 0.9 + p.fase) * hb * 0.6;
          // faixa ondulada: a borda de cima e a de baixo seguem a mesma onda
          ctx.beginPath();
          ctx.moveTo(-A, -hb); ctx.bezierCurveTo(-A * 0.35, -hb - onda, A * 0.35, -hb + onda, A, -hb);
          ctx.lineTo(A, hb); ctx.bezierCurveTo(A * 0.35, hb + onda, -A * 0.35, hb - onda, -A, hb); ctx.closePath();
          ctx.globalAlpha = alpha * (claro ? 0.9 : 0.55); ctx.fillStyle = dark ? 'rgba(236,246,240,0.9)' : '#ffffff'; ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.globalAlpha = alpha; ctx.lineWidth = claro ? 1.4 : 1.1; ctx.strokeStyle = c; ctx.stroke();
          ctx.setLineDash([3, 3]); ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-A * 0.9, 0); ctx.bezierCurveTo(-A * 0.3, -onda * 0.5, A * 0.3, onda * 0.5, A * 0.9, 0); ctx.stroke();
          ctx.setLineDash([]);
          var cz = hb * 0.55; ctx.fillStyle = c; ctx.fillRect(-cz * 0.3, -cz, cz * 0.6, cz * 2); ctx.fillRect(-cz, -cz * 0.3, cz * 2, cz * 0.6);
          ctx.restore();
        } else if (p.t === 'halo') {
          var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, c); g.addColorStop(1, 'transparent');
          ctx.fillStyle = g; ctx.globalAlpha = alpha * 0.55;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else if (p.t === 'gota') {
          ctx.save(); ctx.translate(p.x, p.y);
          ctx.beginPath(); ctx.moveTo(0, -p.r * 1.35);
          ctx.bezierCurveTo(p.r * 0.95, -p.r * 0.15, p.r * 0.95, p.r * 0.9, 0, p.r);
          ctx.bezierCurveTo(-p.r * 0.95, p.r * 0.9, -p.r * 0.95, -p.r * 0.15, 0, -p.r * 1.35);
          ctx.fill(); ctx.restore();
        }
      });
      ctx.globalAlpha = 1;
    }

    function atualizarRotulo() {
      var txt = ROTULOS[aba] || ROTULOS.botica;
      // No celular estreito só o "Modo" some, para o interruptor caber na barra
      if (lbl) lbl.innerHTML = txt.replace(/^Modo /, '<span class="vs-modo">Modo </span>');
      sw.setAttribute('aria-label', txt);
    }

    function tamanho() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      semear();
    }

    // Movimento reduzido: um quadro parado (dt = 0 não move nada). Os desenhos carregam aos poucos,
    // então o quadro é refeito duas vezes depois que eles ficam prontos.
    function quadroParado() {
      draw(0, 0);
      [700, 1800].forEach(function (ms) { setTimeout(function () { if (ativo && reduz) draw(0, 0); }, ms); });
    }

    function iniciar() {
      if (!ativo) return;
      if (reduz) { quadroParado(); return; }
      if (rodando) return;
      rodando = true; ultimo = 0;
      var id = ++laco;
      requestAnimationFrame(function quadro(agora) {
        if (!rodando || id !== laco) return;
        draw(Math.min(0.05, (agora - (ultimo || agora)) / 1000), agora / 1000);
        ultimo = agora;
        requestAnimationFrame(quadro);
      });
    }

    function parar() { rodando = false; laco++; ctx.clearRect(0, 0, W, H); }

    function ligar(on) {
      ativo = !!on;
      root.classList.toggle('forja-on', ativo);
      sw.setAttribute('aria-checked', ativo ? 'true' : 'false');
      safeStorageSet(KEY, ativo ? '1' : '0');
      if (ativo) { lerPagina(); tamanho(); iniciar(); } else parar();
    }

    sw.addEventListener('click', function () { ligar(sw.getAttribute('aria-checked') !== 'true'); });
    window.addEventListener('resize', function () { if (ativo) tamanho(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) parar(); else if (ativo) iniciar(); });

    new MutationObserver(function () {
      lerPagina();
      atualizarRotulo();
      if (ativo) { semear(); if (reduz) quadroParado(); }
    }).observe(root, { attributes: true, attributeFilter: ['data-oficina', 'data-theme', 'data-arquetipo'] });

    // Tema que segue o sistema: as cores da animação acompanham a troca com a página aberta
    if (mqEscuro && mqEscuro.addEventListener) mqEscuro.addEventListener('change', function () {
      lerPagina();
      if (ativo) { semear(); if (reduz) quadroParado(); }
    });

    lerPagina();
    atualizarRotulo();
    try { if (localStorage.getItem(KEY) === '1') ligar(true); } catch (e) {}
  })();
