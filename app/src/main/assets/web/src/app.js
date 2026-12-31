import { initConvo } from './voice/convo.js?v=18';
import { initVision } from './interface/vision.js?v=18';
import { initWarBackground } from './interface/warbg.js';
import { initPhoneSettings } from './brain/phone.js';
import { initKiller } from './interface/killer.js?v=18';
import { initWarRoom } from './interface/warroom.js?v=18';
import { initVault } from './memory/vault.js?v=18';
import { initBootScene, initSound } from './interface/fourD.js?v=18';
import { initNavigation } from './interface/navigation.js?v=18';
import { initCore } from './interface/threeCore.js?v=18';
import { initBrain } from './brain/localBrain.js?v=18';
import { initMemoryUI } from './memory/memoryStore.js?v=18';
import { initVoice } from './voice/voiceUI.js?v=18';

import { initSystems } from './interface/systems.js?v=18';

import { initScene, initExtras } from './interface/scene.js?v=18';
import { initCombat } from './interface/combat.js?v=18';
import { initHologram } from './interface/hologram.js?v=18';

const $ = id => document.getElementById(id);
const showToast = message => {
  const el=$('toast'); el.textContent=message; el.classList.add('show');
  clearTimeout(showToast.timer); showToast.timer=setTimeout(()=>el.classList.remove('show'),2300);
};
function updateClock(){
  const now=new Date();
  $('clock').textContent=now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});
  $('dateLabel').textContent=now.toLocaleDateString([], {day:'2-digit',month:'short',year:'numeric'});
}
function appendMessage(item){
  const feed=$('chatFeed');
  const message=document.createElement('div');
  message.className=`message ${item.role==='user'?'user':'assistant'}`;
  const tag=document.createElement('div');tag.className='message-tag';
  tag.textContent=item.role==='user'?'YOU':'J.A.R.V.I.S.';
  const paragraph=document.createElement('p');paragraph.textContent=item.text;
  message.append(tag,paragraph);feed.append(message);feed.scrollTop=feed.scrollHeight;
}
updateClock();setInterval(updateClock,1000);
$('immersiveButton').addEventListener('click',()=>{
  document.body.classList.toggle('immersive-mode');
  const active=document.body.classList.contains('immersive-mode');
  $('immersiveButton').textContent=active?'⤢':'⛶';
  showToast(active?'Immersive command view enabled.':'Standard command view restored.');
});

initNavigation();
initSystems();
initScene();
initExtras();
initCombat();
initHologram();
initBootScene();
initSound();
initKiller();
initWarRoom();
initWarBackground();
initPhoneSettings();
initVault({toast:showToast});
window.jarvisReady=true;
const memoryUI=initMemoryUI();
const brain=initBrain({onMessage:appendMessage,onMemoryChange:memoryUI.render});
brain.renderWelcome();
window.jarvisSend=brain.send;
setTimeout(()=>initConvo({send:brain.send,toast:showToast}));
initVision({toast:showToast});
const voice=initVoice({
  onTranscript:text=>brain.send(text),
  onState:(listening,supported)=>{
    $('voiceStatus').textContent=listening?'LISTENING':(supported?'STANDBY':'UNAVAILABLE');
    $('voiceButton').classList.toggle('listening',listening);
    $('voiceButton').textContent=listening?'■':'🎙';
    $('voiceButton').title=listening?'Stop voice input':'Start voice input';
  },
  onNotice:showToast
});
$('voiceButton').addEventListener('click',()=>voice.toggle());
$('commandForm').addEventListener('submit',event=>{
  event.preventDefault();
  const input=$('commandInput'),value=input.value.trim();
  if(!value)return;
  brain.send(value);input.value='';input.focus();
});
document.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>brain.send(button.dataset.command)));
$('clearMemory').addEventListener('click',()=>{if(confirm('Clear all JARVIS M0 local conversation memory on this browser?')){memoryUI.clear();$('chatFeed').innerHTML='';showToast('Local memory cleared.');}});
// Load Three.js dynamically so the app and CSS core still work when the CDN is unavailable.
import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')
  .then(THREE=>initCore(THREE,{
    canvas:$('coreCanvas'),
    onReady:()=>{$('threeStatus').textContent='3D RENDERER ONLINE';$('system3D').textContent='Online';$('coreFallback').style.display='none';},
    onFallback:reason=>{$('threeStatus').textContent='CSS FALLBACK ACTIVE';$('system3D').textContent='Fallback mode';showToast(reason||'3D renderer unavailable; CSS core remains active.');}
  }))
  .catch(error=>{
    console.warn('Three.js CDN unavailable; using CSS core.',error);
    $('threeStatus').textContent='CSS FALLBACK ACTIVE';$('system3D').textContent='Fallback mode';
    showToast('3D library unavailable. CSS core is active.');
  });
console.info('JARVIS M0 initialized. Local demo mode; no cloud or robot connected.');
