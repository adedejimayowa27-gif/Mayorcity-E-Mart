/* welcome-tour.js — Mayorcity E-Mart first-visit welcome + guided tour
 * ---------------------------------------------------------------------
 * - Shows automatically ONCE to new visitors (remembered in localStorage).
 * - Walks them through: browsing, how to buy, how to sign up, how to sell,
 *   Lost & Found, and the extras (dark mode, notifications, dashboard…).
 * - Highlights the REAL buttons on the page, and falls back to a centered
 *   card whenever a button isn't visible (e.g. hidden on small screens).
 * - A floating "❓ Guide" button lets anyone replay it any time.
 * - Developers: window.startWelcomeTour() replays it from the console.
 *
 * Self-contained: injects its own CSS, needs no changes to script.js.
 */
(function () {
  'use strict';

  var SEEN_KEY = 'emart_welcome_seen_v1';

  // ---------- helpers ----------
  function $(sel) { return document.querySelector(sel); }

  function isVisible(el) {
    if (!el) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function isSignedIn() {
    // The "Sign In" button is hidden once a user is logged in.
    var btn = $('#auth-open-btn');
    return !!btn && !isVisible(btn);
  }

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // ---------- steps ----------
  // target: CSS selector to spotlight (optional). If missing/hidden the
  // step is shown as a centered card instead.
  // only: 'guest' | 'member' limits a step to signed-out / signed-in users.
  var STEPS = [
    {
      icon: '👋',
      title: 'Welcome to Mayorcity E-Mart!',
      body: '<p>Your trusted <b>campus marketplace</b> — buy, sell and recover lost items safely with fellow students.</p>' +
            '<p>Take a quick <b>1-minute tour</b> to see how everything works.</p>',
      primary: 'Start the tour'
    },
    {
      icon: '🔍',
      title: 'Find what you need',
      target: '#searchBar',
      body: '<p>Search by item name, description, tags or seller. Use the <b>categories</b>, <b>price range</b> and <b>sort</b> options to narrow things down.</p>'
    },
    {
      icon: '🛍️',
      title: 'How to buy',
      target: '#featured-listings',
      body: '<ol class="wt-list">' +
            '<li><b>Tap any item</b> to see its photos, price and seller.</li>' +
            '<li>Tap <b>“Chat on WhatsApp”</b> to message the seller directly.</li>' +
            '<li>Agree on price and meet in a <b>safe, public campus spot</b>.</li>' +
            '<li><b>Inspect the item</b> before you pay.</li>' +
            '<li>See something suspicious? Tap <b>“⚑ Report this listing”</b>.</li>' +
            '</ol>'
    },
    {
      icon: '📝',
      title: 'Create your account',
      target: '#auth-open-btn',
      only: 'guest',
      body: '<p>Tap <b>Sign In</b>, then choose <b>Create Account</b> to join.</p>'
    },
    {
      icon: '🪪',
      title: 'How to sign up',
      only: 'guest',
      body: '<ol class="wt-list">' +
            '<li>Tap <b>Sign In → Create Account</b>.</li>' +
            '<li>Fill in your <b>name, email, password and phone number</b>.</li>' +
            '<li>Add your <b>matric number, department and level</b>.</li>' +
            '<li><b>Upload a photo of your student ID</b>.</li>' +
            '<li>Tap <b>Create Account</b>.</li>' +
            '</ol>' +
            '<p class="wt-note">✅ Our team reviews your ID. Once you’re <b>verified</b> you can post items.</p>'
    },
    {
      icon: '📦',
      title: 'How to sell',
      target: '#hero-post-btn',
      body: '<ol class="wt-list">' +
            '<li>Make sure your account is <b>verified</b>.</li>' +
            '<li>Tap <b>“Post a New Item”</b> and fill in the details with clear photos.</li>' +
            '<li>Pay the small <b>₦200 listing fee</b> securely with Flutterwave (bank transfer or card).</li>' +
            '<li>Your item goes live and buyers message you on WhatsApp.</li>' +
            '</ol>' +
            '<p class="wt-note">💡 Looking for something specific? Post a <b>Wanted request</b> — it’s free.</p>'
    },
    {
      icon: '🔎',
      title: 'Lost & Found',
      target: '#nav-lf-btn',
      body: '<p>Lost something on campus — or found something that isn’t yours? Tap <b>Lost &amp; Found</b> to report it so it can get back to its owner.</p>'
    },
    {
      icon: '✨',
      title: 'Handy extras',
      body: '<ul class="wt-list wt-bullets">' +
            '<li>🌙 <b>Dark mode</b> — the moon button at the top.</li>' +
            '<li>🔔 <b>Notifications</b> — updates about your listings (after you sign in).</li>' +
            '<li>📊 <b>My Dashboard</b> — manage your listings.</li>' +
            '<li>📲 <b>Install the app</b> — add E-Mart to your phone’s home screen.</li>' +
            '<li>💬 <b>AI Assistant</b> — the button at the bottom right answers your questions.</li>' +
            '</ul>'
    },
    {
      icon: '🎉',
      title: 'You’re all set!',
      body: '<p>Start exploring the marketplace. You can reopen this guide any time with the <b>❓ Guide</b> button at the bottom left.</p>',
      primary: 'Start exploring',
      finalGuestCta: true
    }
  ];

  // ---------- styles ----------
  var css = '' +
    '.wt-layer{position:fixed;inset:0;z-index:3000;}' +
    '.wt-dim{position:fixed;inset:0;background:rgba(15,23,42,.72);backdrop-filter:blur(2px);animation:wtFade .25s ease;}' +
    '.wt-spot{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(15,23,42,.72),0 0 0 3px #38bdf8,0 0 22px 6px rgba(56,189,248,.55);pointer-events:none;transition:all .3s ease;z-index:3001;}' +
    '.wt-card{position:fixed;z-index:3002;width:min(400px,calc(100vw - 28px));max-height:calc(100vh - 28px);overflow:auto;background:#fff;color:#0f172a;border-radius:18px;padding:22px 22px 18px;box-shadow:0 25px 60px rgba(2,6,23,.45);animation:wtPop .3s ease;font-family:inherit;}' +
    '.wt-card.wt-center{left:50%;top:50%;transform:translate(-50%,-50%);}' +
    '.wt-icon{width:54px;height:54px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:28px;background:linear-gradient(135deg,#dbeafe,#e0f2fe);margin-bottom:10px;}' +
    '.wt-title{margin:0 0 8px;font-size:20px;line-height:1.25;color:#0f172a;}' +
    '.wt-body{font-size:14.5px;line-height:1.55;color:#334155;}' +
    '.wt-body p{margin:0 0 10px;}' +
    '.wt-list{margin:0 0 10px;padding-left:20px;}' +
    '.wt-list li{margin-bottom:6px;}' +
    '.wt-bullets{list-style:none;padding-left:0;}' +
    '.wt-note{background:#f0f9ff;border-left:4px solid #38bdf8;padding:9px 11px;border-radius:8px;font-size:13.5px;}' +
    '.wt-dots{display:flex;gap:6px;justify-content:center;margin:14px 0 12px;}' +
    '.wt-dot{width:8px;height:8px;border-radius:50%;background:#cbd5e1;transition:all .25s;}' +
    '.wt-dot.on{background:#2563eb;width:22px;border-radius:6px;}' +
    '.wt-actions{display:flex;align-items:center;gap:10px;justify-content:space-between;}' +
    '.wt-btn{border:none;cursor:pointer;font-size:14px;font-weight:700;border-radius:10px;padding:10px 16px;font-family:inherit;}' +
    '.wt-btn-primary{background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;}' +
    '.wt-btn-primary:hover{filter:brightness(1.08);}' +
    '.wt-btn-ghost{background:transparent;color:#64748b;font-weight:600;padding:10px 8px;}' +
    '.wt-btn-ghost:hover{color:#0f172a;}' +
    '.wt-btn-back{background:#f1f5f9;color:#334155;}' +
    '.wt-right{display:flex;gap:8px;}' +
    '.wt-cta{display:block;width:100%;margin-top:10px;background:#16a34a;color:#fff;}' +
    '.wt-help-btn{position:fixed;left:16px;bottom:18px;z-index:997;border:none;cursor:pointer;background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;font-weight:700;font-size:14px;padding:11px 16px;border-radius:999px;box-shadow:0 8px 22px rgba(37,99,235,.4);font-family:inherit;}' +
    '.wt-help-btn:hover{transform:translateY(-2px);}' +
    '@keyframes wtFade{from{opacity:0}to{opacity:1}}' +
    '@keyframes wtPop{from{opacity:0;margin-top:12px}to{opacity:1;margin-top:0}}' +
    '[data-theme="dark"] .wt-card{background:#1e293b;color:#f1f5f9;}' +
    '[data-theme="dark"] .wt-title{color:#f1f5f9;}' +
    '[data-theme="dark"] .wt-body{color:#cbd5e1;}' +
    '[data-theme="dark"] .wt-icon{background:linear-gradient(135deg,#1e3a8a,#312e81);}' +
    '[data-theme="dark"] .wt-note{background:#0f2a43;}' +
    '[data-theme="dark"] .wt-dot{background:#475569;}' +
    '[data-theme="dark"] .wt-dot.on{background:#38bdf8;}' +
    '[data-theme="dark"] .wt-btn-back{background:#334155;color:#e2e8f0;}' +
    '@media (prefers-reduced-motion:reduce){.wt-card,.wt-dim{animation:none}.wt-spot{transition:none}}' +
    '.wt-head{display:block;}' +
    '.wt-card.wt-center{width:min(420px,calc(100vw - 24px));max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);}' +
    '.wt-card.wt-sheet{left:0;right:0;top:auto;bottom:0;width:100%;transform:none;border-radius:20px 20px 0 0;max-height:70vh;max-height:70dvh;padding:14px 18px calc(14px + env(safe-area-inset-bottom,0px));animation:wtSlide .28s ease;-webkit-overflow-scrolling:touch;}' +
    '.wt-sheet .wt-head{display:flex;align-items:center;gap:12px;margin-bottom:8px;}' +
    '.wt-sheet .wt-icon{width:42px;height:42px;font-size:22px;margin:0;border-radius:12px;flex:none;}' +
    '.wt-sheet .wt-title{margin:0;font-size:18px;}' +
    '.wt-sheet .wt-body{font-size:14px;line-height:1.5;}' +
    '.wt-sheet .wt-dots{margin:10px 0;}' +
    '.wt-sheet .wt-btn{min-height:44px;}' +
    '.wt-btn{min-height:40px;}' +
    '@keyframes wtSlide{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}' +
    '@media (max-width:600px){.wt-help-btn{padding:10px 14px;font-size:13px;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:12px}.wt-card{padding:18px 16px 14px}.wt-title{font-size:18px}.wt-body{font-size:14px}}' +
    '@media (max-width:360px){.wt-btn{padding:10px 12px;font-size:13px}.wt-sheet .wt-body{font-size:13.5px}}' +
    '@media (min-width:900px){.wt-card{width:min(440px,calc(100vw - 28px))}}';

  function injectStyles() {
    if ($('#wt-styles')) return;
    var s = document.createElement('style');
    s.id = 'wt-styles';
    s.textContent = css;
    document.head.appendChild(s);
  }

  // ---------- tour engine ----------
  var layer, dim, spot, card, steps, idx, active = false, onReposition, onRotate, onTouch;

  function buildSteps() {
    var member = isSignedIn();
    return STEPS.filter(function (s) {
      if (s.only === 'guest' && member) return false;
      if (s.only === 'member' && !member) return false;
      return true;
    });
  }

  function start() {
    if (active) return;
    injectStyles();
    steps = buildSteps();
    idx = 0;
    active = true;

    layer = document.createElement('div');
    layer.className = 'wt-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', 'Welcome guide');

    dim = document.createElement('div');
    dim.className = 'wt-dim';
    spot = document.createElement('div');
    spot.className = 'wt-spot';
    spot.style.display = 'none';
    card = document.createElement('div');
    card.className = 'wt-card wt-center';

    layer.appendChild(dim);
    layer.appendChild(spot);
    layer.appendChild(card);
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';

    // Resize (e.g. phone URL bar showing/hiding) only re-positions; a rotation re-centres the target.
    onReposition = function () { place(false); };
    onRotate = function () { setTimeout(function () { place(true); }, 250); };
    window.addEventListener('resize', onReposition);
    window.addEventListener('orientationchange', onRotate);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onReposition);
    // Stop the page behind from scrolling on touch devices (iOS ignores overflow:hidden).
    onTouch = function (e) { if (card && !card.contains(e.target)) e.preventDefault(); };
    layer.addEventListener('touchmove', onTouch, { passive: false });
    document.addEventListener('keydown', onKey);

    render();
  }

  function finish() {
    if (!active) return;
    active = false;
    safeSet(SEEN_KEY, '1');
    window.removeEventListener('resize', onReposition);
    window.removeEventListener('orientationchange', onRotate);
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', onReposition);
    document.removeEventListener('keydown', onKey);
    document.body.style.overflow = '';
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = dim = spot = card = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function onKey(e) {
    if (!active) return;
    if (e.key === 'Escape') finish();
    else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
    else if (e.key === 'ArrowLeft') back();
  }

  function next() {
    if (idx >= steps.length - 1) { finish(); return; }
    idx++; render();
  }
  function back() {
    if (idx > 0) { idx--; render(); }
  }

  function render() {
    var step = steps[idx];
    var last = idx === steps.length - 1;
    var first = idx === 0;

    var dots = '';
    for (var i = 0; i < steps.length; i++) {
      dots += '<span class="wt-dot' + (i === idx ? ' on' : '') + '"></span>';
    }

    var primaryLabel = step.primary || (last ? 'Done' : 'Next');
    var html =
      '<div class="wt-head"><div class="wt-icon" aria-hidden="true">' + step.icon + '</div>' +
      '<h3 class="wt-title">' + step.title + '</h3></div>' +
      '<div class="wt-body">' + step.body + '</div>';

    if (step.finalGuestCta && !isSignedIn()) {
      html += '<button type="button" class="wt-btn wt-cta" data-wt="signup">Create my account</button>';
    }

    html +=
      '<div class="wt-dots">' + dots + '</div>' +
      '<div class="wt-actions">' +
        (last ? '<span></span>' : '<button type="button" class="wt-btn wt-btn-ghost" data-wt="skip">Skip tour</button>') +
        '<div class="wt-right">' +
          (first ? '' : '<button type="button" class="wt-btn wt-btn-back" data-wt="back">Back</button>') +
          '<button type="button" class="wt-btn wt-btn-primary" data-wt="next">' + primaryLabel + '</button>' +
        '</div>' +
      '</div>';

    card.innerHTML = html;

    card.querySelector('[data-wt="next"]').addEventListener('click', next);
    var skip = card.querySelector('[data-wt="skip"]');
    if (skip) skip.addEventListener('click', finish);
    var bk = card.querySelector('[data-wt="back"]');
    if (bk) bk.addEventListener('click', back);
    var su = card.querySelector('[data-wt="signup"]');
    if (su) su.addEventListener('click', function () {
      finish();
      var b = $('#auth-open-btn');
      if (b) b.click();
    });

    place(true);
    var primary = card.querySelector('[data-wt="next"]');
    if (primary) primary.focus({ preventScroll: true });
  }

  function isSheet() {
    return window.innerWidth <= 600 || window.innerHeight <= 480;
  }

  function jump(dy) {
    if (!dy) return;
    try { window.scrollBy({ top: dy, left: 0, behavior: 'instant' }); }
    catch (e) { window.scrollBy(0, dy); }
  }

  // Positions the spotlight + card for the current step.
  // doScroll: bring the target into the clear area (only on step change).
  function place(doScroll) {
    if (!active || !card) return;
    var step = steps[idx];
    var target = step.target ? $(step.target) : null;
    var vw = window.innerWidth, vh = window.innerHeight, pad = 8;

    // No target (or hidden): a centered card over a dimmed page.
    if (!target || !isVisible(target)) {
      spot.style.display = 'none';
      dim.style.display = '';
      card.className = 'wt-card wt-center';
      card.style.left = card.style.top = card.style.transform = '';
      return;
    }

    var sheet = isSheet();
    card.className = 'wt-card' + (sheet ? ' wt-sheet' : '');
    card.style.left = card.style.top = card.style.transform = '';
    var ch = card.offsetHeight, cw = card.offsetWidth;

    // The clear area is where the target may sit without being covered.
    var clearTop = 12;
    var clearBottom = sheet ? vh - ch - 12 : vh - 12;
    if (sheet && clearBottom < 120) clearBottom = Math.max(120, vh * 0.35);
    var clearH = clearBottom - clearTop;

    var r = target.getBoundingClientRect();
    if (doScroll) {
      if (r.height > clearH * 0.8) {
        jump(r.top - clearTop - pad);                       // tall target: align its top
      } else if (sheet) {
        if (r.top < clearTop || r.bottom > clearBottom) {   // phone: centre it above the sheet
          jump(r.top - (clearTop + (clearH - r.height) / 2));
        }
      } else if (r.top < 70 || r.bottom > vh - 70) {        // laptop: centre vertically
        jump(r.top - Math.max(90, (vh - r.height) / 2));
      }
      r = target.getBoundingClientRect();
    }

    // Spotlight (clipped to the clear area so it never runs under the sheet).
    var top = Math.max(r.top, 6);
    var bottom = Math.min(r.bottom, sheet ? clearBottom : vh - 6);
    var h = Math.max(bottom - top, 36);
    var left = Math.max(r.left, 6);
    var right = Math.min(r.right, vw - 6);

    dim.style.display = 'none';          // the spotlight's shadow does the dimming
    spot.style.display = 'block';
    spot.style.left = (left - pad) + 'px';
    spot.style.top = (top - pad) + 'px';
    spot.style.width = (right - left + pad * 2) + 'px';
    spot.style.height = (h + pad * 2) + 'px';

    if (sheet) return;                   // bottom sheet is positioned by CSS

    // Laptop/tablet: float the card beside the target.
    var spaceBelow = vh - (top + h + pad);
    var spaceAbove = top - pad;
    var cTop;
    if (spaceBelow >= ch + 16) cTop = top + h + pad + 14;
    else if (spaceAbove >= ch + 16) cTop = top - pad - ch - 14;
    else cTop = Math.max(14, vh - ch - 14);   // no room: dock at the bottom

    var cLeft = (left + right) / 2 - cw / 2;
    cLeft = Math.max(14, Math.min(cLeft, vw - cw - 14));
    card.style.transform = 'none';
    card.style.left = cLeft + 'px';
    card.style.top = cTop + 'px';
  }

  // ---------- floating help button ----------
  function addHelpButton() {
    if ($('#wt-help-btn')) return;
    injectStyles();
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'wt-help-btn';
    b.className = 'wt-help-btn';
    b.setAttribute('aria-label', 'Open the welcome guide');
    b.textContent = '❓ Guide';
    b.addEventListener('click', start);
    document.body.appendChild(b);
  }

  // ---------- auto-start for first-time visitors ----------
  function shouldAutoStart() {
    if (safeGet(SEEN_KEY)) return false;
    // Don't interrupt someone returning from a Flutterwave payment.
    var p = new URLSearchParams(window.location.search);
    if (p.get('status') || p.get('transaction_id') || p.get('tx_ref')) return false;
    try { if (sessionStorage.getItem('emart_pending_payment')) return false; } catch (e) {}
    return true;
  }

  function init() {
    addHelpButton();
    window.startWelcomeTour = start;
    if (shouldAutoStart()) {
      // Small delay so the page (and sign-in state) has finished rendering.
      setTimeout(function () { if (shouldAutoStart()) start(); }, 1500);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
