import { tesseract } from './fourD.js?v=18';
const h=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;};
const B=(text,onclick)=>h('button',{type:'button',className:'wbtn',textContent:text,onclick});
const R=Math.random,buzz=p=>navigator.vibrate?.(p);
let audio,horn,cleanups=[];
function quiet(){horn?.forEach(o=>o.stop());horn=null;}
function siren(){
  const Ctx=window.AudioContext||window.webkitAudioContext;if(horn||!Ctx)return;
  audio??=new Ctx();audio.resume();
  const o=audio.createOscillator(),l=audio.createOscillator(),depth=audio.createGain(),g=audio.createGain();
  o.type='sawtooth';o.frequency.value=760;l.frequency.value=1.6;depth.gain.value=330;g.gain.value=.2;
  l.connect(depth).connect(o.frequency);o.connect(g).connect(audio.destination);o.start();l.start();horn=[o,l];buzz([400,100,400,100,400]);
}
const every=(ms,fn)=>{const i=setInterval(fn,ms);cleanups.push(()=>clearInterval(i));return i;};
const canvas=(draw,w=320,ht=300)=>{const c=h('canvas',{width:w,height:ht,className:'wcanvas'}),g=c.getContext('2d');let t=0;every(40,()=>{t+=.04;draw(g,t,w,ht);});return c;};
async function camera(box){
  const v=h('video',{muted:true,playsInline:true,className:'wvideo'});box.append(v);
  let s,closed=false;const off=()=>{closed=true;s?.getTracks().forEach(t=>t.stop());};cleanups.push(off);
  try{s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}});if(closed){off();return null;}v.srcObject=s;await v.play();return v;}
  catch{v.replaceWith(h('p',{textContent:'Camera permission nahi mili.'}));return null;}
}
const KEY='jarvis_m0_intruders';
const photos=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]');}catch{return [];}};
function snap(v,gallery){
  if(!v?.videoWidth)return;
  const c=h('canvas',{width:240,height:Math.round(240*v.videoHeight/v.videoWidth)});c.getContext('2d').drawImage(v,0,0,c.width,c.height);
  try{localStorage.setItem(KEY,JSON.stringify([{t:new Date().toLocaleString(),src:c.toDataURL('image/jpeg',.6)},...photos()].slice(0,6)));}catch{}
  show(gallery);
}
function show(box){box.replaceChildren(...photos().map(p=>h('figure',{},h('img',{src:p.src,alt:'Intruder photo'}),h('figcaption',{textContent:p.t}))),B('Delete photos',()=>{localStorage.removeItem(KEY);show(box);}));}

