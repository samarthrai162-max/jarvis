import { settings } from './systems.js?v=18';
export function initCombat(){
  const stage=document.querySelector('.core-stage');
  const reticle=document.createElement('i');reticle.className='reticle';stage.append(reticle);
  stage.addEventListener('pointerdown',e=>{const r=stage.getBoundingClientRect();reticle.style.left=(e.clientX-r.left)+'px';reticle.style.top=(e.clientY-r.top)+'px';});
  const button=document.createElement('button');button.type='button';button.id='combatButton';button.textContent='☠ ENGAGE COMBAT MODE';
  stage.after(button);
  let audio,drone;
  const sound=on=>{
    drone?.stop();drone=null;
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!on||!Ctx)return;
    audio??=new Ctx();audio.resume();
    const gain=audio.createGain(),now=audio.currentTime;
    drone=audio.createOscillator();drone.type='sawtooth';
    drone.frequency.setValueAtTime(220,now);drone.frequency.exponentialRampToValueAtTime(38,now+1.2);
    gain.gain.setValueAtTime(.18,now);gain.gain.exponentialRampToValueAtTime(.001,now+2.5);
    drone.connect(gain).connect(audio.destination);drone.start();drone.stop(now+2.6);
  };
  button.addEventListener('click',()=>{
    const on=document.body.classList.toggle('combat');
    button.textContent=on?'■ STAND DOWN':'☠ ENGAGE COMBAT MODE';
    sound(on);document.dispatchEvent(new CustomEvent('jarvis:pulse'));
    if(!settings.reduce)navigator.vibrate?.(on?[120,60,220]:60);
  });
}
