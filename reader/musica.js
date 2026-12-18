/* MinervaLab Art — musica di sottofondo (dal codice personalizzato del Builder, 20/11). Nelle cornici del Builder non parte: lì c'è già quella del sito. */
(function(){ if (window.top !== window.self || document.documentElement.classList.contains("mla-embed")) return;

(function(){
var GB="https://archive.org/download/OpenGoldbergVariations/",CH="https://archive.org/download/musopen-chopin/";
function u(b,f){return b+encodeURIComponent(f)+".mp3"}
var PLAYLIST=[
 {src:u(GB,"Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 01 Aria"), t:"J. S. Bach, Goldberg Variations BWV 988: Aria", p:"Kimiko Ishizaka, piano (Open Goldberg Variations, 2012)", lic:"CC0", url:"https://archive.org/details/OpenGoldbergVariations"},
 {src:u(CH,"Nocturne Op. 9 no. 2 in E flat major"), t:"F. Chopin, Nocturne Op. 9 No. 2", p:"Musopen", lic:"CC0", url:"https://archive.org/details/musopen-chopin"},
 {src:u(CH,"Nocturne B. 49 in C sharp minor 'Lento con gran espressione' (1)"), t:"F. Chopin, Nocturne in C♯ minor «Lento con gran espressione»", p:"Musopen", lic:"CC0", url:"https://archive.org/details/musopen-chopin"},
 {src:u(CH,"Prelude Op. 28 no. 15"), t:"F. Chopin, Prelude Op. 28 No. 15", p:"Musopen", lic:"CC0", url:"https://archive.org/details/musopen-chopin"},
 {src:u(CH,"Nocturne Op. 27 no. 1 in C sharp minor"), t:"F. Chopin, Nocturne Op. 27 No. 1", p:"Musopen", lic:"CC0", url:"https://archive.org/details/musopen-chopin"},
 {src:u(CH,"Nocturne Op. 62 no. 2 in E major"), t:"F. Chopin, Nocturne Op. 62 No. 2", p:"Musopen", lic:"CC0", url:"https://archive.org/details/musopen-chopin"},
 {src:u(GB,"KimikoIshizaka-J.s.Bach--open-GoldbergVariationsBwv988piano-31AriaDaCapoEFine"), t:"J. S. Bach, Goldberg Variations BWV 988: Aria da capo", p:"Kimiko Ishizaka, piano (Open Goldberg Variations, 2012)", lic:"CC0", url:"https://archive.org/details/OpenGoldbergVariations"}
];
if(!PLAYLIST.length||window.__mlMusic)return;window.__mlMusic=1;
var K="ml-musica",SKIP=/^\/(musica)(\/|$)/;
function st(){try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return {}}}
function save(o){try{var s=st();for(var k in o)s[k]=o[k];localStorage.setItem(K,JSON.stringify(s))}catch(e){}}
function it(){try{return (localStorage.getItem("ml-lang")||"en")==="it"}catch(e){return false}}
var T={on:["Background music","Musica di sottofondo"],play:["Play","Ascolta"],pause:["Pause","Pausa"],next:["Next","Successivo"],vol:["Volume","Volume"],close:["Close","Chiudi"],note:["Classical music, public-domain recordings","Musica classica, registrazioni di pubblico dominio"]};
function L(k){return T[k][it()?1:0]}
var a=new Audio();a.preload="none";var S=st(),i=+S.i||0,open=false;a.volume=S.v!=null?+S.v:.35;
function load(n,pos){i=(n+PLAYLIST.length)%PLAYLIST.length;a.src=PLAYLIST[i].src;if(pos){a.addEventListener("loadedmetadata",function f(){a.removeEventListener("loadedmetadata",f);try{a.currentTime=pos}catch(e){}})}save({i:i});ui()}
function play(){var p=a.play();save({on:1});if(p&&p.catch)p.catch(function(){wait()});ui()}
function pause(){a.pause();save({on:0});ui()}
function wait(){function go(){document.removeEventListener("pointerdown",go,true);document.removeEventListener("keydown",go,true);if(st().on)a.play().catch(function(){})}document.addEventListener("pointerdown",go,true);document.addEventListener("keydown",go,true)}
a.addEventListener("ended",function(){load(i+1);a.play().catch(function(){})});
var errs=0;a.addEventListener("error",function(){if(++errs>=PLAYLIST.length){a.pause();save({on:0});ui();return}var was=st().on;load(i+1);if(was)a.play().catch(function(){})});a.addEventListener("playing",function(){errs=0});
setInterval(function(){if(!a.paused)save({t:a.currentTime})},4000);
window.addEventListener("pagehide",function(){if(!a.paused)save({t:a.currentTime})});
/* pausa quando parte un altro audio/video, anche dentro i blocchi del sito */
function watch(doc){try{doc.addEventListener("play",function(e){if(e.target!==a&&!a.paused){a.pause();ui()}},true)}catch(e){}}
function hookFrames(){[].forEach.call(document.querySelectorAll("iframe"),function(f){if(f.__mlm)return;f.__mlm=1;function h(){try{watch(f.contentDocument)}catch(e){}}h();f.addEventListener("load",h)})}
var css=".mlm{position:fixed;left:16px;bottom:16px;z-index:2147483000;font:600 14px/1.2 'Titillium Web',Arial,sans-serif;color:#F6F3E8}"+
".mlm>button{width:48px;height:48px;border-radius:50%;border:1px solid rgba(255,220,144,.7);background:#1b242c;color:#ffdc90;font-size:20px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}"+
".mlm>button.on{background:#9a3d21;color:#fff}"+
".mlm .pn{position:absolute;left:0;bottom:58px;width:290px;background:#1b242c;border:1px solid rgba(255,220,144,.45);border-radius:10px;padding:14px;box-shadow:0 8px 28px rgba(0,0,0,.35)}"+
".mlm .pn small{display:block;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#ffdc90;margin-bottom:6px}"+
".mlm .tt{font-size:15px;margin-bottom:2px}.mlm .pp{font-weight:400;font-size:13px;opacity:.8;margin-bottom:10px}.mlm .pp a{color:#ffdc90}"+
".mlm .rw{display:flex;gap:8px;align-items:center}.mlm .rw button{border:1px solid rgba(255,220,144,.6);background:transparent;color:#F6F3E8;border-radius:999px;padding:7px 12px;cursor:pointer;font:600 13px 'Titillium Web',Arial,sans-serif}"+
".mlm input{flex:1;accent-color:#ffdc90}.mlm .nt{font-weight:400;font-size:11px;opacity:.7;margin-top:10px}"+
".mlm button:focus-visible{outline:2px solid #ffdc90;outline-offset:2px}@media print{.mlm{display:none}}";
var box,btn,pn;
function ui(){if(!btn)return;var on=!a.paused;btn.classList.toggle("on",on);btn.setAttribute("aria-label",L("on")+": "+(on?L("pause"):L("play")));btn.setAttribute("aria-expanded",open?"true":"false");btn.textContent=on?"♫":"♪";
 pn.hidden=!open;if(!open)return;var t=PLAYLIST[i];
 pn.innerHTML='<small>'+L("on")+'</small><div class="tt"></div><div class="pp"></div><div class="rw"><button type="button" data-a="pp"></button><button type="button" data-a="nx">'+L("next")+'</button><input type="range" min="0" max="1" step="0.05" aria-label="'+L("vol")+'"></div><div class="nt">'+L("note")+'</div>';
 pn.querySelector(".tt").textContent=t.t;var pp=pn.querySelector(".pp");pp.textContent=(t.p||"")+(t.lic?" · "+t.lic+" ":" ");if(t.url){var l=document.createElement("a");l.href=t.url;l.target="_blank";l.rel="noopener";l.textContent="↗";pp.appendChild(l)}
 var b=pn.querySelector('[data-a="pp"]');b.textContent=on?L("pause"):L("play");b.onclick=function(){a.paused?play():pause()};
 pn.querySelector('[data-a="nx"]').onclick=function(){var was=!a.paused;load(i+1);if(was||st().on)play()};
 var v=pn.querySelector("input");v.value=a.volume;v.oninput=function(){a.volume=+v.value;save({v:a.volume})};}
function mount(){
 var s=document.createElement("style");s.textContent=css;document.head.appendChild(s);
 box=document.createElement("div");box.className="mlm";btn=document.createElement("button");btn.type="button";pn=document.createElement("div");pn.className="pn";pn.hidden=true;
 box.appendChild(pn);box.appendChild(btn);document.body.appendChild(box);
 btn.onclick=function(){if(a.paused){if(!a.src)load(i,0);play();open=true}else{open=!open}ui()};
 document.addEventListener("keydown",function(e){if(e.key==="Escape"&&open){open=false;ui()}});
 watch(document);hookFrames();try{new MutationObserver(hookFrames).observe(document.body,{childList:true,subtree:true})}catch(e){}
 load(i,+S.t||0);
 if(S.on&&!SKIP.test(location.pathname))play();
 ui();
 window.addEventListener("storage",function(e){if(e.key==="ml-lang")ui()});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();

})();
