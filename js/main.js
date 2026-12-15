(function () {
  var cfg = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };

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

  /* Hero video: off for reduced motion, pause button otherwise */
  var vid = $('.hero-video'), pb = $('.hero-pause');
  if (vid && pb) {
    var setPlay = function (on) { if (on) vid.play(); else vid.pause(); pb.textContent = on ? 'Pause video' : 'Play video'; };
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
    if (still) setPlay(false);
    else window.addEventListener('load', function () { setTimeout(function () { vid.play().catch(function () { setPlay(false); }); }, 1500); });
    pb.addEventListener('click', function () { setPlay(vid.paused); });
  }

  /* Lightbox: <dialog> gives focus trapping, Escape and focus return to the thumbnail */
  var dlg = $('.lightbox'), lbImg = $('img', dlg), lbCap = $('figcaption', dlg);
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.thumb')), cur = 0;
  function show(i) {
    cur = (i + thumbs.length) % thumbs.length;
    var t = thumbs[cur];
    lbImg.src = t.dataset.full; lbImg.alt = t.dataset.alt; lbCap.textContent = t.dataset.caption;
  }
  thumbs.forEach(function (t, i) { t.addEventListener('click', function () { show(i); dlg.showModal(); }); });
  $('.lb-prev', dlg).addEventListener('click', function () { show(cur - 1); });
  $('.lb-next', dlg).addEventListener('click', function () { show(cur + 1); });
  $('.lb-close', dlg).addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  dlg.addEventListener('close', function () { thumbs[cur].focus(); });

  /* Booking form */
  var form = $('#booking-form'), status = $('#form-status');
  var rules = {
    name: function (v) { return v.trim() ? '' : 'Please enter your name.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Please enter a valid email address, like name@example.com.'; },
    phone: function (v) { return v.replace(/\D/g, '').length >= 7 ? '' : 'Please enter a phone number Kevin can text.'; },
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
    if (!id || /^PASTE/i.test(id)) { say('bad', 'The booking form is not connected yet. Please email Kevin at ' + mailLink + ' for now.'); return; }

    var btn = $('button[type=submit]', form); btn.disabled = true; btn.textContent = 'Sending...';
    fetch('https://formspree.io/f/' + id, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset(); form.elements.guests.value = '2';
        say('ok', 'Thanks! Your request is in. Kevin will reply soon to talk through the day. No payment is needed yet.');
      })
      .catch(function () { say('bad', 'Sorry, that did not send. Please try again, or email Kevin at ' + mailLink + '.'); })
      .then(function () { btn.disabled = false; btn.textContent = 'Send my request'; });
  });

  // Pillars: all four always open on desktop; one-at-a-time accordion on phones (the markup ships all open, so no-JS shows everything)
  var pillars = [].slice.call(document.querySelectorAll('.pillar-list details')), wide = window.matchMedia('(min-width: 900px)');
  function layoutPillars() {
    pillars.forEach(function (d, i) {
      var sum = d.firstElementChild;
      if (wide.matches) { d.removeAttribute('name'); d.open = true; sum.tabIndex = -1; }
      else { d.setAttribute('name', 'pillar'); d.open = i === 0; sum.removeAttribute('tabindex'); }
    });
  }
  pillars.forEach(function (d) { d.firstElementChild.addEventListener('click', function (e) { if (wide.matches) e.preventDefault(); }); });
  if (pillars.length) { layoutPillars(); (wide.addEventListener ? wide.addEventListener('change', layoutPillars) : wide.addListener(layoutPillars)); }

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
