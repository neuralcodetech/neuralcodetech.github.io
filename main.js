/* ============================================================
   AD Consultancy — behaviour
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Nav: scrolled state + back-to-top ─────────────────── */
  var nav = document.getElementById('nav');
  var toTop = document.getElementById('to-top');

  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-scrolled', y > 20);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ── Mobile drawer ─────────────────────────────────────── */
  var toggle = document.getElementById('nav-toggle');
  var drawer = document.getElementById('drawer');

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    }
  }

  if (toggle && drawer) {
    toggle.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeDrawer);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeDrawer();
    });
    document.addEventListener('click', function (e) {
      if (!drawer.classList.contains('is-open')) return;
      if (drawer.contains(e.target) || toggle.contains(e.target)) return;
      closeDrawer();
    });
  }

  /* ── Active section highlighting ───────────────────────── */
  var navLinks = document.querySelectorAll('.nav__links a[data-nav]');
  var watched = [];
  navLinks.forEach(function (link) {
    var el = document.getElementById(link.dataset.nav);
    if (el) watched.push(el);
  });

  if (watched.length && 'IntersectionObserver' in window) {
    var visible = new Set();
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });
      // highlight the topmost section currently in view
      var current = watched.filter(function (el) { return visible.has(el.id); })[0];
      navLinks.forEach(function (link) {
        link.classList.toggle('is-active', !!current && link.dataset.nav === current.id);
      });
    }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

    watched.forEach(function (el) { spy.observe(el); });
  }

  /* ── Scroll reveal ─────────────────────────────────────── */
  var revealables = document.querySelectorAll('.reveal');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    // stagger siblings inside the same grid for a gentle cascade
    var groups = new Map();
    revealables.forEach(function (el) {
      var parent = el.parentElement;
      if (!groups.has(parent)) groups.set(parent, 0);
      var i = groups.get(parent);
      el.style.transitionDelay = Math.min(i, 5) * 70 + 'ms';
      groups.set(parent, i + 1);
    });

    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });

    revealables.forEach(function (el) { revealer.observe(el); });
  }

  /* ── Counters ──────────────────────────────────────────── */
  function runCounter(el) {
    var target = parseFloat(el.dataset.count);
    var suffix = el.dataset.suffix || '';
    if (isNaN(target)) return;

    var duration = 1400;
    var started = null;

    function frame(now) {
      if (started === null) started = now;
      var p = Math.min((now - started) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var counters = document.querySelectorAll('[data-count]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        countObserver.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countObserver.observe(el); });
  }

  /* ── FAQ accordion ─────────────────────────────────────── */
  document.querySelectorAll('.qa').forEach(function (qa) {
    var btn = qa.querySelector('.qa__q');
    var panel = qa.querySelector('.qa__a');
    if (!btn || !panel) return;

    btn.addEventListener('click', function () {
      var isOpen = qa.classList.contains('is-open');

      // close any other open item
      document.querySelectorAll('.qa.is-open').forEach(function (other) {
        if (other === qa) return;
        other.classList.remove('is-open');
        other.querySelector('.qa__q').setAttribute('aria-expanded', 'false');
        other.querySelector('.qa__a').style.height = '0px';
      });

      if (isOpen) {
        panel.style.height = panel.scrollHeight + 'px';
        requestAnimationFrame(function () { panel.style.height = '0px'; });
        qa.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      } else {
        qa.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        panel.style.height = panel.scrollHeight + 'px';
        panel.addEventListener('transitionend', function once() {
          if (qa.classList.contains('is-open')) panel.style.height = 'auto';
          panel.removeEventListener('transitionend', once);
        });
      }
    });
  });

  // keep an open panel correctly sized when the viewport reflows
  window.addEventListener('resize', function () {
    document.querySelectorAll('.qa.is-open .qa__a').forEach(function (p) {
      p.style.height = 'auto';
    });
  });

  /* ── Hero readout: idle telemetry flicker ──────────────── */
  if (!reduceMotion) {
    var latencyEl = document.querySelector('[data-cycle-latency]');
    var confEl = document.querySelector('[data-cycle-conf]');
    var objEl = document.querySelector('[data-cycle-objects]');
    var objectCounts = [3, 3, 4, 2, 3];
    var tick = 0;

    setInterval(function () {
      if (document.hidden) return;
      tick++;
      if (latencyEl) latencyEl.textContent = (34 + Math.floor(Math.random() * 9)) + ' ms';
      if (confEl) confEl.textContent = (0.94 + Math.random() * 0.05).toFixed(2);
      if (objEl) objEl.textContent = objectCounts[tick % objectCounts.length];
    }, 2300);
  }

  /* ── Enquiry form ──────────────────────────────────────────
     No backend is wired up yet. Until `action` points at a form
     service (Formspree, Basin, your own API), submitting opens a
     pre-filled email in the visitor's mail client.
     ------------------------------------------------------- */
  var INBOX = 'contact@adconsultancy.ai';
  var form = document.getElementById('enquiry-form');
  var status = document.getElementById('form-status');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var data = new FormData(form);
      var name = (data.get('name') || '').trim();
      var email = (data.get('email') || '').trim();
      var company = (data.get('company') || '').trim();
      var topic = data.get('topic') || '';
      var message = (data.get('message') || '').trim();

      if (!name || !email || !message) {
        if (status) {
          status.style.color = '#c0392b';
          status.textContent = 'Please add your name, email and a short description.';
        }
        return;
      }

      var subject = 'Project enquiry — ' + topic + (company ? ' (' + company + ')' : '');
      var body = [
        'Name: ' + name,
        'Company: ' + (company || '—'),
        'Email: ' + email,
        'Interest: ' + topic,
        '',
        message
      ].join('\n');

      window.location.href =
        'mailto:' + INBOX +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);

      if (status) {
        status.style.color = '';
        status.textContent = 'Opening your email client — press send and we will reply within a working day.';
      }
    });
  }
})();
