/* ============================================================
   DEXO — Kirish sahnasi
   Osmon (yulduzlar) + o‘tloq + telefon yoki noutbuk.
   Bosilganda ekran yonadi, kamera yaqinlashadi va bosh sahifa ochiladi.
   ============================================================ */
(function () {
  'use strict';

  var root  = document.documentElement;
  var intro = document.getElementById('intro');

  // Kirish kerak bo‘lmasa (ichki sahifadan qaytilgan yoki #hash bor) — tozalab chiqamiz
  if (!intro || root.classList.contains('no-intro')) {
    root.classList.remove('intro-lock');
    return;
  }
  window.__introReady = true; // <head> dagi himoya taymeriga "hammasi joyida" belgisi

  var world     = document.getElementById('world');
  var canvas    = document.getElementById('stars');
  var phone     = document.getElementById('phone');
  var laptop    = document.getElementById('laptop');
  var phoneScr  = document.getElementById('phoneScreen');
  var laptopScr = document.getElementById('laptopScreen');
  var skipBtn   = document.getElementById('introSkip');

  var reduce  = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var started = false;
  var ended   = false;
  var timers  = [];
  var rafId   = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  // vh/dvh qiymatini xavfsiz berish (dvh bo‘lmasa vh ishlaydi)
  function setV(el, prop, val) { el.style[prop] = val + 'vh'; el.style[prop] = val + 'dvh'; }

  /* ---------- Qurilma turi: telefon yoki kompyuter ---------- */
  function detectMode() {
    var w = window.innerWidth, h = window.innerHeight;
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    return ((Math.min(w, h) < 700 && coarse) || w < 700) ? 'phone' : 'laptop';
  }
  function mode() { return root.getAttribute('data-dev') === 'phone' ? 'phone' : 'laptop'; }
  root.setAttribute('data-dev', detectMode());

  /* ---------- Yulduzlar (canvas) ---------- */
  var ctx = canvas.getContext('2d');
  var stars = [], shoot = null, nextShoot = 2500, W = 0, H = 0, dpr = 1;

  function resizeStars() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = intro.clientWidth;
    H = intro.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var n = Math.max(130, Math.min(Math.round(W * H / 5200), 440));
    var colors = ['#ffffff', '#cfe8ff', '#ffe9c4', '#d8c8ff', '#bff6ff'];
    stars = [];
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.pow(Math.random(), 1.15) * H * 0.84,
        r: rnd(0.3, 1.5),
        sp: rnd(0.6, 2.6),
        ph: rnd(0, 6.283),
        c: pick(colors)
      });
    }
  }

  function drawStars(t) {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.001 * s.sp + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.c;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.283);
      ctx.fill();
      if (s.r > 1.25) { // katta yulduzlarga nur
        ctx.globalAlpha = a * 0.35;
        ctx.fillRect(s.x - s.r * 3.2, s.y - 0.4, s.r * 6.4, 0.8);
        ctx.fillRect(s.x - 0.4, s.y - s.r * 3.2, 0.8, s.r * 6.4);
      }
    }
    ctx.globalAlpha = 1;

    // uchib o‘tuvchi yulduz
    if (!shoot && t > nextShoot) {
      shoot = {
        x: rnd(W * 0.15, W * 0.95), y: rnd(H * 0.03, H * 0.3),
        vx: -rnd(5, 8) * (W / 900 + 0.6), vy: rnd(2.2, 3.6) * (W / 900 + 0.6),
        life: 0
      };
    }
    if (shoot) {
      shoot.x += shoot.vx; shoot.y += shoot.vy; shoot.life++;
      var len = 14;
      var g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * len, shoot.y - shoot.vy * len);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(0,229,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(shoot.x, shoot.y);
      ctx.lineTo(shoot.x - shoot.vx * len, shoot.y - shoot.vy * len);
      ctx.stroke();
      if (shoot.life > 55 || shoot.x < -50 || shoot.y > H) {
        shoot = null;
        nextShoot = t + rnd(3500, 7500);
      }
    }
  }

  function loop(t) {
    drawStars(t);
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- O‘tloq: o‘t, gullar, yorug‘lik chivinlari ---------- */
  function buildGrass() {
    var greens = ['#2fbf5a', '#26a74d', '#1e9446', '#3bd16a', '#1a8a40', '#52de7e'];
    var back = document.getElementById('grassBack');
    var front = document.getElementById('grassFront');
    var fragB = document.createDocumentFragment();
    var fragF = document.createDocumentFragment();
    var i, el;

    function blade(frag, bottomVh, heightVh) {
      var b = document.createElement('i');
      b.className = 'blade';
      b.style.left = rnd(-1, 101) + '%';
      setV(b, 'bottom', bottomVh);
      setV(b, 'height', heightVh);
      b.style.width = rnd(0.55, 1.15) + 'vmin';
      b.style.setProperty('--c', pick(greens));
      b.style.setProperty('--a', rnd(3, 9) + 'deg');
      b.style.setProperty('--t', rnd(1.8, 3.6) + 's');
      b.style.setProperty('--d', (-rnd(0, 4)) + 's');
      frag.appendChild(b);
    }

    // orqa o‘t (tepalikdagi to‘qima)
    for (i = 0; i < 90; i++) blade(fragB, rnd(1.5, 12), rnd(1.4, 3.2));
    // o‘rta qator (qurilma poydevoriga yaqin)
    for (i = 0; i < 70; i++) blade(fragF, rnd(7.5, 9.5), rnd(2.2, 4.8));
    // old qator (eng yaqin, baland)
    for (i = 0; i < 95; i++) blade(fragF, rnd(-0.6, 1.2), rnd(3, 7.5));

    // gullar
    var flowerColors = ['#ffd166', '#ff7ab6', '#ffffff', '#9be7ff', '#c79bff'];
    for (i = 0; i < 26; i++) {
      el = document.createElement('b');
      el.className = 'flower';
      el.style.left = rnd(2, 98) + '%';
      setV(el, 'bottom', rnd(1, 11));
      el.style.setProperty('--c', pick(flowerColors));
      fragF.appendChild(el);
    }

    back.appendChild(fragB);
    front.appendChild(fragF);

    // yorug‘lik chivinlari
    var flies = document.getElementById('flies');
    var fragFly = document.createDocumentFragment();
    for (i = 0; i < 16; i++) {
      el = document.createElement('span');
      el.className = 'fly';
      el.style.left = rnd(3, 97) + '%';
      setV(el, 'bottom', rnd(3, 30));
      el.style.setProperty('--x', rnd(-8, 8) + 'vmin');
      el.style.setProperty('--y', -rnd(2, 9) + 'vmin');
      el.style.setProperty('--t', rnd(6, 11) + 's');
      el.style.setProperty('--d', (-rnd(0, 9)) + 's');
      fragFly.appendChild(el);
    }
    flies.appendChild(fragFly);
  }

  /* ---------- Tovush (WebAudio — tashqi fayl kerak emas) ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var ac = null, master = null, noiseBuf = null;

  function initAudio() {
    if (!AC) return;
    try {
      if (!ac) {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = 0.6;
        master.connect(ac.destination);
        var len = ac.sampleRate * 2;
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  }

  // oddiy ohang
  function tone(freq, t, dur, type, vol, slideTo) {
    if (!ac) return;
    try {
      var T = ac.currentTime + (t || 0);
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, T);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, T + dur);
      g.gain.setValueAtTime(0.0001, T);
      g.gain.exponentialRampToValueAtTime(vol, T + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
      o.connect(g); g.connect(master);
      o.start(T); o.stop(T + dur + 0.05);
    } catch (e) {}
  }

  // shamol / "vush" ovozi (filtrlangan shovqin)
  function sweep(t, dur, f0, f1, vol, q) {
    if (!ac || !noiseBuf) return;
    try {
      var T = ac.currentTime + (t || 0);
      var src = ac.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      var f = ac.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = q || 1;
      f.frequency.setValueAtTime(f0, T);
      f.frequency.exponentialRampToValueAtTime(f1, T + dur);
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, T);
      g.gain.exponentialRampToValueAtTime(vol, T + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, T + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(T); src.stop(T + dur + 0.05);
    } catch (e) {}
  }

  var sfx = {
    click:  function () { tone(1400, 0, 0.06, 'square', 0.07, 300); tone(180, 0, 0.12, 'sine', 0.25, 70); },
    lid:    function () {                       // noutbuk qopqog‘i ochilishi
      sweep(0, 1.4, 160, 650, 0.22, 4);
      tone(130, 0, 1.3, 'sawtooth', 0.03, 210);
      tone(85, 1.4, 0.3, 'sine', 0.5, 40);      // qopqoq to‘xtagandagi "tak"
    },
    chime:  function () {                       // ekran yonishi
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone(f, i * 0.11, 1.0, 'sine', 0.17);
        tone(f * 2, i * 0.11, 0.5, 'triangle', 0.04);
      });
      tone(60, 0, 0.9, 'sine', 0.18, 45);
    },
    whoosh: function (dur) { sweep(0, dur, 300, 3200, 0.55, 1.1); tone(70, 0, dur, 'sine', 0.12, 160); },
    shimmer: function () {                      // bosh sahifa ochilishi
      [1318.5, 1568, 1975.5, 2637].forEach(function (f, i) { tone(f, i * 0.07, 0.7, 'sine', 0.09); });
    }
  };

  function buzz(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /* ---------- Yordamchi: vaqtli ishlar ---------- */
  function after(ms, fn) {
    timers.push(setTimeout(fn, reduce ? Math.min(ms, 60) : ms));
  }
  function clearTimers() {
    while (timers.length) clearTimeout(timers.pop());
  }

  /* ---------- Kamera yaqinlashishi: ekran butun oynani egallaydi ---------- */
  function zoomTo(screenEl, ms) {
    var r  = screenEl.getBoundingClientRect();
    var vw = intro.clientWidth;
    var vh = intro.clientHeight;
    if (!r.width || !r.height) return;

    var s  = Math.max(vw / r.width, vh / r.height) * 1.04;
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;

    world.style.transformOrigin = cx + 'px ' + cy + 'px';
    world.style.transition = reduce ? 'none' : 'transform ' + ms + 'ms cubic-bezier(0.7, 0, 0.2, 1)';
    void world.offsetWidth; // reflow
    world.style.transform = 'translate(' + (vw / 2 - cx) + 'px,' + (vh / 2 - cy) + 'px) scale(' + s + ')';
  }

  /* ---------- Tugatish: haqiqiy bosh sahifa ochiladi ---------- */
  function finish() {
    if (ended) return;
    ended = true;
    clearTimers();
    if (started) sfx.shimmer();
    intro.classList.add('done');
    root.classList.remove('intro-lock');
    window.scrollTo(0, 0);
    setTimeout(function () {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey);
      if (intro.parentNode) intro.parentNode.removeChild(intro);
    }, reduce ? 100 : 900);
  }

  /* ---------- Ketma-ketlik ---------- */
  function run() {
    if (started || ended) return;
    started = true;
    initAudio();
    sfx.click();
    intro.classList.add('activated');

    if (reduce) {
      intro.classList.add('on');
      after(400, finish);
      return;
    }

    if (mode() === 'phone') {
      // 1) telefon to‘g‘rilanadi va ekran yonadi
      intro.classList.add('straight');
      buzz(25);
      after(350, function () { intro.classList.add('on'); sfx.chime(); buzz(45); });
      // 2) ekran yaqinlashadi
      after(1500, function () {
        intro.classList.add('flat');
        sfx.whoosh(1.5);
        zoomTo(phoneScr, 1500);
      });
      // 3) bosh sahifa
      after(2900, finish);
    } else {
      // 1) qopqoq ochiladi
      intro.classList.add('open');
      sfx.lid();
      // 2) ekran yonadi
      after(1150, function () { intro.classList.add('on'); sfx.chime(); });
      // 3) kamera ekranga to‘g‘ri tomon buriladi
      after(2050, function () { intro.classList.add('align'); });
      // 4) ekran butun oynaga moslashadi
      after(3200, function () {
        intro.classList.add('flat');
        sfx.whoosh(1.6);
        zoomTo(laptopScr, 1600);
      });
      // 5) bosh sahifa
      after(4700, finish);
    }
  }

  /* ---------- Hodisalar ---------- */
  function onKey(e) {
    if (e.key === 'Escape') finish();
  }
  function onResize() {
    if (started) return;
    root.setAttribute('data-dev', detectMode());
    resizeStars();
  }

  [phone, laptop].forEach(function (el) {
    el.addEventListener('click', run);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); }
    });
  });
  skipBtn.addEventListener('click', finish);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);

  /* ---------- Ishga tushirish ---------- */
  buildGrass();
  resizeStars();
  rafId = requestAnimationFrame(loop);
})();
