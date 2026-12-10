  // Animação ambiente atrás da página:
  // - Botica: Modo infusão (folhas nos tons dos ramos caindo + bolhas de poção subindo)
  // - Enfermaria: Modo bálsamo (cruzes suaves de cura + halos luminosos subindo)
  // - Doutorado: Modo laboratório (gotas de reagente + micro-bolhas na cor do arquétipo)
  (function () {
    var KEY = 'curandeiro-modo-ambiente';
    var canvas = document.getElementById('embers');
    var sw = document.getElementById('forja-switch');
    var lbl = document.getElementById('forja-label');
    if (!canvas || !canvas.getContext || !sw) return;
    var ctx = canvas.getContext('2d');
    var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    var ativo = false, rodando = false, laco = 0, ultimo = 0;
    var parts = [];

    var ROTULOS = {
      botica: 'Modo infusão',
      enfermaria: 'Modo bálsamo',
      doutorado: 'Modo laboratório'
    };
    var RAMOS_CORES = ['#2e9b6e', '#d97706', '#2563eb', '#7c3aed', '#dc2626', '#0d9488'];
    var ARQ_CORES = {
      hematologista: '#c53030',
      dr_morte: '#7c3aed',
      farmaceutico: '#d97706',
      medico_clandestino: '#475569',
      personal_trainer: '#0d9488'
    };

    function aba() { return document.documentElement.getAttribute('data-oficina') || 'botica'; }
    function escuro() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
    function corPadrao() { return getComputedStyle(document.documentElement).getPropertyValue('--ember').trim() || '#2e9b6e'; }

    function corDoutorado() {
      var sel = document.getElementById('f-arquetipo');
      var arq = sel ? sel.value : '';
      return (arq && ARQ_CORES[arq]) ? ARQ_CORES[arq] : corPadrao();
    }

    function atualizarRotulo() {
      var txt = ROTULOS[aba()] || ROTULOS.botica;
      // No celular estreito só o "Modo" some, para o interruptor caber na barra
      if (lbl) lbl.innerHTML = txt.replace(/^Modo /, '<span class="vs-modo">Modo </span>');
      sw.setAttribute('aria-label', txt);
    }

    function nova(y) {
      var a = aba();
      var z = 0.45 + Math.random() * 0.55;
      if (a === 'botica') {
        var ehBolha = Math.random() < 0.38;
        return {
          tipo: ehBolha ? 'bolha' : 'folha',
          x: Math.random() * W,
          y: y != null ? y : (ehBolha ? H + 20 : -20),
          r: ehBolha ? (2.5 + Math.random() * 4.5) : (5 + Math.random() * 5.5),
          vx: (Math.random() - 0.5) * 12,
          vy: ehBolha ? -(14 + Math.random() * 20) : (12 + Math.random() * 16),
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 1.1,
          fase: Math.random() * 10,
          cor: Math.random() < 0.55 ? corPadrao() : RAMOS_CORES[Math.floor(Math.random() * RAMOS_CORES.length)],
          z: z
        };
      }
      if (a === 'enfermaria') {
        var ehHalo = Math.random() < 0.45;
        return {
          tipo: ehHalo ? 'halo' : 'cruz',
          x: Math.random() * W,
          y: y != null ? y : H + 26,
          r: ehHalo ? (14 + Math.random() * 22) : (4.5 + Math.random() * 4),
          vx: (Math.random() - 0.5) * 8,
          vy: -(9 + Math.random() * 14),
          rot: 0,
          vr: 0,
          fase: Math.random() * 10,
          z: z
        };
      }
      var ehMicro = Math.random() < 0.5;
      return {
        tipo: ehMicro ? 'bolha' : 'gota',
        x: Math.random() * W,
        y: y != null ? y : (ehMicro ? H + 18 : -22),
        r: ehMicro ? (2 + Math.random() * 3.5) : (4.5 + Math.random() * 4.5),
        vx: (Math.random() - 0.5) * 7,
        vy: ehMicro ? -(15 + Math.random() * 22) : (16 + Math.random() * 22),
        rot: 0,
        vr: 0,
        fase: Math.random() * 10,
        z: z
      };
    }

    function semear() {
      parts = [];
      var n = Math.round(Math.min(48, W * H / 30000));
      for (var i = 0; i < n; i++) parts.push(nova(Math.random() * H));
    }

    function tamanho() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      semear();
    }

    function passo(dt, t) {
      parts.forEach(function (p, i) {
        var balanco = p.tipo === 'gota' ? 3 : 9;
        p.x += (p.vx + Math.sin(t * 0.65 + p.fase) * balanco) * dt * p.z;
        p.y += p.vy * dt * p.z;
        p.rot += p.vr * dt;
        if (p.y > H + 44 || p.y < -60 || p.x < -60 || p.x > W + 60) parts[i] = nova();
      });
    }

    function folha(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.moveTo(0, -p.r);
      ctx.quadraticCurveTo(p.r * 0.78, 0, 0, p.r);
      ctx.quadraticCurveTo(-p.r * 0.78, 0, 0, -p.r);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -p.r * 0.85); ctx.lineTo(0, p.r * 0.85);
      ctx.stroke();
      ctx.restore();
    }

    function bolha(p) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x - p.r * 0.32, p.y - p.r * 0.32, Math.max(0.8, p.r * 0.24), 0, Math.PI * 2);
      ctx.fill();
    }

    function cruz(p) {
      var arm = p.r;
      var w = Math.max(1.6, p.r * 0.34);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillRect(-w / 2, -arm, w, arm * 2);
      ctx.fillRect(-arm, -w / 2, arm * 2, w);
      ctx.restore();
    }

    function gota(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.moveTo(0, -p.r * 1.35);
      ctx.bezierCurveTo(p.r * 0.95, -p.r * 0.15, p.r * 0.95, p.r * 0.9, 0, p.r);
      ctx.bezierCurveTo(-p.r * 0.95, p.r * 0.9, -p.r * 0.95, -p.r * 0.15, 0, -p.r * 1.35);
      ctx.fill();
      ctx.restore();
    }

    function desenhar(t) {
      ctx.clearRect(0, 0, W, H);
      var a = aba(), dark = escuro();
      var baseCor = a === 'doutorado' ? corDoutorado() : corPadrao();
      var baseAlpha = dark ? 0.34 : 0.23;

      parts.forEach(function (p) {
        var fade = Math.max(0, Math.min(1, (p.y - 75) / 150));
        var pulso = p.tipo === 'cruz' ? (0.72 + 0.28 * Math.sin((t || 0) * 1.6 + p.fase)) : 1;
        var c = (a === 'botica' && p.cor) ? p.cor : baseCor;
        ctx.fillStyle = c;
        ctx.strokeStyle = c;
        ctx.lineWidth = p.tipo === 'bolha' ? 1.05 : 0.8;
        ctx.globalAlpha = fade * p.z * baseAlpha * pulso;

        if (p.tipo === 'folha') {
          folha(p);
        } else if (p.tipo === 'bolha') {
          bolha(p);
        } else if (p.tipo === 'cruz') {
          cruz(p);
        } else if (p.tipo === 'halo') {
          var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, c);
          g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.globalAlpha *= 0.55;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        } else {
          gota(p);
        }
      });
      ctx.globalAlpha = 1;
    }

    function iniciar() {
      if (!ativo) return;
      if (reduz) { desenhar(0); return; }
      if (rodando) return;
      rodando = true; ultimo = 0;
      var id = ++laco;
      requestAnimationFrame(function quadro(agora) {
        if (!rodando || id !== laco) return;
        passo(Math.min(0.05, (agora - (ultimo || agora)) / 1000), agora / 1000);
        ultimo = agora;
        desenhar(agora / 1000);
        requestAnimationFrame(quadro);
      });
    }

    function parar() { rodando = false; laco++; ctx.clearRect(0, 0, W, H); }

    function ligar(on) {
      ativo = !!on;
      document.documentElement.classList.toggle('forja-on', ativo);
      sw.setAttribute('aria-checked', ativo ? 'true' : 'false');
      safeStorageSet(KEY, ativo ? '1' : '0');
      if (ativo) { tamanho(); iniciar(); } else parar();
    }

    sw.addEventListener('click', function () { ligar(sw.getAttribute('aria-checked') !== 'true'); });
    window.addEventListener('resize', function () { if (ativo) tamanho(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) parar(); else if (ativo) iniciar(); });

    new MutationObserver(function () {
      atualizarRotulo();
      if (ativo) { semear(); if (reduz) desenhar(0); }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-oficina', 'data-theme'] });

    atualizarRotulo();
    try { if (localStorage.getItem(KEY) === '1') ligar(true); } catch (e) {}
  })();
