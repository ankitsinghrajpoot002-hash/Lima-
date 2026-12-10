/* Optional online layer: Google login, leaderboard, study groups, cloud backup. No SDK, plain fetch to Supabase. */
(()=>{const C=window.PB||{},U=C.url,K=C.key,ok=U&&K&&!/YOUR/.test(U),CATS=['JEE','NEET','Boards','Defence','SSC','UPSC','Other'];
let T=null,P=null,V={w:0,c:1,lb:[],gr:[],err:'',at:0};try{T=JSON.parse(localStorage.getItem('pb_auth'))}catch(e){}
const sT=j=>{T={a:j.access_token,r:j.refresh_token,x:Date.now()/1e3+(+j.expires_in||3600)};localStorage.setItem('pb_auth',JSON.stringify(T))};
const hs=new URLSearchParams(location.hash.slice(1));if(hs.get('access_token')){sT(Object.fromEntries(hs));history.replaceState(null,'',location.pathname)}
const out=()=>{T=null;P=null;localStorage.removeItem('pb_auth')};
async function refresh(){const r=await fetch(U+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:T.r})});if(!r.ok){out();throw'Session expired, sign in again'}sT(await r.json())}
async function q(p,o={}){if(!T)throw'Sign in first';if(T.x<Date.now()/1e3+60)await refresh();
 const r=await fetch(U+'/rest/v1/'+p,{method:o.m||'POST',headers:{apikey:K,Authorization:'Bearer '+T.a,'Content-Type':'application/json',...o.h},body:o.m==='GET'?undefined:JSON.stringify(o.b||{})});
 const j=await r.json().catch(()=>null);if(!r.ok)throw(j&&j.message)||'Request failed';return j}
