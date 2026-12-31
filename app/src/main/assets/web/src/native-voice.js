// Android WebView has no Web Speech API, so route it to the native bridge.
if(window.JarvisNative){
  let active,talking;
  window.SpeechRecognition=window.webkitSpeechRecognition=class{
    start(){active=this;this.onstart?.();JarvisNative.listen(this.lang||'hi-IN');}
    stop(){this.abort();}
    abort(){if(active!==this)return;active=null;JarvisNative.deaf();setTimeout(()=>this.onend?.());}
  };
  window.nativeHeard=t=>{const r=active;if(!r)return;active=null;if(t)r.onresult?.({results:[[{transcript:t}]]});r.onend?.();};
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;this.pitch=.9;this.rate=1;this.lang='hi-IN';}};
  Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){talking=null;JarvisNative.hush();},speak(u){talking=u;u.onstart?.();JarvisNative.speak(u.text,u.lang,u.pitch,u.rate);}}});
  window.nativeSpoken=()=>{const u=talking;talking=null;u?.onend?.();};
}
