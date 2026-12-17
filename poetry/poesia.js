/* Poesia: la poesia al centro, lo schizzo discreto a lato, la traduzione affiancata (Sator 17/12 17:15) */
(function () {
  var RX_O = /^(original text|testo originale)$/i, RX_T = /(translation|traduzione|paraphrase|parafrasi)/i;
  function fix() {
    var wrap = document.querySelector("#viewMain .article-wrap"); if (!wrap || wrap.dataset.poesia) return;
    var body = wrap.querySelector(".art-body"); if (!body) return;
    var hs = [].slice.call(body.querySelectorAll(":scope > h2"));
    var ho = hs.find(function (h) { return RX_O.test(h.textContent.trim()); });
    if (!ho) return;
    wrap.dataset.poesia = "1";
    var ht = hs.find(function (h) { return h !== ho && RX_T.test(h.textContent); });
    var cols = wrap.querySelector(".art-cols");
    var aside = wrap.querySelector(".art-aside");
    if (!aside) { aside = document.createElement("aside"); aside.className = "art-aside"; cols.appendChild(aside); cols.classList.add("has-side"); }
    /* 1. lo schizzo d'apertura passa, piccolo, a lato */
    var fig = wrap.querySelector(".art-fig");
    if (fig) {
      var im = fig.querySelector("img"), cap = fig.querySelector("figcaption");
      if (im) {
        var f = document.createElement("figure"); f.className = "side-box poem-sketch";
        f.innerHTML = '<img alt=""><figcaption><b></b></figcaption>';
        f.querySelector("img").src = im.currentSrc || im.src; f.querySelector("img").alt = im.alt || "";
        f.querySelector("b").textContent = cap ? cap.textContent.trim() : "";
        aside.insertBefore(f, aside.firstChild);
      }
      fig.remove();
    }
    /* 2. originale e traduzione affiancati */
    var take = function (h) { var out = [], n = h.nextElementSibling; while (n && n.tagName !== "H2") { out.push(n); n = n.nextElementSibling; } return out; };
    var on = take(ho), tn = ht ? take(ht) : [];
    var pair = document.createElement("div"); pair.className = "poem-pair" + (ht ? "" : " solo");
    var po = document.createElement("div"); po.className = "poem-o";
    var pt = document.createElement("div"); pt.className = "poem-t";
    ho.parentNode.insertBefore(pair, ho);
    po.appendChild(ho); on.forEach(function (n) { po.appendChild(n); });
    if (ht) { pt.appendChild(ht); tn.forEach(function (n) { pt.appendChild(n); }); }
    pair.appendChild(po); if (ht) pair.appendChild(pt);
    /* 3. le immagini dentro i versi vanno a lato, discrete */
    [].slice.call(pair.querySelectorAll("figure")).forEach(function (fg) { fg.className = "side-box poem-sketch"; aside.appendChild(fg); });
  }
  new MutationObserver(fix).observe(document.documentElement, { childList: true, subtree: true });
})();

/* Ascolto in Poesia: il «Listen» già esistente, sulla riga dell'occhiello accanto a «Read»;
   a riposo nessuna barra; al tocco i controlli si aprono sotto il titolo e parte l'ascolto (Sator 17/12 17:39–17:41) */
(function () {
  function mount() {
    var wrap = document.querySelector("#viewMain .article-wrap"); if (!wrap) return;
    var box = wrap.querySelector("#podBox"), h1 = wrap.querySelector("h1.art-title");
    if (!h1 || !box || box.dataset.poesia) return;
    var orig = h1.querySelector(".rd-btn"); if (!orig) return;
    box.dataset.poesia = "1";
    var pod = document.getElementById("podPlay");
    var b = orig.cloneNode(true); b.classList.add("poem-listen-pill"); b.removeAttribute("disabled");
    b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "podBox");
    orig.remove();
    var kick = wrap.querySelector(".art-kick");
    var tools = document.createElement("span"); tools.className = "kick-tools";
    if (kick) { kick.classList.add("has-tools"); kick.appendChild(tools); } else h1.appendChild(tools);
    tools.appendChild(b);
    var takeRead = function () {
      var r = h1.querySelector(".rd-read:not(.ph)"); if (!r) return;
      if (!h1.querySelector(".rd-read.ph")) { var ph = document.createElement("span"); ph.className = "rd-read ph"; ph.hidden = true; h1.appendChild(ph); }
      tools.insertBefore(r, b);
    };
    takeRead(); new MutationObserver(takeRead).observe(h1, { childList: true });
    if (box.previousElementSibling !== h1) h1.insertAdjacentElement("afterend", box);
    box.hidden = true; box.classList.add("poem-pod");
    var playing = function () { return !!pod && pod.textContent.indexOf("❚❚") !== -1; };
    var sync = function () { var ic = b.querySelector(".rd-ic"); if (ic) ic.textContent = playing() ? "❚❚" : "▶"; b.setAttribute("aria-pressed", playing() ? "true" : "false"); };
    if (pod) new MutationObserver(sync).observe(pod, { childList: true, characterData: true, subtree: true });
    b.addEventListener("click", function (e) {
      e.preventDefault();
      if (box.hidden) { box.hidden = false; b.setAttribute("aria-expanded", "true"); if (pod && !playing()) pod.click(); }
      else { if (playing()) pod.click(); box.hidden = true; b.setAttribute("aria-expanded", "false"); }
      setTimeout(sync, 150);
    });
    if (!pod) { b.disabled = true; }
  }
  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
})();
