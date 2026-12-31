const eye=new Image();eye.src='assets/eye.jpg';
// keeps the old name so every place that drew the cube now draws the eye reactor
export function tesseract(g,cx,cy,size,t,alpha=1){
  const R=size*2.5;g.save();g.translate(cx,cy);g.globalAlpha=alpha;
  if(eye.naturalWidth){
    const r=size*1.25*(1+.05*Math.sin(t*6));
    g.save();g.beginPath();g.arc(0,0,r,0,7);g.clip();g.rotate(Math.sin(t*.7)*.25);g.drawImage(eye,442,148,460,460,-r,-r,r*2,r*2);g.restore();
  }
  g.globalCompositeOperation='lighter';g.lineJoin='miter';
  // three saw-blade rings, each tumbling on its own axis
  [[.68,1.1,26],[.86,-.8,32],[1.02,.5,40]].forEach(([k,speed,teeth],n)=>{
    const tilt=Math.sin(t*(.5+n*.2)+n*2)*1.05,spin=t*speed,axis=n*1.05+t*.15;
    const P=[];
    for(let i=0;i<=teeth*2;i++){
      const a=i/teeth*Math.PI+spin,q=R*k*(i%2?1.14:1),x=Math.cos(a)*q,y=Math.sin(a)*q*Math.cos(tilt),z=Math.sin(a)*q*Math.sin(tilt),d=1/(1-z/(R*4));
      P.push([(x*Math.cos(axis)-y*Math.sin(axis))*d,(x*Math.sin(axis)+y*Math.cos(axis))*d]);
    }
    for(const [w,c] of [[size*.16,'rgba(255,20,0,.2)'],[Math.max(1,size*.035),n===1?'#ffb070':'#ff3b2f']]){
      g.lineWidth=w;g.strokeStyle=c;g.beginPath();P.forEach(p=>g.lineTo(...p));g.stroke();
    }
  });
  g.lineWidth=Math.max(1,size*.03);
  for(let i=0;i<5;i++){
    const a=Math.random()*7;g.strokeStyle=i%2?'#b890ff':'#fff0e0';g.beginPath();g.moveTo(Math.cos(a)*size*.5,Math.sin(a)*size*.5);
    for(let j=1;j<=5;j++){const q=size*.5+(R-size*.5)*j/5,b=a+(Math.random()-.5)*.35;g.lineTo(Math.cos(b)*q,Math.sin(b)*q);}
    g.stroke();
  }
  g.restore();
}
export function initBootScene(){
  const boot=document.getElementById('boot'),c=document.createElement('canvas');c.id='bootCanvas';boot.prepend(c);
}
export function initSound(){
  let audio,on=true;
  try{on=localStorage.getItem('jarvis_m0_sound')!=='off';}catch{}
  const button=document.createElement('button');button.type='button';button.className='outline-button';
  const label=()=>button.textContent=on?'🔊 Sound FX on':'🔇 Sound FX off';label();
  document.getElementById('panel-settings').append(button);
  button.addEventListener('click',()=>{on=!on;label();try{localStorage.setItem('jarvis_m0_sound',on?'on':'off');}catch{}});
  document.addEventListener('click',e=>{
    const hit=e.target.closest('button');const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!hit||!on||!Ctx)return;
    audio??=new Ctx();audio.resume();
    const o=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime,nav=hit.matches('.nav-item');
    o.type='square';o.frequency.setValueAtTime(nav?180:900,now);o.frequency.exponentialRampToValueAtTime(nav?1400:260,now+.18);
    gain.gain.setValueAtTime(.07,now);gain.gain.exponentialRampToValueAtTime(.001,now+.2);
    o.connect(gain).connect(audio.destination);o.start();o.stop(now+.21);
    navigator.vibrate?.(nav?30:12);
  });
}
