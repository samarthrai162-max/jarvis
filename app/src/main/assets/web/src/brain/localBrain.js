import { featureReply } from '../memory/vault.js?v=18';
import { phoneCommand, askAI } from './phone.js';
const KEY='jarvis_m0_messages_v1';
const nowTime=()=>new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
const clean=s=>String(s||'').trim().toLowerCase();
function makeReply(raw){
  const q=clean(raw);
  if(['hi','hello','hey','namaste','नमस्ते','हेलो'].some(word=>q===word||q.startsWith(word+' '))) return 'Hello! Namaste. Main J.A.R.V.I.S. ka M0 local prototype hoon. Aap text ya supported voice command se mujhse baat kar sakte hain.';
  if(q.includes('time')||q.includes('समय')||q.includes('kitne baje')||q.includes('समय क्या')) return `Abhi local device time ${nowTime()} hai.`;
  if(q.includes('date')||q.includes('tareekh')||q.includes('आज कौन सा दिन')) return `Aaj ${new Date().toLocaleDateString('hi-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} hai.`;
  if(q.includes('status')||q.includes('system')) return 'System status: local brain ready, browser memory available, 3D interface initializing/active. Cloud AI, camera analysis aur robot abhi connected nahi hain.';
  if(q.includes('capabilit')||q.includes('what can you do')||q.includes('kya kar')||q.includes('क्या कर')) return 'M0 mein main basic greetings, time/date, local status aur demo memory handle kar sakta hoon. Advanced reasoning, internet research, camera intelligence aur robotics future milestones mein aayenge.';
  if(q.includes('memory')||q.includes('याद')) return 'Memory Vault panel open karke is browser mein saved recent demo messages dekh sakte hain. M0 memory isi device/browser tak limited hai.';
  if(q.includes('robot')||q.includes('रोबोट')) return 'Robotics bay abhi offline hai. Physical robot tabhi connect hoga jab supervised hardware module, safety controller aur communication layer test ho jayenge.';
  if(q.includes('who are you')||q.includes('tum kaun')||q.includes('आप कौन')) return 'Main J.A.R.V.I.S. hoon — ek modular personal AI system ka early M0 prototype. Abhi main local demo brain par run kar raha hoon.';
  if(q.includes('help')||q.includes('madad')) return 'Aap try kar sakte hain: Hello, What time is it?, What is today’s date?, System status, What can you do?, Open memory.';
  return 'Command received. Main abhi M0 local demo brain use kar raha hoon, isliye is request ka advanced AI answer generate nahi kar sakta. Gen 1 mein real reasoning engine add karenge.';
}
export function initBrain({onMessage,onMemoryChange}){
  let messages=[];
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'[]');messages=Array.isArray(saved)?saved.slice(-60):[];}catch{messages=[];}
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(messages.slice(-60)));}catch{}};
  const add=(role,text)=>{const item={role,text,time:Date.now()};messages.push(item);messages=messages.slice(-60);persist();onMessage?.(item);onMemoryChange?.(messages);};
  const renderWelcome=()=>{messages.forEach(item=>onMessage?.(item));onMemoryChange?.(messages);};
  document.addEventListener('jarvis:memory-cleared',()=>{messages=[];});
  const send=raw=>{const text=String(raw||'').trim();if(!text)return;add('user',text);setTimeout(()=>(()=>{const out=r=>{add('assistant',r);};const local=phoneCommand(text)??featureReply(text);if(local!=null)out(local);else if(!askAI(text,out))out(makeReply(text));})(),180);};
  return {send,renderWelcome,getMessages:()=>messages.slice()};
}