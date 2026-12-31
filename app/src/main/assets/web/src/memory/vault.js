const load=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v:[];}catch{return [];}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
const NOTES='jarvis_m0_notes',TASKS='jarvis_m0_tasks';
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n;};
const btn=(text,onclick)=>el('button',{type:'button',className:'outline-button',textContent:text,onclick});
let renderNotes=()=>{},renderTasks=()=>{};
function addNote(text){const ok=save(NOTES,[{id:Date.now(),text},...load(NOTES)]);renderNotes();return ok;}
function addTask(text,due=0,high=false){const ok=save(TASKS,[...load(TASKS),{id:Date.now(),text,due,high,done:false,told:false}]);renderTasks();return ok;}
const change=(k,id,fn)=>{save(k,load(k).flatMap(x=>x.id===id?fn(x):[x]));renderNotes();renderTasks();};

export function featureReply(raw){
  const q=raw.trim().replace(/[।.?!]+$/,'');let m,en=false;
  try{en=localStorage.getItem('jarvis_m0_lang')==='en-IN';}catch{}
  if(/what do you see|kya (dikh|dekh)|क्या (दिख|देख)/i.test(q)){const s=window.jarvisSeen;return !s?(en?'Open Vision and tap Detect objects first.':'Pehle Vision mein Detect objects dabaiye.'):s.length?(en?'I can see: ':'Mujhe dikh raha hai: ')+s.join(', '):(en?'I see no known objects.':'Koi pehchani hui cheez nahi dikh rahi.');}
  if(m=q.match(/^(?:याद रखो|याद रखना|नोट)\s+(.+)/))q.length&&addNote(m[1]);if(m&&/^(याद|नोट)/.test(q))return `Memory Vault में save किया: ${m[1]}`;
  if(m=q.match(/^(?:टास्क जोड़ो|टास्क|काम जोड़ो)\s+(.+)/)){addTask(m[1]);return `Mission add हो गया: ${m[1]}`;}
  if(!en&&/^(hi|hello|hey|namaste|नमस्ते|हेलो)( jarvis)?$/i.test(q))return 'नमस्ते। मैं जार्विस हूँ, बताइए।';
  if(!en&&/\btime\b|समय|टाइम|kitne baje|कितने बजे/i.test(q))return `अभी ${new Date().toLocaleTimeString('hi-IN',{hour:'numeric',minute:'2-digit'})} हुए हैं।`;
  if(m=q.match(/^remind me in (\d+) ?(?:min|minutes?) to (.+)/i)||q.match(/^(\d+) ?(?:minute|मिनट) (?:baad|बाद) (.+?)(?: yaad dilana| याद दिलाना)?$/i)){addTask(m[2],Date.now()+m[1]*60000);return en?`Reminder set for ${m[1]} minutes.`:`ठीक है, ${m[1]} मिनट बाद याद दिलाऊँगा।`;}
  if(m=q.match(/^(?:search notes?|find note|note dhundo)\s+(.+)/i)){const r=load(NOTES).filter(n=>n.text.toLowerCase().includes(m[1].toLowerCase()));return r.length?r.map(n=>n.text).join(' | '):(en?'No matching note.':'ऐसा कोई नोट नहीं मिला।');}
  if(en&&/^(hi|hello|hey)\b/i.test(q))return 'Hello. Jarvis at your service.';
  if(en&&/\btime\b/i.test(q))return `The time is ${new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}.`;
  if(en&&/\bdate\b/i.test(q))return `Today is ${new Date().toDateString()}.`;
  if(m=q.match(/^(?:remember|note|yaad rakho|yaad rakhna)\s*:?\s+(.+)/i))return addNote(m[1])?`Memory Vault mein save kiya: ${m[1]}`:'Save nahi ho paya, browser storage check karein.';
  if(m=q.match(/^(?:add task|task|mission)\s*:?\s+(.+)/i))return addTask(m[1])?`Mission add ho gaya: ${m[1]}`:'Save nahi ho paya, browser storage check karein.';
  if(/^(show )?(my )?(notes|mere notes)$/i.test(q)){const n=load(NOTES);return n.length?n.slice(0,5).map((x,i)=>`${i+1}. ${x.text}`).join(' | '):'Vault mein abhi koi note nahi hai.';}
  if(/^(show )?(my )?(tasks|missions|mere task)$/i.test(q)){const t=load(TASKS).filter(x=>!x.done);return t.length?t.map((x,i)=>`${i+1}. ${x.text}`).join(' | '):'Koi pending mission nahi hai.';}
  return null;
}

