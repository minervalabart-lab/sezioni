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
