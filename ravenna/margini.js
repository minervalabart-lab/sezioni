/* MinervaLab Art — colonna laterale «da rivista» (18/12/2026)
   Su schermi larghi: gli elementi del margine si distribuiscono lungo tutto l'articolo, accanto al paragrafo
   a cui si riferiscono; le immagini «da margine» passano nella colonna; due frasi chiave dell'articolo
   compaiono come sottolineature. Su schermi stretti non cambia nulla. */
(function () {
  "use strict";
  var WIDE = 1100;
  var IT = function () { return (document.documentElement.lang || "").indexOf("it") === 0 || !!document.querySelector('[data-lang="it"].on, .lang-sw .on[data-l="it"]'); };

  function pickSentences(body, have) {
    var out = [], ps = [].slice.call(body.querySelectorAll(":scope > p"));
    var cand = [];
    ps.forEach(function (p, i) {
      var t = p.textContent.replace(/\s+/g, " ").trim();
      if (t.length < 160) return;
      t.split(/(?<=[.!?»])\s+(?=[A-ZÀ-Ý«])/).forEach(function (s) {
        s = s.trim();
        if (s.length < 70 || s.length > 190) return;
        if (/^\d+\.|\(pp?\.|ed\.|vol\.|https?:/i.test(s)) return;
        if (have.some(function (h) { return h.indexOf(s.slice(0, 40)) >= 0; })) return;
        var score = 0;
        if (/«[^»]{8,}»/.test(s)) score += 3;
        if (/\b(\d{3,4})\b/.test(s)) score += 1;
        if (/\b(non|ma|perché|eppure|invece|not|but|yet|because|instead)\b/i.test(s)) score += 1;
        score -= Math.abs(s.length - 120) / 80;
        cand.push({ s: s, p: p, i: i, score: score });
      });
    });
    cand.sort(function (a, b) { return b.score - a.score; });
    for (var k = 0; k < cand.length && out.length < 2; k++) {
      var c = cand[k];
      if (out.some(function (o) { return Math.abs(o.i - c.i) < 3; })) continue;
      out.push(c);
    }
    return out.sort(function (a, b) { return a.i - b.i; });
  }

  function layout() {
    var wrap = document.querySelector("#viewMain .article-wrap");
    if (!wrap) return;
    var cols = wrap.querySelector(".art-cols"), body = wrap.querySelector(".art-body");
    if (!cols || !body) return;
    var aside = wrap.querySelector(".art-aside");
    if (!aside) {
      aside = document.createElement("aside"); aside.className = "art-aside"; aside.setAttribute("aria-label", "Notes");
      cols.appendChild(aside); cols.classList.add("has-side");
    }
    var wide = window.innerWidth >= WIDE;
    if (!wrap.dataset.margini) {
      wrap.dataset.margini = "1";
      /* immagini «margine»: nella colonna, legate al punto del testo dove stavano */
      [].slice.call(body.querySelectorAll("figure.in-testo.margine")).forEach(function (f) {
        var anchor = f.previousElementSibling || f.nextElementSibling;
        var box = document.createElement("figure"); box.className = "side-box mz-from-text";
        box.innerHTML = f.innerHTML;
        if (anchor) { var id = "mz-a-" + Math.random().toString(36).slice(2, 8); anchor.id = anchor.id || id; box.dataset.anchor = anchor.id; }
        f.classList.add("mz-moved"); aside.appendChild(box);
      });
      /* sottolineature: due frasi chiave dell'articolo */
      var have = [].map.call(aside.querySelectorAll("blockquote, .side-text"), function (e) { return e.textContent; });
      pickSentences(body, have).forEach(function (c) {
        var id = c.p.id || ("mz-p-" + Math.random().toString(36).slice(2, 8)); c.p.id = id;
        var box = document.createElement("figure"); box.className = "side-box side-hl"; box.dataset.anchor = id;
        box.innerHTML = '<blockquote></blockquote><figcaption></figcaption>';
        box.querySelector("blockquote").textContent = c.s;
        box.querySelector("figcaption").textContent = IT() ? "Dall'articolo" : "From this article";
        aside.appendChild(box);
      });
    }
    var items = [].slice.call(aside.children).filter(function (e) { return e.classList.contains("side-box"); });
    body.classList.toggle("mz-wide", wide);
    if (!wide || !items.length) {
      aside.classList.remove("mz-flow"); aside.style.height = "";
      items.forEach(function (e) { e.style.top = ""; });
      return;
    }
    aside.classList.add("mz-flow");
    var H = body.offsetHeight; aside.style.height = H + "px";
    var base = body.getBoundingClientRect().top;
    var ps = [].slice.call(body.children).filter(function (e) { return e.offsetHeight > 0 && !e.classList.contains("mz-moved"); });
    var free = items.filter(function (e) { return !e.dataset.anchor; });
    var nFree = free.length, last = 0;
    var pos = items.map(function (e) {
      var a = e.dataset.anchor && document.getElementById(e.dataset.anchor);
      if (a) return a.getBoundingClientRect().top - base;
      var k = free.indexOf(e);
      var target = ps[Math.min(ps.length - 1, Math.floor(ps.length * (k + 0.5) / (nFree + 0.5)))];
      return target ? target.getBoundingClientRect().top - base : 0;
    });
    var order = items.map(function (e, i) { return { e: e, y: pos[i] }; }).sort(function (a, b) { return a.y - b.y; });
    order.forEach(function (o) {
      var y = Math.max(o.y, last);
      if (y + o.e.offsetHeight > H) y = Math.max(last, H - o.e.offsetHeight);
      o.e.style.top = y + "px"; last = y + o.e.offsetHeight + 36;
    });
  }

  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(layout, 120); }
  new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) if (m[i].target.id === "viewMain" || (m[i].target.closest && m[i].target.closest("#viewMain") && m[i].addedNodes.length)) { soon(); return; }
  }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("resize", soon);
  addEventListener("load", soon);
  document.addEventListener("load", function (e) { if (e.target.tagName === "IMG" && e.target.closest && e.target.closest("#viewMain")) soon(); }, true);
})();
