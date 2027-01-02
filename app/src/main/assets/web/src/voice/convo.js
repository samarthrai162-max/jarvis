import { tesseract } from '../interface/fourD.js?v=18';
const $=s=>document.querySelector(s);
export function initConvo({send,toast}){
  const panel=$('#panel-conversation');
  panel.querySelector('p').textContent='Hands-free talk: JARVIS listens, replies aloud, then listens again.';
  panel.insertAdjacentHTML('beforeend',`<canvas id="voiceOrb" width="640" height="520"></canvas><h3 id="talkState">STANDBY</h3><p id="heard" class="muted"></p>
  <select id="talkLang" class="field"><option value="hi-IN">हिन्दी / Hinglish</option><option value="en-IN">English</option></select>
  <select id="talkVoice" class="field"></select><label>Depth <input type="range" id="talkPitch" class="field" min="0.6" max="1.2" step="0.02" value="0.9"></label><label>Speed <input type="range" id="talkRate" class="field" min="0.7" max="1.3" step="0.02" value="0.94"></label>
  <label><input type="checkbox" id="talkWake"> Reply only when I say “Jarvis”</label><br><button type="button" class="outline-button" id="talkTest">Test voice</button> <button type="button" class="outline-button" id="talkStart">Start conversation</button> <button type="button" class="outline-button" id="talkMute">Voice replies on</button>`);
  const lang=$('#talkLang'),pick=$('#talkVoice'),state=$('#talkState'),synth=window.speechSynthesis;
  try{lang.value=localStorage.getItem('jarvis_m0_lang')||'hi-IN';}catch{}
  let live=false,speaking=false,muted=false,rec=null,lastSaid='';
  const prefs=['talkPitch','talkRate','talkWake','talkVoice'].map(id=>$('#'+id));
  const key='jarvis_m0_voice';let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}');}catch{}
  prefs.forEach(p=>{const k=p.type==='checkbox'?'checked':'value';if(p.id in saved&&p.id!=='talkVoice')p[k]=saved[p.id];p.addEventListener('change',()=>{saved[p.id]=p[k];try{localStorage.setItem(key,JSON.stringify(saved));}catch{}});});
  const voices=()=>{
    const list=(synth?.getVoices()||[]).filter(v=>v.lang.startsWith(lang.value.slice(0,2)));
    pick.replaceChildren(...(list.length?list:[{name:'Device default voice'}]).map(v=>new Option(v.name,v.name)));
    const best=list.find(v=>v.name===saved.talkVoice)||list.find(v=>/prabhat|madhur|hemant|ravi|\bmale\b/i.test(v.name));if(best)pick.value=best.name;
  };
  voices();if(synth)synth.onvoiceschanged=voices;
  lang.onchange=()=>{try{localStorage.setItem('jarvis_m0_lang',lang.value);}catch{}voices();rec?.abort();};
  const listen=()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!live||speaking||rec||document.hidden)return;
    if(!SR){stop();return toast('Speech recognition is not supported in this browser.');}
    rec=new SR();rec.lang=lang.value;state.textContent='LISTENING';
    rec.onresult=e=>{const text=e.results[0][0].transcript;$('#heard').textContent=text;state.textContent='THINKING';
      if(/^(stop|bas|band karo|बंद करो|रुको|बस)$/i.test(text.trim()))stop();else if(/^(jarvis |जार्विस )?(repeat|repeat that|dobara bolo|फिर से बोलो|दोबारा बोलो)$/i.test(text.trim()))say(lastSaid);
      else if($('#talkWake').checked){const m=text.match(/(jarvis|जार्विस)[\s,]*(.*)/i);if(m)send(m[2]||'hello');}else send(text);};
    rec.onerror=e=>{if(['not-allowed','service-not-allowed','network','audio-capture'].includes(e.error)){stop();toast('Voice error: '+e.error);}};
    rec.onend=()=>{rec=null;setTimeout(listen,900);};
    try{rec.start();}catch{rec=null;}
  };
  const stop=()=>{live=false;rec?.abort();synth?.cancel();speaking=false;state.textContent='STANDBY';$('#talkStart').textContent='Start conversation';};
  const say=text=>{
    if(muted||!synth||String(text).startsWith('📋'))return;
    lastSaid=text;speaking=true;rec?.abort();synth.cancel();
    const u=new SpeechSynthesisUtterance(text.replaceAll('J.A.R.V.I.S.','Jarvis'));
    u.lang=/[\u0900-\u097F]/.test(text)?'hi-IN':lang.value;u.pitch=+$('#talkPitch').value;u.rate=+$('#talkRate').value;
    const v=synth.getVoices().find(v=>v.name===pick.value&&v.lang.startsWith(u.lang.slice(0,2)));if(v)u.voice=v;
    u.onstart=()=>state.textContent='SPEAKING';
    u.onend=u.onerror=()=>{speaking=false;state.textContent=live?'LISTENING':'STANDBY';setTimeout(listen,400);};
    synth.speak(u);
  };
  $('#talkTest').onclick=()=>say(lang.value==='en-IN'?'Good evening. All systems are calm and ready.':'नमस्ते। सभी सिस्टम तैयार हैं। बताइए, मैं क्या मदद करूँ?');
  document.addEventListener('jarvis:say',e=>say(e.detail));
  $('#talkStart').onclick=()=>{if(live)return stop();live=true;$('#talkStart').textContent='Stop conversation';say(lang.value==='en-IN'?'Jarvis online. I am listening.':'Jarvis online. Boliye, main sun raha hoon.');listen();};
  $('#talkMute').onclick=e=>{muted=!muted;synth?.cancel();speaking=false;e.target.textContent=muted?'Voice replies off':'Voice replies on';};
  new MutationObserver(list=>list.forEach(m=>m.addedNodes.forEach(n=>{if(n.classList?.contains('assistant')){say(n.querySelector('p').textContent);setTimeout(listen,500);}}))).observe($('#chatFeed'),{childList:true});
  const g=$('#voiceOrb').getContext('2d');let t=0;
  const draw=()=>{requestAnimationFrame(draw);if(!panel.classList.contains('active-panel'))return;
    const power=speaking?1:rec?.6:.15;t+=.008+power*.035;g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,320,260);
    tesseract(g,160,130,40+Math.sin(t*9)*power*5,t*2);};
  draw();
}
