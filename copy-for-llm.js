/*!
 * Copy for LLM — drop-in widget for CloudSchool.ai microsites
 * Converts the page's main content to clean Markdown and lets visitors:
 *   • Copy for LLM       → copies the Markdown to the clipboard
 *   • View as markdown   → opens a modal with the Markdown + "Copy markdown" / "Download .md"
 *   • Open in Claude / ChatGPT / Copilot / Gemini / Grok
 *                        → opens that assistant with the page pre-loaded as the prompt
 *                          (the Markdown is also copied, so it can be pasted if prefill fails)
 *   • Copy for Antigravity / IBM Bob
 *                        → desktop coding agents: copies a ready-to-paste prompt with the page
 *
 * Usage (put before </body>):
 *   <script src="/copy-for-llm.js" defer></script>
 *
 * Optional attributes on the <script> tag:
 *   data-content="main"            CSS selector for the content to convert (default: auto-detect)
 *   data-exclude=".promo, #cta"    extra selectors to leave out
 *   data-position="bottom-right"   floating position: bottom-right | bottom-left | top-right | top-left
 *   data-label="Copy for LLM"      button label
 *   data-providers="claude,chatgpt,copilot,gemini,grok,antigravity,bob"
 *                                  which assistants to list, in this order (default: all of them)
 *   data-antigravity-url="…{prompt}…"  optional deep-link template for Antigravity
 *   data-bob-url="…{prompt}…"          optional deep-link template for IBM Bob
 *                                  ({prompt} is replaced with the URL-encoded prompt; without a
 *                                  template these two copy the prompt for pasting)
 *   data-include-hidden="true"     also convert content hidden with display:none (tabs, accordions)
 *
 * Inline placement: put <div data-copy-for-llm></div> where you want the button
 * (e.g. under your <h1>). Without it, the button floats in a corner.
 *
 * Leave anything out of the copy by adding data-llm-ignore to it.
 * Point the converter at a specific region by adding data-llm-content to it.
 */
