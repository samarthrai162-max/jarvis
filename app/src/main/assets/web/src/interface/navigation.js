const TITLES={overview:'Command Overview',conversation:'Conversation',memory:'Memory Vault',vision:'Vision System',mission:'Mission Control',robotics:'Robotics Bay',system:'System Diagnostics',aicore:'AI Core',lab:'Engineering Lab',settings:'Settings'};
export function initNavigation(){
  const sidebar=document.getElementById('sidebar');
  const navigate=panel=>{
    if(!TITLES[panel]) return;
    document.querySelectorAll('.panel').forEach(el=>el.classList.toggle('active-panel',el.id===`panel-${panel}`));
    document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.panel===panel));
    document.getElementById('pageTitle').textContent=TITLES[panel];
    sidebar.classList.remove('open');
    if(panel==='memory') document.dispatchEvent(new CustomEvent('jarvis:render-memory'));
  };
  document.getElementById('mainNav').addEventListener('click',e=>{
    const button=e.target.closest('[data-panel]');
    if(button) navigate(button.dataset.panel);
  });
  document.getElementById('menuButton').addEventListener('click',()=>sidebar.classList.toggle('open'));
  document.querySelectorAll('[data-go]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.go)));
}