export function initVault({toast}){
  const notes=el('div',{className:'memory-list'}),text=el('input',{type:'text',placeholder:'New note',className:'field'}),search=el('input',{type:'search',placeholder:'Search notes',className:'field'});
  const addN=btn('Save note',()=>{if(text.value.trim()){addNote(text.value.trim());text.value='';}});
  const exportB=btn('Export backup',()=>{
    const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify({notes:load(NOTES),tasks:load(TASKS)},null,2)],{type:'application/json'})),download:'jarvis-backup.json'});a.click();
  });
  const file=el('input',{type:'file',accept:'.json',hidden:true});
  file.onchange=async()=>{
    try{
      const d=JSON.parse(await file.files[0].text());
      for(const [k,list] of [[NOTES,d.notes],[TASKS,d.tasks]]){
        const map=new Map(load(k).map(x=>[x.id,x]));
        list.forEach(x=>{if(typeof x.text==='string'&&x.id)map.set(x.id,x);});save(k,[...map.values()]);
      }
      renderNotes();renderTasks();toast('Backup restored.');
    }catch{toast('Invalid backup file.');}
    file.value='';
  };
  document.querySelector('#panel-memory .memory-toolbar').before(el('h3',{textContent:'Saved notes'}),text,addN,search,notes,exportB,btn('Import backup',()=>file.click()),file,el('h3',{textContent:'Conversation history'}));
  renderNotes=()=>{
    const list=load(NOTES).sort((a,b)=>!!b.pin-!!a.pin).filter(n=>n.text.toLowerCase().includes(search.value.toLowerCase()));
    notes.replaceChildren(...(list.length?list.map(n=>el('div',{className:'memory-entry'},el('p',{textContent:(n.pin?'📌 ':'')+n.text}),btn(n.pin?'Unpin':'Pin',()=>change(NOTES,n.id,x=>[{...x,pin:!x.pin}])),btn('Edit',()=>{const v=prompt('Edit note',n.text);if(v?.trim())change(NOTES,n.id,x=>[{...x,text:v.trim()}]);}),btn('Delete',()=>change(NOTES,n.id,()=>[])))):[el('div',{className:'empty-state',textContent:'No notes found.'})]));
  };
  search.oninput=()=>renderNotes();

  const tasks=el('div',{className:'memory-list'}),name=el('input',{type:'text',placeholder:'New mission',className:'field'}),due=el('input',{type:'datetime-local',className:'field'}),bar=el('progress',{max:1,value:0,className:'field'}),stats=el('p');
  const high=el('input',{type:'checkbox'});
  const filter=el('select',{className:'field'},...['All','Pending','Done'].map(v=>new Option(v,v)));filter.onchange=()=>renderTasks();
  const addT=btn('Add mission',()=>{if(name.value.trim()){addTask(name.value.trim(),due.value?new Date(due.value).getTime():0,high.checked);high.checked=false;name.value=due.value='';}});
  document.querySelector('#panel-mission .mission-list').before(name,due,el('label',{},high,' High priority'),addT,stats,bar,filter,tasks,el('h3',{textContent:'JARVIS roadmap'}));
  renderTasks=()=>{
    const all=load(TASKS),done=all.filter(t=>t.done).length;
    stats.textContent=`${done} of ${all.length} missions complete`;bar.value=all.length?done/all.length:0;
    tasks.replaceChildren(...[...all].sort((a,b)=>a.done-b.done||!!b.high-!!a.high).filter(t=>filter.value==='All'||t.done===(filter.value==='Done')).map(t=>el('div',{className:'memory-entry'+(t.done?' done':'')},el('p',{textContent:(t.high?'⚠ ':'')+t.text}),el('small',{textContent:t.due?new Date(t.due).toLocaleString():'No deadline'}),el('div',{},btn(t.done?'Reopen':'Complete',()=>change(TASKS,t.id,x=>[{...x,done:!x.done}])),btn('Edit',()=>{const v=prompt('Edit mission',t.text);if(v?.trim())change(TASKS,t.id,x=>[{...x,text:v.trim()}]);}),btn(t.daily?'Daily ✓':'Repeat daily',()=>change(TASKS,t.id,x=>[{...x,daily:!x.daily,due:x.due||Date.now()+86400000}])),btn('Delete',()=>change(TASKS,t.id,t.id,()=>[]))))));
  };
  const remind=()=>load(TASKS).filter(t=>t.due&&t.due<=Date.now()&&!t.done&&!t.told).forEach(t=>{
    let next=t.due;while(next<=Date.now())next+=86400000;
    change(TASKS,t.id,x=>[t.daily?{...x,due:next}:{...x,told:true}]);document.dispatchEvent(new CustomEvent('jarvis:say',{detail:t.text}));toast('Mission due: '+t.text);navigator.vibrate?.([200,100,200]);
  });
  renderNotes();renderTasks();remind();setInterval(remind,15000);
}