(function () {
  'use strict';
  if (window.CopyForLLM) return;

  var script = document.currentScript;
  // Settings come from data-* attributes on the <script> tag, or from a global object set
  // before the script loads (needed where you can't add attributes, e.g. MkDocs extra_javascript):
  //   window.CopyForLLMConfig = { providers: 'claude,chatgpt', position: 'bottom-left' };
  var globalCfg = window.CopyForLLMConfig || {};
  function attr(name) {
    var v = script ? script.getAttribute(name) : null;
    if (v != null) return v;
    var key = name.replace(/^data-/, '').replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); });
    v = globalCfg[key];
    return v == null ? null : (Array.isArray(v) ? v.join(',') : String(v));
  }

  var cfg = {
    content: attr('data-content'),
    exclude: attr('data-exclude'),
    position: attr('data-position') || 'bottom-right',
    label: attr('data-label') || 'Copy for LLM',
    providers: (attr('data-providers') || 'claude,chatgpt,copilot,gemini,grok,antigravity,bob')
      .split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean),
    antigravityUrl: attr('data-antigravity-url'),
    bobUrl: attr('data-bob-url'),
    includeHidden: attr('data-include-hidden') === 'true'
  };

  /* ------------------------------------------------------------------ */
  /* HTML → Markdown                                                     */
  /* ------------------------------------------------------------------ */

  var IND = '\u0001';             // indentation sentinel (survives whitespace cleanup)
  var PRE_RE = /^(\u0001*)\u0000PRE(\d+)\u0000$/gm;

  var BASE_IGNORE = [
    '[data-llm-ignore]', '.cfl-host', 'script', 'style', 'noscript', 'template',
    'svg', 'canvas', 'iframe', 'object', 'embed', 'video', 'audio', 'nav',
    'button', 'select', 'textarea', 'dialog', 'form', '[aria-hidden="true"]', '[hidden]',
    'input:not([type="checkbox"])',
    // Static-site generator chrome: permalink anchors, edit/view-source buttons, line numbers,
    // feedback widgets, prev/next links (MkDocs Material, Starlight/Astro, Docusaurus, VitePress)
    '.headerlink', '.md-content__button', '.md-source-file', '.md-feedback', '.linenos',
    '.linenodiv', '.lineno', '.sl-anchor-link', '.anchor-link', '.header-anchor', '.hash-link',
    '.pagination-links', '.pagination-nav', '[data-pagefind-ignore="all"]'
  ];

  var BLOCK = {
    address: 1, article: 1, aside: 1, div: 1, footer: 1, header: 1, main: 1,
    section: 1, center: 1, hgroup: 1, fieldset: 1, figure: 1, caption: 1, summary: 1
  };

  function clean(s) {
    return s.replace(/[ \t\r\f\v\u00a0]+/g, ' ')
            .replace(/ ?\n ?/g, '\n')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
  }

  function norm(s) { return (s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }

  function absUrl(u) {
    try { return new URL(u, document.baseURI).href; } catch (e) { return u; }
  }

  function wrap(inner, mark) {
    var m = inner.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return m[2] ? m[1] + mark + m[2] + mark + m[3] : inner;
  }

  function codeSpan(text) {
    text = text.replace(/\s+/g, ' ');
    var ticks = '`';
    while (text.indexOf(ticks) !== -1) ticks += '`';
    var pad = /^`|`$/.test(text) ? ' ' : '';
    return ticks + pad + text + pad + ticks;
  }

  function Converter(root, opts) {
    this.root = root;
    this.ignore = BASE_IGNORE.slice();
    if (opts.exclude) this.ignore.push(opts.exclude);
    if (root === document.body) this.ignore.push('body > footer', '[role="contentinfo"]');
    this.ignoreSel = this.ignore.join(',');
    this.includeHidden = opts.includeHidden;
    this.pres = [];
    this.title = opts.title;
    this.h1Skipped = false;
  }

  Converter.prototype.skip = function (el) {
    try { if (el.matches(this.ignoreSel)) return true; } catch (e) { /* bad custom selector */ }
    if (!this.includeHidden) {
      var cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return true;
    }
    return false;
  };

  Converter.prototype.kids = function (node) {
    var out = '';
    for (var c = node.firstChild; c; c = c.nextSibling) out += this.node(c);
    return out;
  };

  Converter.prototype.node = function (n) {
    if (n.nodeType === 3) return n.nodeValue.replace(/[\t\n\r ]+/g, ' ');
    if (n.nodeType !== 1 || this.skip(n)) return '';
    var tag = n.tagName.toLowerCase(), t;
    var cls = typeof n.className === 'string' ? ' ' + n.className + ' ' : '';

    // Code tables with line numbers (Pygments/MkDocs "highlighttable"): keep only the code
    if (tag === 'table' && n.querySelector('pre') &&
        (/ highlighttable /.test(cls) || n.querySelector('td.code, td.linenos'))) {
      return this.pre(n.querySelector('td.code pre') || n.querySelector('pre'));
    }
    // Tab sets: output every tab (label + content), including the ones not currently shown
    if (/ tabbed-set /.test(cls) || n.querySelector(':scope > [role="tablist"]')) {
      return this.tabs(n);
    }
    // Callouts / admonitions → blockquote with a bold title
    if (/ (admonition|starlight-aside|callout|admonition-[\w-]+) /.test(cls)) {
      return this.callout(n);
    }

    switch (tag) {
      case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6':
        t = clean(this.kids(n)).replace(/\n+/g, ' ');
        if (!t) return '';
        if (tag === 'h1' && !this.h1Skipped && norm(t) === norm(this.title)) {
          this.h1Skipped = true;            // already used as the document title
          return '';
        }
        return '\n\n' + new Array(+tag[1] + 1).join('#') + ' ' + t + '\n\n';

      case 'p':
        t = clean(this.kids(n));
        return t ? '\n\n' + t + '\n\n' : '';

      case 'br': return '\n';
      case 'hr': return '\n\n---\n\n';
      case 'strong': case 'b': return wrap(this.kids(n), '**');
      case 'em': case 'i': case 'cite': return wrap(this.kids(n), '*');
      case 's': case 'del': case 'strike': return wrap(this.kids(n), '~~');
      case 'mark': return wrap(this.kids(n), '==');
      case 'sub': return '<sub>' + this.kids(n) + '</sub>';
      case 'sup': return '<sup>' + this.kids(n) + '</sup>';
      case 'kbd': case 'samp': case 'var':
      case 'code': return codeSpan(n.textContent);

      case 'pre': return this.pre(n);

      case 'a': {
        var href = n.getAttribute('href');
        t = clean(this.kids(n)).replace(/\n+/g, ' ');
        if (!href || /^\s*javascript:/i.test(href)) return t;
        var url = absUrl(href);
        if (!t) {
          var img = n.querySelector('img[alt]');
          t = img ? img.getAttribute('alt') : url;
        }
        return '[' + t.replace(/([\[\]])/g, '\\$1') + '](' + url.replace(/ /g, '%20').replace(/\)/g, '%29') + ')';
      }

      case 'img': {
        var src = n.getAttribute('src') || n.getAttribute('data-src');
        if (!src || /^data:/i.test(src)) return n.getAttribute('alt') || '';
        return '![' + (n.getAttribute('alt') || '') + '](' + absUrl(src) + ')';
      }

      case 'input': // only checkboxes reach here
        return n.checked ? '[x] ' : '[ ] ';

      case 'ul': case 'ol': return '\n\n' + this.list(n) + '\n\n';

      case 'blockquote':
        t = clean(this.kids(n));
        return t ? '\n\n' + t.split('\n').map(function (l) { return l ? '> ' + l : '>'; }).join('\n') + '\n\n' : '';

      case 'table': return '\n\n' + this.table(n) + '\n\n';

      case 'dl': return '\n\n' + this.dl(n) + '\n\n';

      case 'details': {
        var sum = n.querySelector(':scope > summary');
        var head = sum ? clean(this.kids(sum)) : '';
        var body = '';
        for (var c = n.firstChild; c; c = c.nextSibling) if (c !== sum) body += this.node(c);
        return '\n\n' + (head ? '**' + head + '**\n\n' : '') + clean(body) + '\n\n';
      }

      case 'figcaption':
        t = clean(this.kids(n));
        return t ? '\n\n*' + t + '*\n\n' : '';

      default:
        if (BLOCK[tag]) {
          t = clean(this.kids(n));
          return t ? '\n\n' + t + '\n\n' : '';
        }
        return this.kids(n);
    }
  };

  Converter.prototype.withHidden = function (fn) {
    var prev = this.includeHidden;
    this.includeHidden = true;
    try { return fn.call(this); } finally { this.includeHidden = prev; }
  };

  Converter.prototype.tabs = function (n) {
    var labels, panels;
    if (/ tabbed-set /.test(' ' + n.className + ' ')) {          // MkDocs Material
      labels = n.querySelectorAll(':scope > .tabbed-labels > label, :scope > label');
      panels = n.querySelectorAll(':scope > .tabbed-content > .tabbed-block');
      if (!panels.length) panels = n.querySelectorAll(':scope > .tabbed-content');
    } else {                                                     // ARIA tabs (Starlight, etc.)
      labels = n.querySelectorAll('[role="tab"]');
      panels = n.querySelectorAll('[role="tabpanel"]');
    }
    var out = [];
    for (var i = 0; i < panels.length; i++) {
      var label = labels[i] ? clean(labels[i].textContent) : 'Tab ' + (i + 1);
      var panel = panels[i];
      var body = this.withHidden(function () { return clean(this.kids(panel)); });
      if (body) out.push('**' + label + '**\n\n' + body);
    }
    return out.length ? '\n\n' + out.join('\n\n') + '\n\n' : this.kids(n);
  };

  Converter.prototype.callout = function (n) {
    var titleEl = n.querySelector(':scope > .admonition-title, :scope > summary, :scope > p:first-child > .starlight-aside__title, :scope > .starlight-aside__title, :scope > [class*="title"]');
    var title = titleEl ? clean(titleEl.textContent) : '';
    var type = (n.className.match(/\b(note|tip|info|warning|danger|caution|important|success|question|example|quote|abstract|bug|failure)\b/) || [])[1];
    var self = this, body = '';
    for (var c = n.firstChild; c; c = c.nextSibling) {
      if (c === titleEl || (titleEl && c.nodeType === 1 && c.contains(titleEl) && clean(c.textContent) === title)) continue;
      body += self.node(c);
    }
    body = clean(body);
    var head = title || (type ? type.charAt(0).toUpperCase() + type.slice(1) : '');
    if (type && title && norm(title) !== type) head = type.charAt(0).toUpperCase() + type.slice(1) + ': ' + title;
    var text = (head ? '**' + head + '**' + (body ? '\n\n' : '') : '') + body;
    return text ? '\n\n' + text.split('\n').map(function (l) { return l ? '> ' + l : '>'; }).join('\n') + '\n\n' : '';
  };

  Converter.prototype.pre = function (n) {
    var code = n.querySelector('code') || n;
    var text = code.textContent.replace(/\n+$/, '');
    if (!text.trim()) return '';
    var cls = (code.className || '') + ' ' + (n.className || '');
    var wrap = n.parentElement && n.parentElement.closest('[class*="language-"]');
    if (wrap && this.root.contains(wrap)) cls += ' ' + wrap.className;
    var lang = (cls.match(/(?:lang|language)-([\w+#.-]+)/) || [])[1] || n.getAttribute('data-lang') || '';
    var fence = '```';
    while (text.indexOf(fence) !== -1) fence += '`';
    this.pres.push(fence + lang + '\n' + text + '\n' + fence);
    return '\n\n\u0000PRE' + (this.pres.length - 1) + '\u0000\n\n';
  };

  Converter.prototype.list = function (n) {
    var ordered = n.tagName === 'OL';
    var num = parseInt(n.getAttribute('start') || '1', 10);
    var out = [];
    for (var li = n.firstElementChild; li; li = li.nextElementSibling) {
      if (li.tagName !== 'LI' || this.skip(li)) continue;
      var marker = ordered ? (num++) + '. ' : '- ';
      var pad = new Array(marker.length + 1).join(IND);
      var body = clean(this.kids(li))
        // keep nested lists tight under their parent item
        .replace(/\n\n(?=\u0001*(?:- |\d+\. ))/g, '\n');
      var lines = body.split('\n');
      out.push(marker + lines[0] + (lines.length > 1
        ? '\n' + lines.slice(1).map(function (l) { return l ? pad + l : l; }).join('\n')
        : ''));
    }
    return out.join('\n');
  };

  Converter.prototype.table = function (n) {
    var self = this;
    var rows = Array.prototype.filter.call(n.rows, function (r) { return !self.skip(r); });
    if (!rows.length) return '';
    var data = rows.map(function (r) {
      return Array.prototype.map.call(r.cells, function (c) {
        return clean(self.kids(c)).replace(/\n+/g, ' ').replace(/\|/g, '\\|');
      });
    });
    var w = Math.max.apply(null, data.map(function (r) { return r.length; }));
    data.forEach(function (r) { while (r.length < w) r.push(''); });
    var out = ['| ' + data[0].join(' | ') + ' |', '|' + new Array(w + 1).join(' --- |')];
    data.slice(1).forEach(function (r) { out.push('| ' + r.join(' | ') + ' |'); });
    var cap = n.querySelector('caption');
    if (cap) out.unshift('*' + clean(this.kids(cap)) + '*\n');
    return out.join('\n');
  };

  Converter.prototype.dl = function (n) {
    var out = [];
    for (var c = n.firstElementChild; c; c = c.nextElementSibling) {
      if (this.skip(c)) continue;
      var t = clean(this.kids(c));
      if (!t) continue;
      if (c.tagName === 'DT') out.push((out.length ? '\n' : '') + '**' + t + '**');
      else if (c.tagName === 'DD') out.push(': ' + t.replace(/\n/g, '\n' + IND + IND));
      else out.push(t);
    }
    return out.join('\n');
  };

  Converter.prototype.run = function () {
    var self = this;
    var md = clean(this.kids(this.root));
    md = md.replace(PRE_RE, function (m, ind, i) {
      return self.pres[+i].split('\n').map(function (l) { return ind + l; }).join('\n');
    });
    return md.replace(/\u0001/g, ' ');
  };

  function findRoot() {
    var el = cfg.content && document.querySelector(cfg.content);
    return el ||
      document.querySelector('[data-llm-content]') ||
      document.querySelector('article.md-content__inner') ||   // MkDocs Material
      document.querySelector('.sl-markdown-content') ||        // Astro Starlight
      document.querySelector('[role="main"] .document') ||     // MkDocs default theme / RTD
      document.querySelector('main') ||
      document.querySelector('[role="main"]') ||
      document.querySelector('article') ||
      document.body;
  }

  function visibleText(el) {
    var c = el.cloneNode(true);
    var junk = c.querySelectorAll(BASE_IGNORE.join(','));
    for (var i = 0; i < junk.length; i++) junk[i].remove();
    return c.textContent.replace(/\s+/g, ' ').trim();
  }

  function pageInfo(root) {
    var h1 = root.querySelector('h1') || document.querySelector('h1');
    var meta = function (sel) { var m = document.querySelector(sel); return m ? (m.getAttribute('content') || '').trim() : ''; };
    var canon = document.querySelector('link[rel="canonical"]');
    return {
      title: (h1 && visibleText(h1)) || meta('meta[property="og:title"]') || document.title || location.hostname,
      description: meta('meta[name="description"]') || meta('meta[property="og:description"]'),
      url: canon ? absUrl(canon.getAttribute('href')) : location.href.split('#')[0]
    };
  }

  function toMarkdown() {
    var root = findRoot();
    var info = pageInfo(root);
    var body = new Converter(root, {
      exclude: cfg.exclude, includeHidden: cfg.includeHidden, title: info.title
    }).run();
    var head = '# ' + info.title + '\n\n';
    if (info.description) head += '> ' + info.description + '\n\n';
    head += 'Source: ' + info.url + '\n\n---\n\n';
    return { markdown: head + body + '\n', title: info.title, url: info.url };
  }

  /* ------------------------------------------------------------------ */
  /* Clipboard                                                           */
  /* ------------------------------------------------------------------ */

  function copyText(text) {
    function fallback() {
      return new Promise(function (resolve, reject) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy') ? resolve() : reject(new Error('Copy failed')); }
        catch (e) { reject(e); }
        finally { document.body.removeChild(ta); }
      });
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    return fallback();
  }

  /* ------------------------------------------------------------------ */
  /* "Open in …" links                                                   */
  /* ------------------------------------------------------------------ */

  /*
   * Each provider:
   *   url   – base URL; the prompt is appended URL-encoded. null = copy-only (desktop apps).
   *   max   – longest page (in characters) to put inside the link itself. Longer pages are
   *           sent as "read this URL" and the full Markdown goes to the clipboard instead.
   *   note  – message shown after clicking, telling the visitor what to do next.
   */
  var PROVIDERS = {
    claude:      { label: 'Claude',      url: 'https://claude.ai/new?q=',            max: 6000 },
    chatgpt:     { label: 'ChatGPT',     url: 'https://chatgpt.com/?q=',             max: 6000 },
    // Copilot currently shows ?q= text but may not put it in the chat box: clipboard is the backup.
    copilot:     { label: 'Copilot',     url: 'https://copilot.microsoft.com/?q=',   max: 1500,
                   note: 'Opening Copilot. The page is also on your clipboard: paste it if the chat box is empty.' },
    // Gemini has no official prefill parameter; ?q= works only with some browser extensions.
    gemini:      { label: 'Gemini',      url: 'https://gemini.google.com/app?q=',    max: 6000, alwaysCopy: true,
                   note: 'Opening Gemini. The page is on your clipboard: paste it into the chat box.' },
    grok:        { label: 'Grok',        url: 'https://grok.com/?q=',                max: 6000 },
    antigravity: { label: 'Antigravity', url: null, ide: true,
                   note: 'Copied. Paste it into a new Antigravity conversation.' },
    bob:         { label: 'IBM Bob',     url: null, ide: true,
                   note: 'Copied. Paste it into IBM Bob chat (or Bob Shell).' }
  };
  if (cfg.antigravityUrl) PROVIDERS.antigravity.template = cfg.antigravityUrl;
  if (cfg.bobUrl) PROVIDERS.bob.template = cfg.bobUrl;

  function chatPrompt(doc, p) {
    if (p.ide) {
      return 'Use the following page as reference context for this task: "' + doc.title +
        '" (' + doc.url + ').\n\n' + doc.markdown;
    }
    if (doc.markdown.length <= p.max) {
      return 'Here is the page "' + doc.title + '" (' + doc.url + ') as Markdown. ' +
        'Read it and be ready to answer questions about it.\n\n' + doc.markdown;
    }
    return 'Read this page and be ready to answer questions about it: ' + doc.url +
      '\n\n(The full Markdown is on my clipboard; I can paste it if you cannot open the link.)';
  }

  // Must run synchronously inside the click handler so pop-up blockers allow window.open.
  function openIn(key, notify) {
    var p = PROVIDERS[key];
    if (!p) return;
    var doc = toMarkdown();
    var prompt = chatPrompt(doc, p);

    if (p.ide) {
      copyText(prompt).then(function () { notify(p.note); },
        function () { notify('Could not copy. Use View as markdown instead.'); });
      if (p.template) window.location.href = p.template.replace('{prompt}', encodeURIComponent(prompt));
      return;
    }

    var tooLong = doc.markdown.length > p.max;
    if (tooLong || p.alwaysCopy || p.note) {
      copyText(p.alwaysCopy && !tooLong ? prompt : doc.markdown).catch(function () {});
    }
    window.open(p.url + encodeURIComponent(prompt), '_blank', 'noopener');
    notify(p.note || (tooLong
      ? 'Opening ' + p.label + '. The full page is also on your clipboard.'
      : 'Opening ' + p.label + '\u2026'));
  }

  /* ------------------------------------------------------------------ */
  /* UI (Shadow DOM so site CSS can't break it, and vice versa)          */
  /* ------------------------------------------------------------------ */

  var ICONS = {
    copy: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    md: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 15V9l2.5 3L11 9v6M15 9v6m0 0-2-2m2 2 2-2"/></svg>',
    ext: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    dl: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>'
  };

  var CSS = [
    ':host{all:initial;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
    '--cfl-bg:#fff;--cfl-fg:#1f1f1f;--cfl-muted:#6b6b6b;--cfl-border:#d9d9d6;--cfl-hover:#f2f2ef;--cfl-ok:#1a7f37;--cfl-code:#f6f6f3;}',
    '@media (prefers-color-scheme:dark){:host{--cfl-bg:#1f1f1e;--cfl-fg:#ececea;--cfl-muted:#a3a3a0;--cfl-border:#3a3a38;--cfl-hover:#2a2a29;--cfl-ok:#3fb950;--cfl-code:#171716;}}',
    '.wrap{position:relative;display:inline-flex;}',
    '.grp{display:inline-flex;border:1px solid var(--cfl-border);border-radius:8px;background:var(--cfl-bg);overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.06);}',
    'button{all:unset;box-sizing:border-box;cursor:pointer;color:var(--cfl-fg);font-family:inherit;font-size:13px;font-weight:600;line-height:1.2;display:inline-flex;align-items:center;gap:7px;}',
    'button:focus-visible{outline:2px solid #2563eb;outline-offset:-2px;}',
    '.main{padding:9px 12px;}',
    '.main:hover,.more:hover{background:var(--cfl-hover);}',
    '.main.ok{color:var(--cfl-ok);}',
    '.more{padding:9px 8px;border-left:1px solid var(--cfl-border);}',
    '.menu{position:absolute;left:0;min-width:220px;padding:4px;margin:0;list-style:none;background:var(--cfl-bg);border:1px solid var(--cfl-border);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);z-index:2147483646;}',
    '.menu[hidden]{display:none;}',
    '.down .menu{top:calc(100% + 6px);} .up .menu{bottom:calc(100% + 6px);}',
    '.menu button{width:100%;white-space:nowrap;padding:9px 10px;border-radius:6px;font-weight:500;}',
    '.menu button:hover,.menu button:focus-visible{background:var(--cfl-hover);outline:none;}',
    '.sep{height:1px;background:var(--cfl-border);margin:4px 6px;}',
    '.float{position:fixed;z-index:2147483645;}',
    '.bottom-right{right:20px;bottom:20px;} .bottom-left{left:20px;bottom:20px;}',
    '.top-right{right:20px;top:20px;} .top-left{left:20px;top:20px;}',
    '.bottom-right .menu,.top-right .menu{left:auto;right:0;}',
    'dialog{box-sizing:border-box;width:min(760px,calc(100vw - 32px));max-height:min(80vh,900px);padding:0;border:1px solid var(--cfl-border);border-radius:12px;background:var(--cfl-bg);color:var(--cfl-fg);box-shadow:0 20px 60px rgba(0,0,0,.3);font-family:inherit;}',
    'dialog[open]{display:flex;flex-direction:column;}',
    'dialog::backdrop{background:rgba(0,0,0,.45);}',
    '.dh{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--cfl-border);font-size:14px;font-weight:600;line-height:1.3;}',
    '.dh .t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.x{padding:6px;border-radius:6px;} .x:hover{background:var(--cfl-hover);}',
    'pre{margin:0;flex:1;overflow:auto;padding:14px 16px;background:var(--cfl-code);font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;color:var(--cfl-fg);}',
    '.df{display:flex;justify-content:flex-end;gap:8px;padding:10px 14px;border-top:1px solid var(--cfl-border);}',
    '.btn{padding:8px 12px;border:1px solid var(--cfl-border);border-radius:8px;font-weight:500;}',
    '.btn:hover{background:var(--cfl-hover);} .btn.ok{color:var(--cfl-ok);}',
    '.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:min(92vw,460px);padding:10px 14px;border-radius:8px;background:var(--cfl-fg);color:var(--cfl-bg);font-size:13px;line-height:1.4;box-shadow:0 6px 20px rgba(0,0,0,.25);opacity:0;transition:opacity .2s;pointer-events:none;z-index:2147483647;}',
    '.toast.show{opacity:1;}',
    '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}',
    '@media print{:host{display:none!important;}}'
  ].join('');

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }

  function flash(btn, html, okHtml) {
    btn.innerHTML = okHtml;
    btn.classList.add('ok');
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { btn.innerHTML = html; btn.classList.remove('ok'); }, 2000);
  }

  function mount() {
    var slot = document.querySelector('[data-copy-for-llm]');
    var host = el('div', { 'class': 'cfl-host', 'data-llm-ignore': '' });
    var shadow = host.attachShadow({ mode: 'open' });
    shadow.appendChild(el('style', null, CSS));

    var floating = !slot;
    var pos = /^(top|bottom)-(left|right)$/.test(cfg.position) ? cfg.position : 'bottom-right';
    var wrap = el('div', {
      'class': 'wrap ' + (floating ? 'float ' + pos + ' ' + (pos.indexOf('top') === 0 ? 'down' : 'up') : 'down')
    });

    var mainHtml = ICONS.copy + '<span>' + cfg.label.replace(/</g, '&lt;') + '</span>';
    var grp = el('div', { 'class': 'grp', role: 'group', 'aria-label': 'Page actions for AI assistants' });
    var mainBtn = el('button', { 'class': 'main', type: 'button', title: 'Copy this page as Markdown for ChatGPT, Claude, etc.' }, mainHtml);
    var moreBtn = el('button', { 'class': 'more', type: 'button', 'aria-label': 'More page actions', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, ICONS.chevron);
    grp.appendChild(mainBtn); grp.appendChild(moreBtn);

    var menu = el('div', { 'class': 'menu', role: 'menu', hidden: '' });
    var items = [el('button', { type: 'button', role: 'menuitem', 'data-act': 'view' }, ICONS.md + 'View as markdown')];
    var web = [], ide = [];
    cfg.providers.forEach(function (k) {
      var p = PROVIDERS[k]; if (!p) return;
      var b = el('button', { type: 'button', role: 'menuitem', 'data-act': k },
        p.ide && !p.template ? ICONS.copy + 'Copy for ' + p.label : ICONS.ext + 'Open in ' + p.label);
      (p.ide ? ide : web).push(b);
    });
    [web, ide].forEach(function (group) {
      if (!group.length) return;
      items.push(el('div', { 'class': 'sep', role: 'separator' }));
      group.forEach(function (b) { items.push(b); });
    });
    items.forEach(function (i) { menu.appendChild(i); });

    var live = el('div', { 'class': 'sr', 'aria-live': 'polite' });
    var toast = el('div', { 'class': 'toast', role: 'status' });
    shadow.appendChild(toast);
    function notify(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { toast.classList.remove('show'); }, 4000);
    }
    wrap.appendChild(grp); wrap.appendChild(menu); wrap.appendChild(live);
    shadow.appendChild(wrap);

    // Modal
    var dlg = el('dialog', { 'aria-labelledby': 'cfl-title' });
    dlg.innerHTML =
      '<div class="dh">' + ICONS.md + '<span class="t" id="cfl-title"></span>' +
      '<button type="button" class="x" aria-label="Close">' + ICONS.close + '</button></div>' +
      '<pre tabindex="0"></pre>' +
      '<div class="df"><button type="button" class="btn dlb">' + ICONS.dl + 'Download .md</button>' +
      '<button type="button" class="btn cpb">' + ICONS.copy + 'Copy markdown</button></div>';
    shadow.appendChild(dlg);

    var pre = dlg.querySelector('pre'), titleEl = dlg.querySelector('.t');
    var cpb = dlg.querySelector('.cpb'), dlb = dlg.querySelector('.dlb');
    var cpbHtml = cpb.innerHTML;
    var current = null;

    function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }

    function doCopy(btn, html) {
      var doc = current && dlg.open ? current : toMarkdown();
      copyText(doc.markdown).then(function () {
        flash(btn, html, ICONS.check + '<span>Copied</span>');
        announce('Page copied as Markdown');
      }, function () {
        announce('Copy failed. Use View as markdown and copy manually.');
        openView();
      });
    }

    function openMenu() {
      menu.hidden = false;
      moreBtn.setAttribute('aria-expanded', 'true');
      var first = menu.querySelector('button'); if (first) first.focus();
    }
    function closeMenu(focusBack) {
      if (menu.hidden) return;
      menu.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
      if (focusBack) moreBtn.focus();
    }

    function openView() {
      current = toMarkdown();
      var file = (current.title || 'page').replace(/[^\p{L}\p{N} _.-]+/gu, '').trim() || 'page';
      titleEl.textContent = file + '.md';
      pre.textContent = current.markdown;
      pre.scrollTop = 0;
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      cpb.focus();
    }

    mainBtn.addEventListener('click', function () { doCopy(mainBtn, mainHtml); });
    moreBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      menu.hidden ? openMenu() : closeMenu(true);
    });
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      closeMenu(false);
      var act = b.getAttribute('data-act');
      if (act === 'view') openView();
      else openIn(act, notify);
    });
    menu.addEventListener('keydown', function (e) {
      var btns = Array.prototype.slice.call(menu.querySelectorAll('button'));
      var i = btns.indexOf(shadow.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
      else if (e.key === 'Escape' || e.key === 'Tab') closeMenu(e.key === 'Escape');
    });
    document.addEventListener('click', function (e) { if (e.composedPath().indexOf(host) === -1) closeMenu(false); });

    dlg.querySelector('.x').addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); }); // backdrop click
    cpb.addEventListener('click', function () { doCopy(cpb, cpbHtml); });
    dlb.addEventListener('click', function () {
      var blob = new Blob([current.markdown], { type: 'text/markdown;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = titleEl.textContent;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });

    function place() {
      var target = document.querySelector('[data-copy-for-llm]') || document.body;
      if (host.parentNode !== target) target.appendChild(host);
    }
    place();

    // Client-side page swaps remove or replace the page body without a full reload:
    // Astro View Transitions (<ClientRouter />) and MkDocs Material "navigation.instant".
    document.addEventListener('astro:after-swap', place);
    document.addEventListener('astro:page-load', place);
    if (window.document$ && typeof window.document$.subscribe === 'function') {
      window.document$.subscribe(function () { setTimeout(place, 0); });
    }
  }

  window.CopyForLLM = { toMarkdown: function () { return toMarkdown().markdown; }, copy: function () { return copyText(toMarkdown().markdown); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
