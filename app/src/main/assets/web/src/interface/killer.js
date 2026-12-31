import { tesseract } from './fourD.js?v=18';
import { settings } from './systems.js?v=18';
const load=src=>Object.assign(new Image(),{src});
const R=Math.random;
function bolt(g,[x1,y1],[x2,y2],color,width){
  const pts=[];
  for(let i=0;i<=14;i++){const k=i/14,j=i&&i<14?(R()-.5)*18:0;pts.push([x1+(x2-x1)*k+j,y1+(y2-y1)*k+j*.7]);}
  for(const [w,c] of [[width*5,color+'33'],[width*2,color+'99'],[width*.7,'#ffffff']]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();pts.forEach(p=>g.lineTo(...p));g.stroke();}
}
// whole picture, never cropped, with feathered top and bottom edges
function whole(g,img,w,h,zoom,cy){
  if(!img.naturalWidth)return null;
  const s=Math.min(w/img.width,h/img.height)*zoom,iw=img.width*s,ih=img.height*s,x=(w-iw)/2,y=cy-ih/2;
  g.drawImage(img,x,y,iw,ih);return (px,py)=>[x+px*s,y+py*s];
}
function shock(g,x,y,max,t){g.strokeStyle='#ff5030';for(let i=0;i<3;i++){const k=(t*.6+i/3)%1;g.globalAlpha=(1-k)*.7;g.lineWidth=2+4*(1-k);g.beginPath();g.arc(x,y,k*max,0,7);g.stroke();}g.globalAlpha=1;}
// draws a cover-fitted picture and returns a mapper from picture pixels to canvas pixels
function cover(g,img,w,h,zoom){
  if(!img.naturalWidth)return null;
  const s=Math.max(w/img.width,h/img.height)*zoom,x=(w-img.width*s)/2,y=(h-img.height*s)/2;
  g.drawImage(img,x,y,img.width*s,img.height*s);return (px,py)=>[x+px*s,y+py*s];
}
function sparks(g,w,h,t){g.fillStyle='#ff7a40';for(let i=0;i<26;i++)g.fillRect((i*97.3+Math.sin(t+i)*30)%w,h-((t*(40+i%7*25)+i*53)%h),2+i%3,2+i%3);}
function sharp(c,w,h){
  const d=Math.min(devicePixelRatio||1,2);
  if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
  const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.globalCompositeOperation='source-over';g.imageSmoothingQuality='high';g.clearRect(0,0,w,h);return g;
}
export function initKiller(){
  const eye=load('assets/eye.jpg'),skull=load('assets/skull.jpg');
  const boot=document.getElementById('boot'),bc=document.getElementById('bootCanvas'),stage=document.querySelector('.core-stage');
  const cc=document.createElement('canvas');cc.id='killerCore';stage.append(cc);
  let began=0,engaged=0;
  const draw=now=>{
    requestAnimationFrame(draw);if(document.hidden)return;
    const still=settings.reduce,t=still?0:now/1000;
    if(!boot.classList.contains('done')){
      began||=now;const age=(now-began)/1000,w=innerWidth,h=innerHeight,g=sharp(bc,w,h);
      g.globalAlpha=.3;cover(g,eye,w,h,1.3);g.globalAlpha=1;
      const cy=h*.4,enter=still?1:Math.min(1,.2+age*.55);
      g.save();g.translate(w/2,cy);g.rotate(still?0:(1-enter)*-2.5);g.translate(-w/2,-cy);
      const at=whole(g,eye,w,h,enter,cy);g.restore();
      if(at&&!still){
        g.globalCompositeOperation='lighter';const c=at(672,378);shock(g,...c,w*.9,t);tesseract(g,...c,w*.11,t,.85*enter);
        bolt(g,c,[w,cy-h*.3*R()],'#ff5030',1);bolt(g,c,[0,cy+h*.25*R()],'#8a5cff',1);sparks(g,w,h,t);
      }
    }else began=0;
    if(!document.body.classList.contains('combat')||!stage.offsetWidth){engaged=0;return;}
    engaged||=now;const age=(now-engaged)/1000,w=stage.offsetWidth,h=stage.offsetHeight,g=sharp(cc,w,h);
    const jolt=still?0:age<.8?10*(1-age/.8):0;
    g.save();g.translate((R()-.5)*jolt,(R()-.5)*jolt);
    const at=whole(g,skull,w,h,still?1:1+Math.max(0,.7-age),h/2);
    if(at){
      g.globalCompositeOperation='lighter';g.lineCap='round';
      const core=at(545,560);
      for(const eyePoint of [at(705,225),at(787,210)]){
        const glow=g.createRadialGradient(...eyePoint,0,...eyePoint,w*.09);glow.addColorStop(0,'#ffffff');glow.addColorStop(.25,'#ff2a10cc');glow.addColorStop(1,'#ff000000');
        g.fillStyle=glow;g.fillRect(0,0,w,h);if(!still)bolt(g,eyePoint,core,'#ff2010',.8);
      }
      if(!still)for(let i=0;i<3;i++){const a=R()*7;bolt(g,core,[core[0]+Math.cos(a)*w*.5,core[1]+Math.sin(a)*h*.4],i%2?'#20d0ff':'#ff3020',.6);}
      shock(g,...core,w*.45,still?0:t);tesseract(g,...core,w*.055,still?0:t*1.8,.9);sparks(g,w,h,t);
    }
    g.restore();
  };
  requestAnimationFrame(draw);
}
