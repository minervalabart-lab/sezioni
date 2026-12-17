/* Ascolto in tutti gli articoli (17/12 17:52): il «Listen» già esistente, sulla riga dell'occhiello accanto a «Read»;
   a riposo nessuna barra; al tocco i controlli si aprono sotto il titolo e parte l'ascolto (Sator 17/12 17:39–17:41) */
(function () {
  function mount() {
    var wrap = document.querySelector("#viewMain .article-wrap"); if (!wrap) return;
    var box = wrap.querySelector("#podBox"), h1 = wrap.querySelector("h1.art-title");
    if (!h1) return;
    if (!box) { /* articolo senza audio: solo i pulsanti sulla riga dell'occhiello */
      if (h1.dataset.tools) return;
      var k0 = wrap.querySelector(".art-kick"), o0 = h1.querySelector(".rd-btn"), r0 = h1.querySelector(".rd-read:not(.ph)");
      if (!k0 || (!o0 && !r0)) return;
      h1.dataset.tools = "1";
      var t0 = document.createElement("span"); t0.className = "kick-tools"; k0.classList.add("has-tools"); k0.appendChild(t0);
      var mv = function () { var r = h1.querySelector(".rd-read:not(.ph)"); if (r) { if (!h1.querySelector(".rd-read.ph")) { var ph = document.createElement("span"); ph.className = "rd-read ph"; ph.hidden = true; h1.appendChild(ph); } t0.insertBefore(r, t0.firstChild); }
        var o = h1.querySelector(".rd-btn"); if (o) t0.appendChild(o); };
      mv(); new MutationObserver(mv).observe(h1, { childList: true });
      return;
    }
    if (box.dataset.poesia) return;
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
