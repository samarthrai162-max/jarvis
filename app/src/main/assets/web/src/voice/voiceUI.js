export function initVoice({onTranscript,onState,onNotice}){
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){onState?.(false,false);return {toggle:()=>onNotice?.('Speech recognition is not supported in this browser. Try a supported browser and HTTPS/localhost.')};}
  const recognition=new SpeechRecognition();
  recognition.lang='hi-IN';recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;
  let listening=false;
  recognition.onstart=()=>{listening=true;onState?.(true,true);};
  recognition.onend=()=>{listening=false;onState?.(false,true);};
  recognition.onerror=event=>{listening=false;onState?.(false,true);onNotice?.(`Voice input error: ${event.error}. You can use text input instead.`);};
  recognition.onresult=event=>{const text=event.results?.[0]?.[0]?.transcript||'';if(text)onTranscript?.(text);};
  return {toggle:()=>{try{if(listening)recognition.stop();else{recognition.lang='hi-IN';recognition.start();}}catch{onNotice?.('Voice input could not start. Please try again.');}}};
}