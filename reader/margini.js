/* MinervaLab Art — colonna laterale «da rivista» (18/12/2026)
   Su schermi larghi: gli elementi del margine si distribuiscono lungo tutto l'articolo, accanto al paragrafo
   a cui si riferiscono; le immagini «da margine» passano nella colonna; due frasi chiave dell'articolo
   compaiono come sottolineature. Su schermi stretti non cambia nulla. */
(function () {
  /* percorso delle immagini come nel viewer (riferimenti/ sta fuori da fase_a in locale, alla radice online) */
  function mzImg(rel) {
    if (!rel) return "";
    if (/^(https?:|data:|\.\.\/|\/)/.test(rel)) return rel;
    if (rel.indexOf("riferimenti/") === 0) return (/\/fase_a\//.test(location.pathname) ? "../../" : "../") + rel;
    return "../" + rel;
  }
  "use strict";
  var WIDE = 821;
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
    var STOPN = /^(National|English|British|French|German|Spanish|American|Concert|Concerto|Symphony|Sinfonia|Orchestra|Music|Musica|Hall|Sala|Section|Sezione|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|Hundred|Thousand|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Last|Greek|Greeks|Roman|Romans|Latin|Italian|Italy|Etruscan|Etruscans|Ancient|Classical|Modern|Middle|Great|Empire|Church|Museum|Century|Republic|Kingdom|North|South|East|West|Europe|European|World|Life|Death|Gods|Myth|Myths|Story|Stories|Women|Image|Images|Light|Night|Golden|Venus|Year|Years|Primo|Secondo|Terzo|Quarto|Greco|Greci|Romano|Romani|Latino|Italiano|Italia|Etrusco|Etruschi|Antico|Antica|Moderno|Grande|Impero|Chiesa|Museo|Secolo|Repubblica|Regno|Europa|Mondo|Vita|Morte|Storia|Storie|Donne|The|This|That|These|Those|There|Their|When|While|Where|Which|What|With|From|After|Before|Between|Under|Over|Into|Like|Read|Even|Only|Both|Each|Such|Then|Thus|Here|Questo|Questa|Quando|Mentre|Dove|Dopo|Prima|Anche|Nella|Nelle|Negli|Della|Delle|Degli|Dalla|Sulla|Come|Ogni|Tutto|Tutti|Secondo|Bibliography|Bibliografia|Sources|Fonti)$/;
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
        if (a.image) l.querySelector("img").src = mzImg(a.image).replace(/width=\d+/, "width=240");
        l.querySelector("span").textContent = ttl; box.appendChild(l);
      });
      if (pick.length) aside.appendChild(box);
      /* 7. link nel testo verso gli altri articoli della sezione, quando il testo nomina il loro soggetto */
      var GEN = /^(National|English|British|French|German|Spanish|American|Concert|Concerto|Symphony|Sinfonia|Orchestra|Music|Musica|Hall|Sala|Section|Sezione|Emperor|Imperatore|King|Pope|Papa|Duke|Duca|Medici|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|Hundred|Thousand|First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Last|Greek|Greeks|Roman|Romans|Latin|Italian|Italy|Etruscan|Etruscans|Ancient|Classical|Modern|Middle|Great|Empire|Church|Museum|Century|Republic|Kingdom|North|South|East|West|Europe|European|World|Life|Death|Gods|Myth|Myths|Story|Stories|Women|Image|Images|Light|Night|Golden|Venus|Year|Years|Primo|Secondo|Terzo|Quarto|Greco|Greci|Romano|Romani|Latino|Italiano|Italia|Etrusco|Etruschi|Antico|Antica|Moderno|Grande|Impero|Chiesa|Museo|Secolo|Repubblica|Regno|Europa|Mondo|Vita|Morte|Storia|Storie|Donne|The|And|Civic|Foundation|Cycle|World|Fire|Techne|Mask|Oracles|Introduction|Brief|Debate|Critical|History|Storia|Breve|Dibattito|Bibliografia|Bibliography|From|Between|Della|Delle|Nella|Città|City|Society|Società)$/;
      var linked = 0, USED = {};
      all.filter(function (x) { return x.section === cur.section && x.id !== cur.id; }).forEach(function (x) {
        if (linked >= 6) return;
        var ttl = it ? (x.title_it || x.title) : x.title;
        var keys = (ttl.replace(/^\d+\.\s*/, "").match(/[A-ZÀ-Ý][a-zà-ÿ']{4,}/g) || []).filter(function (w) { return !GEN.test(w); });
        for (var q = 0; q < keys.length; q++) {
          if (USED[keys[q]]) continue;
          if (wrapFirst(body, keys[q], "mz-link", "#/" + m[1] + "/" + x.id)) { USED[keys[q]] = 1; linked++; break; }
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
              if (USED[keys[q]]) continue;
              if (wrapFirst(body, keys[q], "mz-link mz-ext", S.page + "#/" + S.id + "/" + x.id)) {
                USED[keys[q]] = 1;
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
            if (a.image) { var im = document.createElement("img"); im.alt = ""; im.loading = "lazy"; im.src = mzImg(a.image).replace(/width=\d+/, "width=480"); l.querySelector(".mz-th").appendChild(im); }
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



  /* Menu a tendina «Dossier» (Sator 18/12 14:09 e 18:20): mesi → articoli del mese.
     Novembre 2026 = Dossier Ferrara (sezione dossier/); dicembre = dossier in corso sul sito. */
  function dossierMenu() {
    var top = [].slice.call(document.querySelectorAll(".mla-mn-list a.mla-mn-top")).filter(function (a) { return /^\s*Dossier\s*$/.test(a.textContent); })[0];
    if (!top || top.dataset.mzDos) return; top.dataset.mzDos = "1";
    var inSec = /\/fase_a\/|\/sezioni\//.test(location.pathname) || true;
    top.href = "../dossier/index.html"; top.removeAttribute("target"); top.removeAttribute("rel");
    var li = top.parentNode; li.classList.add("mz-dos");
    var box = document.createElement("div"); box.className = "mz-dos-panel"; li.appendChild(box);
    fetch("../dossier/indice.json").then(function (r) { return r.json(); }).then(function (d) {
      var it = IT(), chs = d.sections[0].chapters || [], h = "";
      function n(c) { return d.articles.filter(function (a) { return a.chapter === c.id; }).length; }
      [["dic-", it ? "Dicembre 2026 · Il Dossier Lorenzo" : "December 2026 · The Lorenzo Dossier", "dic-presentazione"],
       ["", it ? "Novembre 2026 · Il Dossier Ferrara" : "November 2026 · The Ferrara Dossier", "melpomene"]].forEach(function (m) {
        var mine = chs.filter(function (c) { return m[0] ? c.id.indexOf(m[0]) === 0 : c.id.indexOf("dic-") !== 0; });
        if (!mine.length) return;
        var tot = mine.reduce(function (s, c) { return s + n(c); }, 0);
        h += '<div class="mz-dos-m"><a class="mz-dos-mt" href="../dossier/index.html?chapter=' + m[2] + '">' + m[1] + " (" + tot + ")</a><ul>";
        mine.forEach(function (c) {
          var t = (it ? c.title_it : c.title_en).replace(/^(Dicembre|December) 2026 · /, "");
          h += '<li><a href="../dossier/index.html?chapter=' + c.id + '">' + t + " <small>(" + n(c) + ")</small></a></li>";
        });
        h += "</ul></div>";
      });
      box.innerHTML = h;
    }).catch(function () {});
  }
  new MutationObserver(function () { var t = document.querySelector(".mz-dos"); if (t) { t.querySelector(".mz-dos-panel").innerHTML = ""; delete t.querySelector("a").dataset.mzDos; t.querySelector(".mz-dos-panel").remove(); } dossierMenu(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("DOMContentLoaded", dossierMenu); setTimeout(dossierMenu, 300);


  /* Menu a tendina «Minerva» (Rivista, Sator 18/12 19:08): numero/mese → rubriche → articoli */
  function rivistaMenu() {
    var top = [].slice.call(document.querySelectorAll(".mla-mn-list a.mla-mn-top")).filter(function (a) { return /^\s*Minerva\s*$/.test(a.textContent); })[0];
    if (!top || top.dataset.mzRiv) return; top.dataset.mzRiv = "1";
    top.href = "../rivista/index.html"; top.removeAttribute("target"); top.removeAttribute("rel");
    var li = top.parentNode; li.classList.add("mz-dos", "mz-riv");
    var box = document.createElement("div"); box.className = "mz-dos-panel"; li.appendChild(box);
    fetch("../rivista/indice.json").then(function (r) { return r.json(); }).then(function (d) {
      var it = IT(), chs = d.sections[0].chapters || [], groups = {}, order = [], h = "";
      chs.forEach(function (c) { var k = c.id.split("-")[0]; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(c); });
      order.forEach(function (k) {
        var g = groups[k], first = g[0];
        var tot = d.articles.filter(function (a) { return a.chapter.indexOf(k + "-") === 0; }).length;
        h += '<div class="mz-dos-m"><a class="mz-dos-mt" href="../rivista/index.html?chapter=' + first.id + '">' + (it ? first.title_it : first.title_en) + " (" + tot + ")</a><ul>";
        g.slice(1).forEach(function (c) {
          var n = d.articles.filter(function (a) { return a.chapter === c.id; }).length;
          h += '<li><a href="../rivista/index.html?chapter=' + c.id + '">' + (it ? c.title_it : c.title_en).replace(/^N(o)?\. \d+ · /, "") + " <small>(" + n + ")</small></a></li>";
        });
        h += "</ul></div>";
      });
      box.innerHTML = h;
    }).catch(function () {});
  }
  new MutationObserver(function () { var t = document.querySelector(".mz-riv"); if (t) { t.querySelector(".mz-dos-panel").remove(); delete t.querySelector("a").dataset.mzRiv; } rivistaMenu(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("DOMContentLoaded", rivistaMenu); setTimeout(rivistaMenu, 300);

  /* etichetta del carosellino: colore della porta + nome della sezione che si sta visitando */
  function sectionLabel() {
    var lab = document.getElementById("showcaseLabel"); if (!lab) return;
    var sec = (location.pathname.match(/\/([^/]+)\/(?:index\.html)?$/) || [])[1]; if (!sec) return;
    if (sec === "viewer") sec = "history";
    var links = [].slice.call(document.querySelectorAll('.mla-mn-list a[href="../' + sec + '/index.html"]'));
    var a = links.filter(function (x) { return x.querySelector(".mla-mn-dot"); }).pop() || links[0];
    if (!a && (sec === "dossier" || sec === "rivista")) {  /* il Dossier non è dentro una porta: argento Pantone 877 C, come nel menu */
      a = document.createElement("a"); a.href = "../" + sec + "/index.html"; a.textContent = sec === "dossier" ? "Dossier" : "Minerva";
      var g0 = document.createElement("li"); g0.setAttribute("style", "--c:#8A8D8F"); g0.className = "mz-dos-gate"; g0.appendChild(a);
    }
    if (!a) return;
    var gate = a.closest(".mla-mn-gate"), st = gate ? gate.getAttribute("style") || "" : (a.parentNode && a.parentNode.getAttribute ? a.parentNode.getAttribute("style") || "" : "");
    var c = (st.match(/--c:\s*([^;]+)/) || [])[1] || "#8A3A1E", o = (st.match(/--o:\s*([^;]+)/) || [])[1];
    if (sec === "dossier") { c = "#8A8D8F"; o = "transparent"; }
    if (sec === "rivista") { c = "#8E44AD"; o = "transparent"; }
    var ink = o && o !== "transparent" ? o : c;
    /* nel menu in alto si vede quale porta si sta leggendo */
    [].forEach.call(document.querySelectorAll(".mla-mn-top.mz-here"), function (x) { x.classList.remove("mz-here"); });
    if (gate) { var top = gate.querySelector(".mla-mn-top"); if (top) top.classList.add("mz-here"); }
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
    icult: ["https://www.internetculturale.it/", "Internet Culturale", "Le biblioteche italiane digitalizzate", "Italy's digitised libraries"],
    imslp: ["https://imslp.org/", "IMSLP", "Partiture di pubblico dominio", "Public-domain scores"],
    rism: ["https://rism.info/", "RISM", "Repertorio internazionale delle fonti musicali", "International inventory of musical sources"],
    diamm: ["https://www.diamm.ac.uk/", "DIAMM", "Manoscritti musicali medievali e rinascimentali", "Medieval and Renaissance music manuscripts"],
    mbol: ["https://www.museibologna.it/musica/", "Museo della Musica di Bologna", "Strumenti, libri e ritratti di musicisti", "Instruments, books and portraits of musicians"],
    scala: ["https://www.teatroallascala.org/", "Teatro alla Scala", "Il sito ufficiale", "Official website"],
    mcin: ["https://www.museodelcinema.it/", "Museo Nazionale del Cinema", "Torino, Mole Antonelliana", "Turin, Mole Antonelliana"],
    cmil: ["https://www.cinetecamilano.it/", "Cineteca Milano", "Archivio e film restaurati", "Archive and restored films"],
    bl: ["https://www.bl.uk/", "British Library", "Manoscritti e collezioni", "Manuscripts and collections"],
    cisa: ["https://www.palladiomuseum.org/", "Centro Andrea Palladio", "Centro internazionale di studi di architettura, Vicenza", "International centre for architectural studies, Vicenza"],
    sanluca: ["https://www.accademiasanluca.it/", "Accademia di San Luca", "Roma, dal 1593: archivio e collezioni di architettura", "Rome, since 1593: architecture archive and collections"],
    biennale: ["https://www.labiennale.org/it/architettura", "La Biennale di Venezia", "Mostra internazionale di architettura", "International Architecture Exhibition"],
    maxxi: ["https://www.maxxi.art/", "MAXXI Architettura", "Roma, archivi e collezioni di architettura del Novecento", "Rome, 20th-century architecture archives"],
    cca: ["https://www.cca.qc.ca/", "Canadian Centre for Architecture", "Montréal, centro di ricerca e archivi", "Montreal, research centre and archives"],
    riba: ["https://www.architecture.com/", "RIBA", "Royal Institute of British Architects, biblioteca e collezioni", "Royal Institute of British Architects, library and collections"],
    avery: ["https://library.columbia.edu/libraries/avery.html", "Avery Library", "Columbia University, biblioteca di architettura", "Columbia University, architecture library"],
    sah: ["https://sah-archipedia.org/", "SAH Archipedia", "Society of Architectural Historians: edifici d'America", "Society of Architectural Historians: buildings of the US"],
    habs: ["https://www.loc.gov/pictures/collection/hh/", "HABS · Library of Congress", "Rilievi, disegni e foto di edifici storici americani", "Surveys, drawings and photographs of historic American buildings"],
    momaad: ["https://www.moma.org/collection/", "MoMA", "Collezione di architettura e design", "Architecture and design collection"],
    triennale: ["https://triennale.org/", "Triennale Milano", "Architettura, design e arti", "Architecture, design and the arts"]
  };
  var BY = {
    numismatics: ["ans", "bm", "chre", "met"], mythology: ["theoi", "perseus", "vat", "uffizi"],
    ravenna: ["rmos", "unesco", "classis", "europeana"], history: ["treccani", "europeana", "icult"], viewer: ["treccani", "europeana", "icult"],
    art: ["uffizi", "met", "vat", "europeana"], archaeology: ["bm", "met", "europeana", "perseus"], architecture: ["cisa", "sanluca", "biennale", "maxxi", "cca", "riba", "avery", "sah", "habs", "momaad"],
    poetry: ["icult", "perseus", "treccani"], literature: ["icult", "perseus", "treccani"], books: ["icult", "europeana", "treccani"],
    philosophy: ["perseus", "treccani", "icult"], gonzaga: ["treccani", "europeana", "icult"],
    music: ["imslp", "rism", "diamm", "mbol"], theatre: ["scala", "europeana", "treccani"], cinema: ["mcin", "cmil", "europeana"],
    comics: ["europeana", "bl", "treccani"]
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
  /* «Dalle altre sezioni»: tre articoli con miniatura dalle sezioni sorelle della stessa porta, scelti a caso */
  var SA = null;
  function sorelle() {
    var rail = document.querySelector(".rail"); if (!rail) return;
    var sec = (location.pathname.match(/\/([^/]+)\/(?:index\.html)?$/) || [])[1] || ""; if (sec === "viewer") sec = "history";
    var a = document.querySelector('.mla-mn-list a[href="../' + sec + '/index.html"]'), gate = a && a.closest(".mla-mn-gate");
    if (!gate) return;
    var sibs = [].map.call(gate.querySelectorAll(".mla-mn-panel > ul > li > a, .mla-mn-panel .sub a"), function (x) { return (x.getAttribute("href").match(/^\.\.\/([^/]+)\//) || [])[1]; })
      .filter(function (x) { return x && x !== sec; });
    (SA || (SA = fetch("../sezioni_articoli.json").then(function (r) { return r.json(); }))).then(function (G) {
      var it = IT(), pool = [];
      (G.sections || []).forEach(function (S) {
        if (sibs.indexOf(S.id) < 0) return;
        (S.articles || []).forEach(function (x) { if (x.image) pool.push({ S: S, x: x }); });
      });
      if (!pool.length) return;
      var box = rail.querySelector(".mz-sor");
      if (!box) {
        box = document.createElement("nav"); box.className = "mz-sor";
        for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
        var seen = {}, pick = pool.filter(function (o) { if (seen[o.S.id]) return false; seen[o.S.id] = 1; return true; }).slice(0, 3);
        box._pick = pick; rail.appendChild(box);
      }
      box.innerHTML = '<p class="mz-cons-k"></p>';
      box.querySelector("p").textContent = it ? "Dalle altre sezioni" : "From other sections";
      box._pick.forEach(function (o) {
        var img = mzImg(o.x.image);
        var l = document.createElement("a"); l.href = (o.S.page || ("../" + o.S.id + "/index.html")) + "#/" + o.S.id + "/" + o.x.id;
        l.innerHTML = '<img alt="" loading="lazy"><span><small></small><b></b></span>';
        l.querySelector("img").src = img.replace(/width=\d+/, "width=240");
        l.querySelector("small").textContent = it ? (o.S.title_it || o.S.title) : o.S.title;
        l.querySelector("b").textContent = it ? (o.x.title_it || o.x.title) : o.x.title;
        box.appendChild(l);
      });
    }).catch(function () {});
  }
  new MutationObserver(function () { sorelle(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("DOMContentLoaded", sorelle); setTimeout(sorelle, 1000);
  new MutationObserver(function () { consigli(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("DOMContentLoaded", consigli); setTimeout(consigli, 900);

  new MutationObserver(function () { bncr(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  addEventListener("DOMContentLoaded", bncr); setTimeout(bncr, 800);

  /* pallino colorato anche per Minerva (rivista) e Dossier nel menu in alto */
  function menuDots() {
    [].forEach.call(document.querySelectorAll(".mla-mn-list a.mla-mn-top"), function (a) {
      var t = a.textContent.trim().toLowerCase();
      if (t === "minerva") a.classList.add("mz-minerva");
      if (t === "dossier") a.classList.add("mz-dossier");
    });
  }
  addEventListener("DOMContentLoaded", menuDots); menuDots(); setTimeout(menuDots, 600);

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


  /* articoli che sono anche lezioni multimediali: pulsante «Segui la lezione» in cima all'articolo */
  var LEZ = { "smc-0001-lezione-1": { href: "../lezioni/player.html?id=SMC-0001", min: 28, voce_it: "voce sintetica (IA) e ascolti guidati", voce_en: "synthetic voice (AI) and guided listening" },
    "arc-0001-lecture-1": { href: "../lezioni/player.html?id=ARC-0001", min: 23, voce_it: "tre voci sintetiche (IA), visioni guidate, biografie e galleria", voce_en: "three synthetic voices (AI), guided viewings, biographies and gallery" } };
  function lezBtn() {
    var m = location.hash.match(/^#\/[^\/]+\/([^\/?#]+)/), w = document.querySelector("#viewMain .article-wrap");
    if (!w) return; var old = w.querySelector(".mz-lez"); var cfg = m && LEZ[m[1]];
    if (!cfg) { if (old) old.remove(); return; }
    var it = (document.documentElement.lang || "").indexOf("it") === 0;
    if (old && old.dataset.l === (it ? "it" : "en")) return; if (old) old.remove();
    var d = document.createElement("div"); d.className = "mz-lez"; d.dataset.l = it ? "it" : "en";
    d.innerHTML = '<span class="mz-lez-on"></span><a class="mz-lez-go"></a><small></small>';
    d.querySelector(".mz-lez-on").textContent = it ? "Stai leggendo l'articolo" : "You are reading the article";
    var a = d.querySelector(".mz-lez-go"); a.href = cfg.href + (it ? "&lang=it" : ""); a.textContent = (it ? "▶ Segui la lezione (" : "▶ Follow the lesson (") + cfg.min + " min)";
    d.querySelector("small").textContent = it ? cfg.voce_it : cfg.voce_en;
    var h = w.querySelector("h1, h2"); if (h && h.parentNode) h.parentNode.insertBefore(d, h.nextSibling); else w.insertBefore(d, w.firstChild);
  }
  addEventListener("hashchange", function () { setTimeout(lezBtn, 450); });

  /* home di sezione: carosellino → IMMAGINE GRANDE (primo articolo con foto) → miniature. Dove c'è il video (HV) vale il video. */
  function heroFeature() {
    var sec = (location.pathname.match(/\/([^/]+)\/(?:index\.html)?$/) || [])[1] || "";
    var main = document.getElementById("viewMain"); if (!main || HV[sec]) return;
    var old = main.querySelector(".mz-feat-wrap"), grid = main.querySelector(".idx-grid");
    if (main.querySelector(".article-wrap") || !grid) { if (old) old.remove(); return; }
    var cards = [].slice.call(grid.querySelectorAll(".icard")).filter(function (c) { var i = c.querySelector("img"); return i && i.getAttribute("src") && !/placeholder|blank/.test(i.getAttribute("src")); });
    if (!cards.length) { if (old) old.remove(); return; }
    var first = cards[0], a = first.querySelector("a"), key = a.getAttribute("href") + "|" + (IT() ? "it" : "en");
    if (old && old.dataset.k === key) return; if (old) old.remove();
    [].forEach.call(grid.querySelectorAll(".mz-feat-hidden"), function (c) { c.classList.remove("mz-feat-hidden"); }); first.classList.add("mz-feat-hidden");
    var wrap = document.createElement("section"); wrap.className = "mz-feat-wrap"; wrap.dataset.k = key;
    /* come nella pagina dell'articolo: striscia di miniature → occhiello e titolo → immagine grande */
    var strip = document.createElement("nav"); strip.className = "m8strip mz-feat-strip"; strip.innerHTML = '<p class="m8sk mz-feat-stk"></p><div class="m8sr"></div>';
    strip.querySelector(".mz-feat-stk").textContent = ((document.querySelector("#showcaseLabel .mz-cur") || {}).textContent || "") + (IT() ? " · tutti gli articoli" : " · all articles");
    cards.forEach(function (c) {
      var ca = c.querySelector("a"), ci = c.querySelector("img"), ch = c.querySelector("h2");
      var x = document.createElement("a"); x.className = "m8sc"; x.href = ca.getAttribute("href");
      x.innerHTML = '<span class="m8th"><img alt="" loading="lazy"></span><span class="m8st"></span>'; x.querySelector("img").src = ci.currentSrc || ci.src; x.querySelector(".m8st").textContent = ch ? ch.textContent : "";
      strip.querySelector(".m8sr").appendChild(x);
    });
    wrap.appendChild(strip);
    var hk = document.createElement("p"); hk.className = "art-kick mz-feat-kick"; hk.textContent = (first.querySelector(".kick") || {}).textContent || ""; wrap.appendChild(hk);
    var ht = document.createElement("h2"); ht.className = "art-title mz-feat-title"; var hta = document.createElement("a"); hta.href = a.getAttribute("href"); hta.textContent = (first.querySelector("h2") || {}).textContent || ""; ht.appendChild(hta); wrap.appendChild(ht);
    var f = document.createElement("div"); f.className = "mz-feat mz-hv-grid"; wrap.appendChild(f);
    var img = first.querySelector("img"), kick = first.querySelector(".kick"), h2 = first.querySelector("h2"), abs = first.querySelector(".abs");
    f.innerHTML = '<figure class="mz-herovideo mz-feat-fig"><a class="mz-hv-frame mz-feat-img"><img alt=""><span class="mz-hv-tag"></span></a><figcaption><span class="mz-feat-k"></span><b></b><p class="mz-hv-intro"></p><a class="mz-hv-art"></a></figcaption></figure><aside class="mz-hv-side mz-feat-side"></aside>';
    f.querySelector(".mz-feat-img").href = a.getAttribute("href");
    var fi = f.querySelector(".mz-feat-img img"); fi.src = img.currentSrc || img.src; fi.alt = img.alt || "";
    var tag = (document.querySelector("#showcaseLabel .mz-cur") || {}).textContent || (first.querySelector(".minilogo") || {}).textContent || "";
    f.querySelector(".mz-hv-tag").textContent = tag;
    f.querySelector(".mz-feat-k").remove(); f.querySelector("figcaption b").remove();
    f.querySelector(".mz-hv-intro").textContent = abs ? abs.textContent : "";
    var ar = f.querySelector(".mz-hv-art"); ar.href = a.getAttribute("href"); ar.textContent = IT() ? "Leggi l'articolo →" : "Read the article →";
    /* sotto l'immagine grande, accanto a «Da non perdere»: miniature degli articoli successivi */
    var th = document.createElement("div"); th.className = "mz-feat-thumbs";
    cards.slice(5, 11).forEach(function (c) {
      var ca = c.querySelector("a"), ci = c.querySelector("img"), ch = c.querySelector("h2"), ck = c.querySelector(".kick");
      var x = document.createElement("a"); x.href = ca.getAttribute("href");
      x.innerHTML = "<span class='mz-ft-i'><img alt='' loading='lazy'></span><small></small><span class='mz-ft-t'></span>";
      x.querySelector("img").src = ci.currentSrc || ci.src; x.querySelector("small").textContent = ck ? ck.textContent : ""; x.querySelector(".mz-ft-t").textContent = ch ? ch.textContent : "";
      th.appendChild(x);
    });
    /* (Sator 18:00) niente miniature extra: sotto l'immagine viene subito la griglia approvata */
    var side = f.querySelector(".mz-feat-side");
    var k = document.createElement("p"); k.className = "mz-feat-sk"; k.textContent = IT() ? "Da non perdere" : "Not to be missed"; side.appendChild(k);
    cards.slice(1, 5).forEach(function (c) {
      var ca = c.querySelector("a"), ci = c.querySelector("img"), ch = c.querySelector("h2");
      var x = document.createElement("a"); x.className = "mz-feat-mini"; x.href = ca.getAttribute("href");
      x.innerHTML = "<img alt='' loading='lazy'><span></span>"; x.querySelector("img").src = ci.currentSrc || ci.src; x.querySelector("span").textContent = ch ? ch.textContent : "";
      side.appendChild(x);
    });
    var h = main.querySelector("h1");
    if (h) { h.parentNode.insertBefore(wrap, h); h.classList.add("mz-hv-hide"); var nx = h.nextElementSibling; if (nx && nx.tagName === "P") nx.classList.add("mz-hv-hide"); }
    else grid.parentNode.insertBefore(wrap, grid);
  }
  /* video grande in apertura della home di sezione, al posto della foto (con firma: autori, luogo, licenza) */
  var HV = {
    music: {
      src: "https://upload.wikimedia.org/wikipedia/commons/1/11/The_Evergreen_Symphony_Orchestra_-_Haydn%27s_Symphony_No.104_in_D_major%2C_Hob.I-104_%28video%29.webm",
      poster: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/The_Evergreen_Symphony_Orchestra_-_Haydn%27s_Symphony_No.104_in_D_major%2C_Hob.I-104_%28video%29.webm/1280px-The_Evergreen_Symphony_Orchestra_-_Haydn%27s_Symphony_No.104_in_D_major%2C_Hob.I-104_%28video%29.webm.jpg",
      cover: "../img/video/haydn104_copertina.webp",
      t_it: "Haydn, Sinfonia n. 104 in re maggiore «London»", t_en: "Haydn, Symphony No. 104 in D major «London»",
      by_it: "The Evergreen Symphony Orchestra, National Concert Hall di Taipei, 2022", by_en: "The Evergreen Symphony Orchestra, National Concert Hall, Taipei, 2022",
      intro_it: ["Il video che apre la sezione Musica mostra un'orchestra al completo sul palco di una grande sala, con un organo monumentale alle spalle. È la Evergreen Symphony Orchestra che esegue la Sinfonia n. 104 in re maggiore di Franz Joseph Haydn, nota come «London», nella National Concert Hall di Taipei, nel 2022. Abbiamo scelto questo concerto perché riassume in mezz'ora quello che la sezione racconta: come la musica nasce dentro un luogo, un pubblico e un'occasione.", "Haydn la scrisse a Londra nel 1795, durante il secondo dei suoi soggiorni inglesi, e la diresse lui stesso al King's Theatre il 4 maggio di quell'anno, in una serata interamente dedicata alla sua musica. È la dodicesima e ultima delle sinfonie «londinesi», e anche l'ultima sinfonia della sua vita: dopo, Haydn non tornò più a questo genere, che aveva contribuito più di chiunque altro a definire."],
      intro_en: ["The video that opens the Music section shows a full orchestra on the stage of a large hall, with a monumental organ behind it. It is the Evergreen Symphony Orchestra performing Joseph Haydn's Symphony No. 104 in D major, known as the «London», at the National Concert Hall in Taipei in 2022. We chose this concert because in half an hour it sums up what this section is about: how music is born inside a place, an audience and an occasion.", "Haydn wrote it in London in 1795, during the second of his English stays, and conducted it himself at the King's Theatre on 4 May of that year, in an evening devoted entirely to his own music. It is the twelfth and last of the «London» symphonies, and the last symphony of his life: Haydn never returned to the genre he had done more than anyone to shape."],
      art: "#/music/haydn-104-in-concerto",
      side: [
        { k: "quote", it: "«Tutta la compagnia fu pienamente soddisfatta, e così pure io.»", en: "«The whole company was thoroughly pleased, and so was I.»", by_it: "Haydn, diario, 4 maggio 1795", by_en: "Haydn, diary, 4 May 1795" },
        { k: "img", src: "https://commons.wikimedia.org/wiki/Special:FilePath/John_Hoppner_(1758-1810)_-_Franz_Joseph_Haydn_(1732-1809)_-_RCIN_406987_-_Royal_Collection.jpg?width=600", it: "John Hoppner, ritratto di Haydn, Londra 1791", en: "John Hoppner, portrait of Haydn, London 1791" },
        { k: "facts", t_it: "La sinfonia in breve", t_en: "The symphony at a glance", it: ["Londra, King's Theatre, 4 maggio 1795", "Ultima delle 12 sinfonie «londinesi»", "Quattro movimenti, circa 30 minuti"], en: ["London, King's Theatre, 4 May 1795", "Last of the 12 «London» symphonies", "Four movements, about 30 minutes"] },
        { k: "img", src: "https://commons.wikimedia.org/wiki/Special:FilePath/Taipei_Taiwan_National-Concert-Hall-01.jpg?width=600", it: "La National Concert Hall di Taipei, 1987", en: "The National Concert Hall, Taipei, 1987" }
      ],
      lic: "Wikimedia Commons · CC BY 3.0", href: "https://commons.wikimedia.org/wiki/File:The_Evergreen_Symphony_Orchestra_-_Haydn%27s_Symphony_No.104_in_D_major,_Hob.I-104_(video).webm"
    }
  };
  function heroVideo() {
    var sec = (location.pathname.match(/\/([^/]+)\/(?:index\.html)?$/) || [])[1] || "";
    var cfg = HV[sec], main = document.getElementById("viewMain"); if (!cfg || !main) return;
    var inArt = !!main.querySelector(".article-wrap"), old = main.querySelector(".mz-hv-grid") || main.querySelector(".mz-herovideo");
    if (inArt) { if (old) old.remove(); return; }
    var it = IT();
    if (old && (old.dataset.lang || (old.querySelector(".mz-herovideo") || {}).dataset && old.querySelector(".mz-herovideo").dataset.lang) === (it ? "it" : "en")) return;
    if (old) old.remove();
    var h = main.querySelector("h1"); if (!h) return;
    var fig = document.createElement("figure"); fig.className = "mz-herovideo"; fig.dataset.lang = it ? "it" : "en";
    fig.innerHTML = '<div class="mz-hv-frame"><video controls playsinline preload="none"></video><button type="button" class="mz-hv-cover"><img alt=""><span class="mz-hv-play" aria-hidden="true"></span></button><span class="mz-hv-tag"></span></div><figcaption><b></b><span class="mz-hv-by"></span><a class="mz-hv-art"></a><a class="mz-hv-lic" target="_blank" rel="noopener"></a></figcaption>';
    var v = fig.querySelector("video"); v.src = cfg.src; v.poster = cfg.poster;
    var cov = fig.querySelector(".mz-hv-cover"), cimg = cov.querySelector("img");
    cimg.src = cfg.cover || cfg.poster;
    /* fotogramma vero del concerto come copertina: un secondo video, muto, va al minuto scelto e se ne disegna l'immagine */
    if (cfg.frameAt) {
      var pv = document.createElement("video"); pv.crossOrigin = "anonymous"; pv.muted = true; pv.preload = "metadata"; pv.src = cfg.src;
      pv.addEventListener("loadedmetadata", function () { try { pv.currentTime = Math.min(cfg.frameAt, (pv.duration || 600) - 5); } catch (e) {} });
      pv.addEventListener("seeked", function () {
        try {
          var cv = document.createElement("canvas"); cv.width = pv.videoWidth || 1280; cv.height = pv.videoHeight || 720;
          cv.getContext("2d").drawImage(pv, 0, 0, cv.width, cv.height);
          cimg.src = cv.toDataURL("image/jpeg", .86); cimg.classList.add("mz-frame");
        } catch (e) {}
        pv.removeAttribute("src"); pv.load();
      }, { once: true });
    }
    cov.setAttribute("aria-label", (it ? "Guarda: " : "Watch: ") + (it ? cfg.t_it : cfg.t_en));
    cov.addEventListener("click", function () { cov.remove(); v.play().catch(function () {}); });
    fig.querySelector(".mz-hv-tag").textContent = it ? "In concerto" : "In concert";
    fig.querySelector("b").textContent = it ? cfg.t_it : cfg.t_en;
    fig.querySelector(".mz-hv-by").textContent = it ? cfg.by_it : cfg.by_en;
    var a = fig.querySelector(".mz-hv-lic"); a.href = cfg.href; a.textContent = cfg.lic;
    if (/font=garamond/.test(location.search)) document.documentElement.classList.add("mz-garamond");
    var cap = fig.querySelector("figcaption"); (it ? cfg.intro_it : cfg.intro_en || []).forEach(function (t) { var p = document.createElement("p"); p.className = "mz-hv-intro"; p.textContent = t; cap.insertBefore(p, cap.querySelector(".mz-hv-art")); });
    var ar = fig.querySelector(".mz-hv-art"); if (cfg.art) { ar.href = cfg.art; ar.textContent = it ? "Leggi la storia di questo concerto →" : "Read the story of this concert →"; } else ar.remove();
    var wrapHV = fig;
    if (cfg.side) {
      wrapHV = document.createElement("div"); wrapHV.className = "mz-hv-grid";
      var side = document.createElement("aside"); side.className = "mz-hv-side";
      cfg.side.forEach(function (x) {
        var el;
        if (x.k === "quote") { el = document.createElement("figure"); el.className = "mz-hv-q"; el.innerHTML = "<blockquote></blockquote><figcaption></figcaption>"; el.querySelector("blockquote").textContent = it ? x.it : x.en; el.querySelector("figcaption").textContent = it ? x.by_it : x.by_en; }
        else if (x.k === "img") { el = document.createElement("figure"); el.className = "mz-hv-img"; el.innerHTML = '<img alt="" loading="lazy"><figcaption></figcaption>'; el.querySelector("img").src = x.src; el.querySelector("figcaption").textContent = it ? x.it : x.en; }
        else if (x.k === "facts") { el = document.createElement("div"); el.className = "mz-hv-facts"; el.innerHTML = "<p></p><ul></ul>"; el.querySelector("p").textContent = it ? x.t_it : x.t_en; (it ? x.it : x.en).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; el.querySelector("ul").appendChild(li); }); }
        if (el) side.appendChild(el);
      });
      wrapHV.appendChild(fig); wrapHV.appendChild(side);
    }
    h.parentNode.insertBefore(wrapHV, h);
    /* con il video in apertura non servono il titolo «… — Article Index» e la riga di spiegazione che seguono */
    h.classList.add("mz-hv-hide"); var nx = h.nextElementSibling; if (nx && nx.tagName === "P") nx.classList.add("mz-hv-hide");
  }
  new MutationObserver(function () { heroVideo(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(function () { layout(); heroVideo(); heroFeature(); lezBtn(); }, 120); }
  new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) if (m[i].target.id === "viewMain" || (m[i].target.closest && m[i].target.closest("#viewMain") && m[i].addedNodes.length)) { soon(); return; }
  }).observe(document.documentElement, { childList: true, subtree: true });
  addEventListener("resize", soon);
  addEventListener("load", soon);
  document.addEventListener("load", function (e) { if (e.target.tagName === "IMG" && e.target.closest && e.target.closest("#viewMain")) soon(); }, true);
})();
