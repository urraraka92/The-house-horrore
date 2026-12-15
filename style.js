*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;overflow:hidden;background:#000;font-family:Georgia,serif;color:#ddd}
#game{position:fixed;inset:0;width:100%;height:100%}
.hidden{display:none!important}
.screen{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;text-align:center;
  background:radial-gradient(ellipse at 50% 30%,#2a0808 0%,#0a0203 60%,#000 100%);overflow:hidden}
#gameover,#win{background:rgba(10,0,0,.85)}
.content{position:relative;z-index:5;padding:20px}
.moon{position:absolute;top:8%;right:14%;width:90px;height:90px;border-radius:50%;
  background:radial-gradient(circle at 35% 35%,#fff7d6,#b9a97a);box-shadow:0 0 80px 25px rgba(255,240,180,.25)}
.house{position:absolute;bottom:0;left:0;width:100%;height:75%;opacity:.95}
.win{filter:drop-shadow(0 0 8px #ffb300);animation:flick 4s infinite}
.w2{animation-delay:1.3s}.w3{animation-delay:2.2s}
@keyframes flick{0%,100%{opacity:1}45%{opacity:.9}48%{opacity:.1}52%{opacity:1}80%{opacity:.7}}

/* brouillard */
.fog{position:absolute;left:-50%;width:200%;height:55%;bottom:0;z-index:3;pointer-events:none;
  background:radial-gradient(ellipse at 20% 60%,rgba(200,200,210,.28),transparent 55%),
             radial-gradient(ellipse at 60% 40%,rgba(180,180,195,.22),transparent 50%),
             radial-gradient(ellipse at 85% 70%,rgba(200,200,210,.25),transparent 55%);
  filter:blur(18px);animation:fogMove 40s linear infinite alternate}
.f2{bottom:-8%;height:45%;opacity:.8;animation-duration:60s;animation-direction:alternate-reverse}
@keyframes fogMove{from{transform:translateX(0)}to{transform:translateX(25%)}}

/* titre rouge qui dégouline */
.title{position:relative;display:inline-block;font-family:'Creepster',Impact,fantasy;font-weight:400;
  font-size:clamp(42px,9vw,110px);letter-spacing:4px;color:#c40000;line-height:1;
  text-shadow:0 2px 0 #6e0000,0 5px 0 #3a0000,0 0 25px rgba(255,0,0,.55);animation:pulse 3s infinite}
.title.small{font-size:clamp(30px,6vw,70px)}
.title.ok{color:#2fa84f;text-shadow:0 3px 0 #0b4d1d,0 0 25px rgba(0,255,100,.4)}
@keyframes pulse{50%{text-shadow:0 2px 0 #6e0000,0 5px 0 #3a0000,0 0 45px rgba(255,0,0,.9)}}
.drips{position:absolute;left:0;right:0;top:62%;height:0}
.drips i{position:absolute;top:0;width:var(--w);height:0;border-radius:0 0 50% 50%;
  background:linear-gradient(#c40000,#7a0000);animation:drip var(--d) var(--delay) infinite ease-in}
.drips i::after{content:"";position:absolute;bottom:-4px;left:50%;width:calc(var(--w) + 4px);height:calc(var(--w) + 6px);
  transform:translateX(-50%);background:#8a0000;border-radius:50% 50% 55% 55%}
@keyframes drip{0%{height:0;opacity:1}70%{height:var(--h);opacity:1}100%{height:calc(var(--h) + 80px);opacity:0}}

.sub{margin:26px 0 22px;font-size:1.15rem;color:#bbb;text-shadow:0 0 6px #000}
.help{margin-top:24px;font-size:.85rem;color:#888}
.btn{padding:14px 52px;font-family:'Creepster',Impact,fantasy;font-size:2rem;letter-spacing:3px;color:#ddd;cursor:pointer;
  background:linear-gradient(#5a0000,#2a0000);border:2px solid #900;border-radius:6px;transition:.2s}
.btn:hover{color:#fff;box-shadow:0 0 25px #f00;transform:scale(1.06)}

/* HUD */
#hud{position:fixed;inset:0;z-index:5;pointer-events:none}
#keys{position:absolute;top:18px;left:20px;font-size:1.3rem;text-shadow:0 0 6px #000;color:#e8c14a}
#msg{position:absolute;bottom:12%;width:100%;text-align:center;font-size:1.3rem;text-shadow:0 0 8px #000;opacity:0;transition:opacity .4s}
#msg.show{opacity:1}
#cross{position:absolute;top:50%;left:50%;width:5px;height:5px;margin:-2px;border-radius:50%;background:rgba(255,255,255,.5)}
#vignette{position:absolute;inset:0;box-shadow:inset 0 0 180px 40px rgba(0,0,0,.9);transition:box-shadow .3s}
#vignette.danger{box-shadow:inset 0 0 160px 70px rgba(160,0,0,.75);animation:beat .6s infinite}
@keyframes beat{50%{opacity:.6}}
