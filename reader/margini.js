/* MinervaLab Art — colonna laterale «da rivista» (18/12/2026)
   Su schermi larghi: gli elementi del margine si distribuiscono lungo tutto l'articolo, accanto al paragrafo
   a cui si riferiscono; le immagini «da margine» passano nella colonna; due frasi chiave dell'articolo
   compaiono come sottolineature. Su schermi stretti non cambia nulla. */
(function () {
  "use strict";
  var WIDE = 1100;
  var IT = function () { return (document.documentElement.lang || "").indexOf("it") === 0 || !!document.querySelector('[data-lang="it"].on, .lang-sw .on[data-l="it"]'); };

  function pickSentences(body, have, N) {
    N = N || 2;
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
    for (var k = 0; k < cand.length && out.length < N; k++) {
      var c = cand[k];
      if (out.some(function (o) { return Math.abs(o.i - c.i) < 3; })) continue;
      out.push(c);
    }
    return out.sort(function (a, b) { return a.i - b.i; });
  }


  /* --- arricchimenti tipografici (18/12 00:40): grassetti, attacchi in maiuscoletto, citazione grande, «Leggi anche» --- */
  var IDX = null;
  function loadIdx() {
    if (IDX) return IDX;
    IDX = fetch("./indice.json").then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return fetch("../indice_articoli.json").then(function (r) { return r.json(); }); })
      .catch(function () { return null; });
    return IDX;
  }
  function wrapFirst(body, word, cls, href) {
    if (!word || word.length < 4) return false;
    var re = new RegExp("(^|[^\\wÀ-ÿ])(" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")(?![\\wÀ-ÿ])");
    var w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      var p = n.parentNode;
      if (p.closest("a, strong, b, h2, h3, figure, blockquote, .mz-runin, .rd-read, .kick-tools")) continue;
      var m = re.exec(n.data); if (!m) continue;
      var start = m.index + m[1].length, r = n.splitText(start); r.splitText(m[2].length);
      var el = document.createElement(href ? "a" : "strong"); el.className = cls; el.textContent = r.data;
      if (href) el.href = href;
      p.replaceChild(el, r); return true;
    }
    return false;
  }
  function enrich(wrap, body, aside) {
    var it = IT();
    /* 1. grassetto sui protagonisti: i nomi delle biografie a lato, alla prima menzione */
    [].forEach.call(aside.querySelectorAll(".side-bio .side-name"), function (e) {
      var name = (e.firstChild && e.firstChild.nodeType === 3 ? e.firstChild.data : e.textContent).trim();
      if (!wrapFirst(body, name, "mz-key")) { var parts = name.split(/\s+/); wrapFirst(body, parts[parts.length - 1], "mz-key") || wrapFirst(body, parts[0], "mz-key"); }
    });
    /* 1b. grassetto sui nomi propri più ricorrenti (3-4 per articolo), alla prima menzione */
    var STOPN = /^(One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|Hundred|Thousand|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Last|Greek|Greeks|Roman|Romans|Latin|Italian|Italy|Etruscan|Etruscans|Ancient|Classical|Modern|Middle|Great|Empire|Church|Museum|Century|Republic|Kingdom|North|South|East|West|Europe|European|World|Life|Death|Gods|Myth|Myths|Story|Stories|Women|Image|Images|Light|Night|Golden|Venus|Year|Years|Primo|Secondo|Terzo|Quarto|Greco|Greci|Romano|Romani|Latino|Italiano|Italia|Etrusco|Etruschi|Antico|Antica|Moderno|Grande|Impero|Chiesa|Museo|Secolo|Repubblica|Regno|Europa|Mondo|Vita|Morte|Storia|Storie|Donne|The|This|That|These|Those|There|Their|When|While|Where|Which|What|With|From|After|Before|Between|Under|Over|Into|Like|Read|Even|Only|Both|Each|Such|Then|Thus|Here|Questo|Questa|Quando|Mentre|Dove|Dopo|Prima|Anche|Nella|Nelle|Negli|Della|Delle|Degli|Dalla|Sulla|Come|Ogni|Tutto|Tutti|Secondo|Bibliography|Bibliografia|Sources|Fonti)$/;
    var freq = {};
    [].forEach.call(body.querySelectorAll(":scope > p"), function (p) {
      p.textContent.replace(/(^|[^.!?»]\s)([A-ZÀ-Ý][a-zà-ÿ]{3,}(?:\s(?:[A-ZÀ-Ý][a-zà-ÿ]{2,}|d'[A-Z][a-z]+))?)/g, function (_, pre, w) {
        if (!STOPN.test(w.split(" ")[0])) freq[w] = (freq[w] || 0) + 1; return _;
      });
    });
    Object.keys(freq).filter(function (w) { return freq[w] >= 2; })
      .sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 4)
      .forEach(function (w) { if (!body.querySelector(".mz-key")) {} wrapFirst(body, w, "mz-key"); });
    /* 2. salto di font: le prime parole dopo ogni sottotitolo in maiuscoletto */
    [].forEach.call(body.querySelectorAll(":scope > h2, :scope > figure.in-testo:not(.mz-moved)"), function (h) {
      var p = h.nextElementSibling; while (p && p.classList.contains("mz-moved")) p = p.nextElementSibling; if (!p || p.tagName !== "P" || p.querySelector(".mz-runin")) return;
      var t = p.firstChild; if (!t || t.nodeType !== 3) return;
      var m = /^\s*((?:\S+\s+){1,4}?\S+)(?=\s)/.exec(t.data); if (!m || m[1].length > 48) return;
      var rest = t.splitText(m[0].length), sp = document.createElement("span"); sp.className = "mz-runin"; sp.textContent = t.data;
      p.replaceChild(sp, t);
    });
    /* 3. citazione grande a tutta colonna, a metà articolo */
    var ps = [].slice.call(body.querySelectorAll(":scope > p"));
    if (ps.length >= 5 && !body.querySelector(".mz-pull")) {
      var have = [].map.call(aside.querySelectorAll("blockquote, .side-text"), function (e) { return e.textContent; });
      var c = pickSentences(body, have, 3).filter(function (x) { return x.i >= ps.length * 0.3 && x.i < ps.length * 0.85; })[0];
      if (c) {
        var q = document.createElement("blockquote"); q.className = "mz-pull"; q.textContent = c.s;
        var tgt = ps[c.i + 2] || ps[c.i - 2] || c.p.nextElementSibling; c.p.parentNode.insertBefore(q, tgt);
        q.dataset.src = c.s.slice(0, 40);
      }
    }

    var m = /#\/([^/]+)\/([^/?#]+)/.exec(location.hash); if (!m) return;
    /* 5. documentario in miniatura: il video della nostra sezione Documentari più vicino al tema */
    fetch("../documentaries/indice.json").then(function (r) { return r.json(); }).then(function (d) {
      if (aside.querySelector(".mz-video")) return;
      var STOP = /^(della|delle|degli|dalla|nella|sulla|with|from|their|there|which|about|between|after|before|tutti|questo|questa|anche|sono|come|alla|alle|dello|nelle|sulle|delle|and|the)$/i;
      var secName = (document.getElementById("showcaseLabel") && document.getElementById("showcaseLabel").dataset.sec) || m[1];
      var src = (secName + " " + (document.querySelector(".art-title") || {}).textContent + " " + body.textContent.slice(0, 1500)).toLowerCase();
      var words = {}; src.replace(/[a-zà-ÿ]{5,}/g, function (w) { if (!STOP.test(w)) words[w] = (words[w] || 0) + 1; });
      var best = null;
      d.articles.forEach(function (a) {
        if (!a.youtube) return;
        var t = (a.title + " " + (a.title_it || "") + " " + (a.abstract || "")).toLowerCase(), sc = 0;
        t.replace(/[a-zà-ÿ]{5,}/g, function (w) { if (words[w] && !STOP.test(w)) sc += 1 + Math.min(words[w], 4) / 2; });
        if (t.indexOf(secName.toLowerCase()) >= 0) sc += 3;
        if (!best || sc > best.sc) best = { a: a, sc: sc };
      });
      if (!best || best.sc < 3) return;
      var a = best.a, box = document.createElement("figure"); box.className = "side-box mz-video";
      box.innerHTML = '<p class="side-k">' + (it ? "Guarda il documentario" : "Watch the documentary") + '</p><button type="button" class="mz-play" aria-label="Play"><img alt="" loading="lazy"><span class="mz-tri" aria-hidden="true"></span></button><figcaption><span class="mz-vt"></span><a class="mz-all"></a></figcaption>';
      box.querySelector("img").src = "https://i.ytimg.com/vi/" + a.youtube + "/mqdefault.jpg";
      box.querySelector(".mz-vt").textContent = it ? (a.title_it || a.title) : a.title;
      var all = box.querySelector(".mz-all"); all.href = "../documentaries/index.html#/documentaries/" + a.id; all.textContent = it ? "Tutti i documentari →" : "All documentaries →";
      box.querySelector(".mz-play").addEventListener("click", function () {
        var fr = document.createElement("iframe");
        fr.src = "https://www.youtube-nocookie.com/embed/" + a.youtube + "?autoplay=1&rel=0";
        fr.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; fr.allowFullscreen = true; fr.title = a.title;
        this.replaceWith(fr); soon();
      });
      aside.appendChild(box); soon();
    }).catch(function () {});
    /* 4. «Leggi anche»: gli articoli vicini dello stesso capitolo, con miniatura */
    loadIdx().then(function (d) {
      if (!d || !d.articles || aside.querySelector(".mz-next")) return;
      var all = d.articles.filter(function (a) { return a.visible !== false; });
      var cur = all.filter(function (a) { return a.id === m[2]; })[0]; if (!cur) return;
      var same = all.filter(function (a) { return a.chapter === cur.chapter; });
      var k = same.indexOf(cur);
      var others = all.filter(function (a) { return a.chapter !== cur.chapter && a.section === cur.section; });
      var grid = same.slice(k + 1).concat(same.slice(0, k), others).filter(function (a) { return a.id !== cur.id; }).slice(0, 6).map(function (a) { return a.id; });
      var pick = others.concat(same).filter(function (a) { return a.id !== cur.id && grid.indexOf(a.id) < 0; }).slice(0, 2);
      if (!pick.length) pick = [same[k - 1]].filter(Boolean);
      var box = document.createElement("nav"); box.className = "side-box mz-next";
      box.innerHTML = '<p class="side-k">' + (it ? "Leggi anche" : "Read next") + "</p>";
      pick.forEach(function (a) {
        var l = document.createElement("a"); l.href = "#/" + m[1] + "/" + a.id;
        var ttl = it ? (a.title_it || a.title) : a.title;
        l.innerHTML = (a.image ? '<img alt="" loading="lazy">' : "") + "<span></span>";
        if (a.image) l.querySelector("img").src = a.image.replace(/width=\d+/, "width=240");
        l.querySelector("span").textContent = ttl; box.appendChild(l);
      });
      if (pick.length) aside.appendChild(box);
      /* 7. link nel testo verso gli altri articoli della sezione, quando il testo nomina il loro soggetto */
      var GEN = /^(One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|Hundred|Thousand|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Last|Greek|Greeks|Roman|Romans|Latin|Italian|Italy|Etruscan|Etruscans|Ancient|Classical|Modern|Middle|Great|Empire|Church|Museum|Century|Republic|Kingdom|North|South|East|West|Europe|European|World|Life|Death|Gods|Myth|Myths|Story|Stories|Women|Image|Images|Light|Night|Golden|Venus|Year|Years|Primo|Secondo|Terzo|Quarto|Greco|Greci|Romano|Romani|Latino|Italiano|Italia|Etrusco|Etruschi|Antico|Antica|Moderno|Grande|Impero|Chiesa|Museo|Secolo|Repubblica|Regno|Europa|Mondo|Vita|Morte|Storia|Storie|Donne|The|And|Civic|Foundation|Cycle|World|Fire|Techne|Mask|Oracles|Introduction|Brief|Debate|Critical|History|Storia|Breve|Dibattito|Bibliografia|Bibliography|From|Between|Della|Delle|Nella|Città|City|Society|Società)$/;
      var linked = 0;
      all.filter(function (x) { return x.section === cur.section && x.id !== cur.id; }).forEach(function (x) {
        if (linked >= 6) return;
        var ttl = it ? (x.title_it || x.title) : x.title;
        var keys = (ttl.replace(/^\d+\.\s*/, "").match(/[A-ZÀ-Ý][a-zà-ÿ']{4,}/g) || []).filter(function (w) { return !GEN.test(w); });
        for (var q = 0; q < keys.length; q++) {
          if (wrapFirst(body, keys[q], "mz-link", "#/" + m[1] + "/" + x.id)) { linked++; break; }
        }
      });
      /* 8. link verso articoli di altre sezioni (nomi propri lunghi, al massimo 4) */
      var curSec = cur.section || m[1];
      fetch("../sezioni_articoli.json").then(function (r) { return r.json(); }).then(function (G) {
        var ext = 0;
        (G.sections || []).forEach(function (S) {
          if (S.id === curSec || S.id === "news" || S.id === "gallery" || !S.page) return;
          (S.articles || []).forEach(function (x) {
            if (ext >= 4 || linked >= 8) return;
            var ttl = it ? (x.title_it || x.title) : x.title;
            var keys = (String(ttl).replace(/^\d+\.\s*/, "").match(/[A-ZÀ-Ý][a-zà-ÿ']{5,}/g) || []).filter(function (w) { return !GEN.test(w); });
            for (var q = 0; q < keys.length; q++) {
              if (wrapFirst(body, keys[q], "mz-link mz-ext", S.page + "#/" + S.id + "/" + x.id)) {
                var el = body.querySelector('a.mz-ext[href="' + S.page + "#/" + S.id + "/" + x.id + '"]');
                if (el) el.title = (it ? (S.title_it || S.title) : S.title) + " · " + ttl;
                ext++; linked++; break;
              }
            }
          });
        });
        soon();
      }).catch(function () {});
      /* 6. in fondo all'articolo: «Da vedere dopo» con le miniature del capitolo e della sezione */
      if (!body.querySelector(".mz-after")) {
        var used = {}; used[cur.id] = 1;
        var more = same.slice(k + 1).concat(same.slice(0, k), all.filter(function (a) { return a.chapter !== cur.chapter && a.section === cur.section; }))
          .filter(function (a) { if (used[a.id]) return false; used[a.id] = 1; return true; }).slice(0, 6);
        if (more.length) {
          var sec = document.createElement("section"); sec.className = "mz-after";
          sec.innerHTML = '<h3>' + (it ? "Da vedere dopo" : "Next to see") + '</h3><div class="mz-grid"></div>';
          var g = sec.querySelector(".mz-grid");
          more.forEach(function (a) {
            var l = document.createElement("a"); l.href = "#/" + m[1] + "/" + a.id;
            l.innerHTML = '<span class="mz-th"></span><span class="mz-tt"></span>';
            if (a.image) { var im = document.createElement("img"); im.alt = ""; im.loading = "lazy"; im.src = a.image.replace(/width=\d+/, "width=480"); l.querySelector(".mz-th").appendChild(im); }
            l.querySelector(".mz-tt").textContent = it ? (a.title_it || a.title) : a.title;
            g.appendChild(l);
          });
          body.appendChild(sec);
        }
      }
      soon();
    });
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
      enrich(wrap, body, aside);
    }
    var items = [].slice.call(aside.children).filter(function (e) { return e.classList.contains("side-box"); });
    body.classList.toggle("mz-wide", wide);
    if (!wide || !items.length) {
      aside.classList.remove("mz-flow"); aside.style.height = "";
      items.forEach(function (e) { e.style.top = ""; });
      return;
    }
    aside.classList.add("mz-flow");
    items.forEach(function (e) { e.style.display = ""; });
    aside.style.height = "0px";
    var base = body.getBoundingClientRect().top;
    /* altezza reale del testo (non quella allungata dalla colonna) */
    var kids = [].slice.call(body.children).filter(function (e) { return e.offsetHeight > 0 && !e.classList.contains("mz-moved"); });
    var H = kids.length ? kids[kids.length - 1].getBoundingClientRect().bottom - base : body.offsetHeight;
    var ps = [].slice.call(body.children).filter(function (e) { return e.offsetHeight > 0 && !e.classList.contains("mz-moved"); });
    var free = items.filter(function (e) { return !e.dataset.anchor; });
    /* alternanza: immagine, citazione, video, immagine, articolo, biografia... mai due dello stesso tipo di fila */
    var kind = function (e) {
      if (e.classList.contains("mz-video")) return "video";
      if (e.classList.contains("mz-next")) return "next";
      if (e.classList.contains("side-bio")) return "bio";
      if (e.classList.contains("side-quote") || e.classList.contains("side-hl")) return "quote";
      return "img";
    };
    var groups = {}, seq = ["img", "quote", "video", "img", "next", "bio"];
    free.forEach(function (e) { (groups[kind(e)] = groups[kind(e)] || []).push(e); });
    var mixed = [], guard = 0;
    while (mixed.length < free.length && guard++ < 500) {
      seq.forEach(function (k) { if (groups[k] && groups[k].length) mixed.push(groups[k].shift()); });
    }
    free = mixed;
    var nFree = free.length;
    var want = function (e) {
      var a = e.dataset.anchor && document.getElementById(e.dataset.anchor);
      if (a) return a.getBoundingClientRect().top - base;
      var k = free.indexOf(e);
      return H * (k + 0.3) / (nFree + 0.3);
    };
    /* elementi sacrificabili se non c'è posto: prima le seconde citazioni, poi le immagini in più */
    var drop = free.slice().reverse().filter(function (e) { return kind(e) === "quote" || kind(e) === "img"; });
    function place(gap) {
      var vis = items.filter(function (e) { return e.style.display !== "none"; });
      var order = vis.map(function (e) { return { e: e, y: want(e), h: e.offsetHeight }; }).sort(function (a, b) { return a.y - b.y; });
      var last = 0;
      order.forEach(function (o) { o.y = Math.max(o.y, last); last = o.y + o.h + gap; });
      var limit = H;
      for (var n = order.length - 1; n >= 0; n--) { var o = order[n]; if (o.y + o.h > limit) o.y = limit - o.h; limit = o.y - gap; }
      var ok = !order.length || order[0].y >= 0;
      order.forEach(function (o) { o.e.style.top = Math.max(0, o.y) + "px"; });
      return ok;
    }
    var fit = place(36) || place(22) || place(12);
    while (!fit && drop.length) { drop.shift().style.display = "none"; fit = place(22) || place(12); }
    aside.style.height = H + "px";
    body.dataset.mzH = Math.round(H);
    /* se il testo cambia altezza (immagini che arrivano dopo, font), ricalcola */
    if (window.ResizeObserver && !body._mzRO) {
      body._mzRO = new ResizeObserver(function () {
        var k = [].slice.call(body.children).filter(function (e) { return e.offsetHeight > 0 && !e.classList.contains("mz-moved"); });
        if (!k.length) return;
        var h = Math.round(k[k.length - 1].getBoundingClientRect().bottom - body.getBoundingClientRect().top);
        if (Math.abs(h - (+body.dataset.mzH || 0)) > 4) soon();
      });
      [].forEach.call(body.children, function (e) { body._mzRO.observe(e); });
      body._mzRO.observe(body);
    }
  }


  /* etichetta del carosellino: colore della porta + nome della sezione che si sta visitando */
  function sectionLabel() {
    var lab = document.getElementById("showcaseLabel"); if (!lab) return;
    var sec = (location.pathname.match(/\/([^/]+)\/(?:index\.html)?$/) || [])[1]; if (!sec) return;
    if (sec === "viewer") sec = "history";
    var links = [].slice.call(document.querySelectorAll('.mla-mn-list a[href="../' + sec + '/index.html"]'));
    var a = links.filter(function (x) { return x.querySelector(".mla-mn-dot"); }).pop() || links[0]; if (!a) return;
    var gate = a.closest(".mla-mn-gate"), st = gate ? gate.getAttribute("style") || "" : "";
    var c = (st.match(/--c:\s*([^;]+)/) || [])[1] || "#8A3A1E", o = (st.match(/--o:\s*([^;]+)/) || [])[1];
    var ink = o && o !== "transparent" ? o : c;
    /* colore della porta disponibile a tutta la pagina (etichette sulle foto, ecc.) */
    document.documentElement.style.setProperty("--mz-door", c);
    document.documentElement.style.setProperty("--mz-door-ink", /F2C200/i.test(c) ? "#1E1A17" : "#fff");
    var nm = a.querySelector("[data-mla-en]"), name = nm ? nm.getAttribute("data-mla-" + (IT() ? "it" : "en")) : a.textContent.trim();
    if (lab.dataset.done === name) return;
    lab.dataset.done = name; lab.dataset.sec = name;
    lab.innerHTML = '<span class="mz-dot" style="background:' + c + (o && o !== "transparent" ? ";box-shadow:0 0 0 1.5px " + o : "") + '"></span>';
    var cur = document.createElement("span"); cur.className = "mz-cur"; cur.textContent = name;
    lab.appendChild(cur); lab.style.color = ink; lab.classList.add("mz-seclab");
    /* le altre sezioni della stessa porta, più piccole e cliccabili */
    var lang = IT() ? "it" : "en", sib = document.createElement("span"); sib.className = "mz-sib";
    if (gate) [].forEach.call(gate.querySelectorAll(".mla-mn-panel > ul > li > a"), function (x) {
      if (x === a || x.getAttribute("href") === a.getAttribute("href")) return;
      var n = x.querySelector("[data-mla-en]"), l = document.createElement("a");
      l.href = x.getAttribute("href"); if (x.target) { l.target = x.target; l.rel = "noopener"; }
      l.textContent = n ? n.getAttribute("data-mla-" + lang) : x.textContent.trim();
      sib.appendChild(l);
    });
    if (sib.children.length) lab.appendChild(sib);
  }
  new MutationObserver(function () { var l = document.getElementById("showcaseLabel"); if (l && !l.querySelector(".mz-dot")) l.dataset.done = ""; sectionLabel(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"], childList: true, subtree: true, characterData: false });
  addEventListener("DOMContentLoaded", sectionLabel); sectionLabel();

  /* collegamento alla Biblioteca Nazionale Centrale di Roma, in fondo alla colonna sinistra (risorsa esterna, nessuna affiliazione) */
  function bncr() {
    var rail = document.querySelector(".rail"); if (!rail) return;
    var it = IT(), a = rail.querySelector(".mz-bncr");
    if (!a) {
      a = document.createElement("a"); a.className = "mz-bncr"; a.href = "https://bncr.cultura.gov.it/";
      a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9 12 4l9 5M5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 20h18"/></svg><span><small></small><b>Biblioteca Nazionale Centrale di Roma</b></span><i aria-hidden="true">↗</i>';
      var tree = rail.querySelector(".tree, nav, .archive-tree");
      rail.appendChild(a);
    }
    a.querySelector("small").textContent = it ? "Per approfondire" : "Further research";
    a.title = it ? "Apre il sito della Biblioteca Nazionale Centrale di Roma" : "Opens the website of the National Central Library of Rome";
  }
  /* link consigliati: siti di musei, archivi e biblioteche digitali attinenti alla sezione (solo collegamenti esterni) */
  var L = {
    ans: ["https://numismatics.org/", "American Numismatic Society", "Collezioni e banche dati di monete", "Coin collections and databases"],
    bm: ["https://www.britishmuseum.org/collection", "British Museum", "La collezione online", "The online collection"],
    chre: ["https://chre.ashmus.ox.ac.uk/", "Coin Hoards of the Roman Empire", "Banca dati dei ripostigli, Oxford", "Hoard database, Oxford"],
    met: ["https://www.metmuseum.org/art/collection", "The Met", "La collezione online", "The online collection"],
    theoi: ["https://www.theoi.com/", "Theoi Project", "Fonti e immagini del mito greco", "Sources and images of Greek myth"],
    perseus: ["https://www.perseus.tufts.edu/hopper/", "Perseus Digital Library", "Testi classici greci e latini", "Greek and Latin classical texts"],
    vat: ["https://www.museivaticani.va/", "Musei Vaticani", "Il sito ufficiale", "Official website"],
    uffizi: ["https://www.uffizi.it/", "Gallerie degli Uffizi", "Il sito ufficiale", "Official website"],
    rmos: ["https://www.ravennamosaici.it/", "Ravenna Mosaici", "I monumenti paleocristiani", "The Early Christian monuments"],
    unesco: ["https://whc.unesco.org/en/list/788/", "UNESCO", "I monumenti paleocristiani di Ravenna", "Early Christian Monuments of Ravenna"],
    classis: ["https://www.classisravenna.it/", "Classis Ravenna", "Museo della città e del territorio", "Museum of the city and territory"],
    treccani: ["https://www.treccani.it/", "Treccani", "Enciclopedia e dizionari", "Encyclopaedia and dictionaries"],
    europeana: ["https://www.europeana.eu/", "Europeana", "Il patrimonio culturale europeo in rete", "Europe's cultural heritage online"],
    icult: ["https://www.internetculturale.it/", "Internet Culturale", "Le biblioteche italiane digitalizzate", "Italy's digitised libraries"]
  };
  var BY = {
    numismatics: ["ans", "bm", "chre", "met"], mythology: ["theoi", "perseus", "vat", "uffizi"],
    ravenna: ["rmos", "unesco", "classis", "europeana"], history: ["treccani", "europeana", "icult"], viewer: ["treccani", "europeana", "icult"],
    art: ["uffizi", "met", "vat", "europeana"], archaeology: ["bm", "met", "europeana", "perseus"], architecture: ["europeana", "unesco", "treccani"],
    poetry: ["icult", "perseus", "treccani"], literature: ["icult", "perseus", "treccani"], books: ["icult", "europeana", "treccani"],
    philosophy: ["perseus", "treccani", "icult"], gonzaga: ["treccani", "europeana", "icult"]
  };
  function consigli() {
    var rail = document.querySelector(".rail"); if (!rail) return;
    var sec = (location.pathname.match(/\/([^/]+)\/(?:index\.html)?$/) || [])[1] || "";
    var keys = BY[sec] || ["europeana", "icult", "treccani"], it = IT();
    var box = rail.querySelector(".mz-cons");
    if (!box) { box = document.createElement("nav"); box.className = "mz-cons"; rail.appendChild(box); }
    box.innerHTML = '<p class="mz-cons-k"></p>';
    box.querySelector(".mz-cons-k").textContent = it ? "Link consigliati" : "Recommended links";
    keys.forEach(function (k) {
      var d = L[k]; if (!d) return;
      var a = document.createElement("a"); a.href = d[0]; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = "<b></b><small></small>"; a.querySelector("b").textContent = d[1] + " ↗"; a.querySelector("small").textContent = it ? d[2] : d[3];
      box.appendChild(a);
    });
  }
  new MutationObserver(function () { consigli(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("DOMContentLoaded", consigli); setTimeout(consigli, 900);

  new MutationObserver(function () { bncr(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("DOMContentLoaded", bncr); setTimeout(bncr, 800);

  /* freccia «torna alla sezione» in fondo agli articoli lunghi */
  var homeBtn = null;
  function homeArrow() {
    var inArt = !!document.querySelector("#viewMain .article-wrap .art-body");
    var long = document.documentElement.scrollHeight > window.innerHeight * 2.2;
    if (!homeBtn) {
      homeBtn = document.createElement("button"); homeBtn.type = "button"; homeBtn.className = "mz-home";
      homeBtn.addEventListener("click", function () {
        var b = document.getElementById("btnBackIdx");
        if (b) b.click(); else location.hash = "";
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      document.body.appendChild(homeBtn);
    }
    var lab = document.querySelector("#showcaseLabel .mz-cur"), name = lab ? lab.textContent : "";
    homeBtn.innerHTML = '<span aria-hidden="true">↑</span><b></b>';
    homeBtn.querySelector("b").textContent = name || (IT() ? "Indice" : "Index");
    homeBtn.setAttribute("aria-label", (IT() ? "Torna all'indice della sezione " : "Back to the section index ") + name);
    homeBtn.classList.toggle("on", inArt && long && window.scrollY > window.innerHeight * 1.2);
  }
  addEventListener("scroll", function () { if (homeBtn) homeBtn.classList.toggle("on", !!document.querySelector("#viewMain .article-wrap .art-body") && document.documentElement.scrollHeight > window.innerHeight * 2.2 && window.scrollY > window.innerHeight * 1.2); else homeArrow(); }, { passive: true });
  addEventListener("hashchange", function () { setTimeout(homeArrow, 400); });

  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(layout, 120); }
  new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) if (m[i].target.id === "viewMain" || (m[i].target.closest && m[i].target.closest("#viewMain") && m[i].addedNodes.length)) { soon(); return; }
  }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("resize", soon);
  addEventListener("load", soon);
  document.addEventListener("load", function (e) { if (e.target.tagName === "IMG" && e.target.closest && e.target.closest("#viewMain")) soon(); }, true);
})();
