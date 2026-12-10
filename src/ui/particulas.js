  // Modo ervas: folhas na Botica, vapor na Enfermaria e gotas no Doutorado, atrás da página.
  // Mesmo interruptor do Modo fogão (Cozinha) e do Modo forja (Oficina).
  (function () {
    var KEY = 'curandeiro-modo-ambiente';
    var canvas = document.getElementById('embers');
    var sw = document.getElementById('forja-switch');
    if (!canvas || !canvas.getContext || !sw) return;
    var ctx = canvas.getContext('2d');
    var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    var ativo = false, rodando = false, laco = 0, ultimo = 0;
    var parts = [];

    function aba() { return document.documentElement.getAttribute('data-oficina') || 'botica'; }
    function escuro() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
    function cor() { return getComputedStyle(document.documentElement).getPropertyValue('--ember').trim() || '#2e9b6e'; }

    function nova(y) {
      var a = aba();
      return {
        x: Math.random() * W,
        y: y != null ? y : (a === 'botica' ? -20 : H + 20),
        r: a === 'enfermaria' ? 14 + Math.random() * 26 : a === 'doutorado' ? 2 + Math.random() * 3 : 5 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 14,
        vy: a === 'botica' ? 14 + Math.random() * 18 : -(10 + Math.random() * 16),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 1.2,
        fase: Math.random() * 10,
        z: 0.4 + Math.random() * 0.6
      };
    }

    function semear() {
      parts = [];
      var n = Math.round(Math.min(46, W * H / 32000));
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
        p.x += (p.vx + Math.sin(t * 0.6 + p.fase) * 10) * dt * p.z;
        p.y += p.vy * dt * p.z;
        p.rot += p.vr * dt;
        if (p.y > H + 40 || p.y < -60 || p.x < -60 || p.x > W + 60) parts[i] = nova();
      });
    }

    function folha(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.moveTo(0, -p.r);
      ctx.quadraticCurveTo(p.r * 0.8, 0, 0, p.r);
      ctx.quadraticCurveTo(-p.r * 0.8, 0, 0, -p.r);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -p.r); ctx.lineTo(0, p.r);
      ctx.stroke();
      ctx.restore();
    }

    function desenhar() {
      ctx.clearRect(0, 0, W, H);
      var a = aba(), c = cor(), dark = escuro();
      ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 0.8;
      parts.forEach(function (p) {
        // Some perto do topo, para não brigar com o título
        var fade = Math.max(0, Math.min(1, (p.y - 80) / 160));
        ctx.globalAlpha = fade * p.z * (dark ? 0.32 : 0.22);
        if (a === 'botica') folha(p);
        else if (a === 'enfermaria') {
          var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, c); g.addColorStop(1, 'transparent');
          ctx.fillStyle = g;
          ctx.globalAlpha *= 0.6;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = c;
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
    }

    function iniciar() {
      if (!ativo) return;
      if (reduz) { desenhar(); return; } // sem movimento: só um quadro parado
      if (rodando) return;
      rodando = true; ultimo = 0;
      var id = ++laco;
      requestAnimationFrame(function quadro(agora) {
        if (!rodando || id !== laco) return;
        passo(Math.min(0.05, (agora - (ultimo || agora)) / 1000), agora / 1000);
        ultimo = agora;
        desenhar();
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
    // Trocar de aba troca o tipo de partícula
    new MutationObserver(function () { if (ativo) { semear(); if (reduz) desenhar(); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-oficina', 'data-theme'] });

    try { if (localStorage.getItem(KEY) === '1') ligar(true); } catch (e) {}
  })();
