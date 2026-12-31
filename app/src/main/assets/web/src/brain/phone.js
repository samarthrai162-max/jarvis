const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const rules=[
  [/^(?:open youtube and search|youtube (?:kholo aur|pe|par)|search youtube for)\s+(.+?)(?: search(?: karo)?)?$/,m=>['youtube',m[1]]],
  [/^(?:google|search|search for)\s+(.+)/,m=>['google',m[1]]],
  [/^(?:navigate to|directions to)\s+(.+)|^(.+?) ka rasta/,m=>['maps',m[1]||m[2]]],
  [/^call\s+(.+)|^(.+?) ko call (?:karo|lagao)/,m=>['call',m[1]||m[2]]],
  [/^(whatsapp|message|sms)\s+(.+?)\s+(?:saying|bolo|likho)\s+(.+)/,m=>[m[1]==='whatsapp'?'whatsapp':'sms',m[2],m[3]]],
  [/^(?:set )?alarm (?:for |at )?(\d{1,2})(?:[: ](\d\d))?\s*(am|pm)?/,m=>{let h=+m[1];if(m[3])h=h%12+(m[3]==='pm'?12:0);return h<24?['alarm',h,m[2]||0]:null;}],
  [/(\d+)\s*(?:minute|min)s?.*timer|timer (?:for )?(\d+)/,m=>['timer',(m[1]||m[2])*60]],
  [/^(?:torch|flashlight) (on|off|chalu|band)|^turn (on|off) (?:the )?(?:torch|flashlight)/,m=>['torch',/on|chalu/.test(m[1]||m[2])?'on':'off']],
  [/^(?:volume (up|down)|(mute))/,m=>['volume',m[1]||'mute']],
  [/^brightness (\d+)/,m=>['brightness',m[1]]],
  [/^(play|pause|next|previous)(?: song| music| gaana)?$/,m=>['media',m[1]]],
  [/battery/,()=>['battery']],
  [/^(?:open camera|camera kholo)/,()=>['camera']],
  [/^(?:open )?(wifi|bluetooth) settings/,m=>['settings',m[1]]],
  [/^(?:go )?(home|back|recents|notifications|lock|screenshot)(?: screen)?$/,m=>['global',m[1]]],
  [/^open\s+(.+)|^(.+?) (?:kholo|open karo)$/,m=>['app',m[1]||m[2]]]
];
export function phoneCommand(raw){
  if(!window.JarvisNative||get('jarvis_kill',false))return null;
  const q=raw.toLowerCase().trim().replace(/[.?!।]+$/,'').replace(/^(?:utho |hey )?(?:jarvis|जार्विस)[, ]*/,'');
  if(q==='good morning'){const t=get('jarvis_m0_tasks',[]).filter(x=>!x.done);return `Good morning. ${JarvisNative.act('battery','','')} ${t.length} mission pending hain. ${t.slice(0,3).map(x=>x.text).join(', ')}`;}
  for(const [re,make] of rules){
    const m=q.match(re),c=m&&make(m);if(!c)continue;
    put('jarvis_log',[{t:Date.now(),q},...get('jarvis_log',[])].slice(0,100));
    return JarvisNative.act(c[0],String(c[1]??''),String(c[2]??''));
  }
  return null;
}
export function initPhoneSettings(){
  const box=document.getElementById('panel-settings'),b=document.createElement('button'),log=document.createElement('div');
  b.type='button';b.className='outline-button';
  const show=()=>{b.textContent=get('jarvis_kill',false)?'⛔ Phone control OFF':'✅ Phone control ON';log.textContent=get('jarvis_log',[]).slice(0,10).map(x=>new Date(x.t).toLocaleTimeString()+' — '+x.q).join(' | ')||'Activity log khaali hai.';};
  b.onclick=()=>{put('jarvis_kill',!get('jarvis_kill',false));show();};
  b.addEventListener('pointerenter',show);box.append(b,log);show();setInterval(show,3000);
}
