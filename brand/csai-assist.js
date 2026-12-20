/*!
 * CloudSchool assistant: one AI search and support agent for every CloudSchool site.
 * Answers come only from CloudSchool content (assist.cloudschool.ai), with links to the pages used.
 * "Talk to a person" sends the question to the CloudSchool team.
 * Click-to-mail: <a href="https://cloudschool.ai/#contact" data-csai-mail="help">help [at] cloudschool [dot] ai</a>
 *   opens mailto: only on click, so no address sits in the page for spam harvesters (optional data-csai-domain).
 *
 * Added to every site by github.com/cloudschoolai/sitemap network/build.py (CSAI-BRAND head block):
 *   <script src="/brand/csai-assist.js" defer></script>
 * Optional: data-api="https://assist.cloudschool.ai" on the tag, or window.CsaiAssistConfig = { api }.
 * Open it from anywhere with Ctrl/Cmd+K (search) or any element with [data-csai-assist="ask|search"].
 * CSP: script-src 'self'; style-src 'self'; connect-src https://assist.cloudschool.ai. No inline code.
 */
(function () {
  'use strict';
  if (window.CsaiAssist) return;

  // Click-to-mail: links carry data-csai-mail="help" (+ optional data-csai-domain) and a readable
  // "help [at] cloudschool [dot] ai" text; the real address only exists for the moment of the click.
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('[data-csai-mail]') : null;
    if (!a || ev.button > 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    var d = a.getAttribute('data-csai-domain') || ['cloudschool', 'ai'].join('.');
    window.location.href = 'mail' + 'to:' + a.getAttribute('data-csai-mail') + String.fromCharCode(64) + d;
  });
  var script = document.currentScript;
  var cfg = window.CsaiAssistConfig || {};
  var API = ((script && script.getAttribute('data-api')) || cfg.api || 'https://assist.cloudschool.ai').replace(/\/$/, '');
  var base = script && script.src ? script.src.replace(/[^/]*$/, '') : '/brand/';
  var LANG = /^el/i.test(document.documentElement.lang || '') ? 'el' : 'en';

  var T = {
    en: {
      open: 'Ask CloudSchool', title: 'CloudSchool assistant', close: 'Close', ask: 'Ask', search: 'Search',
      intro: 'Ask anything about CloudSchool courses, academies and free content. Answers come only from CloudSchool sites, with links to the pages used.',
      sintro: 'Search every CloudSchool site at once.',
      placeholder: 'Type your question', splaceholder: 'Search all CloudSchool sites', send: 'Send', go: 'Search',
      thinking: 'Looking through CloudSchool content…', searching: 'Searching…', sources: 'Sources',
      none: 'No matching pages yet. Try other words, or talk to a person.',
      nogrounding: "I couldn't find this on CloudSchool sites, so I won't guess. A person can help.",
      error: "Sorry, the assistant isn't available right now. Please try again, or talk to a person.",
      limited: 'Too many questions in a minute. Please wait a moment.',
      human: 'Talk to a person', humanIntro: 'Send your question to the CloudSchool team. Add your e-mail so we can reply.',
      name: 'Name (optional)', email: 'E-mail (to get a reply)', message: 'Your question', submit: 'Send to the team', back: 'Back to chat',
      sent: 'Thanks, your question is with the CloudSchool team. We reply by e-mail.',
      sentNoMail: 'Thanks, your question is saved for the CloudSchool team. For a faster reply, e-mail help [at] cloudschool [dot] ai.',
      badEmail: 'Please check the e-mail address.', privacy: 'AI answers can be wrong. Check the linked pages.',
      examples: ['What free courses does CloudSchool offer?', 'Where do I start with RAG?', 'How do I contact CloudSchool?']
    },
    el: {
      open: 'Ρώτα το CloudSchool', title: 'Βοηθός CloudSchool', close: 'Κλείσιμο', ask: 'Ερώτηση', search: 'Αναζήτηση',
      intro: 'Ρώτησε ό,τι θέλεις για τα μαθήματα, τις ακαδημίες και το δωρεάν περιεχόμενο του CloudSchool. Οι απαντήσεις βασίζονται μόνο στους ιστότοπους του CloudSchool, με συνδέσμους στις σελίδες.',
      sintro: 'Αναζήτηση σε όλους τους ιστότοπους του CloudSchool.',
      placeholder: 'Γράψε την ερώτησή σου', splaceholder: 'Αναζήτηση σε όλο το CloudSchool', send: 'Αποστολή', go: 'Αναζήτηση',
      thinking: 'Ψάχνω στο περιεχόμενο του CloudSchool…', searching: 'Αναζήτηση…', sources: 'Πηγές',
      none: 'Δεν βρέθηκαν σελίδες. Δοκίμασε άλλες λέξεις ή μίλησε με άνθρωπο.',
      nogrounding: 'Δεν το βρήκα στους ιστότοπους του CloudSchool, οπότε δεν θα μαντέψω. Ένας άνθρωπος μπορεί να βοηθήσει.',
      error: 'Ο βοηθός δεν είναι διαθέσιμος αυτή τη στιγμή. Δοκίμασε ξανά ή μίλησε με άνθρωπο.',
      limited: 'Πολλές ερωτήσεις μέσα σε ένα λεπτό. Περίμενε λίγο.',
      human: 'Μίλησε με άνθρωπο', humanIntro: 'Στείλε την ερώτησή σου στην ομάδα του CloudSchool. Πρόσθεσε το e-mail σου για να σου απαντήσουμε.',
      name: 'Όνομα (προαιρετικό)', email: 'E-mail (για απάντηση)', message: 'Η ερώτησή σου', submit: 'Αποστολή στην ομάδα', back: 'Πίσω στη συζήτηση',
      sent: 'Ευχαριστούμε, η ερώτησή σου στάλθηκε στην ομάδα του CloudSchool. Θα σου απαντήσουμε με e-mail.',
      sentNoMail: 'Ευχαριστούμε, η ερώτησή σου καταχωρήθηκε για την ομάδα του CloudSchool. Για πιο γρήγορη απάντηση γράψε στο help [at] cloudschool [dot] ai.',
      badEmail: 'Έλεγξε τη διεύθυνση e-mail.', privacy: 'Οι απαντήσεις AI μπορεί να έχουν λάθη. Έλεγξε τις σελίδες-πηγές.',
      examples: ['Τι δωρεάν μαθήματα προσφέρει το CloudSchool;', 'Από πού να ξεκινήσω με το RAG;', 'Πώς επικοινωνώ με το CloudSchool;']
    }
  }[LANG];

  // ---------- tiny DOM helpers (textContent only, never innerHTML with data) ----------
  function el(tag, cls, text, attrs) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (attrs) for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    return n;
  }
  function svg(path) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    var p = document.createElementNS(ns, 'path'); p.setAttribute('d', path); s.appendChild(p);
    return s;
  }
  function safeUrl(u) {
    return /^https:\/\/([a-z0-9-]+\.)*cloudschool\.(ai|gr)(\/|$)/i.test(u || '') ? u : null;
  }

  // Inline formatting: **bold**, `code`; everything else stays plain text.
  function inline(parent, text) {
    var re = /(\*\*[^*]+\*\*|`[^`]+`)/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var t = m[0];
      parent.appendChild(t[0] === '*' ? el('strong', null, t.slice(2, -2)) : el('code', null, t.slice(1, -1)));
      last = m.index + t.length;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }
  function renderAnswer(box, text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), ul = null, para = [];
    function flush() { if (para.length) { var p = el('p'); inline(p, para.join(' ').replace(/^#+\s*/, '')); box.appendChild(p); para = []; } }
    lines.forEach(function (line) {
      var li = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (li) { flush(); if (!ul) { ul = el('ul'); box.appendChild(ul); } var item = el('li'); inline(item, li[1]); ul.appendChild(item); return; }
      if (!line.trim()) { flush(); ul = null; return; }
      ul = null; para.push(line.trim());
    });
    flush();
  }

  function post(path, body) {
    body.lang = LANG; body.page = location.href;
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit' })
      .then(function (r) {
        if (r.status === 429) throw new Error('limited');
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      });
  }

  // ---------- theme: follow the site (data-theme / .dark) or the OS ----------
  function isDark() {
    var h = document.documentElement, b = document.body;
    var dt = h.getAttribute('data-theme') || (b && b.getAttribute('data-theme')) || h.getAttribute('data-md-color-scheme');
    if (dt) return /dark|slate/i.test(dt);
    if (h.classList.contains('dark') || (b && b.classList.contains('dark'))) return true;
    if (h.classList.contains('light')) return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  var root, launch, panel, body, form, input, sendBtn, tabs = {}, mode = 'ask', history = [], busy = false, lastFocus = null;
  var views = {};

  function applyTheme() { if (root) root.classList.toggle('csai-a--dark', !!isDark()); }

  function build() {
    if (!document.querySelector('link[data-csai-assist]')) {
      var css = el('link', null, null, { rel: 'stylesheet', href: base + 'csai-assist.css', 'data-csai-assist': '' });
      document.head.appendChild(css);
    }
    root = el('div', 'csai-a', null, { 'data-llm-ignore': '', 'data-nosnippet': '' });
    launch = el('button', 'csai-a__launch', null, { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' });
    launch.appendChild(svg('M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'));
    launch.appendChild(el('span', null, T.open));
    launch.addEventListener('click', function () { open('ask'); });

    panel = el('div', 'csai-a__panel', null, { role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'csai-a-title', hidden: '' });
    var head = el('div', 'csai-a__head');
    head.appendChild(el('img', null, null, { src: base + 'csai-logo-reversed.svg', alt: 'CloudSchool.ai', width: '110', height: '22' }));
    head.appendChild(el('h2', 'csai-a__title', T.title, { id: 'csai-a-title' }));
    var close = el('button', 'csai-a__close', '×', { type: 'button', 'aria-label': T.close });
    close.addEventListener('click', hide);
    head.appendChild(close);
    panel.appendChild(head);

    var tl = el('div', 'csai-a__tabs', null, { role: 'tablist' });
    ['ask', 'search'].forEach(function (k) {
      var b = el('button', 'csai-a__tab', T[k], { type: 'button', role: 'tab', id: 'csai-a-tab-' + k, 'aria-controls': 'csai-a-body' });
      b.addEventListener('click', function () { setMode(k); });
      tabs[k] = b; tl.appendChild(b);
    });
    panel.appendChild(tl);

    body = el('div', 'csai-a__body', null, { id: 'csai-a-body', role: 'tabpanel', 'aria-live': 'polite' });
    views.ask = el('div'); views.search = el('div'); views.human = el('div', null, null, { hidden: '' });
    views.ask.appendChild(el('p', 'csai-a__intro', T.intro));
    var chips = el('ul', 'csai-a__chips');
    T.examples.forEach(function (q) {
      var li = el('li'), b = el('button', 'csai-a__chip', q, { type: 'button' });
      b.addEventListener('click', function () { input.value = q; submit(); });
      li.appendChild(b); chips.appendChild(li);
    });
    views.ask.appendChild(chips);
    views.search.appendChild(el('p', 'csai-a__intro', T.sintro));
    views.results = el('ul', 'csai-a__results');
    views.search.appendChild(views.results);
    buildHuman();
    body.appendChild(views.ask); body.appendChild(views.search); body.appendChild(views.human);
    panel.appendChild(body);

    form = el('form', 'csai-a__form', null, { novalidate: '' });
    input = el('input', 'csai-a__input', null, { type: 'text', maxlength: '600', autocomplete: 'off', 'aria-label': T.placeholder });
    sendBtn = el('button', 'csai-a__btn', T.send, { type: 'submit' });
    form.appendChild(input); form.appendChild(sendBtn);
    form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    panel.appendChild(form);

    var foot = el('div', 'csai-a__foot');
    foot.appendChild(el('span', null, T.privacy));
    var hb = el('button', 'csai-a__btn csai-a__btn--ghost', T.human, { type: 'button' });
    hb.addEventListener('click', showHuman);
    foot.appendChild(hb);
    panel.appendChild(foot);

    root.appendChild(launch); root.appendChild(panel);
    document.body.appendChild(root);
    applyTheme();
    new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-md-color-scheme'] });
    if (window.matchMedia) { var mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', applyTheme); }
    setMode('ask');
  }

  function buildHuman() {
    var v = views.human;
    v.appendChild(el('p', 'csai-a__intro', T.humanIntro));
    var f = el('form', null, null, { novalidate: '' });
    function field(label, node) { var l = el('label', 'csai-a__field', label); l.appendChild(node); f.appendChild(l); return node; }
    var name = field(T.name, el('input', null, null, { type: 'text', maxlength: '120', autocomplete: 'name' }));
    var email = field(T.email, el('input', null, null, { type: 'email', maxlength: '200', autocomplete: 'email' }));
    var msg = field(T.message, el('textarea', null, null, { maxlength: '4000', required: '' }));
    var status = el('p', 'csai-a__status', null, { role: 'status' });
    var btn = el('button', 'csai-a__btn', T.submit, { type: 'submit' });
    var back = el('button', 'csai-a__btn csai-a__btn--ghost', T.back, { type: 'button' });
    back.addEventListener('click', function () { setMode('ask'); });
    f.appendChild(status); f.appendChild(btn); f.appendChild(el('span', null, ' ')); f.appendChild(back);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (msg.value.trim().length < 3) { msg.focus(); return; }
      if (email.value && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.value)) { status.textContent = T.badEmail; email.focus(); return; }
      btn.disabled = true;
      var transcript = history.map(function (m) { return (m.role === 'user' ? 'Visitor: ' : 'Assistant: ') + m.content; }).join('\n\n');
      post('/v1/handoff', { name: name.value, email: email.value, message: msg.value, transcript: transcript })
        .then(function (r) {
          if (!r.ok) throw new Error(r.error || 'failed');
          status.textContent = r.mailed ? T.sent : T.sentNoMail;
          msg.value = '';
        })
        .catch(function (err) { status.textContent = /email/.test(String(err)) ? T.badEmail : T.error; })
        .then(function () { btn.disabled = false; });
    });
    v.appendChild(f);
    views.humanMsg = msg;
  }

  function setMode(k) {
    mode = k;
    views.ask.hidden = k !== 'ask'; views.search.hidden = k !== 'search'; views.human.hidden = k !== 'human';
    form.hidden = k === 'human';
    ['ask', 'search'].forEach(function (t) { tabs[t].setAttribute('aria-selected', t === k ? 'true' : 'false'); tabs[t].tabIndex = t === k ? 0 : -1; });
    input.placeholder = k === 'search' ? T.splaceholder : T.placeholder;
    input.setAttribute('aria-label', input.placeholder);
    sendBtn.textContent = k === 'search' ? T.go : T.send;
    if (k !== 'human') setTimeout(function () { input.focus(); }, 0);
  }

  function showHuman() {
    setMode('human');
    var lastQ = history.filter(function (m) { return m.role === 'user'; }).pop();
    if (lastQ && !views.humanMsg.value) views.humanMsg.value = lastQ.content;
    setTimeout(function () { views.humanMsg.focus(); }, 0);
  }

  function sourcesList(box, sources) {
    if (!sources || !sources.length) return;
    box.appendChild(el('p', 'csai-a__srclabel', T.sources));
    var ul = el('ul', 'csai-a__src');
    sources.forEach(function (s) {
      var li = el('li'), url = safeUrl(s.url);
      if (url) li.appendChild(el('a', null, s.title || url, { href: url, target: '_top' }));
      else li.appendChild(el('span', null, s.title || s.source || ''));
      if (s.host) { li.appendChild(document.createTextNode(' ')); li.appendChild(el('span', 'csai-a__host', s.host)); }
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  function submit() {
    var q = input.value.trim();
    if (!q || busy) return;
    busy = true; sendBtn.disabled = true;
    if (mode === 'search') return doSearch(q);
    input.value = '';
    views.ask.appendChild(el('div', 'csai-a__msg csai-a__msg--user', q));
    history.push({ role: 'user', content: q });
    var wait = el('p', 'csai-a__status', T.thinking);
    views.ask.appendChild(wait); body.scrollTop = body.scrollHeight;
    post('/v1/ask', { messages: history.slice(-8) })
      .then(function (r) {
        var box = el('div', 'csai-a__msg csai-a__msg--bot');
        var text = r.answer || (r.sources && r.sources.length ? '' : T.nogrounding);
        if (text) renderAnswer(box, text);
        sourcesList(box, r.sources);
        if (!r.grounded) {
          var hb = el('button', 'csai-a__btn csai-a__btn--ghost', T.human, { type: 'button' });
          hb.addEventListener('click', showHuman); box.appendChild(hb);
        }
        views.ask.appendChild(box);
        history.push({ role: 'assistant', content: r.answer || '' });
      })
      .catch(function (err) { views.ask.appendChild(el('div', 'csai-a__msg csai-a__msg--bot', /limited/.test(String(err)) ? T.limited : T.error)); })
      .then(function () { wait.remove(); busy = false; sendBtn.disabled = false; body.scrollTop = body.scrollHeight; input.focus(); });
  }

  function doSearch(q) {
    var list = views.results;
    while (list.firstChild) list.removeChild(list.firstChild);
    list.appendChild(el('li', 'csai-a__status', T.searching));
    post('/v1/search', { q: q })
      .then(function (r) {
        while (list.firstChild) list.removeChild(list.firstChild);
        if (!r.results || !r.results.length) { list.appendChild(el('li', 'csai-a__status', T.none)); return; }
        r.results.forEach(function (s) {
          var li = el('li', 'csai-a__result'), url = safeUrl(s.url);
          li.appendChild(url ? el('a', null, s.title || url, { href: url, target: '_top' }) : el('strong', null, s.title || ''));
          if (s.host) { li.appendChild(document.createTextNode(' ')); li.appendChild(el('span', 'csai-a__host', s.host)); }
          if (s.snippet) li.appendChild(el('p', null, s.snippet));
          list.appendChild(li);
        });
      })
      .catch(function (err) {
        while (list.firstChild) list.removeChild(list.firstChild);
        list.appendChild(el('li', 'csai-a__status', /limited/.test(String(err)) ? T.limited : T.error));
      })
      .then(function () { busy = false; sendBtn.disabled = false; });
  }

  function open(k) {
    if (!root) build();
    lastFocus = document.activeElement;
    panel.hidden = false; launch.hidden = true; launch.setAttribute('aria-expanded', 'true');
    setMode(k || 'ask');
  }
  function hide() {
    panel.hidden = true; launch.hidden = false; launch.setAttribute('aria-expanded', 'false');
    (lastFocus && lastFocus.focus ? lastFocus : launch).focus();
  }

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open('search'); }
    else if (e.key === 'Escape' && panel && !panel.hidden) hide();
  });
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-csai-assist]');
    if (t) { e.preventDefault(); open(t.getAttribute('data-csai-assist') === 'search' ? 'search' : 'ask'); }
  });

  function init() { if (!root) build(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.CsaiAssist = { open: open, close: function () { if (panel) hide(); } };
})();