function warMap(box){
  let score=0,attacks=[],dots=[];const info=h('p',{textContent:'SIMULATION · laal target par tap karke block karo'});
  for(let i=0;i<260;i++){const y=1-2*(i+.5)/260;dots.push([Math.cos(i*2.4)*Math.sqrt(1-y*y),y,Math.sin(i*2.4)*Math.sqrt(1-y*y)]);}
  const c=canvas((g,t)=>{
    g.clearRect(0,0,320,300);g.fillStyle='#ff6a50';
    dots.forEach(([x,y,z])=>{const X=x*Math.cos(t*.4)-z*Math.sin(t*.4),Z=x*Math.sin(t*.4)+z*Math.cos(t*.4);g.globalAlpha=.25+(Z+1)*.35;g.fillRect(160+X*115,150+y*115,2,2);});
    g.globalAlpha=1;if(R()<.04&&attacks.length<6)attacks.push({x:70+R()*180,y:60+R()*180,sx:R()*320,age:0});
    attacks.forEach(a=>{a.age+=.04;g.strokeStyle='#ff2010';g.lineWidth=2;g.beginPath();g.moveTo(a.sx,0);g.quadraticCurveTo(a.sx,a.y,a.x,a.y);g.stroke();g.beginPath();g.arc(a.x,a.y,8+Math.sin(t*9)*4,0,7);g.stroke();});
    attacks=attacks.filter(a=>a.age<4);
  });
  c.onpointerdown=e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*320/r.width,y=(e.clientY-r.top)*300/r.height,i=attacks.findIndex(a=>Math.hypot(a.x-x,a.y-y)<28);if(i>=0){attacks.splice(i,1);info.textContent=`SIMULATION · blocked: ${++score}`;buzz(40);}};
  box.append(c,info);
}
const views={
'👁 Sentry Mode':async box=>{
  const state=h('p',{textContent:'Phone ko sthir rakho. 4 second mein armed.'}),gallery=h('div',{className:'wgrid'});
  box.append(state,B('Siren band',quiet));const v=await camera(box);box.append(gallery);show(gallery);if(!v)return;
  const g=h('canvas',{width:32,height:24}).getContext('2d',{willReadFrequently:true});let prev,wait=10;
  every(400,()=>{g.drawImage(v,0,0,32,24);const d=g.getImageData(0,0,32,24).data;let diff=0;if(prev)for(let i=1;i<d.length;i+=4)diff+=Math.abs(d[i]-prev[i]);prev=d;
    if(wait>0){wait--;return;}state.textContent='ARMED';
    if(diff/768>12){state.textContent='⚠ INTRUDER DETECTED';siren();snap(v,gallery);document.dispatchEvent(new CustomEvent('jarvis:say',{detail:'Warning. Intruder detected.'}));wait=12;}});
},
'🆘 SOS Protocol':box=>{
  const out=h('div'),hold=B('3 SECOND DABAKE RAKHO',null);let timer;
  const cancel=()=>clearTimeout(timer);
  hold.onpointerdown=()=>{timer=setTimeout(()=>{
    siren();const send=where=>{const text=`SOS! Mujhe madad chahiye. ${where}`;out.replaceChildren(h('p',{textContent:text}),h('a',{className:'wbtn',href:'sms:?body='+encodeURIComponent(text),textContent:'SMS bhejo (number chuno)'}),B('Share',()=>navigator.share?.({text}).catch(()=>{})));};
    send('Location dhoondh raha hoon.');
    navigator.geolocation?.getCurrentPosition(p=>send(`Location: https://maps.google.com/?q=${p.coords.latitude},${p.coords.longitude}`),()=>send('Location nahi mili.'));
  },3000);};
  hold.onpointerup=hold.onpointerleave=hold.onpointercancel=cancel;cleanups.push(cancel);
  box.append(h('p',{textContent:'Message apne aap nahi jaata; aapko bhejna hoga. Emergency mein 112 par call karo.'}),h('a',{className:'wbtn',href:'tel:112',textContent:'Call 112'}),hold,B('Siren band',quiet),out);
},
'⏱ Lockdown Focus':box=>{
  const clock=h('h2',{textContent:'25:00'});let end=0,left=false;
  const vis=()=>{if(!end)return;if(document.hidden)left=true;else if(left){left=false;siren();}};
  document.addEventListener('visibilitychange',vis);cleanups.push(()=>document.removeEventListener('visibilitychange',vis));
  every(500,()=>{if(!end)return;const s=Math.max(0,Math.round((end-Date.now())/1000));clock.textContent=`${String(s/60|0).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;if(!s){end=0;siren();}});
  box.append(clock,h('p',{textContent:'Mission chhod kar doosri app mein gaye to lautne par alarm.'}),B('Start',()=>end=Date.now()+1500000),B('Stop',()=>{end=0;quiet();clock.textContent='25:00';}));
},
'🌍 Cyber War Map':warMap,
'💥 Self-Destruct':box=>{
  const n=h('h1',{textContent:'10'});let timer;
  box.append(h('p',{textContent:'SIMULATION · kuch delete nahi hota'}),n,B('INITIATE',()=>{if(timer)return;let s=10;timer=every(1000,()=>{n.textContent=--s;buzz(80);siren();if(s<=0){clearInterval(timer);timer=0;quiet();buzz(900);box.classList.add('boom');n.textContent='REBOOTING…';const r=setTimeout(()=>{box.classList.remove('boom');n.textContent='10';},2500);cleanups.push(()=>clearTimeout(r));}});}),B('ABORT',()=>{clearInterval(timer);timer=0;quiet();n.textContent='10';}));
},
'☢ Core Overload':box=>{
  const s=h('input',{type:'range',min:0,max:100,value:10,oninput:()=>{if(+s.value>85)buzz(100);}});
  box.append(canvas((g,t)=>{const p=s.value/100;g.clearRect(0,0,320,300);const gr=g.createRadialGradient(160,150,0,160,150,60+p*100);gr.addColorStop(0,'#fff');gr.addColorStop(.3,`rgba(255,${p*230},${p*200},.8)`);gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(0,0,320,300);tesseract(g,160+(R()-.5)*p*14,150,35+p*15,t*(1+p*5));}),s,h('p',{textContent:'SIMULATION · core power'}));
},
'🎯 Enemy Scan':async box=>{
  const label=h('h3',{textContent:'SCANNING…'});box.append(h('p',{textContent:'SIMULATION · danger level nakli aur random hai, kisi ko pehchaanta nahi'}),label);
  const wrap=h('div',{className:'wscan'});box.append(wrap);if(await camera(wrap))every(2000,()=>label.textContent=`THREAT LEVEL ${R()*100|0}% (nakli)`);
},
'⌨ Breach Terminal':box=>{
  const col=Array(32).fill(0);let n=0;
  box.append(canvas(g=>{g.fillStyle='#0003';g.fillRect(0,0,320,300);g.font='12px monospace';col.forEach((y,i)=>{g.fillStyle=R()<.5?'#3f8':'#f43';g.fillText((R()*36|0).toString(36),i*10,y);col[i]=y>300&&R()<.1?0:y+12;});if(++n%150>100){g.fillStyle='#000';g.fillRect(30,120,260,60);g.fillStyle='#3f8';g.font='bold 24px monospace';g.fillText('ACCESS GRANTED',62,158);}}),h('p',{textContent:'SIMULATION · koi asli system nahi chhua jaata'}));
},
'🧩 Hacker Game':box=>{
  let code,left=0;const state=h('p',{textContent:'4 alag-alag nahi, koi bhi 4 digit. 60 second.'}),log=h('div'),input=h('input',{inputMode:'numeric',maxLength:4,className:'field'});
  every(1000,()=>{if(left&&!--left){siren();state.textContent=`Time khatam. Code ${code} tha.`;}});
  box.append(state,B('New game',()=>{quiet();code=String(R()*10000|0).padStart(4,'0');left=60;log.replaceChildren();state.textContent='Code todo!';}),input,B('Try',()=>{const x=input.value;if(!left||!/^\d{4}$/.test(x))return;let exact=0,any=0;for(let i=0;i<4;i++)if(x[i]===code[i])exact++;for(let d=0;d<10;d++)any+=Math.min(x.split(d).length-1,code.split(d).length-1);log.prepend(h('p',{textContent:`${x} → ${exact} sahi jagah, ${any-exact} galat jagah · ${left}s`}));if(exact===4){left=0;state.textContent='ACCESS GRANTED';buzz(300);}input.value='';}),log);
},
'🔑 Password Check':box=>{
  const out=h('h3'),i=h('input',{type:'password',className:'field',placeholder:'Password (kahin save nahi hota)',oninput:()=>{const p=i.value;let s=[/[a-z]/,/[A-Z]/,/\d/,/[^a-zA-Z0-9]/].filter(r=>r.test(p)).length+(p.length>=12)+(p.length>=16);if(p.length<8||/password|12345|qwerty|(.)\1{3}/i.test(p))s=Math.min(s,1);out.textContent=!p?'':s<3?'KAMZOR':s<5?'THEEK':'MAZBOOT';}});
  box.append(i,out,h('p',{textContent:'Ye andaza hai. Har account ka password alag rakho.'}));
},
'🔐 Cipher Vault':box=>{
  const msg=h('textarea',{className:'field',placeholder:'Message ya locked code',rows:4}),pw=h('input',{type:'password',className:'field',placeholder:'Secret password'}),out=h('textarea',{className:'field',rows:4,readOnly:true});
  const key=async salt=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.value),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  box.append(msg,pw,B('Lock',async()=>{if(!msg.value||!pw.value)return;const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(salt),new TextEncoder().encode(msg.value)));out.value=btoa(Array.from([...salt,...iv,...data],b=>String.fromCharCode(b)).join(''));}),
    B('Unlock',async()=>{try{const a=Uint8Array.from(atob(msg.value.trim()),c=>c.charCodeAt(0));out.value=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(16,28)},await key(a.slice(0,16)),a.slice(28)));}catch{out.value='Galat password ya code.';}}),out,h('p',{textContent:'Password bhool gaye to message wapas nahi aayega.'}));
},
'🎣 Phishing Scanner':box=>{
  const i=h('input',{className:'field',placeholder:'Link paste karo'}),out=h('div');
  box.append(i,B('Scan',()=>{let u;try{u=new URL(/^https?:/i.test(i.value)?i.value.trim():'http://'+i.value.trim());}catch{out.textContent='Link samajh nahi aaya.';return;}
    const host=u.hostname,flags=[[u.protocol!=='https:','HTTPS nahi hai'],[u.username,'Link mein @ se asli site chhupi hai'],[/^[\d.]+$/.test(host),'Naam ki jagah IP address'],[host.includes('xn--'),'Milte-julte akshar ho sakte hain'],[host.split('.').length>4,'Bahut saare subdomain'],[/bit\.ly|tinyurl|t\.co|cutt\.ly/.test(host),'Short link, asli manzil chhupi'],[/login|verify|kyc|reward|free|prize|otp/i.test(u.href),'Lalach ya jaldbazi wale shabd']].filter(f=>f[0]);
    out.replaceChildren(h('h3',{textContent:'Asli site: '+host}),...(flags.length?flags.map(f=>h('p',{textContent:'⚠ '+f[1]})):[h('p',{textContent:'Koi aam shak wala sign nahi mila. Ye safe hone ki guarantee nahi.'})]));}),out);
},
'🚨 Intruder Trap':async box=>{
  let pin='';const state=h('p',{textContent:'Pehle apna 4+ digit PIN set karo.'}),i=h('input',{type:'password',inputMode:'numeric',className:'field'}),gallery=h('div',{className:'wgrid'}),feed=h('div',{className:'whide'});let v;
  const go=B('Set PIN and arm',()=>{const x=i.value;i.value='';if(!pin){if(!/^\d{4,}$/.test(x))return;pin=x;state.textContent='🔒 LOCKED · PIN daalo';go.textContent='Unlock';box.parentElement.classList.add('locked');return;}
    if(x===pin){quiet();pin='';box.parentElement.classList.remove('locked');state.textContent='Unlocked.';go.textContent='Set PIN and arm';}else{state.textContent='⚠ GALAT PIN';siren();snap(v,gallery);}});
  box.append(state,i,go,feed,gallery);show(gallery);v=await camera(feed);
}
};
const EXTRA={'🛰 Threat Globe':warMap};

export function initWarRoom(){
  const combat=document.getElementById('combatButton'),body=h('div',{className:'wbody'}),menu=h('div',{className:'wmenu'});
  const core=h('canvas',{width:720,height:405,className:'wcore'});
  const back=B('◀ War Room',()=>home()),down=B('■ STAND DOWN',()=>combat.click());
  const war=h('div',{id:'war'},h('header',{},h('h2',{textContent:'☠ WAR ROOM'}),down),core,back,menu,body);document.body.append(war);
  const all={...views,...EXTRA};
  const home=()=>{cleanups.forEach(f=>f());cleanups=[];quiet();war.classList.remove('locked');body.className='wbody';body.replaceChildren();menu.hidden=false;core.hidden=false;back.hidden=true;};
  Object.keys(all).forEach((name,i)=>{const b=B(name,()=>{menu.hidden=core.hidden=true;back.hidden=false;body.append(h('h3',{textContent:name}));all[name](body);war.scrollTop=0;});b.style.animationDelay=i*.05+'s';menu.append(b);});
  const img=new Image();img.src='assets/skull.jpg';const g=core.getContext('2d');let t=0;
  setInterval(()=>{if(!war.classList.contains('open')||core.hidden||!img.width)return;t+=.05;const z=1.04+Math.sin(t*2)*.025;g.drawImage(img,(720-720*z)/2,(405-405*z)/2,720*z,405*z);tesseract(g,292,300,34,t);},50);
  combat.addEventListener('click',()=>{const on=document.body.classList.contains('combat');war.classList.toggle('open',on);home();});
}
