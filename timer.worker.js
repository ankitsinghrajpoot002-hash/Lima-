let iv=0,go=0;
onmessage=e=>{const d=e.data;clearInterval(iv);clearTimeout(go);
 if(d.c==='on')iv=setInterval(()=>postMessage(0),1000);
 if(d.c!=='off'&&d.g>0)go=setTimeout(()=>postMessage('g'),d.g)};
