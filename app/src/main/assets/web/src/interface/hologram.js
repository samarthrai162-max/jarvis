import { tesseract } from './fourD.js?v=18';
import { settings } from './systems.js?v=18';
export function initHologram(){
  const c=document.createElement('canvas');c.id='holoSpace';document.body.prepend(c);
  const g=c.getContext('2d'),R=Math.random;
  let w,h,t=0,last=0;
  const size=()=>{w=c.width=innerWidth;h=c.height=innerHeight;};size();addEventListener('resize',size);
  const dots=Array.from({length:220},(_,i)=>{const y=1-2*(i+.5)/220,r=Math.sqrt(1-y*y),a=i*2.4;return [Math.cos(a)*r,y,Math.sin(a)*r];});
  const stars=Array.from({length:90},()=>[R()*2-1,R()*2-1,R()]);
  const draw=now=>{
    requestAnimationFrame(draw);
    if(now-last<33||document.hidden)return;last=now;
    const hot=document.body.classList.contains('combat');
    if(!settings.reduce)t+=hot?.08:.03;
    g.clearRect(0,0,w,h);g.strokeStyle='rgba(255,40,20,.35)';g.lineWidth=1;g.beginPath();
    const top=h*.62;
    for(let i=-9;i<=9;i++){g.moveTo(w/2+i*9,top);g.lineTo(w/2+i*w*.22,h);}
    for(let i=0;i<10;i++){const p=((i+t)%10)/10,y=top+p*p*(h-top);g.moveTo(0,y);g.lineTo(w,y);}
    g.stroke();
    g.fillStyle='#ff5040';
    stars.forEach(([x,y,z])=>{const d=((z-t*.08)%1+1)%1+.08;g.globalAlpha=Math.min(1,1.1-d);g.fillRect(w/2+x*w*.3/d,h/2+y*h*.3/d,2/d*.6,2/d*.6);});
    tesseract(g,w/2,h*.42,w*.13,t*.7,hot?.6:.35);
    g.globalAlpha=1;
  };
  requestAnimationFrame(draw);
  const cards='.core-card,.quick-card,.panel.active-panel>.system-table,.message';
  addEventListener('pointermove',e=>{
    if(settings.reduce)return;
    const el=e.target.closest?.(cards);if(!el)return;
    const r=el.getBoundingClientRect();
    el.style.transform=`perspective(900px) rotateY(${((e.clientX-r.left)/r.width-.5)*8}deg) rotateX(${(.5-(e.clientY-r.top)/r.height)*6}deg)`;
  });
  ['pointerup','pointercancel'].forEach(n=>addEventListener(n,()=>document.querySelectorAll(cards).forEach(el=>el.style.transform='')));
}
