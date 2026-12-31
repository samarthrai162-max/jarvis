export function initWarBackground(){
  const war=document.getElementById('war'),c=document.createElement('canvas');c.id='warbg';war.prepend(c);
  const g=c.getContext('2d'),img=new Image();img.src='assets/war.jpg';
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last=0;
  const draw=now=>{
    requestAnimationFrame(draw);
    if(now-last<33||!war.classList.contains('open')||!img.width)return;last=now;
    const t=still?0:now/1000,w=c.width=innerWidth,h=c.height=innerHeight;
    // blurred fill behind, then the whole picture, never cropped, in the slot at the top
    const slot=war.querySelector('.wcore'),r=slot.hidden?{left:0,top:70,width:w}:slot.getBoundingClientRect();
    const fill=Math.max(w/img.width,h/img.height);g.globalAlpha=.22;g.drawImage(img,(w-img.width*fill)/2,(h-img.height*fill)/2,img.width*fill,img.height*fill);
    g.globalAlpha=slot.hidden?.3:1;const s=r.width/img.width,x=r.left,y=r.top;
    g.drawImage(img,x,y,img.width*s,img.height*s);g.globalAlpha=1;g.globalCompositeOperation='lighter';
    const cx=x+855*s,cy=y+298*s,glow=g.createRadialGradient(cx,cy,0,cx,cy,(70+25*Math.sin(t*7))*s);
    glow.addColorStop(0,'#cfffc0aa');glow.addColorStop(1,'#0000');g.fillStyle=glow;g.fillRect(0,0,w,h);
    if(!still)for(let i=0;i<6;i++){let px=cx,py=cy;const a=Math.random()*7;g.strokeStyle=i%2?'#7dff6a':'#b05cff';g.lineWidth=1.4;g.beginPath();g.moveTo(px,py);for(let k=0;k<7;k++){px+=Math.cos(a)*18*s+(Math.random()-.5)*14;py+=Math.sin(a)*18*s+(Math.random()-.5)*14;g.lineTo(px,py);}g.stroke();}
    g.fillStyle='#ffa040';for(let i=0;i<60;i++)g.fillRect((i*83+Math.sin(t+i)*40+w)%w,h-((t*(30+i%9*14)+i*61)%h),2+i%3,2+i%3);
    g.globalCompositeOperation='source-over';
  };
  requestAnimationFrame(draw);
}