const sub=()=>{try{return JSON.parse(atob(T.a.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}catch(e){}},er=e=>toast(String(e));
const wk=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return day(d)};
async function sync(){if(!T||!P)return;const w=wk();let a=0,b=0;S.ses.forEach(s=>{if(s.ok){a+=s.d;if(s.k>=w)b+=s.d}});
 try{await q('rpc/submit_stats',{b:{p_total:a,p_exp:S.exp,p_streak:streak(),p_week:b}})}catch(e){V.err=String(e)}}
const thumb=()=>new Promise(r=>{if(!S.pic)return r('');const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').drawImage(i,0,0,64,64);r(c.toDataURL('image/jpeg',.7))};i.onerror=()=>r('');i.src=S.pic});
async function load(){if(!T)return;V.at=Date.now();try{const p=await q('rpc/my_profile');P=p&&p.username?p:null;
 if(P){[V.lb,V.gr]=await Promise.all([q('rpc/leaderboard',{b:{p_cat:V.c?P.cat:null,p_weekly:!!V.w}}),q('rpc/group_board')]);V.err=''}}catch(e){V.err=String(e)}if(ct===3)render()}
const av=a=>a?`<img class="av" style="width:36px;height:36px;margin:0;border-width:1px" src="${esc(a)}" alt="">`:'<span style="width:36px;text-align:center">👤</span>';
const row=r=>`<div class="r2" style="${r.is_me?'color:var(--a)':''}"><span style="display:flex;gap:10px;align-items:center"><b style="min-width:26px">${r.pos}</b>${av(r.avatar)}<span>${esc(r.name||r.username)}<br><small>@${esc(r.username)}, Lv ${lvl(r.exp)}</small></span></span><b>${V.w?(r.secs/3600).toFixed(1)+' h':r.exp.toLocaleString()}</b></div>`;
function grp(){const g={};V.gr.forEach(r=>(g[r.gid]=g[r.gid]||{n:r.gname,c:r.code,m:[]}).m.push(r));
 return Object.entries(g).map(([id,x])=>`<div class="card"><div class="r2" style="border:0;padding-top:0"><span><b>${esc(x.n)}</b><br><small>Invite code ${esc(x.c)}</small></span><button class="ch" onclick="cLeave('${id}')">Leave</button></div>${x.m.sort((a,b)=>b.week_sec-a.week_sec).map(m=>`<div class="r2"><span style="display:flex;gap:10px;align-items:center">${av(m.avatar)}<span>${esc(m.name||m.username)}<br><small>${m.live?'🟢 Studying '+esc(m.live):'Streak '+m.streak+' days'}</small></span></span><b>${(m.week_sec/3600).toFixed(1)} h</b></div>`).join('')}</div>`).join('')}
function ui(){if(!ok)return'<div class="card"><h2>Online Arena</h2><p class="mut">Add your Supabase URL and key in config.js to turn on login, leaderboard and groups.</p></div>';
 if(!T)return'<div class="card c"><h2>Online Arena (optional)</h2><p class="mut" style="margin-bottom:12px">Sign in to join leaderboards and study groups. Your study data stays on this device.</p><button class="btn" onclick="cLogin()">Continue with Google</button></div>';
 if(!P)return`<div class="card"><h2>Create your profile</h2><input id="cu" placeholder="Unique username" value="${esc(S.un||'')}" maxlength="20" autocapitalize="none"><select id="cc">${CATS.map(c=>`<option ${S.cat===c?'selected':''}>${c}</option>`).join('')}</select><small>Name and photo come from the Profile tab.</small><button class="btn" style="margin-top:10px" onclick="cSave()">Save profile</button>${V.err?`<p style="color:var(--r);margin-top:8px">${esc(V.err)}</p>`:''}</div>`;
 return`<div class="card"><h2>Leaderboard</h2><div><button class="ch ${V.w?'':'on'}" onclick="cSet('w',0)">All time</button><button class="ch ${V.w?'on':''}" onclick="cSet('w',1)">This week</button><button class="ch ${V.c?'on':''}" onclick="cSet('c',1)">${esc(P.cat)}</button><button class="ch ${V.c?'':'on'}" onclick="cSet('c',0)">Everyone</button></div>${V.lb.map(row).join('')||'<p class="mut">No one here yet.</p>'}</div><h2>Study groups</h2>${grp()}<div class="row"><button class="btn o" onclick="cNew()">Create group</button><button class="btn o" onclick="cJoin()">Join with code</button></div><div class="card" style="margin-top:12px"><h2>Cloud backup</h2><div class="row"><button class="btn o" onclick="cUp()">Back up</button><button class="btn o" onclick="cDown()">Restore</button></div><button class="btn o" style="margin-top:8px" onclick="cOut()">Sign out</button>${V.err?`<p style="color:var(--r);margin-top:8px">${esc(V.err)}</p>`:''}</div>`}
Object.assign(window,{cLogin:()=>{location.href=U+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(location.origin+location.pathname)},
cSet:(k,v)=>{V[k]=v;load()},cOut:()=>{out();V.lb=[];V.gr=[];render()},
cSave:async()=>{const u=$('#cu').value.trim().toLowerCase();if(!/^[a-z0-9_]{3,20}$/.test(u))return toast('Username: 3-20 letters, numbers or _');
 try{const c=$('#cc').value;await q('rpc/save_profile',{b:{p_user:u,p_name:S.name||u,p_avatar:await thumb(),p_cat:c}});S.un=u;S.cat=c;save();await load();sync()}catch(e){er(e)}},
cNew:()=>ask('Group name',n=>q('rpc/create_group',{b:{p_name:n}}).then(c=>{toast('Invite code: '+c);load()}).catch(er)),
cJoin:()=>ask('Enter invite code',c=>q('rpc/join_group',{b:{p_code:c}}).then(load).catch(er)),
cLeave:id=>confirm('Leave this group?')&&q('rpc/leave_group',{b:{p_id:id}}).then(load).catch(er),
cUp:()=>q('backups',{h:{Prefer:'resolution=merge-duplicates'},b:{user_id:sub(),data:S,updated_at:new Date().toISOString()}}).then(()=>toast('Backed up')).catch(er),
cDown:()=>q('backups?select=data',{m:'GET'}).then(r=>{if(!r[0])return toast('No backup found');if(!confirm('Replace local data with the cloud backup?'))return;S={...S,...r[0].data};document.documentElement.style.setProperty('--a',S.acc);save();render();toast('Restored')}).catch(er)});
const a0=rA;rA=function(){a0();$('#t3').insertAdjacentHTML('beforeend','<div id="cl">'+ui()+'</div>');if(T&&Date.now()-V.at>2e4)load()};
const f0=fin;fin=function(n){f0(n);sync()};
const s0=start;start=function(){s0();if(P&&R)q('rpc/set_live',{b:{p_sub:R.sub}}).catch(()=>{})};
const e0=reset;reset=function(){e0();if(P)q('rpc/set_live',{b:{p_sub:null}}).catch(()=>{})};
if(T)setTimeout(load,1500)})();
