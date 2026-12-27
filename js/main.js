(function () {
  var cfg = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* Golden Ticket Giveaway banner: visible only between cfg.giveaway.start and .end (visitor's clock vs. fixed instants) */
  (function () {
    var box = $('#giveaway'), g = cfg.giveaway;
    if (!box || !g) return;
    var start = Date.parse(g.start), end = Date.parse(g.end);
    if (isNaN(start) || isNaN(end)) return;
    var preview = /[?&]giveaway=preview(&|$)/.test(location.search);
    function update() {
      var now = Date.now(), live = preview || (now >= start && now < end);
      box.hidden = !live;
      if (now >= end && !preview) { box.parentNode.removeChild(box); return; }
      // re-check when the window opens or closes if the page stays open (timers max out near 24 days)
      var next = now < start ? start : end;
      if (!preview) setTimeout(update, Math.min(next - now + 1000, 2147483647));
    }
    update();
  })();

  /* Mobile menu */
  var nav = $('#nav'), menuBtn = $('.menu-btn');
  function setMenu(open) { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open); }
  menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

  /* Trip and lake buttons prefill the form, then the normal #book link scrolls to it */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-trip], [data-lake]');
    if (!a) return;
    if (a.dataset.trip) $('#f-trip').value = a.dataset.trip;
    if (a.dataset.lake) $('#f-lake').value = a.dataset.lake;
  });

  /* Hero topo lines: contours of a slowly shifting field (marching squares), redrawn ~24fps, desktop only */
  var mq = window.matchMedia('(min-width: 900px)'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  [].forEach.call(document.querySelectorAll('.topo'), function (cv) { if (!cv.getContext) return;
    var always = cv.classList.contains('topo-band'); // the pillars band shows it at every width; the hero only on desktop
    var ctx = cv.getContext('2d'), CELL = 8, LEVELS = 13, raf = 0, last = 0, onscreen = true, X, Y, A, B, V;
    // [wave x, wave y, phase, drift speed]: each wave drifts at its own pace, so the shapes flex and reshape
    var W = [[1,0,.9,.021],[0,1,1.7,-.017],[1,1,.4,.026],[2,1,2.2,-.031],[1,2,1.1,.024],[2,2,.3,-.019],[3,1,.5,.035],[1,3,.2,-.028]]
      .map(function (w, k) { return { a: w[0], b: w[1], ph: w[2] + k, v: w[3], amp: 1 / Math.hypot(w[0], w[1]) }; });
    var AMP = W.reduce(function (s, w) { return s + w.amp; }, 0);
    function size() { var r = window.devicePixelRatio || 1; cv.width = cv.clientWidth * r; cv.height = cv.clientHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
    function draw(t) {
      var w = cv.clientWidth, h = cv.clientHeight, nx = Math.ceil(w / CELL) + 1, ny = Math.ceil(h / CELL) + 1, g = [], i, j, k;
      for (j = 0; j < ny; j++) { g[j] = []; for (i = 0; i < nx; i++) {
        var x = i * CELL / 900, y = j * CELL / 900, s = 0;
        for (k = 0; k < W.length; k++) s += W[k].amp * Math.sin(6.2832 * (W[k].a * x + W[k].b * y) + W[k].ph + W[k].v * t);
        g[j][i] = s; } }
      ctx.clearRect(0, 0, w, h); ctx.strokeStyle = '#F4D57A'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      var n = nx * ny * 2; if (!X || X.length !== n) { X = new Float32Array(n); Y = new Float32Array(n); A = new Int32Array(n); B = new Int32Array(n); V = new Uint8Array(n); }
      for (var L = 1; L <= LEVELS; L++) {
        var lv = -AMP * .7 + 1.4 * AMP * L / (LEVELS + 1);
        A.fill(-1); B.fill(-1); V.fill(0);
        // crossing point on a cell edge: id = cell * 2 + (0 top edge | 1 left edge); each point keeps its two neighbours in A and B
        for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
          var a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], d = g[j + 1][i], m = (a > lv) * 8 + (b > lv) * 4 + (c > lv) * 2 + (d > lv);
          if (m === 0 || m === 15) continue;
          var px = i * CELL, py = j * CELL, q = (j * nx + i) * 2,
            T = q, Lf = q + 1, R = (j * nx + i + 1) * 2 + 1, Bt = ((j + 1) * nx + i) * 2;
          X[T] = px + CELL * (lv - a) / (b - a); Y[T] = py; X[Lf] = px; Y[Lf] = py + CELL * (lv - a) / (d - a);
          X[R] = px + CELL; Y[R] = py + CELL * (lv - b) / (c - b); X[Bt] = px + CELL * (lv - d) / (c - d); Y[Bt] = py + CELL;
          var S = { 1: [Lf, Bt], 2: [Bt, R], 3: [Lf, R], 4: [T, R], 5: [T, Lf, Bt, R], 6: [T, Bt], 7: [T, Lf], 8: [T, Lf], 9: [T, Bt], 10: [T, R, Lf, Bt], 11: [T, R], 12: [Lf, R], 13: [Bt, R], 14: [Lf, Bt] }[m];
          for (k = 0; k < S.length; k += 2) { link(S[k], S[k + 1]); link(S[k + 1], S[k]); }
        }
        ctx.beginPath();
        for (k = 0; k < n; k++) if (A[k] >= 0 && B[k] < 0 && !V[k]) trace(k, false); // open lines first, starting from an end
        for (k = 0; k < n; k++) if (A[k] >= 0 && !V[k]) trace(k, true); // whatever is left is a closed loop
        ctx.stroke();
      }
    }
    function link(p, q) { if (A[p] < 0) A[p] = q; else B[p] = q; }
    // follow a chain from point s and draw it as a smooth curve: quadratic segments through the midpoints between points
    function trace(s, closed) {
      var P = [], prev = -1, cur = s, nxt, k;
      while (cur >= 0 && !V[cur]) { V[cur] = 1; P.push(cur); nxt = A[cur] !== prev ? A[cur] : B[cur]; prev = cur; cur = nxt; }
      var len = P.length; if (len < 3) return;
      var mx = function (u, v) { return (X[P[u]] + X[P[v]]) / 2; }, my = function (u, v) { return (Y[P[u]] + Y[P[v]]) / 2; };
      if (closed) {
        ctx.moveTo(mx(len - 1, 0), my(len - 1, 0));
        for (k = 0; k < len; k++) ctx.quadraticCurveTo(X[P[k]], Y[P[k]], mx(k, (k + 1) % len), my(k, (k + 1) % len));
        ctx.closePath();
      } else {
        ctx.moveTo(X[P[0]], Y[P[0]]);
        for (k = 1; k < len - 1; k++) ctx.quadraticCurveTo(X[P[k]], Y[P[k]], mx(k, k + 1), my(k, k + 1));
        ctx.lineTo(X[P[len - 1]], Y[P[len - 1]]);
      }
    }
    function frame(now) { raf = requestAnimationFrame(frame); if (now - last < 41 || !onscreen) return; last = now; draw(now / 1000); }
    function start() { cancelAnimationFrame(raf); if (!always && !mq.matches) return; size(); draw(0); if (!calm.matches) raf = requestAnimationFrame(frame); }
    mq.addEventListener('change', start);
    window.addEventListener('resize', function () { if (always || mq.matches) { size(); draw(last / 1000); } });
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { onscreen = e[0].isIntersecting; }).observe(cv);
    start();
  });

  /* Hero video: off for reduced motion, pause button otherwise */
  var vid = $('.hero-video'), pb = $('.hero-pause');
  if (vid && pb) {
    var setPlay = function (on) { if (on) vid.play(); else vid.pause(); pb.textContent = on ? 'Pause video' : 'Play video'; };
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
    if (still) setPlay(false);
    else window.addEventListener('load', function () { setTimeout(function () { vid.play().catch(function () { setPlay(false); }); }, 1500); });
    pb.addEventListener('click', function () { setPlay(vid.paused); });
    // last shot (bass close-up, from CLOSEUP seconds) has its eye near the left edge of the frame: pin the crop left so phones do not trim it
    var CLOSEUP = 7.6;
    vid.addEventListener('timeupdate', function () { vid.style.objectPosition = (vid.currentTime >= CLOSEUP ? '0%' : '50%') + ' 30%'; });
  }

  /* Lightbox: <dialog> gives focus trapping, Escape and focus return to the thumbnail */
  var dlg = $('.lightbox'), lbImg = $('img', dlg), lbCap = $('figcaption', dlg);
  var allThumbs = Array.prototype.slice.call(document.querySelectorAll('.thumb')), thumbs = allThumbs, cur = 0;
  function show(i) {
    cur = (i + thumbs.length) % thumbs.length;
    var t = thumbs[cur];
    lbImg.src = t.dataset.full; lbImg.alt = t.dataset.alt; lbCap.textContent = t.dataset.caption;
  }
  allThumbs.forEach(function (t) { t.addEventListener('click', function () { show(thumbs.indexOf(t)); dlg.showModal(); }); });
  /* Gallery filter (All / Lake Geneva / Headwaters Lake) and Show more (6 at a time); the lightbox steps through what is showing */
  var gTabs = $('#gal-tabs'), gMore = $('#gal-more'), lake = 'all', open = false, PER = 6;
  function applyGallery() {
    var n = 0;
    thumbs = allThumbs.filter(function (t) {
      var li = t.parentNode, hit = lake === 'all' || li.dataset.lake === lake, show = hit && (open || n < PER);
      if (hit) n++;
      li.hidden = !show;
      return show;
    });
    gMore.hidden = open || n <= PER;
  }
  if (gTabs) {
    gTabs.hidden = false;
    var gBtns = Array.prototype.slice.call(gTabs.querySelectorAll('button'));
    gBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        gBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        lake = b.dataset.lake; open = false; applyGallery();
      });
    });
    gMore.addEventListener('click', function () { open = true; applyGallery(); thumbs[PER].focus(); });
    applyGallery();
  }
  $('.lb-prev', dlg).addEventListener('click', function () { show(cur - 1); });
  $('.lb-next', dlg).addEventListener('click', function () { show(cur + 1); });
  $('.lb-close', dlg).addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  dlg.addEventListener('close', function () { thumbs[cur].focus(); });

  /* Reviews: one at a time; the timer line finishing moves to the next (no timer under reduced motion) */
  var rev = $('#reviews'), rq = rev ? [].slice.call(rev.querySelectorAll('.q')) : [];
  if (rq.length > 1) {
    var rc = 0, rp = $('#rev-prog'), rn = $('#rev-count');
    var rshow = function (i) {
      rc = (i + rq.length) % rq.length;
      rq.forEach(function (el, k) { el.classList.toggle('on', k === rc); el.inert = k !== rc; });
      var z = function (n) { return (n < 10 ? '0' : '') + n; };
      rn.textContent = z(rc + 1) + ' / ' + z(rq.length);
      rp.classList.remove('run'); void rp.offsetWidth; rp.classList.add('run');
    };
    rev.classList.add('live'); $('#rev-bar').hidden = false;
    var pp = $('#rev-pp');
    pp.addEventListener('click', function () {
      var on = rev.classList.toggle('paused');
      pp.setAttribute('aria-label', on ? 'Play auto-advance' : 'Pause auto-advance');
    });
    $('#rev-prev').addEventListener('click', function () { rshow(rc - 1); });
    $('#rev-next').addEventListener('click', function () { rshow(rc + 1); });
    rp.addEventListener('animationend', function () { rshow(rc + 1); });
    rshow(0);
  }

  /* FAQ: topic filter and Show more (6 at a time group, then the rest) */
  var fqTabs = $('#faq-tabs'), fqMore = $('#faq-more');
  if (fqTabs) {
    var fqRows = [].slice.call(document.querySelectorAll('#faq-list details')), fqCat = 'all', fqOpen = false;
    var fqApply = function () {
      var n = 0;
      fqRows.forEach(function (d) {
        var hit = fqCat === 'all' || d.dataset.cat === fqCat, show = hit && (fqOpen || n < 6);
        if (hit) { n++; if (show) d.querySelector('.n').textContent = ('0' + n).slice(-2); }
        d.hidden = !show;
      });
      fqMore.hidden = fqOpen || n <= 6;
    };
    fqTabs.hidden = false;
    var fqBtns = [].slice.call(fqTabs.querySelectorAll('button'));
    fqBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        fqBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        fqCat = b.dataset.cat; fqOpen = false; fqApply();
      });
    });
    fqMore.addEventListener('click', function () {
      var first = fqRows.filter(function (d) { return !d.hidden; }).length;
      fqOpen = true; fqApply();
      var next = fqRows.filter(function (d) { return !d.hidden; })[first];
      if (next) next.querySelector('summary').focus();
    });
    fqApply();
  }

  /* Booking form */
  var form = $('#booking-form'), status = $('#form-status');
  var rules = {
    name: function (v) { return v.trim() ? '' : 'Please enter your name.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Please enter a valid email address, like name@example.com.'; },
    phone: function (v) { return v.replace(/\D/g, '').length >= 7 ? '' : 'Please enter a phone number Capt Kevin can reach you at.'; },
    lake: function (v) { return v ? '' : 'Please choose a lake.'; }
  };
  function check(name) {
    var el = form.elements[name], msg = rules[name](el.value), err = $('#e-' + name);
    err.textContent = msg; err.hidden = !msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  Object.keys(rules).forEach(function (n) { form.elements[n].addEventListener('blur', function () { check(n); }); });

  function say(cls, html) { status.innerHTML = '<div class="status ' + cls + '" role="' + (cls === 'ok' ? 'status' : 'alert') + '">' + html + '</div>'; status.focus(); }
  var mail = cfg.contactEmail || '';
  var mailLink = mail ? '<a href="mailto:' + mail + '">' + mail + '</a>' : 'email';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    Object.keys(rules).forEach(function (n) { if (!check(n) && !firstBad) firstBad = form.elements[n]; });
    if (firstBad) { firstBad.focus(); return; }

    var id = cfg.formspreeFormId;
    if (!id || /^PASTE/i.test(id)) { say('bad', 'The booking form is not connected yet. Please email Capt Kevin at ' + mailLink + ' for now.'); return; }

    var btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Sending...';
    fetch('https://formspree.io/f/' + id, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset(); form.elements.guests.value = '2';
        say('ok', 'Thanks! Your request is in. Capt Kevin will reply soon to talk through the day. No payment is needed yet.');
      })
      .catch(function () { say('bad', 'Sorry, that did not send. Please try again, or email Capt Kevin at ' + mailLink + '.'); })
      .then(function () { btn.disabled = false; btn.textContent = 'Send my request'; });
  });

  // Destinations: on desktop the two lakes share one stage and a draggable handle sweeps between them; phones keep the stacked cards
  var stage = $('#stage');
  if (stage) (function () {
    var knob = $('.knob', stage), hint = $('.hint', stage), tabs = [].slice.call(document.querySelectorAll('#destinations .dest-tabs button')), box = $('#destinations .dest-tabs'),
      wide = window.matchMedia('(min-width: 900px)'), x = 50, anim = 0, drag = false, LO = 2, HI = 98;
    function set(v) {
      x = Math.max(LO, Math.min(HI, v)); stage.style.setProperty('--x', x + '%'); knob.setAttribute('aria-valuenow', Math.round(x));
      tabs.forEach(function (b) { b.setAttribute('aria-pressed', String((+b.dataset.go === 100 && x >= HI - 1) || (+b.dataset.go === 0 && x <= LO + 1))); });
    }
    function go(to) {
      cancelAnimationFrame(anim); to = to === 100 ? HI : LO;
      if (calm.matches) return set(to);
      var from = x, t0 = performance.now();
      (function f(t) { var p = Math.min(1, (t - t0) / 450); set(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) anim = requestAnimationFrame(f); })(t0);
    }
    function pos(e) { var r = stage.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); }
    function layout() {
      stage.classList.toggle('drag', wide.matches); box.hidden = !wide.matches; $('.handle', stage).hidden = !wide.matches; if (hint) hint.hidden = !wide.matches || hint.dataset.done === '1';
    }
    stage.addEventListener('pointerdown', function (e) {
      if (!wide.matches || e.target.closest('a, .dc')) return;
      drag = true; cancelAnimationFrame(anim); stage.setPointerCapture(e.pointerId); pos(e); if (hint) { hint.dataset.done = '1'; hint.hidden = true; }
    });
    stage.addEventListener('pointermove', function (e) { if (drag) pos(e); });
    stage.addEventListener('pointerup', function () { drag = false; });
    stage.addEventListener('pointercancel', function () { drag = false; });
    knob.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: -5, ArrowRight: 5 }[e.key];
      if (d) { e.preventDefault(); set(x + d); } else if (e.key === 'Home') { e.preventDefault(); set(LO); } else if (e.key === 'End') { e.preventDefault(); set(HI); }
    });
    tabs.forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.go); }); });
    (wide.addEventListener ? wide.addEventListener('change', layout) : wide.addListener(layout));
    // the state outlines draw in once, when the section scrolls into view
    if (!calm.matches && window.IntersectionObserver) {
      stage.classList.add('anim');
      new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { stage.classList.add('in'); o.disconnect(); } }, { threshold: .25 }).observe(stage);
    }
    set(50); layout();
  })();

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
