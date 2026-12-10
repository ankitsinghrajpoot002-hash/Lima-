/* Full-screen clock: tap = change style, double-tap = full screen */
(()=>{const st=['Classic','Thin','Neon','Outline'],c=$('#clk');
document.head.insertAdjacentHTML('beforeend','<style>.cs1{font-weight:200}.cs2{color:#fff;text-shadow:0 0 28px var(--a),0 0 6px var(--a)}.cs3{color:transparent;-webkit-text-stroke:2px var(--a)}body.fs nav,body.fs h1,body.fs #xm,body.fs .gh,body.fs #gt,body.fs #ctl,body.fs #lg,body.fs #setup,body.fs #sb{display:none}body.fs .card{border:0;background:#000}body.fs main{padding:0;display:flex;flex-direction:column;justify-content:center}body.fs .clk{font-size:min(28vw,40vh)}</style>');
const ap=()=>{c.className='clk cs'+(S.cs|0)};
c.onclick=()=>{S.cs=((S.cs|0)+1)%4;save();ap();toast(st[S.cs])};
c.ondblclick=()=>{const f=document.body.classList.toggle('fs');try{f?document.documentElement.requestFullscreen():document.fullscreenElement&&document.exitFullscreen()}catch(e){}};
const r0=rF;rF=function(){r0();ap()};ap()})();
