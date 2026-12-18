(function () {
  "use strict";

  var state = {
    lang: "en",
    indice: null,
    contenuti: null,
    currentId: null,
    filterSection: "",
    filterChapter: "",
    filterSort: "order",
    query: "",
    showcaseIdx: 0,
    showcaseTimer: null,
    readingMode: false,
    podLang: "en",
    podRate: 1,
    audioEl: null,
    usingTTS: false,
    ttsPlaying: false,
  };

  var UI = {
    en: {
      indexTitle: "Architecture \u2014 Article Index",
      indexSub: "Browse by chapter on the left, filter by era or search by title and abstract.",
      treeHeading: "Archive Tree",
      allSections: "All sections",
      allChapters: "All chapters",
      sortDefault: "Editorial order",
      sortAsc: "Oldest first",
      sortDesc: "Most recent first",
      searchPh: "Search title or abstract…",
      showcaseLabel: "From MinervaLab Art",
      hideShowcase: "Hide",
      showShowcase: "Show showcase",
      openTree: "Index & filters",
      closeTree: "Close index",
      readingOn: "Reading mode",
      readingOff: "Exit reading mode",
      backIndex: "Back to index",
      listenLabel: "Listen to this article",
      aiVoice: "AI-generated voice",
      play: "Play",
      pause: "Pause",
      connected: "Connected readings & places",
      sources: "Sources",
      prevArt: "Previous in chapter",
      nextArt: "Next in chapter",
      noResults: "No articles match the current filters.",
      audioAvail: "Audio available",
      ferraraLink: "The Ferrara Dossier →",
    },
    it: {
      indexTitle: "Architettura — Indice degli articoli",
      indexSub: "Esplora per capitolo a sinistra, filtra per epoca o cerca su titolo e abstract.",
      treeHeading: "Albero dell’archivio",
      allSections: "Tutte le sezioni",
      allChapters: "Tutti i capitoli",
      sortDefault: "Ordine editoriale",
      sortAsc: "Dal più antico",
      sortDesc: "Dal più recente",
      searchPh: "Cerca titolo o abstract…",
      showcaseLabel: "Da MinervaLab Art",
      hideShowcase: "Nascondi",
      showShowcase: "Mostra vetrina",
      openTree: "Indice e filtri",
      closeTree: "Chiudi indice",
      readingOn: "Modalità lettura",
      readingOff: "Esci da lettura",
      backIndex: "Torna all’indice",
      listenLabel: "Ascolta questo articolo",
      aiVoice: "Voce generata con l’IA",
      play: "Ascolta",
      pause: "Pausa",
      connected: "Letture e luoghi collegati",
      sources: "Fonti",
      prevArt: "Precedente nel capitolo",
      nextArt: "Successivo nel capitolo",
      noResults: "Nessun articolo corrisponde ai filtri.",
      audioAvail: "Audio disponibile",
      ferraraLink: "Il Dossier Ferrara →",
    },
  };

  function t(key) {
    return (UI[state.lang] && UI[state.lang][key]) || UI.en[key] || key;
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function resolveAsset(rel) {
    if (!rel) return "";
    if (/^https?:\/\//.test(rel)) return rel;
    if (rel.startsWith("riferimenti/")) return "../" + rel;
    if (rel.startsWith("audio/")) return "../" + rel;
    return "../" + rel;
  }

  function stopAudio() {
    if (state.audioEl) {
      state.audioEl.pause();
      state.audioEl.src = "";
      state.audioEl = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    state.usingTTS = false;
    state.ttsPlaying = false;
  }

  /* Inline hyperlinks inside article body pointing to specific articles or sections */
  var INLINE_TARGETS = [
    { re: /\b(Julius Caesar|Giulio Cesare)\b/, href: "../viewer/index.html#/history/st-2027-03_roma", id: "st-2027-03_roma" },
    { re: /\b(Charlemagne|Carlo Magno)\b/, href: "../viewer/index.html#/history/st-rivista_p02_storia_italia", id: "st-rivista_p02_storia_italia" },
    { re: /\b(Vesuvius|Vesuvio)\b/, href: "../viewer/index.html#/history/st-rivista_p03_storia_europa", id: "st-rivista_p03_storia_europa" },
    { re: /\b(Venice|Venezia)\b/, href: "../viewer/index.html#/history/st-citta_venezia", id: "st-citta_venezia" },
    { re: /\b(Genoa|Genova)\b/, href: "../viewer/index.html#/history/st-citta_genova", id: "st-citta_genova" },
    { re: /\b(Naples|Napoli)\b/, href: "../viewer/index.html#/history/st-citta_napoli", id: "st-citta_napoli" },
    { re: /\b(Palermo)\b/, href: "../viewer/index.html#/history/st-citta_palermo", id: "st-citta_palermo" },
    { re: /\b(Amsterdam)\b/, href: "../viewer/index.html#/history/st-citta_amsterdam", id: "st-citta_amsterdam" },
    { re: /\b(Vienna)\b/, href: "../viewer/index.html#/history/st-citta_vienna", id: "st-citta_vienna" },
    { re: /\b(Forlì)\b/, href: "../viewer/index.html#/history/napoleone-forli-medaglia", id: "napoleone-forli-medaglia" },
    { re: /\b(Ferrara)\b/, href: "https://minervalabart.com/storia#st-dossier", id: "ferrara" },
  ];

  function linkifyParagraph(text, currentId) {
    var htmlStr = esc(text);
    var used = {};
    INLINE_TARGETS.forEach(function (rule) {
      if (rule.id === currentId || used[rule.id]) return;
      if (rule.re.test(htmlStr)) {
        used[rule.id] = true;
        var ext = rule.href.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
        htmlStr = htmlStr.replace(rule.re, '<a href="' + rule.href + '"' + ext + ">$1</a>");
      }
    });
    return htmlStr;
  }

  function renderShowcase() {
    var bar = document.getElementById("showcaseBar");
    var items = (state.indice && state.indice.showcase) || [];
    if (!bar || !items.length) return;

    var collapsed = localStorage.getItem("mla_showcase_collapsed") === "1";
    bar.classList.toggle("collapsed", collapsed);

    var item = items[state.showcaseIdx % items.length];
    var card = document.getElementById("showcaseCard");
    var img = document.getElementById("showcaseImg");
    var st = document.getElementById("showcaseTitle");
    var sx = document.getElementById("showcaseText");
    var dots = document.getElementById("showcaseDots");
    var toggle = document.getElementById("showcaseToggle");
    var label = document.getElementById("showcaseLabel");

    label.textContent = t("showcaseLabel");
    toggle.textContent = collapsed ? t("showShowcase") : t("hideShowcase");
    card.setAttribute("href", item.target);
    if (!item.target.startsWith("#")) {
      card.setAttribute("target", "_blank");
      card.setAttribute("rel", "noopener");
    } else {
      card.removeAttribute("target");
      card.removeAttribute("rel");
    }
    img.src = resolveAsset(item.image);
    img.alt = item.title;
    img.style.display = item.image ? "" : "none";
    st.textContent = item.title;
    sx.textContent = item.text || "";

    dots.innerHTML = items
      .map(function (_, i) {
        return '<button type="button" class="' + (i === state.showcaseIdx ? "on" : "") + '" aria-label="Slide ' + (i + 1) + '" data-sc="' + i + '"></button>';
      })
      .join("");
    dots.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.showcaseIdx = Number(b.getAttribute("data-sc"));
        renderShowcase();
      });
    });
  }

  function startShowcaseTimer() {
    if (state.showcaseTimer) clearInterval(state.showcaseTimer);
    state.showcaseTimer = setInterval(function () {
      var items = (state.indice && state.indice.showcase) || [];
      if (!items.length || localStorage.getItem("mla_showcase_collapsed") === "1" || state.readingMode) return;
      var card = document.getElementById("showcaseCard");
      if (card) card.classList.add("fade");
      setTimeout(function () {
        state.showcaseIdx = (state.showcaseIdx + 1) % items.length;
        renderShowcase();
        if (card) card.classList.remove("fade");
      }, 280);
    }, 7000);
  }

  function getFilteredArticles() {
    var list = (state.indice.articles || []).filter(function (a) {
      if (a.visible === false) return false;
      if (a.lang && a.lang !== state.lang) return false;
      if (state.filterSection && a.section !== state.filterSection) return false;
      if (state.filterChapter && a.chapter !== state.filterChapter) return false;
      if (state.query) {
        var q = state.query.toLowerCase();
        var hay = [a.title, a.title_it, a.abstract, a.abstract_it, a.date, a.kicker].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    if (state.filterSort === "asc") {
      list = list.slice().sort(function (a, b) {
        return String(a.sort_date || "").localeCompare(String(b.sort_date || ""));
      });
    } else if (state.filterSort === "desc") {
      list = list.slice().sort(function (a, b) {
        return String(b.sort_date || "").localeCompare(String(a.sort_date || ""));
      });
    }
    return list;
  }

  function renderTree() {
    var treeEl = document.getElementById("treeRoot");
    var filtered = getFilteredArticles();
    var byChap = {};
    filtered.forEach(function (a) {
      (byChap[a.chapter] = byChap[a.chapter] || []).push(a);
    });

    var htmlParts = [];
    state.indice.sections.forEach(function (sec) {
      var secTitle = state.lang === "it" ? sec.title_it : sec.title_en;
      var chapParts = [];
      sec.chapters.forEach(function (ch) {
        if (ch.visible === false) return;
        var list = byChap[ch.id] || [];
        if (!list.length) return;
        var chTitle = state.lang === "it" ? ch.title_it : ch.title_en;
        var hasActive = list.some(function (a) { return a.id === state.currentId; });
        var openAttr = hasActive || state.filterChapter === ch.id || state.query ? " open" : " open";
        var lis = list
          .map(function (a) {
            var ttl = state.lang === "it" ? (a.title_it || a.title) : a.title;
            var cls = a.id === state.currentId ? ' class="active"' : "";
            return '<li><a href="' + esc(a.viewer_url.indexOf("#/") === 0 ? a.viewer_url : a.url) + '"' + cls + ">" + esc(ttl) + "</a></li>";
          })
          .join("");
        chapParts.push(
          '<details' + openAttr + '><summary>' + esc(chTitle) + '</summary><ul class="tree-arts">' + lis + "</ul></details>"
        );
      });
      htmlParts.push(
        '<details open><summary>' + esc(secTitle) + '</summary><div class="tree-ch">' + chapParts.join("") + "</div></details>"
      );
    });

    
    treeEl.innerHTML = htmlParts.join("");
  }

  function renderIndexView() {
    stopAudio();
    document.body.classList.remove("reading-mode");
    state.readingMode = false;

    var main = document.getElementById("viewMain");
    var crumbs = document.getElementById("viewCrumbs");
    var tools = document.getElementById("viewTools");
    var sec = state.indice.sections[0];
    var secTitle = state.lang === "it" ? sec.title_it : sec.title_en;

    crumbs.innerHTML =
      '<a href="./index.html">' + esc(secTitle) + "</a>" +
      '<span aria-hidden="true">›</span><span>' + esc(t("treeHeading")) + "</span>";
    tools.innerHTML = "";

    var list = getFilteredArticles();
    if (!list.length) {
      main.innerHTML =
        '<div class="idx-head"><h1>' + esc(t("indexTitle")) + '</h1><p>' + esc(t("noResults")) + "</p></div>";
      return;
    }

    var cards = list
      .map(function (a) {
        var ttl = state.lang === "it" ? (a.title_it || a.title) : a.title;
        var abs = state.lang === "it" ? (a.abstract_it || a.abstract) : a.abstract;
        var fig = a.image
          ? '<figure><img src="' + esc(resolveAsset(a.image)) + '" alt="' + esc(ttl) + '" loading="lazy"><span class="minilogo" aria-hidden="true">ARCHITECTURE</span></figure>'
          : "";
        var audTag = a.audio && a.audio.en ? '<span class="audio-tag">♪ ' + esc(t("audioAvail")) + "</span>" : "";
        return (
          '<article class="icard"><a href="' + esc(a.viewer_url.indexOf("#/") === 0 ? a.viewer_url : a.url) + '"' + (a.viewer_url.indexOf("#/") === 0 ? "" : ' target="_top"') + '>' +
          fig +
          '<p class="kick">' + esc(a.kicker) + "</p>" +
          "<h2>" + esc(ttl) + "</h2>" +
          '<p class="abs">' + esc(abs) + "</p>" +
          audTag +
          "</a></article>"
        );
      })
      .join("");

    main.innerHTML =
      '<div class="idx-head"><h1>' + esc(t("indexTitle")) + "</h1><p>" + esc(t("indexSub")) + "</p></div>" +
      '<div class="idx-grid">' + cards + "</div>";
  }

  function mountPodcastPlayer(art, content) {
    var box = document.getElementById("podBox");
    if (!box) return;
    var playBtn = document.getElementById("podPlay");
    var prog = document.getElementById("podProg");
    var timeEl = document.getElementById("podTime");
    var langBtns = box.querySelectorAll("[data-pod-lang]");
    var rateBtns = box.querySelectorAll("[data-pod-rate]");

    state.podLang = state.lang;
    state.podRate = 1;

    function getSpeechPlain(lg) {
      var ttl = lg === "it" ? content.title_it : content.title_en;
      var blocks = lg === "it" ? content.blocks_it : content.blocks_en;
      return ttl + ". " + blocks.map(function (b) { return b.text; }).join(" ");
    }

    function loadTrack(autoplay) {
      stopAudio();
      var srcRel = state.podLang === "it" ? art.audio.it : art.audio.en;
      var audio = new Audio(resolveAsset(srcRel));
      audio.playbackRate = state.podRate;
      state.audioEl = audio;

      langBtns.forEach(function (b) {
        b.classList.toggle("on", b.getAttribute("data-pod-lang") === state.podLang);
      });
      rateBtns.forEach(function (b) {
        b.classList.toggle("on", Number(b.getAttribute("data-pod-rate")) === state.podRate);
      });
      playBtn.textContent = "▶ " + t("play");
      prog.value = 0;
      timeEl.textContent = "0:00 / 0:00";

      audio.addEventListener("loadedmetadata", function () {
        timeEl.textContent = "0:00 / " + fmtTime(audio.duration);
      });
      audio.addEventListener("timeupdate", function () {
        if (audio.duration) {
          prog.value = (audio.currentTime / audio.duration) * 100;
          timeEl.textContent = fmtTime(audio.currentTime) + " / " + fmtTime(audio.duration);
        }
      });
      audio.addEventListener("ended", function () {
        playBtn.textContent = "▶ " + t("play");
      });
      audio.addEventListener("error", function () {
        state.usingTTS = true;
      });
      if (autoplay) {
        audio.play().then(function () {
          playBtn.textContent = "❚❚ " + t("pause");
        }).catch(function () {
          state.usingTTS = true;
          playTTS();
        });
      }
    }

    function playTTS() {
      if (!window.speechSynthesis) return;
      if (state.ttsPlaying) {
        window.speechSynthesis.cancel();
        state.ttsPlaying = false;
        playBtn.textContent = "▶ " + t("play");
        return;
      }
      var utt = new SpeechSynthesisUtterance(getSpeechPlain(state.podLang));
      utt.lang = state.podLang === "it" ? "it-IT" : "en-GB";
      utt.rate = state.podRate;
      utt.onend = function () {
        state.ttsPlaying = false;
        playBtn.textContent = "▶ " + t("play");
      };
      state.ttsPlaying = true;
      playBtn.textContent = "❚❚ " + t("pause");
      window.speechSynthesis.speak(utt);
    }

    playBtn.addEventListener("click", function () {
      if (state.usingTTS) {
        playTTS();
        return;
      }
      if (!state.audioEl) loadTrack(true);
      else if (state.audioEl.paused) {
        state.audioEl.play().then(function () {
          playBtn.textContent = "❚❚ " + t("pause");
        }).catch(function () {
          state.usingTTS = true;
          playTTS();
        });
      } else {
        state.audioEl.pause();
        playBtn.textContent = "▶ " + t("play");
      }
    });

    prog.addEventListener("input", function () {
      if (state.audioEl && state.audioEl.duration) {
        state.audioEl.currentTime = (Number(prog.value) / 100) * state.audioEl.duration;
      }
    });

    langBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        state.podLang = b.getAttribute("data-pod-lang");
        loadTrack(false);
      });
    });

    rateBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        state.podRate = Number(b.getAttribute("data-pod-rate"));
        rateBtns.forEach(function (x) { x.classList.toggle("on", Number(x.getAttribute("data-pod-rate")) === state.podRate); });
        if (state.audioEl) state.audioEl.playbackRate = state.podRate;
      });
    });

    loadTrack(false);
  }

  function renderArticleView(id) {
    stopAudio();
    var art = (state.indice.articles || []).find(function (a) { return a.id === id; });
    if (!art) {
      state.currentId = null;
      renderIndexView();
      return;
    }
    var content = state.contenuti[id] || { title_en: art.title, title_it: art.title_it || art.title, abstract_en: art.abstract || "", abstract_it: art.abstract_it || "", blocks_en: [], blocks_it: [], sources_en: [], sources_it: [] };
    var sec = state.indice.sections[0];
    var chap = sec.chapters.find(function (c) { return c.id === art.chapter; });
    var chapArts = state.indice.articles.filter(function (a) { return a.chapter === art.chapter && a.visible !== false && (!a.lang || a.lang === state.lang); });
    var pos = chapArts.findIndex(function (a) { return a.id === id; });
    var prevA = pos > 0 ? chapArts[pos - 1] : null;
    var nextA = pos >= 0 && pos + 1 < chapArts.length ? chapArts[pos + 1] : null;

    var secTitle = state.lang === "it" ? sec.title_it : sec.title_en;
    var chapTitle = chap ? (state.lang === "it" ? chap.title_it : chap.title_en) : art.chapter;
    var title = state.lang === "it" ? (content.title_it || art.title) : (content.title_en || art.title);
    var lead = state.lang === "it" ? (content.abstract_it || art.abstract) : (content.abstract_en || art.abstract);
    var blocks = state.lang === "it" ? content.blocks_it : content.blocks_en;
    /* 17/12: se il primo paragrafo comincia come il sommario, il sommario non si ripete */
    (function () { var f = (blocks || []).find(function (b) { return b.type === "p" || !b.type; }); if (f && lead && f.text) { var l = String(lead).replace(/[\u2026.\s]+$/, "").slice(0, 60); if (l.length > 20 && f.text.indexOf(l) === 0) lead = ""; } })();
    var sources = state.lang === "it" ? content.sources_it : content.sources_en;

    document.getElementById("viewCrumbs").innerHTML =
      '<a href="./index.html">' + esc(secTitle) + "</a>" +
      '<span aria-hidden="true">›</span>' +
      '<a href="index.html?chapter=' + encodeURIComponent(art.chapter) + '">' + esc(chapTitle) + "</a>" +
      '<span aria-hidden="true">›</span><span>' + esc(title) + "</span>";

    document.getElementById("viewTools").innerHTML =
      '<button type="button" class="btn-ghost" id="btnBackIdx">' + esc(t("backIndex")) + "</button>" +
      '<button type="button" class="btn-ghost" id="btnReadMode">' + esc(state.readingMode ? t("readingOff") : t("readingOn")) + "</button>";

    document.getElementById("btnBackIdx").addEventListener("click", function () {
      location.hash = "";
    });
    document.getElementById("btnReadMode").addEventListener("click", function () {
      state.readingMode = !state.readingMode;
      document.body.classList.toggle("reading-mode", state.readingMode);
      document.getElementById("btnReadMode").textContent = state.readingMode ? t("readingOff") : t("readingOn");
    });

    var figHtml = art.image
      ? '<figure class="art-fig"><div class="frame"><img src="' + esc(resolveAsset(art.image)) + '" alt="' + esc(title) + '"><span class="minilogo" aria-hidden="true">ARCHITECTURE</span></div>' +
        ((state.lang === "it" ? (art.image_caption_it || art.image_caption) : art.image_caption) ? "<figcaption>" + esc(state.lang === "it" ? (art.image_caption_it || art.image_caption) : art.image_caption) + "</figcaption>" : "") + "</figure>"
      : "";

    var podHtml = "";
    if (art.audio && art.audio.en) {
      podHtml =
        '<div class="pod-box" id="podBox">' +
        '  <div class="pod-top">' +
        '    <span class="pod-label">♪ ' + esc(t("listenLabel")) + "</span>" +
        '    <span class="pod-ai">' + esc(t("aiVoice")) + "</span>" +
        "  </div>" +
        '  <div class="pod-ctrl">' +
        '    <button type="button" class="pod-play" id="podPlay">▶ ' + esc(t("play")) + "</button>" +
        '    <input type="range" class="pod-prog" id="podProg" min="0" max="100" value="0" aria-label="Audio progress">' +
        '    <span class="pod-time" id="podTime">0:00 / 0:00</span>' +
        '    <div class="pod-opts">' +
        '      <button type="button" class="pod-btn on" data-pod-lang="en">English</button>' +
        '      <button type="button" class="pod-btn" data-pod-lang="it">Italiano</button>' +
        '      <button type="button" class="pod-btn on" data-pod-rate="1">1×</button>' +
        '      <button type="button" class="pod-btn" data-pod-rate="1.25">1.25×</button>' +
        '      <button type="button" class="pod-btn" data-pod-rate="1.5">1.5×</button>' +
        "    </div>" +
        "  </div>" +
        "</div>";
    }

    var bodyHtml = blocks
      .map(function (b) {
        if (b.type === "img") return '<figure class="in-testo ' + (b.variant === "margine" ? "margine" : "rottura") + '"><img src="' + esc(resolveAsset(b.src)) + '" alt="' + esc(b.alt || b.cap || "") + '" loading="lazy"><figcaption>' + esc(b.cap || "") + (b.credit ? "<span>" + esc(b.credit) + "</span>" : "") + "</figcaption></figure>";
        if (b.type === "h2" || b.type === "h" || b.type === "h3") return "<h2>" + esc(b.text) + "</h2>";
        if (b.type === "verse") return '<p style="white-space:pre-line">' + esc(b.text) + "</p>";
        return "<p>" + linkifyParagraph(b.text, id) + "</p>";
      })
      .join("");

    var linksHtml = "";
    if (art.links && art.links.length) {
      var pills = art.links
        .map(function (lk) {
          var ext = lk.target.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
          return '<a class="link-pill" href="' + esc(lk.target) + '"' + ext + ">" + esc(lk.text) + "</a>";
        })
        .join("");
      linksHtml = '<section class="art-links"><h3>' + esc(t("connected")) + '</h3><div class="link-pills">' + pills + "</div></section>";
    }

    var srcHtml = "";
    if (sources && sources.length) {
      srcHtml =
        '<section class="art-sources"><h3>' + esc(t("sources")) + "</h3><ul>" +
        sources.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") +
        "</ul></section>";
    }


    /* v6: solo avanti/indietro, discreti */
    var routeOf = function (a) { return a.viewer_url && a.viewer_url.indexOf("#/") !== 0 ? a.viewer_url : "#/" + sec.id + "/" + a.id; };
    var navHtml =
      '<nav class="art-nav v6" aria-label="Article navigation">' +
      (prevA ? '<a class="pn prev" href="' + esc(routeOf(prevA)) + '" aria-label="' + esc(t("prevArt")) + '" title="' + esc(t("prevArt")) + '">«</a>' : '<span class="pn" aria-hidden="true"></span>') +
      (nextA ? '<a class="pn next" href="' + esc(routeOf(nextA)) + '" aria-label="' + esc(t("nextArt")) + '" title="' + esc(t("nextArt")) + '">»</a>' : '<span class="pn" aria-hidden="true"></span>') +
      "</nav>";


    document.getElementById("viewMain").innerHTML =
      '<article class="article-wrap">' +
      '  <p class="art-kick">' + esc(state.lang === "it" ? (art.kicker_it || art.kicker) : art.kicker) + "</p>" +
      '  <h1 class="art-title">' + esc(title) + "</h1>" +
      (lead ? '  <p class="art-lead">' + esc(lead) + "</p>" : "") +
      figHtml +
      podHtml +
      '  <div class="art-cols' + (sideHtml(id) ? " has-side" : "") + '"><div class="art-body">' + bodyHtml + "</div>" + sideHtml(id) + "</div>" +
      linksHtml +
      srcHtml +
      navHtml +
      "</article>";

    if (art.audio && art.audio.en) {
      mountPodcastPlayer(art, content);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  var SIDE = {};
  fetch("./laterali.json").then(function (r) { return r.json(); }).then(function (j) { SIDE = j || {}; if (state.currentId) syncRoute(); }).catch(function () {});
  function sideHtml(id) {
    var boxes = SIDE[id] || [];
    if (!boxes.length) return "";
    return '<aside class="art-aside" aria-label="Related images and notes">' + boxes.map(function (b) {
      if (b.type === "quote") {
        var qt = state.lang === "it" ? (b.text_it || b.text) : b.text;
        return '<figure class="side-box side-quote"><blockquote>' + esc(qt) + "</blockquote>" + (b.author ? "<figcaption>" + esc(state.lang === "it" && /^From this article/i.test(b.author) ? b.author.replace(/^From this article/i, "Dall\u2019articolo") : b.author) + "</figcaption>" : "") + "</figure>";
      }
      if (b.type === "bio") {
        return '<div class="side-box side-bio"><p class="side-k">' + (state.lang === "it" ? "Biografia" : "Biography") + '</p><p class="side-name">' + esc(b.name) + (b.dates ? ' <span>' + esc(b.dates) + "</span>" : "") + '</p><p class="side-text">' + esc(state.lang === "it" ? (b.text_it || b.text) : b.text) + "</p>" + (b.href ? '<a href="' + esc(b.href) + '">Read the article →</a>' : "") + (b.source_url ? '<a class="side-src" href="' + esc(b.source_url) + '" target="_blank" rel="noopener">' + (state.lang === "it" ? "Fonte" : "Source") + " ↗</a>" : "") + "</div>";
      }
      if (b.type === "video" && b.youtube) {
        var vt = state.lang === "it" ? (b.title_it || b.title) : b.title;
        return '<figure class="side-box mz-yt"><button type="button" class="mz-yt-play" data-yt="' + esc(b.youtube) + '" style="background-image:url(https://i.ytimg.com/vi/' + esc(b.youtube) + '/hqdefault.jpg)" aria-label="Play"><span>▶</span></button><figcaption><b>' + esc(vt) + "</b><span>" + esc((b.by || "") + (b.duration ? " · " + b.duration : "")) + " · YouTube" + (state.lang === "it" ? " · si carica solo quando premi play" : " · loads only when you press play") + "</span></figcaption></figure>";
      }
      var cap = state.lang === "it" ? (b.caption_it || b.caption) : b.caption;
      var inner = '<img src="' + esc(resolveAsset(b.img)) + '" alt="' + esc(cap) + '" loading="lazy">' +
        "<figcaption><b>" + esc(cap) + "</b>" + (b.credit ? "<span>" + esc(b.credit) + (b.source_url ? ' · <a href="' + esc(b.source_url) + '" target="_blank" rel="noopener">' + (state.lang === "it" ? "fonte" : "source") + "</a>" : "") + "</span>" : "") + "</figcaption>";
      return '<figure class="side-box">' + (b.href ? '<a href="' + esc(b.href) + '">' + inner + "</a>" : inner) + "</figure>";
    }).join("") + "</aside>";
  }

  var RAIL_MARGS = {
    "antiquity-middle-ages": [
      { img: "riferimenti/history_landing_v2/img/i36.jpg", title: "Temple of Neptune, Paestum", author: "Giovanni Battista Piranesi, 18th century" },
    ],
    "modern-age": [
      { img: "riferimenti/history_landing_v2/img/i28.webp", title: "Plan of Ferrara", author: "Historical engraving, c. 1600" },
    ],
    "contemporary-age": [
      { img: "riferimenti/history_landing_v2/img/i06.jpg", title: "Lamartine before the Hôtel de Ville", author: "Félix Philippoteaux, 1848" },
      { img: "riferimenti/history_landing_v2/img/i09.webp", title: "Proclamation of the German Empire", author: "Anton von Werner, 1871" },
    ],
    "cities-of-history": [
      { img: "riferimenti/history_landing_v2/img/i17.jpg", title: "Bird’s-eye View of Venice", author: "Jacopo de’ Barbari, 1500" },
      { img: "riferimenti/history_landing_v2/img/i37.webp", title: "Medal of Leonello d’Este", author: "Pisanello, 1444" },
    ],
    _default: [
      { img: "riferimenti/history_landing_v2/img/i36.jpg", title: "Temple of Neptune, Paestum", author: "Giovanni Battista Piranesi, 18th century" },
      { img: "riferimenti/history_landing_v2/img/i37.webp", title: "Medal of Leonello d’Este", author: "Pisanello, 1444" },
    ],
  };

  function renderRailMargs(chapterId) {
    var box = document.getElementById("railMargs");
    if (!box) return;
    var items = RAIL_MARGS[chapterId] || RAIL_MARGS._default;
    items = []; box.innerHTML = items
      .map(function (it) {
        return (
          '<figure class="rail-marg"><img src="' + esc(resolveAsset(it.img)) + '" alt="' + esc(it.title) + '" loading="lazy">' +
          "<figcaption><b>" + esc(it.title) + "</b><span>" + esc(it.author) + "</span></figcaption></figure>"
        );
      })
      .join("");
  }

  function syncRoute() {
    var m = location.hash.match(/^#\/architecture\/([^/?#]+)/);
    state.currentId = m ? decodeURIComponent(m[1]) : null;
    renderTree();
    if (state.currentId) {
      var art = (state.indice.articles || []).find(function (a) { return a.id === state.currentId; });
      renderRailMargs(art ? art.chapter : "");
      renderArticleView(state.currentId);
    } else {
      renderRailMargs(state.filterChapter || "");
      renderIndexView();
    }
    // Chiudi pannello mobile dopo selezione
    var rail = document.getElementById("rail");
    if (rail && window.innerWidth <= 900 && state.currentId) {
      rail.classList.remove("open");
    }
  }

  function populateFilterControls() {
    var secSel = document.getElementById("fSection");
    var chSel = document.getElementById("fChapter");
    var sortSel = document.getElementById("fSort");
    var searchIn = document.getElementById("fSearch");

    secSel.innerHTML =
      '<option value="">' + esc(t("allSections")) + "</option>" +
      state.indice.sections.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(state.lang === "it" ? s.title_it : s.title_en) + "</option>";
      }).join("");
    secSel.value = state.filterSection;

    chSel.innerHTML =
      '<option value="">' + esc(t("allChapters")) + "</option>" +
      state.indice.sections[0].chapters
        .filter(function (c) { return c.visible !== false; })
        .map(function (c) {
          return '<option value="' + esc(c.id) + '">' + esc(state.lang === "it" ? c.title_it : c.title_en) + "</option>";
        })
        .join("");
    chSel.value = state.filterChapter;

    sortSel.innerHTML =
      '<option value="order">' + esc(t("sortDefault")) + "</option>" +
      '<option value="asc">' + esc(t("sortAsc")) + "</option>" +
      '<option value="desc">' + esc(t("sortDesc")) + "</option>";
    sortSel.value = state.filterSort;

    searchIn.placeholder = t("searchPh");
    document.getElementById("treeHeading").textContent = t("treeHeading");
    document.getElementById("mobTreeBtn").textContent = t("openTree");
  }

  function bindEvents() {
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.lang = b.getAttribute("data-set-lang");
        document.documentElement.lang = state.lang;
        document.querySelectorAll("[data-set-lang]").forEach(function (x) {
          x.classList.toggle("on", x.getAttribute("data-set-lang") === state.lang);
        });
        populateFilterControls();
        renderShowcase();
        syncRoute();
      });
    });

    document.getElementById("showcaseToggle").addEventListener("click", function () {
      var next = localStorage.getItem("mla_showcase_collapsed") !== "1";
      localStorage.setItem("mla_showcase_collapsed", next ? "1" : "0");
      renderShowcase();
    });

    document.getElementById("fSection").addEventListener("change", function (e) {
      state.filterSection = e.target.value;
      renderTree();
      if (!state.currentId) renderIndexView();
    });
    document.getElementById("fChapter").addEventListener("change", function (e) {
      state.filterChapter = e.target.value;
      renderTree();
      renderRailMargs(state.filterChapter || "");
      if (!state.currentId) renderIndexView();
    });
    document.getElementById("fSort").addEventListener("change", function (e) {
      state.filterSort = e.target.value;
      renderTree();
      if (!state.currentId) renderIndexView();
    });
    document.getElementById("fSearch").addEventListener("input", function (e) {
      state.query = e.target.value.trim();
      renderTree();
      if (!state.currentId) renderIndexView();
    });

    document.getElementById("mobTreeBtn").addEventListener("click", function () {
      var rail = document.getElementById("rail");
      var isOpen = rail.classList.toggle("open");
      document.getElementById("mobTreeBtn").textContent = isOpen ? t("closeTree") : t("openTree");
    });

    window.addEventListener("hashchange", syncRoute);
  }

  Promise.all([
    fetch("./indice.json").then(function (r) { return r.json(); }),
    fetch("./contenuti.json").then(function (r) { return r.json(); }),
  ]).then(function (res) {
    state.indice = res[0];
    state.contenuti = res[1];
    var sp = new URLSearchParams(location.search);
    if (sp.get("showcase") === "0") localStorage.setItem("mla_showcase_collapsed", "1");
    else if (sp.get("showcase") === "1") localStorage.setItem("mla_showcase_collapsed", "0");
    if (sp.get("q")) {
      state.query = sp.get("q");
      var si = document.getElementById("fSearch");
      if (si) si.value = state.query;
    }
    if (sp.get("chapter")) state.filterChapter = sp.get("chapter");
    populateFilterControls();
    bindEvents();
    renderShowcase();
    startShowcaseTimer();
    syncRoute();
    if (sp.get("reading") === "1" && state.currentId) {
      state.readingMode = true;
      document.body.classList.add("reading-mode");
      var btn = document.getElementById("btnReadMode");
      if (btn) btn.textContent = t("readingOff");
    }
  });

  /* v7: filtri Archive Tree a cascata */
  function mlaCur() { return state.indice && state.indice.sections[0] ? state.indice.sections[0].id : ""; }
  var MLA_IDX = null;
  var mlaSelSection = null;
  var mlaOtherChapter = "";
  function mlaSec(id) { return MLA_IDX && MLA_IDX.sections.find(function (s) { return s.id === id; }); }
  function mlaArtHref(sec, a) {
    if (a.href && a.href.indexOf("#/") !== 0) return a.href;
    return (sec.id === mlaCur() ? "" : sec.page) + a.href;
  }
  function mlaFill() {
    var secSel = document.getElementById("fSection");
    var chSel = document.getElementById("fChapter");
    var sortSel = document.getElementById("fSort");
    if (!secSel || !chSel || !sortSel || !MLA_IDX) return;
    var cur = mlaCur();
    if (!mlaSelSection) mlaSelSection = cur;
    secSel.innerHTML =
      '<option value="">' + esc(t("allSections")) + "</option>" +
      MLA_IDX.sections.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.title) + "</option>"; }).join("");
    secSel.value = mlaSelSection;
    var sec = mlaSec(mlaSelSection);
    var html = '<option value="">' + esc(state.lang === "it" ? "Tutti gli articoli" : "All articles") + "</option>";
    if (sec) {
      var grouped = {};
      sec.articles.forEach(function (a) { if (a.lang && a.lang !== state.lang) return; (grouped[a.chapter] = grouped[a.chapter] || []).push(a); });
      var used = {};
      var addChap = function (cid, title) {
        var list = grouped[cid] || [];
        if (!list.length) return;
        used[cid] = true;
        html += '<option class="mla-chap" value="chap:' + esc(cid) + '" style="font-weight:700">\u25B8 ' + esc(title || sec.title) + "</option>";
        html += list.map(function (a) { return '<option value="art:' + esc(a.id) + '">&nbsp;&nbsp;&nbsp;' + esc(a.title) + "</option>"; }).join("");
      };
      (sec.chapters || []).forEach(function (c) { addChap(c.id, c.title); });
      Object.keys(grouped).forEach(function (cid) { if (!used[cid]) addChap(cid, cid); });
    }
    chSel.innerHTML = html;
    var sel = "";
    if (sec && sec.id === cur) {
      if (state.currentId) sel = "art:" + state.currentId;
      else if (state.filterChapter) sel = "chap:" + state.filterChapter;
    } else if (mlaOtherChapter) sel = "chap:" + mlaOtherChapter;
    chSel.value = sel;
    if (chSel.selectedIndex < 0) chSel.value = "";
    if (!sortSel.querySelector('option[value="magazine"]')) {
      sortSel.insertAdjacentHTML("beforeend", '<option value="magazine">Minerva Magazine</option><option value="dossier">Dossier</option>');
    }
  }
  function mlaShowGrid(chapter) {
    state.filterChapter = chapter || "";
    state.filterSection = "";
    if (state.currentId) { location.hash = ""; return; }
    renderTree();
    renderRailMargs(state.filterChapter || "");
    renderIndexView();
  }
  function mlaBind() {
    var secSel = document.getElementById("fSection");
    var chSel = document.getElementById("fChapter");
    var sortSel = document.getElementById("fSort");
    secSel.addEventListener("change", function (e) {
      e.stopImmediatePropagation();
      mlaSelSection = e.target.value || mlaCur();
      mlaOtherChapter = "";
      if (mlaSelSection === mlaCur()) mlaShowGrid("");
      mlaFill();
    }, true);
    chSel.addEventListener("change", function (e) {
      e.stopImmediatePropagation();
      var v = e.target.value;
      var sec = mlaSec(mlaSelSection || mlaCur());
      if (!sec) return;
      if (sec.id !== mlaCur()) {
        if (!v) { location.href = sec.page; return; }
        if (v.indexOf("chap:") === 0) { location.href = sec.page + "?chapter=" + encodeURIComponent(v.slice(5)); return; }
        var ao = sec.articles.find(function (a) { return a.id === v.slice(4); });
        if (ao) location.href = mlaArtHref(sec, ao);
        return;
      }
      if (!v) { mlaShowGrid(""); mlaFill(); return; }
      if (v.indexOf("chap:") === 0) { mlaShowGrid(v.slice(5)); mlaFill(); return; }
      var a = sec.articles.find(function (x) { return x.id === v.slice(4); });
      if (!a) return;
      var h = mlaArtHref(sec, a);
      if (h.indexOf("#/") === 0) location.hash = h; else location.href = h;
    }, true);
    sortSel.addEventListener("change", function (e) {
      var v = e.target.value;
      if (v === "magazine") { e.stopImmediatePropagation(); location.href = "../rivista/index.html"; }
      else if (v === "dossier") { e.stopImmediatePropagation(); location.href = "../dossier/index.html"; }
    }, true);
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.addEventListener("click", function () { setTimeout(mlaFill, 0); });
    });
    window.addEventListener("hashchange", function () { setTimeout(mlaFill, 0); });
  }
  (function waitIdx() {
    if (!state.indice) { setTimeout(waitIdx, 60); return; }
    fetch("../sezioni_articoli.json").then(function (r) { return r.json(); }).then(function (j) {
      MLA_IDX = j; mlaFill(); mlaBind();
    }).catch(function () {});
  })();


  /* v8: menu articoli con miniature + fila miniature del capitolo sopra l'articolo */
  var M8 = { idx: null, sec: null, open: false, active: -1, items: [] };
  function m8cur() { return state.indice && state.indice.sections[0] ? state.indice.sections[0].id : ""; }
  function m8img(src) {
    if (!src) return "";
    if (/^https?:\/\//.test(src)) return /commons\.wikimedia\.org\/wiki\/File:/.test(src) ? "" : src;
    if (src.indexOf("riferimenti/") === 0) return "../../" + src;
    return "../" + src;
  }
  function m8thumb(a, cls) {
    var src = m8img(a.image);
    var ini = esc((a.title || "?").replace(/^[^A-Za-zÀ-ÿ0-9]*/, "").charAt(0).toUpperCase() || "•");
    return '<span class="m8th ' + (cls || "") + '">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy" onerror="this.parentNode.classList.add(&#39;noimg&#39;);this.remove()">' : "") + '<i aria-hidden="true">' + ini + "</i></span>";
  }
  function m8secObj(id) { return M8.idx && M8.idx.sections.find(function (s) { return s.id === id; }); }
  function m8build() {
    var sel = document.getElementById("fChapter");
    if (!sel || document.getElementById("m8dd")) return;
    sel.classList.add("m8-hidden");
    sel.setAttribute("tabindex", "-1");
    sel.setAttribute("aria-hidden", "true");
    var dd = document.createElement("div");
    dd.className = "m8dd"; dd.id = "m8dd";
    dd.innerHTML = '<button type="button" class="m8btn" id="m8btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="m8list"><span id="m8lbl">All articles</span><span class="m8car" aria-hidden="true">▾</span></button>' +
      '<div class="m8list" id="m8list" role="listbox" tabindex="-1" aria-label="Chapters and articles" hidden></div>';
    sel.parentNode.insertBefore(dd, sel.nextSibling);
    var btn = document.getElementById("m8btn"), list = document.getElementById("m8list");
    btn.addEventListener("click", function () { M8.open ? m8close(true) : m8open(); });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") { e.preventDefault(); m8open(); }
    });
    list.addEventListener("keydown", m8keys);
    list.addEventListener("click", function (e) {
      var it = e.target.closest("[data-k]");
      if (it) m8choose(parseInt(it.getAttribute("data-k"), 10));
    });
    document.addEventListener("click", function (e) { if (M8.open && !dd.contains(e.target)) m8close(false); });
  }
  function m8open() {
    var list = document.getElementById("m8list"), btn = document.getElementById("m8btn");
    if (!list) return;
    M8.open = true; list.hidden = false; btn.setAttribute("aria-expanded", "true");
    var opts = list.querySelectorAll("[data-k]");
    var s = list.querySelector('[aria-selected="true"]') || opts[0];
    if (s) { M8.active = parseInt(s.getAttribute("data-k"), 10); m8focus(); }
    list.focus();
  }
  function m8close(refocus) {
    var list = document.getElementById("m8list"), btn = document.getElementById("m8btn");
    if (!list) return;
    M8.open = false; list.hidden = true; btn.setAttribute("aria-expanded", "false");
    if (refocus) btn.focus();
  }
  function m8focus() {
    var list = document.getElementById("m8list");
    var el = list.querySelector('[data-k="' + M8.active + '"]');
    list.querySelectorAll("[data-k]").forEach(function (o) { o.classList.toggle("focus", o === el); });
    if (el) { list.setAttribute("aria-activedescendant", el.id); el.scrollIntoView({ block: "nearest" }); }
  }
  function m8keys(e) {
    var n = M8.items.length;
    if (e.key === "Escape") { e.preventDefault(); m8close(true); return; }
    if (e.key === "Tab") { m8close(false); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); M8.active = Math.min(n - 1, M8.active + 1); m8focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); M8.active = Math.max(0, M8.active - 1); m8focus(); }
    else if (e.key === "Home") { e.preventDefault(); M8.active = 0; m8focus(); }
    else if (e.key === "End") { e.preventDefault(); M8.active = n - 1; m8focus(); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); m8choose(M8.active); }
  }
  function m8choose(k) {
    var it = M8.items[k];
    if (!it) return;
    m8close(true);
    var secSel = document.getElementById("fSection");
    var secId = (secSel && secSel.value) || m8cur();
    var sec = m8secObj(secId);
    if (!sec) return;
    var same = sec.id === m8cur();
    if (it.kind === "all") {
      if (same) m8grid(""); else location.href = sec.page;
      return;
    }
    if (it.kind === "chap") {
      if (same) m8grid(it.chapter); else location.href = sec.page + "?chapter=" + encodeURIComponent(it.chapter);
      return;
    }
    var a = it.article;
    try { sessionStorage.setItem("m8chap", sec.id + "|" + a.chapter); } catch (x) {}
    if (a.href && a.href.indexOf("#/") !== 0) { location.href = a.href; return; }
    if (same) location.hash = a.href; else location.href = sec.page + a.href;
  }
  function m8grid(chapter) {
    state.filterChapter = chapter || "";
    state.filterSection = "";
    if (state.currentId) { location.hash = ""; setTimeout(function () { m8grid(chapter); }, 0); return; }
    renderTree();
    renderRailMargs(state.filterChapter || "");
    renderIndexView();
    m8render();
  }
  function m8render() {
    var list = document.getElementById("m8list");
    if (!list || !M8.idx) return;
    var secSel = document.getElementById("fSection");
    var secId = (secSel && secSel.value) || m8cur();
    var sec = m8secObj(secId);
    if (!sec) return;
    var cur = m8cur();
    var items = [{ kind: "all", label: state.lang === "it" ? "Tutti gli articoli" : "All articles" }];
    var grouped = {};
    sec.articles.forEach(function (a) { (grouped[a.chapter] = grouped[a.chapter] || []).push(a); });
    var used = {};
    var addC = function (cid, title) {
      var l = grouped[cid] || [];
      if (!l.length) return;
      used[cid] = true;
      items.push({ kind: "chap", chapter: cid, label: title || sec.title });
      l.forEach(function (a) { items.push({ kind: "art", article: a, label: state.lang === "it" ? (a.title_it || a.title) : a.title }); });
    };
    (sec.chapters || []).forEach(function (c) { addC(c.id, c.title); });
    Object.keys(grouped).forEach(function (cid) { if (!used[cid]) addC(cid, cid); });
    M8.items = items;
    var selKey = "";
    if (sec.id === cur) {
      if (state.currentId) selKey = "art:" + state.currentId;
      else if (state.filterChapter) selKey = "chap:" + state.filterChapter;
    }
    var lbl = items[0].label;
    list.innerHTML = items.map(function (it, k) {
      var key = it.kind === "art" ? "art:" + it.article.id : it.kind === "chap" ? "chap:" + it.chapter : "";
      var on = key && key === selKey;
      if (on) lbl = it.label;
      return '<div role="option" id="m8o' + k + '" data-k="' + k + '" aria-selected="' + (on ? "true" : "false") + '" class="m8it m8-' + it.kind + (on ? " on" : "") + '">' +
        (it.kind === "art" ? m8thumb(it.article) : "") + '<span class="m8t">' + (it.kind === "chap" ? "\u25B8 " : "") + esc(it.label) + "</span></div>";
    }).join("");
    document.getElementById("m8lbl").textContent = lbl;
  }
  function m8strip() {
    var old = document.getElementById("m8strip");
    if (old) old.remove();
    if (!state.currentId || !state.indice) return;
    var art = (state.indice.articles || []).find(function (a) { return a.id === state.currentId; });
    if (!art) return;
    var chap = state.filterChapter || art.chapter;
    var sec = state.indice.sections[0];
    var list = state.indice.articles.filter(function (a) { return a.chapter === chap && a.visible !== false && (!a.lang || a.lang === state.lang); });
    if (list.length < 2) return;
    var ch = (sec.chapters || []).find(function (c) { return c.id === chap; });
    var sid = m8cur();
    var html = '<nav class="m8strip" id="m8strip" aria-label="Articles in this chapter"><p class="m8sk">' + esc(ch ? (state.lang === "it" ? ch.title_it : ch.title_en) : "") + '</p><div class="m8sr">' +
      list.map(function (a) {
        var on = a.id === art.id;
        var local = !(a.viewer_url && a.viewer_url.indexOf("#/") !== 0);
        var href = local ? "#/" + sid + "/" + a.id : a.viewer_url;
        var ttl = state.lang === "it" ? (a.title_it || a.title) : a.title;
        var imgSrc = m8img(a.image);
        if (!imgSrc) {
          return '<a class="m8sc m8-textonly' + (on ? " on" : "") + '" href="' + esc(href) + '"' + (on ? ' aria-current="page"' : "") + ' data-chap="' + esc(chap) + '">' +
            (on ? '<span class="m8rd">Reading</span>' : "") + '<span class="m8st">' + esc(ttl) + "</span></a>";
        }
        return '<a class="m8sc' + (on ? " on" : "") + '" href="' + esc(href) + '"' + (on ? ' aria-current="page"' : "") + ' data-chap="' + esc(chap) + '">' +
          '<span class="m8th"><img src="' + esc(imgSrc) + '" alt="" loading="lazy" onerror="var p=this.closest(&#39;.m8sc&#39;);this.parentNode.remove();if(p)p.classList.add(&#39;m8-textonly&#39;);"></span>' +
          (on ? '<span class="m8rd">Reading</span>' : "") + '<span class="m8st">' + esc(ttl) + "</span></a>";
      }).join("") + "</div></nav>";
    /* Sator 17/12 16:48: le miniature del capitolo vanno SOPRA il titolo del quadro */
    var top = document.querySelector("#viewMain .art-kick") || document.querySelector("#viewMain .art-title");
    if (top) top.insertAdjacentHTML("beforebegin", html);
    else { var lead = document.querySelector("#viewMain .art-lead"); if (lead) lead.insertAdjacentHTML("afterend", html); }
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest(".m8sc");
    if (c) { state.filterChapter = c.getAttribute("data-chap") || ""; }
  }, true);
  (function m8wait() {
    if (!state.indice) { setTimeout(m8wait, 60); return; }
    fetch("../sezioni_articoli.json").then(function (r) { return r.json(); }).then(function (j) {
      M8.idx = j;
      m8build();
      var secSel = document.getElementById("fSection");
      if (secSel) secSel.addEventListener("change", function () { setTimeout(m8render, 0); });
      document.querySelectorAll("[data-set-lang]").forEach(function (b) { b.addEventListener("click", function () { setTimeout(function () { m8render(); m8strip(); }, 0); }); });
      window.addEventListener("hashchange", function () { setTimeout(function () { m8render(); m8strip(); }, 30); });
      m8render(); m8strip();
    }).catch(function () {});
  })();


  /* v9: layout adattivo dell'articolo (colonna destra solo con almeno 2 elementi) */
  function m9apply() {
    var wrap = document.querySelector("#viewMain .article-wrap");
    if (!wrap || wrap.getAttribute("data-m9")) return;
    wrap.setAttribute("data-m9", "1");
    var cols = wrap.querySelector(".art-cols");
    var aside = wrap.querySelector(".art-aside");
    var n = aside ? aside.querySelectorAll(".side-box").length : 0;
    if (n >= 2) { wrap.classList.add("m9-side"); return; }
    if (aside) aside.remove();
    if (cols) cols.classList.remove("has-side");
    wrap.classList.add("m9-wide");
    var img = wrap.querySelector(".art-fig img");
    if (img) {
      var fit = function () {
        if (!img.naturalWidth) return;
        img.style.maxWidth = ""; /* img intera: vale il CSS max-width:100% */
        img.style.maxHeight = "none"; /* img intera */
        var frame = img.closest(".frame");
        if (frame && img.naturalWidth < frame.clientWidth - 2) frame.classList.add("m9-small");
      };
      if (img.complete) fit(); else img.addEventListener("load", fit);
    }
  }
  (function m9watch() {
    var vm = document.getElementById("viewMain");
    if (!vm) { setTimeout(m9watch, 60); return; }
    new MutationObserver(function () { m9apply(); }).observe(vm, { childList: true });
    m9apply();
  })();



  /* v10: Reader universale, Audio 2 livelli (MP3 Piper -> Web Speech API), -15/+15s, Predisposizione Corsi */
  (function mlaV10Init() {
    var V10 = { ttsChunks: [], ttsIdx: 0, ttsPlaying: false, curMode: "tts" };

    function v10SecId() {
      return (state.indice && state.indice.sections && state.indice.sections[0] && state.indice.sections[0].id) || "";
    }

    function v10ChapOf(art) {
      if (!art || !state.indice || !state.indice.sections || !state.indice.sections[0]) return null;
      return (state.indice.sections[0].chapters || []).find(function (c) { return c.id === art.chapter; }) || null;
    }

    function v10LessonMeta(art) {
      var ch = v10ChapOf(art);
      if (!ch || ch.tipo !== "course") return { isCourse: false, num: 0, gated: false, duration: "" };
      var list = (state.indice.articles || []).filter(function (a) { return a.chapter === art.chapter && a.visible !== false && (!a.lang || a.lang === state.lang); });
      var pos = list.findIndex(function (a) { return a.id === art.id; });
      return {
        isCourse: true,
        num: pos >= 0 ? pos + 1 : 1,
        gated: pos >= 3,
        duration: art.duration || "",
      };
    }

    function v10Split(text) {
      var clean = String(text || "").replace(/\s+/g, " ").trim();
      if (!clean) return [];
      return (clean.match(/[^.!?…]+[.!?…]*\s*/g) || [clean]).map(function (s) { return s.trim(); }).filter(Boolean);
    }

    function v10LookupAudio(art) {
      if (art && art.audio && (art.audio.en || art.audio.it)) return art.audio;
      if (window.MLAReader && typeof window.MLAReader.lookupAudio === "function") {
        return window.MLAReader.lookupAudio(v10SecId(), art && art.id);
      }
      return null;
    }

    function v10StopLocal() {
      stopAudio();
      V10.ttsPlaying = false;
      V10.ttsIdx = 0;
    }
    window.MLA_VIEWER_STOP_AUDIO = v10StopLocal;

    window.MLA_VIEWER_GET_ARTICLE = function () {
      if (!state.currentId || !state.indice || !state.contenuti) return null;
      var art = (state.indice.articles || []).find(function (a) { return a.id === state.currentId; });
      if (!art) return null;
      var c = state.contenuti[art.id] || {};
      var ch = v10ChapOf(art);
      var lm = v10LessonMeta(art);
      return {
        sectionId: v10SecId(),
        articleId: art.id,
        kicker: art.kicker || (ch ? (state.lang === "it" ? ch.title_it : ch.title_en) : ""),
        title_en: c.title_en || art.title,
        title_it: c.title_it || art.title_it || c.title_en || art.title,
        lead_en: c.abstract_en || art.abstract || "",
        lead_it: c.abstract_it || art.abstract_it || "",
        image: art.image || "",
        image_caption: art.image_caption || "",
        blocks_en: c.blocks_en || [],
        blocks_it: c.blocks_it || [],
        audio: v10LookupAudio(art),
        gated: lm.gated,
        lessonNum: lm.num,
      };
    };

    /* Enhance Archive Tree & m8strip & index cards with Lesson 1, 2, 3… labels for tipo:"course" chapters */
    function v10DecorateCourses() {
      if (!state.indice || !state.indice.sections || !state.indice.sections[0]) return;
      var isIt = state.lang === "it";
      var courseChaps = {};
      (state.indice.sections[0].chapters || []).forEach(function (c) {
        if (c.tipo === "course") courseChaps[c.id] = true;
      });
      if (!Object.keys(courseChaps).length) return;

      var byChap = {};
      (state.indice.articles || []).forEach(function (a) {
        if (a.visible === false || !courseChaps[a.chapter] || (a.lang && a.lang !== state.lang)) return;
        (byChap[a.chapter] = byChap[a.chapter] || []).push(a);
      });
      var numMap = {};
      Object.keys(byChap).forEach(function (cid) {
        byChap[cid].forEach(function (a, i) { numMap[a.id] = { n: i + 1, dur: a.duration || "" }; });
      });

      /* Tree links */
      document.querySelectorAll("#treeRoot .tree-arts a").forEach(function (aEl) {
        if (aEl.getAttribute("data-v10c")) return;
        var m = (aEl.getAttribute("href") || "").match(/#\/[^/]+\/([^/?#]+)/);
        if (!m) return;
        var info = numMap[decodeURIComponent(m[1])];
        if (!info) return;
        aEl.setAttribute("data-v10c", "1");
        var lbl = (isIt ? "Lezione " : "Lesson ") + info.n + (info.dur ? " · " + info.dur : "");
        var lock = info.n >= 4 ? '<span class="mla-lesson-lock" title="Sign in">🔒</span>' : "";
        aEl.innerHTML = '<span class="mla-lesson-badge">' + esc(lbl) + "</span>" + aEl.innerHTML + lock;
      });

      /* Chapter thumbnail strip (m8strip) */
      document.querySelectorAll("#m8strip .m8sc").forEach(function (aEl) {
        if (aEl.getAttribute("data-v10c")) return;
        var m = (aEl.getAttribute("href") || "").match(/#\/[^/]+\/([^/?#]+)/);
        if (!m) return;
        var info = numMap[decodeURIComponent(m[1])];
        if (!info) return;
        aEl.setAttribute("data-v10c", "1");
        var st = aEl.querySelector(".m8st");
        if (st) st.textContent = (isIt ? "L" : "L") + info.n + " · " + st.textContent;
      });

      /* Index grid cards */
      document.querySelectorAll("#viewMain .icard a").forEach(function (aEl) {
        if (aEl.getAttribute("data-v10c")) return;
        var m = (aEl.getAttribute("href") || "").match(/#\/[^/]+\/([^/?#]+)/);
        if (!m) return;
        var info = numMap[decodeURIComponent(m[1])];
        if (!info) return;
        aEl.setAttribute("data-v10c", "1");
        var kick = aEl.querySelector(".kick");
        if (kick) {
          var lbl = (isIt ? "Lezione " : "Lesson ") + info.n + (info.dur ? " · " + info.dur : "") + (info.n >= 4 ? " · Sign in" : "");
          kick.innerHTML = '<span class="mla-lesson-badge">' + esc(lbl) + "</span>" + kick.innerHTML;
        }
      });
    }

    /* Enhance current article view: universal 2-level podcast player, course lesson badge/gate, .rd-btn, Reading mode */
    function v10EnhanceArticle() {
      var wrap = document.querySelector("#viewMain .article-wrap");
      if (!wrap || wrap.getAttribute("data-v10")) return;
      if (!state.currentId || !state.indice || !state.contenuti) return;
      var art = (state.indice.articles || []).find(function (a) { return a.id === state.currentId; });
      if (!art) return;
      wrap.setAttribute("data-v10", "1");

      var content = state.contenuti[art.id] || {};
      var isIt = state.lang === "it";
      var lm = v10LessonMeta(art);
      var blocks = isIt ? (content.blocks_it && content.blocks_it.length ? content.blocks_it : content.blocks_en)
                        : (content.blocks_en && content.blocks_en.length ? content.blocks_en : content.blocks_it);
      var hasText = Boolean(blocks && blocks.length);

      /* Wire toolbar Reading Mode button to unified global Reader */
      var btnRm = document.getElementById("btnReadMode");
      if (btnRm && !btnRm.getAttribute("data-v10rm")) {
        btnRm.setAttribute("data-v10rm", "1");
        btnRm.onclick = function (e) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (window.MLAReader) window.MLAReader.toggle();
        };
      }

      /* Course lesson badge in kicker */
      if (lm.isCourse) {
        var kickEl = wrap.querySelector(".art-kick");
        if (kickEl && !kickEl.querySelector(".mla-lesson-badge")) {
          var lbl = (isIt ? "Lezione " : "Lesson ") + lm.num + (lm.duration ? " · " + lm.duration : "");
          kickEl.innerHTML = '<span class="mla-lesson-badge">' + esc(lbl) + "</span> " + kickEl.innerHTML;
        }
      }

      /* Hub Visitor Rule: Lesson 4+ shows discreet Sign in placeholder, gates body & audio */
      if (lm.gated) {
        var oldPod = wrap.querySelector("#podBox");
        if (oldPod) oldPod.remove();
        var bodyCol = wrap.querySelector(".art-body");
        if (bodyCol) {
          bodyCol.innerHTML =
            '<div class="mla-course-gate">' +
            '  <p class="mla-course-gate-k">' + (isIt ? "Corso MinervaLab Art · Lezione " + lm.num : "MinervaLab Art Course · Lesson " + lm.num) + "</p>" +
            '  <h3>' + (isIt ? "Iscriviti per continuare il corso" : "Sign in to continue this course") + "</h3>" +
            '  <p>' + (isIt
              ? "I visitatori possono leggere e ascoltare le prime 3 lezioni di ogni corso. Dalla 4ª lezione è richiesta l’iscrizione (segnaposto in anteprima)."
              : "Visitors can read and listen to the first 3 lessons of every course. From Lesson 4 onwards, sign in to continue (preview placeholder).") + "</p>" +
            '  <a class="mla-course-gate-btn" href="../home_carosello_preview/index.html#signin-soon">' + (isIt ? "Vai al login nella Home →" : "Go to Sign in on Home →") + "</a>" +
            "</div>";
        }
        return;
      }

      /* Rebuild / mount unified 2-level podcast player whenever article has local text */
      var existingPod = wrap.querySelector("#podBox");
      if (existingPod) existingPod.remove();
      if (hasText) {
        var audObj = v10LookupAudio(art);
        var podDiv = document.createElement("div");
        podDiv.className = "pod-box";
        podDiv.id = "podBox";
        podDiv.innerHTML =
          '<div class="pod-top">' +
          '  <span class="pod-label">♪ ' + esc(t("listenLabel")) + "</span>" +
          '  <span class="pod-ai" id="podVoiceNote">' + esc(isIt ? "Voce sintetica" : "Synthetic voice") + "</span>" +
          "</div>" +
          '<div class="pod-ctrl">' +
          '  <button type="button" class="pod-play" id="podPlay">▶ ' + esc(t("play")) + "</button>" +
          '  <button type="button" class="pod-btn" id="podBack" title="-15s">↺ 15s</button>' +
          '  <button type="button" class="pod-btn" id="podFwd" title="+15s">15s ↻</button>' +
          '  <input type="range" class="pod-prog" id="podProg" min="0" max="100" value="0" aria-label="Audio progress">' +
          '  <span class="pod-time" id="podTime">0:00 / 0:00</span>' +
          '  <div class="pod-opts">' +
          '    <button type="button" class="pod-btn on" data-pod-lang="en">EN</button>' +
          '    <button type="button" class="pod-btn" data-pod-lang="it">IT</button>' +
          '    <button type="button" class="pod-btn on" data-pod-rate="1">1×</button>' +
          '    <button type="button" class="pod-btn" data-pod-rate="1.25">1.25×</button>' +
          '    <button type="button" class="pod-btn" data-pod-rate="1.5">1.5×</button>' +
          "  </div>" +
          "</div>";

        var fig = wrap.querySelector(".art-fig") || wrap.querySelector(".art-lead") || wrap.querySelector("h1.art-title");
        if (fig) fig.insertAdjacentElement("afterend", podDiv);
        else wrap.insertBefore(podDiv, wrap.firstChild);

        v10MountTwoLevelPlayer(art, content, audObj);
      }

      /* Mount small article-title audio icon (.rd-btn) in ALL 22 sections */
      v10MountRdBtn(wrap);
    }

    function v10MountTwoLevelPlayer(art, content, audObj) {
      var box = document.getElementById("podBox");
      if (!box) return;
      var playBtn = document.getElementById("podPlay");
      var backBtn = document.getElementById("podBack");
      var fwdBtn = document.getElementById("podFwd");
      var prog = document.getElementById("podProg");
      var timeEl = document.getElementById("podTime");
      var noteEl = document.getElementById("podVoiceNote");
      var langBtns = box.querySelectorAll("[data-pod-lang]");
      var rateBtns = box.querySelectorAll("[data-pod-rate]");

      state.podLang = state.lang;
      state.podRate = 1;

      function plainOf(lg) {
        var ttl = lg === "it" ? (content.title_it || content.title_en || art.title) : (content.title_en || art.title);
        var bl = lg === "it" ? (content.blocks_it && content.blocks_it.length ? content.blocks_it : content.blocks_en)
                             : (content.blocks_en && content.blocks_en.length ? content.blocks_en : content.blocks_it);
        return ttl + ". " + (bl || []).map(function (b) { return b.text; }).join(" ");
      }

      function updateNote() {
        var it = state.podLang === "it";
        noteEl.textContent = V10.curMode === "mp3"
          ? (it ? "Voce sintetica · Podcast MP3" : "Synthetic voice · Podcast MP3")
          : (it ? "Voce sintetica · Browser" : "Synthetic voice · Browser");
      }

      function updateTTSUI() {
        var n = V10.ttsChunks.length || 1;
        prog.value = Math.round((V10.ttsIdx / n) * 100);
        timeEl.textContent = (V10.ttsIdx + 1) + " / " + n;
      }

      function speakAt(idx) {
        if (!window.speechSynthesis || !V10.ttsChunks.length) return;
        if (idx < 0) idx = 0;
        if (idx >= V10.ttsChunks.length) {
          V10.ttsPlaying = false;
          V10.ttsIdx = 0;
          playBtn.textContent = "▶ " + t("play");
          updateTTSUI();
          return;
        }
        V10.ttsIdx = idx;
        updateTTSUI();
        var utt = new SpeechSynthesisUtterance(V10.ttsChunks[idx]);
        utt.lang = state.podLang === "it" ? "it-IT" : "en-GB";
        if (window.MLAReader && window.MLAReader.pickVoice) {
          var v = window.MLAReader.pickVoice(state.podLang);
          if (v) utt.voice = v;
        }
        utt.rate = state.podRate;
        utt.onend = function () { if (V10.ttsPlaying) speakAt(V10.ttsIdx + 1); };
        utt.onerror = function () { V10.ttsPlaying = false; playBtn.textContent = "▶ " + t("play"); };
        V10.ttsPlaying = true;
        playBtn.textContent = "❚❚ " + t("pause");
        window.speechSynthesis.speak(utt);
      }

      function loadTrack(autoplay) {
        v10StopLocal();
        var latestAud = audObj || v10LookupAudio(art);
        var mp3Rel = latestAud && (state.podLang === "it" ? (latestAud.it || latestAud.en) : (latestAud.en || latestAud.it));

        langBtns.forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-pod-lang") === state.podLang); });
        rateBtns.forEach(function (b) { b.classList.toggle("on", Number(b.getAttribute("data-pod-rate")) === state.podRate); });
        playBtn.textContent = "▶ " + t("play");
        prog.value = 0;

        if (mp3Rel) {
          V10.curMode = "mp3";
          updateNote();
          var audio = new Audio(resolveAsset(mp3Rel));
          audio.playbackRate = state.podRate;
          state.audioEl = audio;
          timeEl.textContent = "0:00 / 0:00";
          audio.addEventListener("loadedmetadata", function () { timeEl.textContent = "0:00 / " + fmtTime(audio.duration); });
          audio.addEventListener("timeupdate", function () {
            if (audio.duration) {
              prog.value = (audio.currentTime / audio.duration) * 100;
              timeEl.textContent = fmtTime(audio.currentTime) + " / " + fmtTime(audio.duration);
            }
          });
          audio.addEventListener("ended", function () { playBtn.textContent = "▶ " + t("play"); });
          audio.addEventListener("error", function () {
            state.audioEl = null;
            V10.curMode = "tts";
            V10.ttsChunks = v10Split(plainOf(state.podLang));
            V10.ttsIdx = 0;
            updateNote();
            updateTTSUI();
          });
          if (autoplay) {
            audio.play().then(function () { playBtn.textContent = "❚❚ " + t("pause"); }).catch(function () {
              state.audioEl = null;
              V10.curMode = "tts";
              V10.ttsChunks = v10Split(plainOf(state.podLang));
              V10.ttsIdx = 0;
              updateNote();
              speakAt(0);
            });
          }
        } else {
          V10.curMode = "tts";
          V10.ttsChunks = v10Split(plainOf(state.podLang));
          V10.ttsIdx = 0;
          updateNote();
          updateTTSUI();
          if (autoplay) speakAt(0);
        }
      }

      playBtn.addEventListener("click", function () {
        if (V10.curMode === "mp3" && state.audioEl) {
          if (state.audioEl.paused) {
            state.audioEl.play().then(function () { playBtn.textContent = "❚❚ " + t("pause"); }).catch(function () {
              state.audioEl = null;
              V10.curMode = "tts";
              V10.ttsChunks = v10Split(plainOf(state.podLang));
              V10.ttsIdx = 0;
              updateNote();
              speakAt(0);
            });
          } else {
            state.audioEl.pause();
            playBtn.textContent = "▶ " + t("play");
          }
        } else {
          if (V10.ttsPlaying) {
            if (window.speechSynthesis) window.speechSynthesis.cancel();
            V10.ttsPlaying = false;
            playBtn.textContent = "▶ " + t("play");
          } else {
            if (!V10.ttsChunks.length) V10.ttsChunks = v10Split(plainOf(state.podLang));
            speakAt(V10.ttsIdx);
          }
        }
      });

      function skipBy(delta) {
        if (V10.curMode === "mp3" && state.audioEl && state.audioEl.duration) {
          state.audioEl.currentTime = Math.max(0, Math.min(state.audioEl.duration, state.audioEl.currentTime + delta));
        } else if (V10.curMode === "tts" && V10.ttsChunks.length) {
          V10.ttsIdx = Math.max(0, Math.min(V10.ttsChunks.length - 1, V10.ttsIdx + (delta < 0 ? -2 : 2)));
          if (V10.ttsPlaying) { if (window.speechSynthesis) window.speechSynthesis.cancel(); speakAt(V10.ttsIdx); }
          else updateTTSUI();
        }
      }
      backBtn.addEventListener("click", function () { skipBy(-15); });
      fwdBtn.addEventListener("click", function () { skipBy(15); });

      prog.addEventListener("input", function () {
        var val = Number(prog.value);
        if (V10.curMode === "mp3" && state.audioEl && state.audioEl.duration) {
          state.audioEl.currentTime = (val / 100) * state.audioEl.duration;
        } else if (V10.curMode === "tts" && V10.ttsChunks.length) {
          V10.ttsIdx = Math.min(V10.ttsChunks.length - 1, Math.floor((val / 100) * V10.ttsChunks.length));
          if (V10.ttsPlaying) { if (window.speechSynthesis) window.speechSynthesis.cancel(); speakAt(V10.ttsIdx); }
          else updateTTSUI();
        }
      });

      langBtns.forEach(function (b) {
        b.addEventListener("click", function () {
          state.podLang = b.getAttribute("data-pod-lang");
          loadTrack(false);
        });
      });

      rateBtns.forEach(function (b) {
        b.addEventListener("click", function () {
          state.podRate = Number(b.getAttribute("data-pod-rate"));
          rateBtns.forEach(function (x) { x.classList.toggle("on", Number(x.getAttribute("data-pod-rate")) === state.podRate); });
          if (state.audioEl) state.audioEl.playbackRate = state.podRate;
          if (V10.curMode === "tts" && V10.ttsPlaying) {
            if (window.speechSynthesis) window.speechSynthesis.cancel();
            speakAt(V10.ttsIdx);
          }
        });
      });

      loadTrack(false);
    }

    function v10MountRdBtn(wrap) {
      var old = wrap.querySelector(".rd-btn");
      if (old) old.remove();
      var h1 = wrap.querySelector("h1.art-title");
      if (!h1) return;
      var pod = document.getElementById("podPlay");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "rd-btn";
      b.innerHTML = '<span class="rd-ic" aria-hidden="true">▶</span><span class="rd-tx">Listen</span>';
      b.setAttribute("aria-pressed", "false");
      if (!pod) {
        b.disabled = true;
        b.title = "Audio not available";
      } else {
        b.title = "Listen to this article";
      }
      var sync = function () {
        if (!pod) return;
        var on = pod.textContent.indexOf("❚❚") !== -1;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.querySelector(".rd-ic").textContent = on ? "❚❚" : "▶";
      };
      b.addEventListener("click", function () { if (pod) { pod.click(); setTimeout(sync, 120); } });
      if (pod) new MutationObserver(sync).observe(pod, { childList: true, characterData: true, subtree: true });
      h1.classList.add("rd-head");
      h1.appendChild(b);
      sync();
    }

    function v10Tick() {
      v10DecorateCourses();
      v10EnhanceArticle();
    }

    (function waitDom() {
      var vm = document.getElementById("viewMain");
      var tr = document.getElementById("treeRoot");
      if (!vm || !tr) { setTimeout(waitDom, 60); return; }
      new MutationObserver(function () { setTimeout(v10Tick, 20); }).observe(vm, { childList: true });
      new MutationObserver(function () { setTimeout(v10DecorateCourses, 20); }).observe(tr, { childList: true, subtree: true });
      document.addEventListener("mla-audio-manifest-ready", function () {
        var wrap = document.querySelector("#viewMain .article-wrap");
        if (wrap) { wrap.removeAttribute("data-v10"); v10EnhanceArticle(); }
      });
      setTimeout(v10Tick, 200);
      /* Support ?reading=1 deep-link directly into global Reader */
      var sp = new URLSearchParams(location.search);
      if (sp.get("reading") === "1") {
        setTimeout(function () {
          if (state.currentId && window.MLAReader) window.MLAReader.open(null, false);
        }, 450);
      }
    })();
  })();

  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".mz-yt-play"); if (!b) return; var f = document.createElement("iframe"); f.src = "https://www.youtube-nocookie.com/embed/" + b.dataset.yt + "?autoplay=1&rel=0"; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.className = "mz-yt-frame"; b.replaceWith(f); });
})();
