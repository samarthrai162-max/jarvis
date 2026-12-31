const KEY='jarvis_m0_messages_v1';
export function initMemoryUI(){
  const list=document.getElementById('memoryList');
  const count=document.getElementById('memoryCount');
  const render=items=>{
    count.textContent=`${items.length} saved messages`;
    if(!items.length){list.innerHTML='<div class="empty-state">No saved messages yet.</div>';return;}
    list.innerHTML=items.slice().reverse().map(item=>{
      const role=item.role==='user'?'YOU':'J.A.R.V.I.S.';
      const date=new Date(item.time).toLocaleString();
      const safe=String(item.text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      return `<div class="memory-entry"><b>${role} · ${date}</b>${safe}</div>`;
    }).join('');
  };
  const add=()=>{try{render(JSON.parse(localStorage.getItem(KEY)||'[]'));}catch{render([]);}};
  const clear=()=>{localStorage.removeItem(KEY);render([]);document.dispatchEvent(new CustomEvent('jarvis:memory-cleared'));};
  document.addEventListener('jarvis:render-memory',add);
  document.getElementById('clearMemory').addEventListener('click',()=>{});
  add();
  return {add,render:add,clear};
}