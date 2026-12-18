/* MinervaLab Art — Universal Reader Mode & Two-Level Podcast/TTS Engine (16 dic 2026) */
(function () {
  "use strict";

  var scriptEl = document.currentScript;
  var scriptSrc = (scriptEl && scriptEl.getAttribute("src")) || "../reader/reader.js";
  var BASE_PREFIX = scriptSrc.replace(/reader\/reader\.js(?:\?.*)?$/, "");
  if (BASE_PREFIX === scriptSrc) BASE_PREFIX = "../";

  /* 17/12: dentro il Builder (iframe o ?embed=1) la pagina si mostra senza il proprio menu e footer:
     il menu è quello del sito, la pagina tiene solo EN/IT, Reader e il resto */
  try { if (/[?&]embed=1\b/.test(location.search) || window.top !== window.self) document.documentElement.classList.add("mla-embed"); } catch (e) { document.documentElement.classList.add("mla-embed"); }

  /* moduli 17/12: Reader «rivista» + lente comune */
  (function () {
    var v = "?v=1921";
    [["link", "reader/rivista.css"], ["link", "reader/lente.css"], ["script", "reader/lente.js"], ["script", "reader/rivista.js"], ["script", "reader/ascolto.js"], ["script", "reader/margini.js"], ["script", "reader/musica.js"]].forEach(function (m) {
      if (document.querySelector('[data-mla-mod="' + m[1] + '"]')) return;
      var e = document.createElement(m[0]); e.setAttribute("data-mla-mod", m[1]);
      if (m[0] === "link") { e.rel = "stylesheet"; e.href = BASE_PREFIX + m[1] + v; } else { e.src = BASE_PREFIX + m[1] + v; e.defer = true; }
      (document.head || document.documentElement).appendChild(e);
    });
  })();

  var MANIFEST = { items: {} };
  var manifestReady = false;

  fetch(BASE_PREFIX + "audio/manifest.json")
    .then(function (r) { return r.ok ? r.json() : { items: {} }; })
    .then(function (j) {
      MANIFEST = j || { items: {} };
      manifestReady = true;
      document.dispatchEvent(new CustomEvent("mla-audio-manifest-ready", { detail: MANIFEST }));
    })
    .catch(function () { manifestReady = true; });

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

  function resolveUrl(rel) {
    if (!rel) return "";
    if (/^https?:\/\//.test(rel) || rel.indexOf("data:") === 0) return rel;
    if (rel.indexOf("riferimenti/") === 0) return BASE_PREFIX + rel;
    if (rel.indexOf("audio/") === 0) return BASE_PREFIX + rel;
    if (rel.indexOf("../") === 0 || rel.indexOf("./") === 0) return rel;
    return BASE_PREFIX + rel;
  }

  function lookupManifest(secId, artId) {
    if (!MANIFEST || !MANIFEST.items) return null;
    if (secId && artId && MANIFEST.items[secId + "/" + artId]) return MANIFEST.items[secId + "/" + artId];
    if (artId && MANIFEST.items["history/" + artId]) return MANIFEST.items["history/" + artId];
    return null;
  }

  function pickBrowserVoice(lang) {
    if (!window.speechSynthesis) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    var pref = lang === "it" ? ["it-IT", "it_IT", "it"] : ["en-GB", "en_GB", "en-US", "en"];
    for (var i = 0; i < pref.length; i++) {
      var code = pref[i].toLowerCase();
      for (var j = 0; j < voices.length; j++) {
        if ((voices[j].lang || "").toLowerCase().indexOf(code) === 0) return voices[j];
      }
    }
    return null;
  }

  function splitSentences(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    var raw = clean.match(/[^.!?…]+[.!?…]*\s*/g) || [clean];
    var out = [];
    raw.forEach(function (s) {
      var t = s.trim();
      if (t) out.push(t);
    });
    return out;
  }

  /* Global Reader state */
  var R = {
    open: false,
    lang: "en",
    rate: 1,
    payload: null,
    audioEl: null,
    mode: "tts", /* "mp3" | "tts" */
    ttsChunks: [],
    ttsIdx: 0,
    ttsPlaying: false,
    overlay: null,
  };

  function getPageLang() {
    var htmlLang = (document.documentElement.lang || "en").toLowerCase();
    return htmlLang.indexOf("it") === 0 ? "it" : "en";
  }

  function stopPlayer() {
    if (R.audioEl) {
      try { R.audioEl.pause(); R.audioEl.src = ""; } catch (e) {}
      R.audioEl = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    R.ttsPlaying = false;
  }

  function extractFromPage() {
    /* 1. If a section viewer is active and has an article open, ask it directly */
    if (typeof window.MLA_VIEWER_GET_ARTICLE === "function") {
      var vArt = window.MLA_VIEWER_GET_ARTICLE();
      if (vArt) return vArt;
    }
    /* 2. Generic DOM extraction (Home, section landing, chapter page, On This Day, About Us, etc.) */
    var main = document.querySelector("main, article, .content, body");
    var h1 = (main && main.querySelector("h1")) || document.querySelector("h1");
    var title = (h1 && h1.textContent.trim()) || document.title || "MinervaLab Art";
    var kickerEl = main && main.querySelector(".eyebrow, .art-kick, .kick, .hero-k, .kicker");
    var kicker = kickerEl ? kickerEl.textContent.trim() : "MinervaLab Art";
    var imgEl = main && main.querySelector(".art-fig img, .hero img, .card img, figure img");
    var imgSrc = imgEl ? (imgEl.currentSrc || imgEl.getAttribute("src") || "") : "";
    var imgAlt = imgEl ? (imgEl.getAttribute("alt") || "") : "";

    var blocks = [];
    var seen = {};
    var nodes = (main || document.body).querySelectorAll("h2, h3, p, blockquote, li");
    nodes.forEach(function (el) {
      if (el.closest("header, nav, footer, .mla-reader-overlay, .rail, .tree-box, .showcase-bar, .mob-bar, .view-toolbar, script, style")) return;
      var txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (txt.length < 24 || seen[txt]) return;
      seen[txt] = true;
      var tag = el.tagName.toLowerCase();
      blocks.push({ type: (tag === "h2" || tag === "h3") ? "h2" : "p", text: txt });
    });

    var pgLang = getPageLang();
    return {
      sectionId: "",
      articleId: "",
      kicker: kicker,
      title_en: title,
      title_it: title,
      lead_en: "",
      lead_it: "",
      image: imgSrc,
      image_caption: imgAlt,
      blocks_en: pgLang === "en" ? blocks : blocks,
      blocks_it: pgLang === "it" ? blocks : blocks,
      audio: null,
      gated: false,
      lessonNum: 0,
    };
  }

  function ensureOverlay() {
    if (R.overlay) return R.overlay;
    var el = document.createElement("div");
    el.className = "mla-reader-overlay";
    el.id = "mlaReaderOverlay";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "MinervaLab Art Reader");
    el.innerHTML =
      '<div class="mla-rd-topbar">' +
      '  <div class="mla-rd-topbar-in">' +
      '    <div class="mla-rd-brand"><span>MinervaLab Art · Reader</span><a href="' + esc(BASE_PREFIX + "reader/index.html") + '" id="mlaRdIdxLink">All articles</a></div>' +
      '    <button type="button" class="mla-rd-close" id="mlaRdClose">✕ Close Reader</button>' +
      '  </div>' +
      '</div>' +
      '<div class="mla-rd-player" id="mlaRdPlayer">' +
      '  <div class="mla-rd-player-in">' +
      '    <div class="mla-rd-p-row">' +
      '      <button type="button" class="mla-rd-p-btn primary" id="mlaRdPlay">▶ Play</button>' +
      '      <button type="button" class="mla-rd-p-btn" id="mlaRdBack" title="Back 15s">↺ 15s</button>' +
      '      <button type="button" class="mla-rd-p-btn" id="mlaRdFwd" title="Forward 15s">15s ↻</button>' +
      '      <input type="range" class="mla-rd-p-prog" id="mlaRdProg" min="0" max="100" value="0" aria-label="Audio progress">' +
      '      <span class="mla-rd-p-time" id="mlaRdTime">0:00 / 0:00</span>' +
      '    </div>' +
      '    <div class="mla-rd-p-meta">' +
      '      <span id="mlaRdVoiceNote">Synthetic voice</span>' +
      '      <div class="mla-rd-p-opts">' +
      '        <button type="button" class="mla-rd-p-btn on" data-rd-lang="en">EN</button>' +
      '        <button type="button" class="mla-rd-p-btn" data-rd-lang="it">IT</button>' +
      '        <button type="button" class="mla-rd-p-btn on" data-rd-rate="1">1×</button>' +
      '        <button type="button" class="mla-rd-p-btn" data-rd-rate="1.25">1.25×</button>' +
      '        <button type="button" class="mla-rd-p-btn" data-rd-rate="1.5">1.5×</button>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</div>' +
      '<article class="mla-rd-article" id="mlaRdArticle"></article>';
    document.body.appendChild(el);
    R.overlay = el;

    el.querySelector("#mlaRdClose").addEventListener("click", closeReader);
    el.querySelector("#mlaRdPlay").addEventListener("click", togglePlay);
    el.querySelector("#mlaRdBack").addEventListener("click", function () { skipBy(-15); });
    el.querySelector("#mlaRdFwd").addEventListener("click", function () { skipBy(15); });
    el.querySelector("#mlaRdProg").addEventListener("input", function (e) {
      var val = Number(e.target.value);
      if (R.mode === "mp3" && R.audioEl && R.audioEl.duration) {
        R.audioEl.currentTime = (val / 100) * R.audioEl.duration;
      } else if (R.mode === "tts" && R.ttsChunks.length) {
        var nextIdx = Math.min(R.ttsChunks.length - 1, Math.floor((val / 100) * R.ttsChunks.length));
        R.ttsIdx = nextIdx;
        if (R.ttsPlaying) {
          if (window.speechSynthesis) window.speechSynthesis.cancel();
          speakChunk(R.ttsIdx);
        } else {
          updateTTSProgress();
        }
      }
    });
    el.querySelectorAll("[data-rd-lang]").forEach(function (b) {
      b.addEventListener("click", function () {
        R.lang = b.getAttribute("data-rd-lang");
        renderReaderContent();
        prepareAudio(false);
      });
    });
    el.querySelectorAll("[data-rd-rate]").forEach(function (b) {
      b.addEventListener("click", function () {
        R.rate = Number(b.getAttribute("data-rd-rate"));
        el.querySelectorAll("[data-rd-rate]").forEach(function (x) {
          x.classList.toggle("on", Number(x.getAttribute("data-rd-rate")) === R.rate);
        });
        if (R.audioEl) R.audioEl.playbackRate = R.rate;
        if (R.mode === "tts" && R.ttsPlaying) {
          if (window.speechSynthesis) window.speechSynthesis.cancel();
          speakChunk(R.ttsIdx);
        }
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && R.open) closeReader();
    });
    return el;
  }

  function getPlainText(payload, lang) {
    var ttl = lang === "it" ? (payload.title_it || payload.title_en) : (payload.title_en || payload.title_it);
    var lead = lang === "it" ? (payload.lead_it || payload.lead_en) : (payload.lead_en || payload.lead_it);
    var blocks = lang === "it" ? (payload.blocks_it && payload.blocks_it.length ? payload.blocks_it : payload.blocks_en)
                               : (payload.blocks_en && payload.blocks_en.length ? payload.blocks_en : payload.blocks_it);
    var parts = [];
    if (ttl) parts.push(ttl + ".");
    if (lead) parts.push(lead);
    (blocks || []).forEach(function (b) {
      if (b && b.text) parts.push(b.text);
    });
    return parts.join(" ");
  }

  function renderReaderContent() {
    var p = R.payload;
    if (!p || !R.overlay) return;
    var isIt = R.lang === "it";
    var ttl = isIt ? (p.title_it || p.title_en) : (p.title_en || p.title_it);
    var lead = isIt ? (p.lead_it || p.lead_en) : (p.lead_en || p.lead_it);
    var blocks = isIt ? (p.blocks_it && p.blocks_it.length ? p.blocks_it : p.blocks_en)
                      : (p.blocks_en && p.blocks_en.length ? p.blocks_en : p.blocks_it);

    R.overlay.querySelector("#mlaRdClose").textContent = isIt ? "✕ Esci dal Reader" : "✕ Close Reader";
    R.overlay.querySelector("#mlaRdIdxLink").textContent = isIt ? "Indice Reader" : "Reader Index";
    R.overlay.querySelectorAll("[data-rd-lang]").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-rd-lang") === R.lang);
    });

    var kickHtml = p.lessonNum
      ? '<p class="mla-rd-kick"><span class="mla-lesson-badge">' + (isIt ? "Lezione " : "Lesson ") + p.lessonNum + '</span>' + esc(p.kicker || "") + "</p>"
      : (p.kicker ? '<p class="mla-rd-kick">' + esc(p.kicker) + "</p>" : "");
    var figHtml = p.image
      ? '<figure class="mla-rd-fig"><img src="' + esc(resolveUrl(p.image)) + '" alt="' + esc(ttl) + '">' +
        (p.image_caption ? "<figcaption>" + esc(p.image_caption) + "</figcaption>" : "") + "</figure>"
      : "";

    var bodyHtml = "";
    var playerEl = R.overlay.querySelector("#mlaRdPlayer");
    if (p.gated) {
      playerEl.style.display = "none";
      var homeLoginUrl = BASE_PREFIX + "home_carosello_preview/index.html#signin-soon";
      bodyHtml =
        '<div class="mla-course-gate">' +
        '  <p class="mla-course-gate-k">' + (isIt ? "Corso MinervaLab Art · Accesso riservato" : "MinervaLab Art Course · Member access") + "</p>" +
        '  <h3>' + (isIt ? "Iscriviti dalla Home per continuare il corso" : "Sign in on Home to continue this course") + "</h3>" +
        '  <p>' + (isIt
          ? "I visitatori possono leggere e ascoltare le prime 3 lezioni di ogni corso. Dalla 4ª lezione l’accesso avviene tramite il login nella Home."
          : "Visitors can read and listen to the first 3 lessons of every course. From Lesson 4 onwards, sign in from the Home page.") + "</p>" +
        '  <a class="mla-course-gate-btn" href="' + esc(homeLoginUrl) + '">' + (isIt ? "Vai al login nella Home →" : "Go to Sign in on Home →") + "</a>" +
        "</div>";
    } else if (!blocks || !blocks.length) {
      playerEl.style.display = "none";
      bodyHtml = '<div class="mla-rd-empty">' + (isIt
        ? "Il testo completo di questa pagina non è ancora presente in locale nell’anteprima."
        : "The full text of this page is not yet stored locally in this preview.") + "</div>";
    } else {
      playerEl.style.display = "";
      bodyHtml = '<div class="mla-rd-body">' + blocks.map(function (b) {
        if (b.type === "h2") return "<h2>" + esc(b.text) + "</h2>";
        return "<p>" + esc(b.text) + "</p>";
      }).join("") + "</div>";
    }

    if (window.MLARivista && !p.gated && blocks && blocks.length) {
      R.overlay.classList.add("mag");
      var extra = [];
      document.querySelectorAll("#viewMain .side-box img").forEach(function (m) {
        var fc = m.closest("figure") && m.closest("figure").querySelector("figcaption b");
        extra.push({ src: m.currentSrc || m.src, cap: fc ? fc.textContent : (m.alt || "") });
      });
      var secName = "";
      try { var sn = document.querySelector(".rail-vert, .sec-vert, .vtitle"); secName = sn ? sn.textContent.trim() : (p.sectionId || ""); } catch (e) { secName = p.sectionId || ""; }
      window.MLARivista.render(R.overlay.querySelector("#mlaRdArticle"), {
        lang: R.lang, section: secName || p.sectionId || "", kicker: p.kicker || "", title: ttl, lead: lead,
        image: p.image ? resolveUrl(p.image) : "", caption: p.image_caption || "", extra: extra.slice(0, 2),
        blocks: blocks, resolve: resolveUrl
      });
      return;
    }
    R.overlay.classList.remove("mag");
    R.overlay.querySelector("#mlaRdArticle").innerHTML =
      kickHtml +
      '<h1 class="mla-rd-title">' + esc(ttl) + "</h1>" +
      (lead ? '<p class="mla-rd-lead">' + esc(lead) + "</p>" : "") +
      figHtml +
      bodyHtml;
  }

  function updateVoiceNote() {
    var note = R.overlay && R.overlay.querySelector("#mlaRdVoiceNote");
    if (!note) return;
    var isIt = R.lang === "it";
    if (R.mode === "mp3") {
      note.textContent = isIt ? "Voce sintetica · Podcast MP3" : "Synthetic voice · Podcast MP3";
    } else {
      note.textContent = isIt ? "Voce sintetica · Browser" : "Synthetic voice · Browser";
    }
  }

  function setPlayLabel(playing) {
    var btn = R.overlay && R.overlay.querySelector("#mlaRdPlay");
    if (!btn) return;
    var isIt = R.lang === "it";
    btn.textContent = playing ? ("❚❚ " + (isIt ? "Pausa" : "Pause")) : ("▶ " + (isIt ? "Ascolta" : "Play"));
  }

  function updateTTSProgress() {
    var prog = R.overlay && R.overlay.querySelector("#mlaRdProg");
    var tm = R.overlay && R.overlay.querySelector("#mlaRdTime");
    if (!prog || !tm) return;
    var n = R.ttsChunks.length || 1;
    prog.value = Math.round((R.ttsIdx / n) * 100);
    tm.textContent = (R.ttsIdx + 1) + " / " + n;
  }

  function speakChunk(idx) {
    if (!window.speechSynthesis || !R.ttsChunks.length) return;
    if (idx < 0) idx = 0;
    if (idx >= R.ttsChunks.length) {
      R.ttsPlaying = false;
      R.ttsIdx = 0;
      setPlayLabel(false);
      updateTTSProgress();
      return;
    }
    R.ttsIdx = idx;
    updateTTSProgress();
    var utt = new SpeechSynthesisUtterance(R.ttsChunks[idx]);
    utt.lang = R.lang === "it" ? "it-IT" : "en-GB";
    var v = pickBrowserVoice(R.lang);
    if (v) utt.voice = v;
    utt.rate = R.rate;
    utt.onend = function () {
      if (R.ttsPlaying && R.open) speakChunk(R.ttsIdx + 1);
    };
    utt.onerror = function () {
      R.ttsPlaying = false;
      setPlayLabel(false);
    };
    R.ttsPlaying = true;
    setPlayLabel(true);
    window.speechSynthesis.speak(utt);
  }

  function prepareAudio(autoplay) {
    stopPlayer();
    var p = R.payload;
    if (!p || p.gated) return;
    var prog = R.overlay.querySelector("#mlaRdProg");
    var tm = R.overlay.querySelector("#mlaRdTime");
    prog.value = 0;

    var audObj = p.audio || lookupManifest(p.sectionId, p.articleId);
    var mp3Rel = audObj && (R.lang === "it" ? (audObj.it || audObj.en) : (audObj.en || audObj.it));

    if (mp3Rel) {
      R.mode = "mp3";
      updateVoiceNote();
      var audio = new Audio(resolveUrl(mp3Rel));
      audio.playbackRate = R.rate;
      R.audioEl = audio;
      tm.textContent = "0:00 / 0:00";
      setPlayLabel(false);

      audio.addEventListener("loadedmetadata", function () {
        tm.textContent = "0:00 / " + fmtTime(audio.duration);
      });
      audio.addEventListener("timeupdate", function () {
        if (audio.duration) {
          prog.value = (audio.currentTime / audio.duration) * 100;
          tm.textContent = fmtTime(audio.currentTime) + " / " + fmtTime(audio.duration);
        }
      });
      audio.addEventListener("ended", function () { setPlayLabel(false); });
      audio.addEventListener("error", function () {
        /* Fallback transparently to Browser Voice if MP3 fails to load */
        R.audioEl = null;
        R.mode = "tts";
        R.ttsChunks = splitSentences(getPlainText(p, R.lang));
        R.ttsIdx = 0;
        updateVoiceNote();
        updateTTSProgress();
      });
      if (autoplay) {
        audio.play().then(function () { setPlayLabel(true); }).catch(function () {
          R.mode = "tts";
          R.ttsChunks = splitSentences(getPlainText(p, R.lang));
          R.ttsIdx = 0;
          updateVoiceNote();
          speakChunk(0);
        });
      }
    } else {
      R.mode = "tts";
      R.ttsChunks = splitSentences(getPlainText(p, R.lang));
      R.ttsIdx = 0;
      updateVoiceNote();
      updateTTSProgress();
      setPlayLabel(false);
      if (autoplay) speakChunk(0);
    }
  }

  function togglePlay() {
    if (R.mode === "mp3" && R.audioEl) {
      if (R.audioEl.paused) {
        R.audioEl.play().then(function () { setPlayLabel(true); }).catch(function () {
          R.mode = "tts";
          R.ttsChunks = splitSentences(getPlainText(R.payload, R.lang));
          R.ttsIdx = 0;
          updateVoiceNote();
          speakChunk(0);
        });
      } else {
        R.audioEl.pause();
        setPlayLabel(false);
      }
    } else {
      if (R.ttsPlaying) {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        R.ttsPlaying = false;
        setPlayLabel(false);
      } else {
        if (!R.ttsChunks.length) R.ttsChunks = splitSentences(getPlainText(R.payload, R.lang));
        speakChunk(R.ttsIdx);
      }
    }
  }

  function skipBy(deltaSec) {
    if (R.mode === "mp3" && R.audioEl && R.audioEl.duration) {
      R.audioEl.currentTime = Math.max(0, Math.min(R.audioEl.duration, R.audioEl.currentTime + deltaSec));
    } else if (R.mode === "tts" && R.ttsChunks.length) {
      var step = deltaSec < 0 ? -2 : 2;
      R.ttsIdx = Math.max(0, Math.min(R.ttsChunks.length - 1, R.ttsIdx + step));
      if (R.ttsPlaying) {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        speakChunk(R.ttsIdx);
      } else {
        updateTTSProgress();
      }
    }
  }

  function syncToggleButtons() {
    document.querySelectorAll(".mla-rd-toggle").forEach(function (b) {
      b.setAttribute("aria-pressed", R.open ? "true" : "false");
    });
  }

  function openReader(customPayload, autoplay) {
    /* Pause any inline viewer audio first */
    if (typeof window.MLA_VIEWER_STOP_AUDIO === "function") {
      try { window.MLA_VIEWER_STOP_AUDIO(); } catch (e) {}
    }
    ensureOverlay();
    R.payload = customPayload || extractFromPage();
    R.lang = getPageLang();
    R.open = true;
    document.body.classList.add("mla-reader-open");
    syncToggleButtons();
    renderReaderContent();
    prepareAudio(Boolean(autoplay));
    R.overlay.scrollTop = 0;
  }

  function closeReader() {
    stopPlayer();
    R.open = false;
    document.body.classList.remove("mla-reader-open");
    syncToggleButtons();
  }

  function toggleReader() {
    if (R.open) closeReader();
    else openReader(null, false);
  }

  /* Inject fixed Reader icon (left of ENG/ITA & Sign in) and Reader nav link if missing */
  function mountTopbarControls() {
    /* 1. Add "Reader" link in top nav if not already present */
    var homeNav = document.getElementById("ml-navlist");
    if (homeNav && !homeNav.querySelector('a[data-mla-reader-nav="1"]')) {
      var li = document.createElement("li");
      li.innerHTML = '<a class="t" href="' + esc(BASE_PREFIX + "reader/index.html") + '" data-mla-reader-nav="1">Reader</a>';
      var aboutLi = homeNav.querySelector(".ml-about");
      if (aboutLi) homeNav.insertBefore(li, aboutLi);
      else homeNav.appendChild(li);
    } else {
      var nav = document.querySelector("header.site-h nav, header nav");
      /* 17/12: nelle pagine col pulsante «Reader» a pillola il link testuale sarebbe un doppione */
      nav = null; /* il pulsante a pillola «Reader» viene sempre aggiunto qui sotto */
      if (nav && !nav.querySelector('a[data-mla-reader-nav="1"]')) {
        var a = document.createElement("a");
        a.href = BASE_PREFIX + "reader/index.html";
        a.textContent = "Reader";
        a.setAttribute("data-mla-reader-nav", "1");
        if (location.pathname.indexOf("/reader/") !== -1) a.classList.add("on");
        nav.appendChild(a);
      }
    }

    /* 2. Add fixed Reader icon button right before .lang-sw or .hd-tools .lang or .signin */
    if (!document.getElementById("mlaReaderToggle")) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "mlaReaderToggle";
      btn.className = "mla-rd-toggle";
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-label", "Toggle Reader mode");
      btn.title = "Reader & Podcast";
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>' +
        '<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' +
        '<line x1="8.5" y1="7" x2="16" y2="7"/>' +
        '<line x1="8.5" y1="11" x2="16" y2="11"/>' +
        '</svg><span class="mla-rd-lbl">Reader</span>';
      btn.addEventListener("click", toggleReader);

      var homeSignIn = document.querySelector(".hd-tools .ml-signin-wrap--desk");
      var homeLang = document.querySelector(".hd-tools .lang");
      var anchor =
        homeSignIn ||
        document.querySelector("header.site-h .lang-sw") ||
        document.querySelector(".lang-sw") ||
        homeLang ||
        document.querySelector("header .in, header");
      if ((homeSignIn && anchor === homeSignIn) || (homeLang && anchor === homeLang)) {
        btn.classList.add("mla-rd-light");
      }
      if (anchor && anchor.parentNode && anchor.tagName.toLowerCase() !== "header") {
        anchor.parentNode.insertBefore(btn, anchor);
      } else if (anchor) {
        anchor.appendChild(btn);
      } else {
        btn.style.position = "fixed";
        btn.style.top = "12px";
        btn.style.right = "14px";
        btn.style.zIndex = "9990";
        btn.style.background = "#161412";
        document.body.appendChild(btn);
      }
    }

    /* 3. Mobile Menu button + drawer with all 23 sections (on section/reader dark header, not Home which has its own Menu) */
    var siteH = document.querySelector("header.site-h .in");
    if (siteH && !document.getElementById("mlaMobMenuBtn")) {
      var mBtn = document.createElement("button");
      mBtn.type = "button";
      mBtn.id = "mlaMobMenuBtn";
      mBtn.className = "mla-mob-menu-btn";
      mBtn.setAttribute("aria-expanded", "false");
      mBtn.setAttribute("aria-controls", "mlaMobDrawer");
      mBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg><span>Menu</span>';

      var rdToggle = document.getElementById("mlaReaderToggle");
      if (rdToggle && rdToggle.parentNode === siteH) {
        siteH.insertBefore(mBtn, rdToggle);
      } else {
        siteH.appendChild(mBtn);
      }

      var drawer = document.createElement("nav");
      drawer.id = "mlaMobDrawer";
      drawer.className = "mla-mob-drawer";
      drawer.setAttribute("aria-label", "All sections menu");
      var ALL_LINKS = [
        ["Home", BASE_PREFIX + "home_carosello_preview/index.html"],
        ["Reader Index", BASE_PREFIX + "reader/index.html"],
        ["History", BASE_PREFIX + "viewer/index.html"],
        ["Art", BASE_PREFIX + "art/index.html"],
        ["Archaeology", BASE_PREFIX + "archaeology/index.html"],
        ["Architecture", BASE_PREFIX + "architecture/index.html"],
        ["Cultural Heritage", BASE_PREFIX + "cultural-heritage/index.html"],
        ["Geography", BASE_PREFIX + "geography/index.html"],
        ["Photography", BASE_PREFIX + "photography/index.html"],
        ["Music", BASE_PREFIX + "music/index.html"],
        ["Philosophy", BASE_PREFIX + "philosophy/index.html"],
        ["Mythology", BASE_PREFIX + "mythology/index.html"],
        ["Numismatics", BASE_PREFIX + "numismatics/index.html"],
        ["Literature", BASE_PREFIX + "literature/index.html"],
        ["Poetry", BASE_PREFIX + "poetry/index.html"],
        ["Books", BASE_PREFIX + "books/index.html"],
        ["Cinema", BASE_PREFIX + "cinema/index.html"],
        ["Theatre", BASE_PREFIX + "theatre/index.html"],
        ["Documentaries", BASE_PREFIX + "documentaries/index.html"],
        ["Comics", BASE_PREFIX + "comics/index.html"],
        ["Gallery", BASE_PREFIX + "gallery/index.html"],
        ["News", BASE_PREFIX + "news/index.html"],
        ["Travel", BASE_PREFIX + "travel/index.html"],
        ["Ravenna", BASE_PREFIX + "ravenna/index.html"],
        ["Gonzaga", BASE_PREFIX + "gonzaga/index.html"]
      ];
      drawer.innerHTML = '<div class="mla-mob-drawer-grid">' + ALL_LINKS.map(function (pair) {
        return '<a href="' + esc(pair[1]) + '">' + esc(pair[0]) + "</a>";
      }).join("") + "</div>";
      document.body.appendChild(drawer);

      mBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var isOpen = drawer.classList.toggle("open");
        mBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
      document.addEventListener("click", function (e) {
        if (drawer.classList.contains("open") && !drawer.contains(e.target) && e.target !== mBtn && !mBtn.contains(e.target)) {
          drawer.classList.remove("open");
          mBtn.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && drawer.classList.contains("open")) {
          drawer.classList.remove("open");
          mBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

  }

  /* pulsante «Read / Leggi» accanto al titolo di ogni articolo: apre la rivista */
  function mountReadBtn() {
    document.querySelectorAll("h1.art-title").forEach(function (h1) {
      if (h1.querySelector(".rd-read")) return;
      var it = getPageLang() === "it";
      var b = document.createElement("button");
      b.type = "button"; b.className = "rd-read";
      b.innerHTML = '<span class="rd-ic" aria-hidden="true">❐</span><span class="rd-tx">' + (it ? "Leggi" : "Read") + "</span>";
      b.title = it ? "Sfoglia l’articolo come una rivista" : "Read this article as a magazine";
      b.addEventListener("click", function (e) { e.preventDefault(); openReader(null, false); });
      h1.appendChild(b);
    });
  }
  new MutationObserver(function () { mountReadBtn(); }).observe(document.documentElement, { childList: true, subtree: true });

  window.MLAReader = {
    open: openReader,
    close: closeReader,
    toggle: toggleReader,
    lookupAudio: lookupManifest,
    pickVoice: pickBrowserVoice,
    isManifestReady: function () { return manifestReady; },
    basePrefix: BASE_PREFIX,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountTopbarControls);
  } else {
    mountTopbarControls();
  }
})();
