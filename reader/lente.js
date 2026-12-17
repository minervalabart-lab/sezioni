/* MinervaLab Art — lente a schermo intero comune (rotellina, barra 100–800 %, trascinamento, frecce) · 17/12/2026 */
(function () {
  "use strict";
  if (window.MLALente) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var IT = function () { return (document.documentElement.lang || "").indexOf("it") === 0; };
  var box, im, bar, pct, z = 1, x = 0, y = 0, drag = null, cur = [], ci = 0, last = null;
  function build() {
    box = document.createElement("div"); box.className = "phlb"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.hidden = true;
    box.innerHTML = '<div class="phst"><img alt=""></div><div class="phtop"><span class="phcap"></span><button type="button" class="phx" aria-label="Close">✕</button></div>' +
      '<div class="phbar"><button type="button" class="phprev" aria-label="Previous">‹</button><button type="button" class="phm" aria-label="Zoom out">−</button>' +
      '<input type="range" min="100" max="800" step="5" value="100" aria-label="Zoom"><button type="button" class="php" aria-label="Zoom in">+</button><output>100%</output>' +
      '<button type="button" class="ph1">1:1</button><button type="button" class="phnext" aria-label="Next">›</button></div>';
    (document.fullscreenElement || document.body).appendChild(box);
    im = box.querySelector(".phst img"); bar = box.querySelector("input"); pct = box.querySelector("output");
    var st = box.querySelector(".phst");
    box.querySelector(".phx").onclick = close;
    box.querySelector(".php").onclick = function () { setZ(z * 1.25); };
    box.querySelector(".phm").onclick = function () { setZ(z / 1.25); };
    box.querySelector(".ph1").onclick = function () { z = 1; x = y = 0; apply(); };
    box.querySelector(".phprev").onclick = function () { show(ci - 1); };
    box.querySelector(".phnext").onclick = function () { show(ci + 1); };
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
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "ArrowRight") show(ci + 1); else if (e.key === "ArrowLeft") show(ci - 1);
      else if (e.key === "+" || e.key === "=") setZ(z * 1.25); else if (e.key === "-") setZ(z / 1.25);
    }, true);
  }
  function setZ(v) { z = Math.min(8, Math.max(1, v)); if (z === 1) x = y = 0; apply(); }
  function apply() { im.style.transform = "translate(" + x + "px," + y + "px) scale(" + z + ")"; bar.value = Math.round(z * 100); pct.textContent = Math.round(z * 100) + "%"; box.classList.toggle("zoomed", z > 1); }
  function show(i) {
    ci = (i + cur.length) % cur.length; var p = cur[ci];
    z = 1; x = y = 0; im.src = p.src; im.alt = p.cap || ""; apply();
    box.querySelector(".phcap").innerHTML = "<b>" + esc(p.cap) + "</b>" + (p.cred ? "<span>" + esc(p.cred) + "</span>" : "") + (p.href ? ' <a href="' + esc(p.href) + '">' + (IT() ? "Leggi l’articolo →" : "Read the article →") + "</a>" : "");
    box.querySelector(".phprev").hidden = box.querySelector(".phnext").hidden = cur.length < 2;
  }
  function open(list, i) {
    if (!box) build();
    var host = document.fullscreenElement || document.body; if (box.parentNode !== host) host.appendChild(box);
    last = document.activeElement; cur = list; box.hidden = false; document.documentElement.classList.add("phlb-on"); show(i || 0); box.querySelector(".phx").focus();
  }
  function close() { box.hidden = true; document.documentElement.classList.remove("phlb-on"); if (last && last.focus) last.focus(); }
  function fromImgs(all) {
    return all.map(function (m) {
      var f = m.closest("figure"), fc = f && f.querySelector("figcaption");
      var cap = fc ? ((fc.querySelector("b") || fc).textContent || "").trim() : (m.alt || "");
      var cred = fc && fc.querySelector("span") ? fc.querySelector("span").textContent : "";
      return { src: m.currentSrc || m.src, cap: cap, cred: cred };
    });
  }
  /* gruppi di immagini che si aprono con la lente */
  var GROUPS = [".mz-spread img", "#viewMain .art-fig img, #viewMain .side-box img, #viewMain figure.in-testo img", "[data-lente] img, img[data-lente]"];
  document.addEventListener("click", function (e) {
    if (!e.target || !e.target.closest || window.MLA_PHOTO_ZOOM_OWNS && e.target.closest("#viewMain")) return;
    for (var g = 0; g < GROUPS.length; g++) {
      var img = e.target.closest(GROUPS[g].split(", ").map(function (s) { return s; }).join(", "));
      if (img && img.tagName === "IMG") {
        e.preventDefault(); e.stopPropagation();
        var all = [].slice.call(document.querySelectorAll(GROUPS[g]));
        if (g === 0) { /* nella rivista: tutte le immagini dell'articolo, non solo la doppia pagina */
          var pagesAll = window.MLARivista && window.MLARivista.allImages ? window.MLARivista.allImages() : null;
          if (pagesAll && pagesAll.length) { var k = pagesAll.findIndex(function (q) { return q.src === (img.currentSrc || img.src); }); open(pagesAll, k < 0 ? 0 : k); return; }
        }
        open(fromImgs(all), all.indexOf(img)); return;
      }
    }
  }, true);
  window.MLALente = { open: open };
})();
