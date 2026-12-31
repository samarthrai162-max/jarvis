import { createOrb } from './orb.js?v=18';
import { settings } from './systems.js?v=18';
export function initCore(THREE,{canvas,onReady,onFallback}){
  let renderer,observer,frame;
  try{
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(38,canvas.clientWidth/canvas.clientHeight,.1,100);
    camera.position.set(0,0,6.1);
    const root=new THREE.Group();scene.add(root);
    const cyan=0x54efff,blue=0x168ba7;
    const coreGeo=new THREE.IcosahedronGeometry(.78,3);
    const coreMat=new THREE.MeshPhongMaterial({color:cyan,emissive:0x087e96,emissiveIntensity:1.05,shininess:110,transparent:true,opacity:.93});
    const core=new THREE.Mesh(coreGeo,coreMat);root.add(core);
    const wireGeo=new THREE.IcosahedronGeometry(1.08,2);
    const wire=new THREE.Mesh(wireGeo,new THREE.MeshBasicMaterial({color:0x37d9ed,wireframe:true,transparent:true,opacity:.68}));
    root.add(wire);
    const inner=new THREE.Mesh(new THREE.SphereGeometry(.43,32,24),new THREE.MeshBasicMaterial({color:0xbaffff,transparent:true,opacity:.72}));
    root.add(inner);
    const rings=[];
    for(let i=0;i<5;i++){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1.38+(i%2)*.22,.008+(i%2)*.002,8,160),
        new THREE.MeshBasicMaterial({color:i%2?0x29aeca:0x8df8ff,transparent:true,opacity:.48+i*.07}));
      ring.rotation.set(.4+i*.47,.2+i*.68,i*.31);root.add(ring);rings.push(ring);
    }
    const orbitGroup=new THREE.Group();root.add(orbitGroup);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      const bead=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),new THREE.MeshBasicMaterial({color:i%3?0x4de9f7:0xc5ffff}));
      bead.position.set(Math.cos(a)*1.7,Math.sin(a*.7)*.35,Math.sin(a)*1.7);orbitGroup.add(bead);
    }
    const particleCount=matchMedia('(max-width:760px)').matches?700:1600,positions=new Float32Array(particleCount*3);
    for(let i=0;i<particleCount;i++){
      const radius=1.8+Math.random()*1.15,theta=Math.random()*Math.PI*2,phi=Math.acos(2*Math.random()-1);
      positions[i*3]=radius*Math.sin(phi)*Math.cos(theta);
      positions[i*3+1]=radius*Math.cos(phi)*.78;
      positions[i*3+2]=radius*Math.sin(phi)*Math.sin(theta);
    }
    const particleGeo=new THREE.BufferGeometry();particleGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const particles=new THREE.Points(particleGeo,new THREE.PointsMaterial({color:0x58dce9,size:.018,transparent:true,opacity:.72,depthWrite:false}));
    root.add(particles);
    const halo=new THREE.Mesh(new THREE.SphereGeometry(1.62,32,24),new THREE.MeshBasicMaterial({color:0x1ac5dd,transparent:true,opacity:.035,side:THREE.BackSide}));
    root.add(halo);
    const nodes=Array.from({length:42},()=>new THREE.Vector3().randomDirection().multiplyScalar(1.28));
    const links=[];
    nodes.forEach((a,i)=>nodes.slice(i+1).forEach(b=>{if(a.distanceTo(b)<.72)links.push(a,b);}));
    const glow=o=>({color:0x55e8ff,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending});
    const net=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(links),new THREE.LineBasicMaterial(glow(.3)));root.add(net);
    const scanner=new THREE.Mesh(new THREE.RingGeometry(1.5,1.54,96),new THREE.MeshBasicMaterial({...glow(.55),side:THREE.DoubleSide}));
    scanner.rotation.x=Math.PI/2;root.add(scanner);
    const arcs=[1.9,2.08].map((r,i)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,.012,6,96,Math.PI*(1.2-i*.5)),new THREE.MeshBasicMaterial(glow(.6)));scene.add(m);return m;});
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.05,.5,4.4,24,1,true),new THREE.MeshBasicMaterial({...glow(.07),side:THREE.DoubleSide}));root.add(beam);
    const floor=new THREE.PolarGridHelper(2.4,16,6,64,0x2bdcff,0x0b6c99);floor.position.y=-2.1;floor.material.transparent=true;floor.material.opacity=.45;scene.add(floor);
    const holo=new THREE.Group();scene.add(holo);
    const panels=['TIME','MEMORY','NETWORK','RENDER'].map((name,i)=>{
      const c=document.createElement('canvas');c.width=256;c.height=128;
      const tex=new THREE.CanvasTexture(c);
      const m=new THREE.Mesh(new THREE.PlaneGeometry(.9,.45),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
      const a=i*Math.PI/2+.6;m.position.set(Math.sin(a)*2.15,i%2?2:-1.85,Math.cos(a)*2.15);holo.add(m);
      return {name,c,tex,m};
    });
    const draw=()=>{
      let n=0;try{n=JSON.parse(localStorage.getItem('jarvis_m0_messages_v1')||'[]').length;}catch{}
      const v={TIME:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),MEMORY:n+' saved',NETWORK:navigator.onLine?'Online':'Offline',RENDER:document.getElementById('fpsValue').textContent+' FPS'};
      panels.forEach(({name,c,tex})=>{
        const g=c.getContext('2d');g.clearRect(0,0,256,128);
        g.fillStyle='rgba(20,160,220,.2)';g.fillRect(0,0,256,128);
        g.strokeStyle='#72f5ff';g.lineWidth=4;g.strokeRect(2,2,252,124);
        g.fillStyle='#bff8ff';g.font='24px sans-serif';g.fillText(name,18,38);g.font='bold 40px sans-serif';g.fillText(v[name],18,95);
        tex.needsUpdate=true;
      });
    };
    draw();const drawTimer=setInterval(draw,1000);
    let spin=0,dragX=null;
    canvas.addEventListener('pointerdown',e=>{dragX=e.clientX;});
    canvas.addEventListener('pointermove',e=>{if(dragX!==null){spin+=(e.clientX-dragX)*.01;dragX=e.clientX;}});
    ['pointerup','pointercancel','pointerleave'].forEach(n=>canvas.addEventListener(n,()=>{dragX=null;}));
    const orb=createOrb(THREE);scene.add(orb.group);root.visible=false;floor.visible=false;
    let born=0,pulse=0,slow=0,low=false,last=0,t=0;
    const onAssemble=()=>{born=0;},onPulse=()=>{pulse=1;};
    document.addEventListener('jarvis:assemble',onAssemble);document.addEventListener('jarvis:pulse',onPulse);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);document.getElementById('coreFallback').style.display='';onFallback?.('3D context lost. Reload to restore.');});
    scene.add(new THREE.AmbientLight(0x8befff,1.5));
    const key=new THREE.PointLight(0x45eaff,42,14);key.position.set(2,2,4);scene.add(key);
    const rim=new THREE.PointLight(0x1687bd,22,10);rim.position.set(-3,-2,-2);scene.add(rim);
    const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(6.6,5.6/camera.aspect);camera.updateProjectionMatrix();};
    observer=new ResizeObserver(resize);observer.observe(canvas);
    const animate=(now=0)=>{
      frame=requestAnimationFrame(animate);
      const dt=Math.min((now-last)/1000,.1);last=now;
      if(!canvas.clientWidth||document.hidden)return;
      slow=dt>.045?slow+1:Math.max(0,slow-1);if(slow>60)low=true;
      const eco=low||settings.low,ratio=eco?1:Math.min(devicePixelRatio||1,1.5);
      if(renderer.getPixelRatio()!==ratio){renderer.setPixelRatio(ratio);resize();}
      particleGeo.setDrawRange(0,eco?350:particleCount);
      document.getElementById('coreQuality').textContent=eco?'Low power':'High';
      if(!settings.reduce)t+=dt;
      born=settings.reduce?1:Math.min(1,born+dt/2.2);pulse=Math.max(0,pulse-dt);
      root.scale.setScalar((1-Math.pow(1-born,3))*(1+.12*Math.sin(pulse*Math.PI)));
      scene.rotation.y=spin;holo.rotation.y=t*.2;holo.visible=born>.8;
      panels.forEach(p=>{p.m.rotation.y=-holo.rotation.y-spin;});
      orb.group.scale.copy(root.scale);orb.update(t,spin,settings.reduce,eco);scene.rotation.y=0;holo.rotation.y+=spin;
      net.rotation.y=t*.1;scanner.position.y=Math.sin(t*.9)*1.2;scanner.scale.setScalar(Math.cos(Math.sin(t*.9))*.9);
      arcs[0].rotation.z=t*.5;arcs[1].rotation.z=-t*.35;
      root.rotation.y=.16*Math.sin(t*.22);root.rotation.x=.08*Math.sin(t*.31);
      wire.rotation.y=-t*.12;wire.rotation.x=t*.08;
      core.rotation.y=t*.18;core.rotation.z=t*.08;
      inner.scale.setScalar(1+.045*Math.sin(t*2.1));
      orbitGroup.rotation.y=t*.34;orbitGroup.rotation.z=t*.16;
      if(!settings.reduce)rings.forEach((r,i)=>{r.visible=born>i*.18;r.rotation.z+=(i%2?.0018:-.0013);r.rotation.x+=.0006*(i+1);});
      particles.rotation.y=-t*.025;
      halo.scale.setScalar(1+.025*Math.sin(t*1.4));
      renderer.render(scene,camera);
    };
    animate();onReady?.();
    window.addEventListener('beforeunload',()=>{cancelAnimationFrame(frame);clearInterval(drawTimer);observer?.disconnect();document.removeEventListener('jarvis:assemble',onAssemble);document.removeEventListener('jarvis:pulse',onPulse);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer?.dispose();coreGeo.dispose();coreMat.dispose();wireGeo.dispose();particleGeo.dispose();});
  }catch(error){
    console.warn('Three.js unavailable; CSS core remains visible.',error);
    onFallback?.('3D renderer unavailable; CSS core remains active.');
  }
}