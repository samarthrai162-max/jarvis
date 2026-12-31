const R=Math.random;
function bolt(g,x,y,angle,len,width,limit,depth){
  const pts=[[x,y]];
  for(let d=0;d<len;d+=9){
    angle+=(R()-.5)*.75;x+=Math.cos(angle)*9;y+=Math.sin(angle)*9;
    if(Math.hypot(x-384,y-384)>limit)break;
    pts.push([x,y]);
    if(depth>0&&R()<.14)bolt(g,x,y,angle+(R()<.5?-1:1)*(.5+R()*.5),(len-d)*.65,width*.55,limit,depth-1);
  }
  for(const [w,c] of [[width*5,'rgba(0,80,255,.10)'],[width*2.2,'rgba(0,170,255,.35)'],[width*.7,'rgba(225,252,255,.95)']]){
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();pts.forEach(p=>g.lineTo(p[0],p[1]));g.stroke();
  }
}
export function drawBolts(g){
  g.clearRect(0,0,768,768);g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let i=0;i<10;i++)bolt(g,384,384,i*Math.PI/5+R()*.4,330,4.2,308,3);
}
export function drawShell(g){
  g.globalCompositeOperation='lighter';
  const fill=(stops)=>{const gr=g.createRadialGradient(384,384,0,384,384,384);stops.forEach(s=>gr.addColorStop(...s));g.fillStyle=gr;g.fillRect(0,0,768,768);};
  fill([[0,'rgba(120,220,255,.55)'],[.35,'rgba(0,70,220,.35)'],[.72,'rgba(0,30,150,.35)'],[.8,'rgba(0,150,255,.75)'],[.84,'rgba(0,90,255,.3)'],[1,'rgba(0,0,0,0)']]);
  const ring=(r,w,c,dx=0,dy=0)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(384+dx,384+dy,r,0,7);g.stroke();};
  ring(310,26,'rgba(0,100,255,.25)');ring(310,10,'rgba(0,190,255,.8)');ring(310,4,'#e8fdff');
  for(let i=0;i<14;i++)ring(296+R()*24,1.5,'rgba(60,180,255,.45)',R()*12-6,R()*12-6);
}
export function drawFlare(g){
  const gr=g.createRadialGradient(384,384,0,384,384,120);
  gr.addColorStop(0,'#fff');gr.addColorStop(.2,'rgba(220,252,255,.95)');gr.addColorStop(.45,'rgba(0,190,255,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr;g.fillRect(0,0,768,768);
}
export function createOrb(THREE){
  const group=new THREE.Group();
  const layer=(draw)=>{
    const c=document.createElement('canvas');c.width=c.height=768;
    const g=c.getContext('2d');draw(g);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
    sprite.scale.setScalar(4.3);group.add(sprite);
    return {g,map,sprite,draw};
  };
  const shell=layer(drawShell),a=layer(drawBolts),b=layer(drawBolts),flare=layer(drawFlare);
  let next=0,turn=0;
  const update=(t,spin,still,eco)=>{
    if(!still&&t>next){next=t+(eco?.3:.12);const l=turn++%2?a:b;l.draw(l.g);l.map.needsUpdate=true;}
    shell.sprite.material.rotation=t*.15+spin;
    a.sprite.material.rotation=t*.06+spin;b.sprite.material.rotation=-t*.08+spin;
    a.sprite.material.opacity=.75+.25*Math.sin(t*9);b.sprite.material.opacity=.75+.25*Math.cos(t*7);
    flare.sprite.scale.setScalar(4.3*(1+.1*Math.sin(t*5)));
  };
  return {group,update};
}
