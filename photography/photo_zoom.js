/* Fotografia · muro di foto in apertura + lente a schermo intero (anteprima 17/12) */
window.MLA_PHOTO_ZOOM_OWNS = true;
(function () {
  var IT = function () { return (document.documentElement.lang || "").indexOf("it") === 0 || /ita/i.test((document.querySelector(".lang .on,[aria-pressed=true]") || {}).textContent || ""); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var PH = null;
  Promise.all([fetch("indice.json").then(function (r) { return r.json(); }), fetch("laterali.json").then(function (r) { return r.json(); })]).then(function (d) {
    var idx = d[0], lat = d[1], seen = {}, list = [];
    var add = function (img, cap, cred, a) { if (!img || seen[img]) return; seen[img] = 1; list.push({ src: "../" + img, cap: cap || "", cred: cred || "", id: a.id, title: a.title, title_it: a.title_it || a.title }); };
    (idx.articles || []).forEach(function (a) {
      if (a.visible === false) return;
      add(a.image, a.image_caption, "", a);
      (lat[a.id] || []).forEach(function (b) { if (b.type === "image") add(b.img, b.caption, b.credit, a); });
    });
    PH = list; wall();
  });
  function wall() {
    var main = document.getElementById("viewMain"); if (!main || !PH) return;
    var grid = main.querySelector(".idx-grid");
    if (!grid || main.querySelector(".phwall")) return;
    var it = IT();
    var h = '<section class="phwall" aria-label="' + (it ? "Le fotografie" : "The photographs") + '"><p class="phk">' + (it ? "Le fotografie della sezione" : "The photographs in this section") +
      ' <span>' + (it ? "· clicca per ingrandire" : "· click to enlarge") + "</span></p><div class=\"phg\">" +
      PH.map(function (p, i) { return '<button type="button" class="pht" data-i="' + i + '"><img src="' + esc(p.src) + '" alt="' + esc(p.cap) + '" loading="lazy"><span>' + esc(it ? p.title_it : p.title) + "</span></button>"; }).join("") + "</div></section>";
    grid.insertAdjacentHTML("beforebegin", h);
  }
  new MutationObserver(wall).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- lente ---------- */
  var box, im, bar, pct, z = 1, x = 0, y = 0, drag = null, cur = [], ci = 0, last = null;
  function build() {
    box = document.createElement("div"); box.className = "phlb"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.hidden = true;
    box.innerHTML = '<div class="phst"><img alt=""></div>' +
      '<div class="phtop"><span class="phcap"></span><button type="button" class="phx" aria-label="Close">✕</button></div>' +
      '<div class="phbar"><button type="button" class="phprev" aria-label="Previous">‹</button><button type="button" class="phm" aria-label="Zoom out">−</button>' +
      '<input type="range" min="100" max="800" step="5" value="100" aria-label="Zoom"><button type="button" class="php" aria-label="Zoom in">+</button><output>100%</output>' +
      '<button type="button" class="ph1">1:1</button><button type="button" class="phnext" aria-label="Next">›</button></div>';
    document.body.appendChild(box);
    im = box.querySelector(".phst img"); bar = box.querySelector("input"); pct = box.querySelector("output");
    var st = box.querySelector(".phst");
    box.querySelector(".phx").onclick = close;
    box.querySelector(".php").onclick = function () { setZ(z * 1.25); };
    box.querySelector(".phm").onclick = function () { setZ(z / 1.25); };
    box.querySelector(".ph1").onclick = function () { z = 1; x = y = 0; apply(); };
    box.querySelector(".phprev").onclick = function () { go(-1); };
    box.querySelector(".phnext").onclick = function () { go(1); };
    bar.oninput = function () { setZ(bar.value / 100); };
    st.addEventListener("wheel", function (e) {
      e.preventDefault();
      var r = im.getBoundingClientRect(), cx = e.clientX - (r.left + r.width / 2), cy = e.clientY - (r.top + r.height / 2);
      var nz = Math.min(8, Math.max(1, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))), k = nz / z;
      x -= cx * (k - 1); y -= cy * (k - 1); z = nz; if (z === 1) x = y = 0; apply();
    }, { passive: false });
    st.addEventListener("dblclick", function () { if (z > 1) { z = 1; x = y = 0; } else z = 2.5; apply(); });
    st.addEventListener("pointerdown", function (e) { if (z <= 1) return; drag = { sx: e.clientX - x, sy: e.clientY - y }; st.setPointerCapture(e.pointerId); st.classList.add("drag"); });
    st.addEventListener("pointermove", function (e) { if (!drag) return; x = e.clientX - drag.sx; y = e.clientY - drag.sy; apply(); });
    st.addEventListener("pointerup", function () { drag = null; st.classList.remove("drag"); });
    st.addEventListener("click", function (e) { if (e.target === st && z === 1) close(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "+" || e.key === "=") setZ(z * 1.25); else if (e.key === "-") setZ(z / 1.25);
    });
  }
  function setZ(v) { z = Math.min(8, Math.max(1, v)); if (z === 1) x = y = 0; apply(); }
  function apply() { im.style.transform = "translate(" + x + "px," + y + "px) scale(" + z + ")"; bar.value = Math.round(z * 100); pct.textContent = Math.round(z * 100) + "%"; box.classList.toggle("zoomed", z > 1); }
  function show(i) {
    ci = (i + cur.length) % cur.length; var p = cur[ci];
    z = 1; x = y = 0; im.src = p.src; im.alt = p.cap; apply();
    box.querySelector(".phcap").innerHTML = "<b>" + esc(p.cap) + "</b>" + (p.cred ? "<span>" + esc(p.cred) + "</span>" : "") + (p.href ? ' <a href="' + esc(p.href) + '">' + (IT() ? "Leggi l’articolo →" : "Read the article →") + "</a>" : "");
    box.querySelector(".phprev").hidden = box.querySelector(".phnext").hidden = cur.length < 2;
  }
  function open(list, i) { if (!box) build(); last = document.activeElement; cur = list; box.hidden = false; document.body.style.overflow = "hidden"; show(i); box.querySelector(".phx").focus(); }
  function close() { box.hidden = true; document.body.style.overflow = ""; if (last && last.focus) last.focus(); }
  function go(d) { show(ci + d); }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".pht");
    if (t && PH) { e.preventDefault(); open(PH.map(function (p) { return { src: p.src, cap: p.cap, cred: p.cred, href: "#/photography/" + p.id }; }), +t.dataset.i); return; }
    var img = e.target.closest && e.target.closest("#viewMain .art-fig img, #viewMain .side-box img, #viewMain figure.in-testo img");
    if (img) {
      e.preventDefault();
      var all = [].slice.call(document.querySelectorAll("#viewMain .art-fig img, #viewMain .side-box img, #viewMain figure.in-testo img"));
      open(all.map(function (m) { var f = m.closest("figure"), fc = f && f.querySelector("figcaption"); return { src: m.currentSrc || m.src, cap: fc ? (fc.querySelector("b") || fc).textContent : m.alt, cred: fc && fc.querySelector("span") ? fc.querySelector("span").textContent : "" }; }), all.indexOf(img));
    }
  }, true);
})();
