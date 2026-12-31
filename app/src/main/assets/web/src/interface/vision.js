const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no();};document.head.append(s);});
export function initVision({toast}){
  const panel=document.getElementById('panel-vision'),card=panel.querySelector('.placeholder-card');
  card.outerHTML=`<div class="eye"><video playsinline muted></video><canvas></canvas></div><p id="seen">Camera is off. Video stays on this device.</p>
  <div id="eyeButtons">${['Start camera','Stop','Flip camera','Detect objects','Snapshot'].map(t=>`<button type="button" class="outline-button">${t}</button>`).join(' ')}</div>`;
  panel.insertAdjacentHTML('beforeend',`<label>Accuracy filter <input type="range" class="field" id="minScore" min="0.3" max="0.9" step="0.05" value="0.55"></label><label><input type="checkbox" id="announce"> Guard mode: speak when something new appears</label>`);
  let known=new Set(),spokeAt=0;
  const video=panel.querySelector('video'),canvas=panel.querySelector('.eye canvas'),g=canvas.getContext('2d'),info=panel.querySelector('#seen');
  const [start,halt,flip,detect,snap]=panel.querySelectorAll('#eyeButtons button');
  let stream,facing='environment',model,loading=false,boxes=[],busy=false,prev,motion=0;
  const small=Object.assign(document.createElement('canvas'),{width:64,height:48}).getContext('2d',{willReadFrequently:true});
  const stop=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;boxes=[];prev=null;window.jarvisSeen=null;g.clearRect(0,0,canvas.width,canvas.height);info.textContent='Camera is off.';};
  const open=async()=>{
    stop();
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing},audio:false});video.srcObject=stream;await video.play();}
    catch(e){stop();toast('Camera unavailable: '+e.name);}
  };
  start.onclick=open;halt.onclick=stop;
  flip.onclick=()=>{facing=facing==='user'?'environment':'user';if(stream)open();};
  detect.onclick=async()=>{
    if(!stream)await open();
    if(model||loading)return;
    loading=true;toast('Loading vision model. Internet needed.');
    try{
      await script('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
      await script('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
      model=await window.cocoSsd.load();toast('Object detection ready.');
    }catch{toast('Vision model failed to load.');}
    loading=false;
  };
  snap.onclick=()=>{
    if(!stream)return toast('Start the camera first.');
    const c=Object.assign(document.createElement('canvas'),{width:video.videoWidth,height:video.videoHeight}),x=c.getContext('2d');
    x.drawImage(video,0,0);x.drawImage(canvas,0,0);
    Object.assign(document.createElement('a'),{href:c.toDataURL('image/png'),download:'jarvis-snapshot.png'}).click();
  };
  setInterval(async()=>{
    if(!stream)return;
    if(!panel.classList.contains('active-panel')||document.hidden)return stop();
    if(!video.videoWidth)return;
    canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    small.drawImage(video,0,0,64,48);const data=small.getImageData(0,0,64,48).data;
    let diff=0,light=0;for(let i=0;i<data.length;i+=4){light+=data[i+1];if(prev)diff+=Math.abs(data[i+1]-prev[i+1]);}
    prev=data;motion=Math.round(diff/3072);
    if(model&&!busy){busy=true;try{boxes=(await model.detect(video)).filter(b=>b.score>=+panel.querySelector('#minScore').value);}catch{boxes=[];}busy=false;if(!stream)return;}
    g.strokeStyle=g.fillStyle='#ff3b2f';g.lineWidth=3;g.font='bold 22px sans-serif';
    boxes.forEach(b=>{g.strokeRect(...b.bbox);g.fillText(`${b.class} ${Math.round(b.score*100)}%`,b.bbox[0]+4,b.bbox[1]+24);});
    window.jarvisSeen=model?boxes.map(b=>b.class):null;
    const counts={};(window.jarvisSeen||[]).forEach(c=>counts[c]=(counts[c]||0)+1);
    const fresh=Object.keys(counts).filter(c=>!known.has(c));
    if(panel.querySelector('#announce').checked&&fresh.length&&Date.now()-spokeAt>5000){spokeAt=Date.now();known=new Set(Object.keys(counts));document.dispatchEvent(new CustomEvent('jarvis:say',{detail:'Detected: '+fresh.join(', ')}));}
    info.textContent=`Motion: ${motion>8?'DETECTED':'calm'} · Light: ${light/3072>90?'bright':'low'} · ${model?(Object.entries(counts).map(([k,v])=>v+' × '+k).join(', ')||'no known objects'):'detection off'}`;
  },350);
}
