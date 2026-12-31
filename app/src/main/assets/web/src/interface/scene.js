import { settings } from './systems.js?v=18';
export function initScene(){
  const stage=document.querySelector('.core-stage');
  const box=document.createElement('div');box.className='scene';
  box.innerHTML='<img src="assets/hud.jpg" alt="Armored AI figure behind a glowing red energy core"><canvas width="1344" height="756"></canvas>';
  stage.prepend(box);stage.classList.add('has-scene');
  const g=box.querySelector('canvas').getContext('2d'),R=Math.random,X=672,Y=565;
  let surge=0,last=0,t=0;
  const boost=()=>{surge=1;};
  document.addEventListener('jarvis:pulse',boost);
  new MutationObserver(boost).observe(document.getElementById('chatFeed'),{childList:true});
  const line=(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();pts.forEach(p=>g.lineTo(...p));g.stroke();};
  const bolt=(x,y)=>{
    const pts=[[X,Y]];
    for(let i=1;i<=14;i++)pts.push([X+(x-X)*i/14+(R()-.5)*26,Y+(y-Y)*i/14+(R()-.5)*26]);
    line(pts,'rgba(255,40,30,.25)',11);line(pts,'rgba(255,190,180,.9)',1.8);
  };
  const glow=(x,y,r,a)=>{
    const gr=g.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,`rgba(255,235,225,${a})`);gr.addColorStop(.3,`rgba(255,60,40,${a*.7})`);gr.addColorStop(1,'rgba(255,0,0,0)');
    g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
  };
  const sparks=Array.from({length:60},()=>[R()*1344,R()*756,20+R()*50]);
  const frame=now=>{
    requestAnimationFrame(frame);
    if(now-last<50||!box.clientWidth||document.hidden)return;
    const dt=Math.min((now-last)/1000,.1);last=now;
    if(!settings.reduce)t+=dt;
    surge=Math.max(0,surge-dt);
    g.clearRect(0,0,1344,756);g.globalCompositeOperation='lighter';
    glow(X,Y,75+12*Math.sin(t*5)+surge*70,.75);
    glow(628,253,34,.45+.3*Math.sin(t*2)+surge*.3);glow(717,253,34,.45+.3*Math.sin(t*2)+surge*.3);
    if(!settings.reduce)[[420,385],[930,385],[400,690],[950,690],[560,735],[800,735]].forEach(p=>{if(R()<.45+surge)bolt(...p);});
    [[150,45,1],[225,70,-.7],[320,104,.4]].forEach(([rx,ry,s])=>{
      g.setLineDash([60,35,8,35]);g.lineDashOffset=t*90*s;g.strokeStyle='rgba(255,90,70,.75)';g.lineWidth=3;
      g.beginPath();g.ellipse(X,Y,rx,ry,0,0,7);g.stroke();
    });
    g.setLineDash([]);
    [[1068,190,45],[1205,373,38],[1085,525,32]].forEach(([x,y,r],i)=>{
      const a=t*(1.4+i*.3);line([[x,y],[x+Math.cos(a)*r,y+Math.sin(a)*r]],'rgba(255,110,90,.9)',2.5);
    });
    line(Array.from({length:40},(_,i)=>[215+i*4,205+(i%9===4?Math.sin(t*6+i)*28:Math.sin(t*4+i)*5)]),'rgba(255,120,100,.8)',2);
    sparks.forEach(s=>{const y=((s[1]-t*s[2])%756+756)%756;g.fillStyle='rgba(255,120,60,.7)';g.fillRect(s[0],y,3,3);});
  };
  requestAnimationFrame(frame);
}

export function initExtras(){
  const stage=document.querySelector('.core-stage'),box=stage.querySelector('.scene');
  const tilt=(x,y)=>{if(!settings.reduce)box.style.transform=`translateX(-50%) perspective(900px) rotateY(${x*9}deg) rotateX(${-y*9}deg) scale(1.06)`;};
  const clamp=v=>Math.max(-1,Math.min(1,v));
  stage.addEventListener('pointermove',e=>{const r=stage.getBoundingClientRect();tilt((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1);});
  addEventListener('deviceorientation',e=>{if(e.gamma!==null)tilt(clamp(e.gamma/30),clamp((e.beta-45)/30));});
  stage.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('jarvis:pulse')));

}
