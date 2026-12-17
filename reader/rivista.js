/* MinervaLab Art — Reader «rivista»: impagina ogni articolo come le pagine di Minerva (17/12/2026) */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var S = { host: null, d: null, pages: [], idx: 0, step: 2, busy: false };
  var T = function (en, it) { return S.d && S.d.lang === "it" ? it : en; };

  function preload(urls) {
    return Promise.all(urls.map(function (u) {
      return new Promise(function (res) {
        if (!u) return res(null);
        var im = new Image(), done = false, fin = function (ok) { if (done) return; done = true; res(ok ? { src: u, r: (im.naturalWidth / im.naturalHeight) || 1.4 } : null); };
        im.onload = function () { fin(true); }; im.onerror = function () { fin(false); }; im.src = u; setTimeout(function () { fin(im.naturalWidth > 0); }, 3000);
      });
    }));
  }

  function geometry(host) {
    var ov = host.closest(".mla-reader-overlay") || document.body;
    var used = 0;
    [".mla-rd-topbar", ".mla-rd-player"].forEach(function (s) { var e = ov.querySelector(s); if (e && e.offsetParent !== null) used += e.offsetHeight; });
    var H = Math.max(360, (ov.clientHeight || innerHeight) - used - 64);
    var W = Math.max(300, host.clientWidth || innerWidth);
    var arrows = W < 700 ? 8 : 112;
    var ph = H, pw = Math.round(ph / 1.38);
    var spread = (pw * 2 + 6 + arrows) <= W && W >= 980;
    if (!spread) { pw = Math.min(pw, W - arrows); ph = Math.min(H, Math.round(pw * 1.38)); if (W < 700) { pw = W - arrows; ph = H; } }
    else if (pw * 2 + 6 + arrows > W) { pw = Math.floor((W - arrows - 6) / 2); ph = Math.round(pw * 1.38); }
    var cols = pw >= 520 ? 2 : 1;
    var fs = Math.max(14, Math.min(17, pw / (cols === 2 ? 36 : 26)));
    return { pw: pw, ph: ph, spread: spread, cols: cols, fs: fs };
  }

  function pageShell(g, n, d) {
    var p = document.createElement("section");
    p.className = "mz-pg" + (n % 2 ? " odd" : " even");
    p.style.width = g.pw + "px"; p.style.height = g.ph + "px"; p.style.fontSize = g.fs + "px";
    p.innerHTML = '<header class="mz-rh"><span><b>MINERVA</b> <i>by MinervaLab Art</i></span><span>' + esc(d.section || "") + "</span></header>" +
      '<div class="mz-in"><div class="mz-cols" style="column-count:' + g.cols + '"></div></div>' +
      '<footer class="mz-pf"><span>' + n + "</span><span>minervalabart.com</span></footer>";
    return p;
  }
  function overflow(c) { return c.scrollWidth > c.clientWidth + 2 || c.scrollHeight > c.clientHeight + 2; }

  function blockNode(b, imgs, g, first) {
    if (b.type === "h2" || b.type === "h3" || b.type === "h") { var h = document.createElement("h3"); h.textContent = b.text; return h; }
    if (b.type === "img") {
      var info = imgs[b.src]; if (!info) return null;
      var f = document.createElement("figure"); f.className = "mz-fig";
      var hmax = Math.round(g.ph * 0.34);
      f.innerHTML = '<img src="' + esc(info.src) + '" alt="' + esc(b.alt || b.cap || "") + '" style="max-height:' + hmax + 'px"><figcaption>' + esc(b.cap || "") + "</figcaption>";
      return f;
    }
    var p = document.createElement("p"); p.textContent = b.text || "";
    if (/\n/.test(b.text || "")) p.className = "mz-verse"; else if (first) p.className = "mz-drop";
    return p;
  }

  function paginate(work, g, d, imgs) {
    var pages = [], n = 1, pg = pageShell(g, n, d), cols = pg.querySelector(".mz-cols");
    work.appendChild(pg);
    /* apertura: occhiello, titolo, sommario, fila di immagini */
    var op = document.createElement("div"); op.className = "mz-open";
    var row = [d.hero].concat(d.extra || []).filter(Boolean).slice(0, 3);
    var rowH = Math.round(g.ph * (row.length ? 0.27 : 0));
    op.innerHTML = (d.kicker ? '<p class="mz-k">' + esc(d.kicker) + "</p>" : "") +
      '<h1 class="mz-t">' + esc(d.title) + "</h1>" + (d.lead ? '<p class="mz-l">' + esc(d.lead) + "</p>" : "") +
      (row.length ? '<div class="mz-row" style="height:' + rowH + 'px">' + row.map(function (x) {
        return '<figure style="flex:' + (x.r || 1.4).toFixed(2) + ' 1 0"><img src="' + esc(x.src) + '" alt=""><figcaption>' + esc(x.cap || "") + "</figcaption></figure>"; }).join("") + "</div>" : "");
    pg.querySelector(".mz-in").insertBefore(op, cols);
    var queue = [], firstP = true;
    (d.blocks || []).forEach(function (b) { var nd = blockNode(b, imgs, g, firstP && (b.type === "p" || !b.type)); if (nd) { if (nd.tagName === "P" && firstP) firstP = false; queue.push(nd); } });
    var newPage = function () { pages.push(pg); n++; pg = pageShell(g, n, d); work.appendChild(pg); cols = pg.querySelector(".mz-cols"); };
    var guard = 0, held = [];
    while (queue.length && guard++ < 4000) {
      var el = queue.shift();
      cols.appendChild(el);
      if (!overflow(cols)) {
        if (el.tagName === "H3" && queue.length) { /* niente titoletto orfano a fondo colonna */
          var probe = document.createElement("p"); probe.textContent = "Mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm mm"; cols.appendChild(probe);
          var bad = overflow(cols); cols.removeChild(probe);
          if (bad) { cols.removeChild(el); newPage(); cols.appendChild(el); }
        }
        continue;
      }
      if (el.tagName === "P") {
        var full = el.textContent, tk = full.split(/(\s+)/), nw = Math.ceil(tk.length / 2), lo = 0, hi = nw;
        var upto = function (k) { return tk.slice(0, Math.max(0, 2 * k - 1)).join(""); };
        while (lo < hi) { var mid = Math.ceil((lo + hi) / 2); el.textContent = upto(mid); if (overflow(cols)) hi = mid - 1; else lo = mid; }
        if (lo < 3) { cols.removeChild(el); el.textContent = full; queue.unshift(el); }
        else {
          el.textContent = upto(lo); if (!el.classList.contains("mz-verse")) el.classList.add("mz-split");
          var rest = document.createElement("p"); rest.className = el.classList.contains("mz-verse") ? "mz-verse mz-cont" : "mz-cont";
          rest.textContent = tk.slice(2 * lo).join("").replace(/^\s+/, ""); queue.unshift(rest);
        }
        newPage(); if (held.length) { queue = held.concat(queue); held = []; } continue;
      }
      cols.removeChild(el);
      if (el.tagName === "FIGURE" && cols.children.length && queue.some(function (q) { return q.tagName === "P"; })) {
        /* l'immagine non entra: il testo continua, l'immagine apre la pagina dopo */
        held.push(el); continue;
      }
      if (cols.children.length) { newPage(); queue.unshift(el); if (held.length) { queue = held.concat(queue); held = []; } continue; }
      /* elemento troppo alto anche da solo: lo riduco */
      var im = el.querySelector && el.querySelector("img"); if (im) im.style.maxHeight = Math.round(g.ph * 0.22) + "px";
      cols.appendChild(el); newPage();
    }
    if (held.length) { if (cols.children.length) newPage(); held.forEach(function (h) { cols.appendChild(h); }); }
    if (cols.children.length || !pages.length) pages.push(pg); else work.removeChild(pg);
    return pages;
  }

  function show(anim) {
    var sp = S.host.querySelector(".mz-spread"); if (!sp) return;
    var g = S.g, a = S.idx, b = g.spread ? a + 1 : a, tot = S.pages.length;
    sp.innerHTML = "";
    [a, b].filter(function (i, k) { return k === 0 || g.spread; }).forEach(function (i) {
      if (i < tot) sp.appendChild(S.pages[i]);
      else { var bl = document.createElement("section"); bl.className = "mz-pg mz-blank"; bl.style.width = g.pw + "px"; bl.style.height = g.ph + "px"; sp.appendChild(bl); }
    });
    if (anim) { sp.classList.remove("mz-in-l", "mz-in-r"); void sp.offsetWidth; sp.classList.add(anim); }
    var last = Math.min(tot, b + 1);
    S.host.querySelector(".mz-cnt").textContent = (g.spread && last > a + 1 ? "pp. " + (a + 1) + "–" + last : "p. " + (a + 1)) + " / " + tot;
    S.host.querySelector(".mz-num").value = a + 1;
    S.host.querySelector(".mz-prev").disabled = a <= 0;
    S.host.querySelector(".mz-next").disabled = a + S.step >= tot;
  }
  function go(dir) {
    var ni = S.idx + dir * S.step; if (ni < 0 || ni >= S.pages.length) return;
    S.idx = ni; show(dir > 0 ? "mz-in-r" : "mz-in-l");
  }

  function render(host, d) {
    /* lead non ripetuto se il testo comincia uguale */
    (function () { var f = (d.blocks || []).find(function (b) { return b.type === "p" || !b.type; }); if (f && d.lead && f.text) { var l = String(d.lead).replace(/[\u2026.\s]+$/, "").slice(0, 60); if (l.length > 20 && f.text.indexOf(l) === 0) d.lead = ""; } })();
    S.host = host; S.d = d;
    host.innerHTML = '<div class="mz"><div class="mz-stage"><button type="button" class="mz-nav mz-prev" aria-label="' + T("Previous page", "Pagina precedente") + '">‹</button>' +
      '<div class="mz-spread" aria-live="polite"></div><button type="button" class="mz-nav mz-next" aria-label="' + T("Next page", "Pagina successiva") + '">›</button></div>' +
      '<div class="mz-foot"><span class="mz-ttl">' + esc(d.title) + ' · <span class="mz-cnt"></span></span>' +
      '<span class="mz-tools"><label>' + T("Page", "Pagina") + ' <input class="mz-num" type="number" min="1" value="1"></label>' +
      '<button type="button" class="mz-fs">' + T("Full screen", "Schermo intero") + "</button></span></div>" +
      '<div class="mz-work" aria-hidden="true"></div><p class="mz-wait">' + T("Laying out the pages…", "Impagino le pagine…") + "</p></div>";
    host.querySelector(".mz-prev").onclick = function () { go(-1); };
    host.querySelector(".mz-next").onclick = function () { go(1); };
    host.querySelector(".mz-num").onchange = function () { var v = Math.max(1, Math.min(S.pages.length, +this.value || 1)) - 1; S.idx = S.g.spread ? v - (v % 2) : v; show(); };
    host.querySelector(".mz-fs").onclick = function () {
      var ov = host.closest(".mla-reader-overlay") || document.documentElement;
      try { if (document.fullscreenElement) document.exitFullscreen(); else ov.requestFullscreen(); } catch (e) {}
    };
    var stage = host.querySelector(".mz-stage"), sx = null;
    stage.addEventListener("pointerdown", function (e) { sx = e.clientX; });
    stage.addEventListener("pointerup", function (e) { if (sx == null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
    var urls = [d.image].concat((d.extra || []).map(function (x) { return x.src; })).concat((d.blocks || []).filter(function (b) { return b.type === "img"; }).map(function (b) { return d.resolve(b.src); }));
    preload(urls).then(function (res) {
      if (S.host !== host || S.d !== d) return;
      var imgs = {}; (d.blocks || []).forEach(function (b) { if (b.type === "img") { var r = res[urls.indexOf(d.resolve(b.src))]; if (r) imgs[b.src] = r; } });
      d.hero = res[0] ? { src: res[0].src, r: res[0].r, cap: d.caption } : null;
      d.extra = (d.extra || []).map(function (x, i) { var r = res[1 + i]; return r ? { src: r.src, r: r.r, cap: x.cap } : null; }).filter(Boolean);
      var g = geometry(host); S.g = g; S.step = g.spread ? 2 : 1;
      var work = host.querySelector(".mz-work"); work.style.cssText = "position:absolute;left:-99999px;top:0;visibility:hidden";
      S.pages = paginate(work, g, d, imgs);
      S.pages.forEach(function (p) { p.parentNode && p.parentNode.removeChild(p); });
      work.innerHTML = ""; host.querySelector(".mz-wait").remove();
      host.querySelector(".mz-num").max = S.pages.length;
      S.idx = 0; show();
    });
  }

  document.addEventListener("keydown", function (e) {
    if (!S.host || !document.body.classList.contains("mla-reader-open") || !S.host.isConnected) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
  });
  var rt = null;
  addEventListener("resize", function () {
    if (!S.host || !S.host.isConnected || !document.body.classList.contains("mla-reader-open")) return;
    clearTimeout(rt); rt = setTimeout(function () { var keep = S.idx; render(S.host, S.d); }, 250);
  });

  function allImages() {
    var out = [];
    S.pages.forEach(function (pg) { [].forEach.call(pg.querySelectorAll("img"), function (m) {
      var f = m.closest("figure"), fc = f && f.querySelector("figcaption");
      out.push({ src: m.currentSrc || m.src, cap: fc ? fc.textContent.trim() : (m.alt || "") }); }); });
    return out;
  }
  window.MLARivista = { render: render, allImages: allImages };
})();
