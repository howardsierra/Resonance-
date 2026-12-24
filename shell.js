export const shell = `<style>
*{box-sizing:border-box}:host{all:initial;display:block;margin:0;background:#101111;color:#faf7ef;font:15px system-ui;--a:#ffbf90}button,input,textarea,select{font:inherit;color:inherit}button{cursor:pointer;background:none;border:0;padding:0;text-align:left}button:hover,.on,em{color:var(--a)}header,footer,.flex,.row,nav,.tools{display:flex;align-items:center;gap:16px}header,footer{position:fixed;width:100%;left:0;z-index:4;background:#101111fa;padding:0 5%;height:74px;justify-content:space-between;border-bottom:1px solid #ffffff15}header{top:0}nav{gap:26px}nav button,small{color:#b2b2ae;font-size:13px}.brand{font-size:21px;font-weight:700;letter-spacing:-1px}.brand i{display:inline-block;width:28px;height:26px;vertical-align:middle;background:repeating-linear-gradient(90deg,var(--a) 0 3px,transparent 3px 5px);clip-path:polygon(0 35%,20% 28%,38% 0,60% 30%,80% 10%,100% 40%,100% 60%,75% 96%,53% 70%,36% 100%,0 65%);margin-right:9px}
main{width:100%;max-width:1260px;margin:auto;padding:100px 5% 150px}section{position:relative;isolation:isolate;overflow:hidden;border-radius:20px;padding:4%;min-height:345px;display:flex;flex-direction:column;justify-content:center;align-items:start;background:#241f1a}section img{position:absolute;right:0;top:0;width:72%;height:100%;object-fit:cover;object-position:center 65%;z-index:-2}section:before{content:'';position:absolute;inset:0;background:linear-gradient(92deg,#181510 10%,#181510ea 29%,transparent 85%);z-index:-1}
h1,h2,p{margin:0}h1{font:normal clamp(48px,6.4vw,98px)/1 Georgia;letter-spacing:-.06em;margin:18px 0}h2{letter-spacing:-1px;font-size:24px;margin:32px 0 16px}p{color:#c8c5be;line-height:1.6;max-width:560px;margin-bottom:18px;white-space:pre-wrap}em{font:600 11px monospace;letter-spacing:2px;text-transform:uppercase}.tools{flex-wrap:wrap;gap:9px;margin:10px 0}.pill,.hot,select{display:inline-block;font-weight:600;font-size:13px;background:#ffffff12;border:1px solid #ffffff28;border-radius:40px;padding:12px 18px;cursor:pointer}.hot{background:var(--a);color:#211711}.hot:hover{color:black}select,option{background:#252524;max-width:100%}.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:20px}.grid button{min-width:0;align-self:start}.grid img,.cover{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;margin-bottom:11px}.grid b,small{display:block;margin:4px 0}.row{padding:10px 0;border-bottom:1px solid #ffffff13;min-height:60px}.row img,footer img{width:48px;height:48px;border-radius:6px;object-fit:cover}.grow{flex:1;min-width:0}.split{display:grid;grid-template-columns:40% 1fr;align-items:center;gap:6%}.split h1{font-size:clamp(41px,5vw,74px)}footer{bottom:0;height:84px;background:#1d1d1c;border-top:1px solid #ffffff19}.play{width:44px;height:44px;border-radius:50%;background:#fff;color:#111;text-align:center;font-size:18px;flex:none}input[type=range]{accent-color:var(--a);width:100%;margin:0;cursor:pointer}#seek{position:absolute;top:-9px;left:0;height:17px}.cut{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;display:block}article,textarea{display:block;background:#1e1e1e;border:1px solid #ffffff15;border-radius:14px;padding:20px;margin:14px 0;width:100%;line-height:1.65}textarea{min-height:145px}blockquote{font:italic 28px/1.25 Georgia;margin:26px 0;max-width:620px}#lines{font:500 clamp(20px,3vw,32px)/1.55 system-ui;white-space:pre-wrap;overflow-wrap:anywhere;margin:24px 0}#words{min-height:35dvh;font-size:16px}#lyricFile{display:block;width:100%;padding:12px 0}#toast{position:fixed;top:78px;left:50%;transform:translateX(-50%);background:#ffe1c5;color:#251f19;border-radius:12px;padding:14px;z-index:8;max-width:90%;width:max-content}
@media(max-width:760px){header{height:55px}nav{position:fixed;bottom:0;left:0;width:100%;background:#151515;justify-content:space-evenly;height:calc(54px + env(safe-area-inset-bottom));padding-bottom:env(safe-area-inset-bottom);gap:0}nav button{font-size:12px;padding:10px 4px}footer{bottom:calc(54px + env(safe-area-inset-bottom));height:66px;gap:12px}footer img{width:40px;height:40px}.wide{display:none}main{padding:69px 4% 176px}section{min-height:340px;justify-content:end;padding:20px}section img{width:100%}section:before{background:linear-gradient(transparent,#0d0c0ade 72%)}h1{margin:10px 0}.grid{grid-template-columns:repeat(2,1fr);gap:15px}.grid button:nth-child(5){display:none}.split{display:block}.cover{width:min(70%,32vh);margin:8px auto 25px}.row{gap:10px}.pill,.hot{padding:11px 14px}.flex{gap:10px}.brand{font-size:18px}.play{width:39px;height:39px}article{padding:16px}h2{font-size:21px}}

dialog{border:0;padding:0;inset:0;margin:0;max-width:none;max-height:none;width:100%;height:100vh;height:100dvh;background:#101111;color:#faf7ef;overscroll-behavior:contain;overflow:auto}
dialog::backdrop{background:#101111}
select,textarea,input{font-size:16px}summary,button{cursor:pointer}
h1,b,.row span,#lines,p{overflow-wrap:anywhere}
button:focus-visible,summary:focus-visible{outline:2px solid var(--a)}
#mini{font-size:24px;padding:5px 10px}
input[type=text]{width:100%;border:1px solid #ffffff30;background:#141414;padding:13px;border-radius:10px;margin:8px 0}
label{display:block;margin:12px 0}
label select{display:block;margin-top:8px;width:100%}
pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto}
#review{min-height:230px}
#commentary{border-top:3px solid var(--a)}
@media(max-width:760px){header{gap:4px}header button{font-size:13px}.tools select{max-width:100%}.grid button:nth-child(5){display:block}.grid button:nth-child(5):last-child{grid-column:span 2}.grid button:nth-child(5) img{max-height:145px}.row img{width:38px;height:38px}.tools{gap:6px}article{padding:13px}.brand{font-size:17px}}

label small{white-space:normal}
input[type=checkbox]{accent-color:var(--a);width:18px;height:18px;vertical-align:-3px;margin-right:8px}
#lyricFile,input[type=file]{max-width:100%}
.artists{margin-bottom:18px}.pill.on{border-color:var(--a)}
.tag{color:#211711;background:var(--a);border-radius:5px;font:600 10px monospace;padding:2px 6px;margin-left:8px;text-transform:uppercase;white-space:nowrap}
@media(max-width:400px){nav button{font-size:11px;padding:10px 2px}}

/* ── finish ── */
dialog{background:#0e0d0d;scrollbar-color:#ffffff30 transparent;-webkit-font-smoothing:antialiased}
#glow{position:fixed;inset:-80px;background-size:cover;background-position:center;filter:blur(70px) saturate(1.5);opacity:.3;pointer-events:none;z-index:0;transition:background-image .6s}
#glow:after{content:'';position:absolute;inset:0;background:linear-gradient(#0e0d0d40,#0e0d0dd9 75%)}
main{position:relative;z-index:1}
header{background:#0e0d0dbf;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
footer{background:#1a1716e0;-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px);z-index:4}
nav button{padding:8px 0;border-bottom:2px solid transparent;transition:color .15s}nav button.on{border-color:var(--a);color:var(--a)}nav svg{display:none}
section{border:1px solid #ffffff14;box-shadow:0 24px 60px #0008}
section em,main>em{display:block}
.pill,.hot,select{transition:background .15s,border-color .15s,transform .1s}.pill:hover{background:#ffffff20;border-color:#ffffff40}.pill:active,.hot:active,.play:active{transform:scale(.97)}
.hot{background:linear-gradient(180deg,#ffd0ad,#ffb27c);border-color:transparent;box-shadow:0 6px 22px #ffbf9033}.pill.on{background:#ffbf901f;color:var(--a)}
article{background:#ffffff0a;border-color:#ffffff14;border-radius:18px;box-shadow:inset 0 1px #ffffff0a}
article>h2:first-child{margin-top:2px;font-size:20px}article>:last-child{margin-bottom:0}
input[type=password]{width:100%;border:1px solid;padding:13px;margin:8px 0}textarea,input[type=text],input[type=password]{background:#0b0a0a99;border-color:#ffffff22;border-radius:12px;transition:border-color .15s}textarea:focus,input[type=text]:focus{outline:0;border-color:var(--a);box-shadow:0 0 0 3px #ffbf9022}
label{color:#d8d5ce;font-size:14px}
.grid img,.cover{box-shadow:0 14px 34px #0009;transition:transform .25s}.grid button:hover img{transform:translateY(-4px)}
.cover{border-radius:16px}
.row{padding:8px 10px;margin:0 -10px;border-radius:12px;border-bottom-color:#ffffff0d;transition:background .15s}.row:hover{background:#ffffff0d}.row:has(.on){background:#ffbf9012}
.row img{box-shadow:0 4px 12px #0007}
.play{box-shadow:0 6px 20px #0008;transition:transform .1s}
input[type=range]{-webkit-appearance:none;appearance:none;background:none}
input[type=range]::-webkit-slider-runnable-track{height:3px;background:linear-gradient(90deg,var(--a) var(--p,0%),#ffffff2e var(--p,0%))}
input[type=range]::-moz-range-track{height:3px;background:#ffffff2e}input[type=range]::-moz-range-progress{height:3px;background:var(--a)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;margin-top:-5px;border-radius:50%;background:var(--a);box-shadow:0 0 0 4px #ffbf9026}
input[type=range]::-moz-range-thumb{width:13px;height:13px;border:0;border-radius:50%;background:var(--a)}
input[type=file]{font-size:14px;color:#b2b2ae}
input[type=file]::file-selector-button{font:600 13px system-ui;color:#faf7ef;background:#ffffff14;border:1px solid #ffffff28;border-radius:40px;padding:11px 18px;margin-right:12px;cursor:pointer}
input[type=checkbox]{-webkit-appearance:none;appearance:none;position:relative;flex:none;width:44px;height:26px;margin:0 12px 0 0;border-radius:26px;background:#ffffff26;vertical-align:middle;cursor:pointer;transition:background .2s}
input[type=checkbox]:after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 2px 5px #0006;transition:transform .2s}
input[type=checkbox]:checked{background:var(--a)}input[type=checkbox]:checked:after{transform:translateX(18px)}
input[type=checkbox]:disabled{opacity:.4}input[type=checkbox]:focus-visible{outline:2px solid var(--a);outline-offset:3px}
.switch{display:flex;align-items:center;justify-content:space-between;gap:18px;margin:0;padding:12px 0;font-size:15px;color:#faf7ef;cursor:pointer}.switch+.switch{border-top:1px solid #ffffff10}.switch input{margin:0}.switch small{line-height:1.45}
details{margin:18px 0}summary{list-style:none;display:inline-flex;align-items:center;gap:10px;font-weight:600;font-size:13px;padding:11px 18px;border:1px solid #ffffff28;border-radius:40px;background:#ffffff0d}summary::-webkit-details-marker{display:none}
summary:after{content:'';width:6px;height:6px;border:solid var(--a);border-width:0 2px 2px 0;transform:rotate(45deg) translate(-2px,-2px);transition:transform .2s}details[open]>summary:after{transform:rotate(225deg) translate(-2px,-2px)}
pre{font:12px/1.6 ui-monospace,monospace;background:#0b0a0a99;border:1px solid #ffffff14;border-radius:14px;padding:16px;color:#c8c5be}#reads pre{max-height:50vh}
.sheet .pill,.timeline .pill{margin-top:12px;padding:8px 14px;font-size:12px}.timeline{margin:10px 0;padding-left:16px;border-left:2px solid #ffbf9040}.timeline>div{position:relative;padding:8px 0}.timeline>div:before{content:'';position:absolute;left:-21px;top:15px;width:8px;height:8px;border-radius:50%;background:var(--a)}.timeline b{display:block;font:400 18px/1.3 Georgia,serif}
#catalog{margin-top:18px;padding-top:4px;border-top:1px solid #ffffff14}
#profile{background:linear-gradient(150deg,#ffbf9014,#ffffff08);border-color:#ffbf9033;scroll-margin-top:80px}#profile textarea{min-height:110px}
#sidecar{background:linear-gradient(150deg,#ffffff0d,#ffbf900d)}
.songs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:12px;margin:14px 0 4px}
.sheet{position:relative;padding:16px 18px;border-radius:14px;background:linear-gradient(150deg,#ffbf901c,#ffffff08 60%);border:1px solid #ffffff14}
.sheet b{display:block;font:400 21px/1.2 Georgia,serif}.sheet p{margin:8px 0 0;font-size:14px}.sheet i{display:block;margin-top:10px;padding-left:12px;border-left:2px solid #ffbf9066;font:italic 15px/1.6 Georgia,serif;color:#e6e1d7;white-space:pre-line}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.chips span{font-size:11px;color:#e6c9b2;background:#ffbf9017;border-radius:20px;padding:4px 10px}
#toast{box-shadow:0 14px 40px #000a;border-radius:30px;padding:12px 20px;font-weight:600;font-size:14px}
.eq{display:inline-flex;align-items:flex-end;gap:2px;width:14px;height:13px;margin-right:10px;vertical-align:-1px}.eq i{flex:1;height:35%;background:var(--a);border-radius:1px}
dialog.playing .eq i{animation:eq .9s ease-in-out infinite alternate}.eq i:nth-child(2){animation-delay:-.5s!important}.eq i:nth-child(3){animation-delay:-.25s!important}@keyframes eq{to{height:100%}}
@media(max-width:760px){header{padding:0 4%;-webkit-backdrop-filter:none;backdrop-filter:none;background:#0e0d0d}nav{background:#121010;padding:0 2% env(safe-area-inset-bottom)}nav button{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10px!important;padding:6px 2px;border:0;flex:1}nav svg{display:block;width:20px;height:20px}.cover{box-shadow:0 20px 50px #000b}.switch{gap:12px}}
@media(prefers-reduced-motion:reduce){*,:after{animation:none!important;transition:none!important}}
</style><dialog aria-label="Resonance"><div id=glow aria-hidden=true></div><header><button class=brand data-action="go('Home')"><i></i>resonance</button><nav></nav><button data-action="go('Notes')">▤　Liner notes</button><button id=mini aria-label="Minimize Resonance">⌄</button></header>
<main></main><audio></audio><footer><input type=range aria-label="Seek" id=seek min=0 max=1000 value=0><button class="grow flex" data-action="go('Player')"><img id=art><span class=grow><b id=titlebar class=cut></b><small id=who class=cut></small></span></button><button aria-label=Previous data-action="step(-1)">❮❮</button><button class=play aria-label=Play id=play data-action="toggle()">▶</button><button aria-label=Next data-action="step(1)">❯❯</button><div class="grow wide" style="text-align:right"><span id=clock></span>　<button data-action="go('Lyrics')">Lyrics</button>　<button data-action="go('Album')">Queue</button></div></footer><div id=toast hidden></div>
</dialog>`;
