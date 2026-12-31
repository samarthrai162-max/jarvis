const $=id=>document.getElementById(id);
export const settings={reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,low:false};
export function initSystems(){
  try{Object.assign(settings,JSON.parse(localStorage.getItem('jarvis_m0_settings')||'{}'));}catch{}
  const apply=()=>{
    document.body.classList.toggle('reduce-motion',settings.reduce);
    try{localStorage.setItem('jarvis_m0_settings',JSON.stringify(settings));}catch{}
  };
  for(const [id,key] of [['motionToggle','reduce'],['lowToggle','low']]){
    $(id).checked=settings[key];
    $(id).addEventListener('change',e=>{settings[key]=e.target.checked;apply();});
  }
  apply();
  let timers=[];
  const finish=()=>{timers.forEach(clearTimeout);$('boot').classList.add('done');document.dispatchEvent(new CustomEvent('jarvis:assemble'));};
  const boot=()=>{
    $('boot').classList.remove('done');
    if(settings.reduce)return finish();
    const steps=['Opening dimensional gate','Folding the 4D core','Locking orbital rings','Charging interface','J.A.R.V.I.S. online'];
    timers=steps.map((s,i)=>setTimeout(()=>$('bootText').textContent=s,i*900));
    timers.push(setTimeout(finish,5500));
  };
  $('bootSkip').addEventListener('click',finish);
  $('replayBoot').addEventListener('click',()=>{timers.forEach(clearTimeout);boot();});
  $('pulseCore').addEventListener('click',()=>{document.dispatchEvent(new CustomEvent('jarvis:pulse'));document.querySelector('[data-panel="overview"]').click();});
  boot();
  setInterval(()=>{
    let n=0;try{n=JSON.parse(localStorage.getItem('jarvis_m0_messages_v1')||'[]').length;}catch{}
    $('coreMessages').textContent=n;
    const rows={'CPU threads':navigator.hardwareConcurrency||'Unknown','Screen':`${innerWidth} × ${innerHeight}`,'Network':navigator.onLine?'Online':'Offline','Speech input':(window.SpeechRecognition||window.webkitSpeechRecognition)?'Supported':'Unsupported'};
    $('labTable').innerHTML=Object.entries(rows).map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('');
  },1000);
  const g=$('frameGraph').getContext('2d'),times=[];let last=performance.now(),count=0,mark=last;
  const tick=now=>{
    times.push(now-last);last=now;if(times.length>120)times.shift();count++;
    if(now-mark>1000){$('fpsValue').textContent=Math.round(count*1000/(now-mark));count=0;mark=now;}
    if($('panel-lab').classList.contains('active-panel')){
      g.clearRect(0,0,600,150);g.strokeStyle='#72f5ff';g.beginPath();
      times.forEach((t,i)=>g.lineTo(i*5,150-Math.min(t,60)*2.4));g.stroke();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
