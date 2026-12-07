export function crossfadeLoop(channels:Float32Array[],sampleRate:number,overlap=.7):Float32Array[]{
 const fade=Math.floor(sampleRate*overlap);return channels.map(source=>{if(fade<1||source.length<=fade*2)return source.slice();const length=source.length-fade;const loop=source.slice(0,length);for(let i=0;i<fade;i++){const mix=i/fade;loop[i]=source[length+i]*(1-mix)+source[i]*mix}return loop});
}
export class Ambience{
 private context:AudioContext|null=null;private gain:GainNode|null=null;private source:AudioBufferSourceNode|null=null;private loading:Promise<void>|null=null;private controller:AbortController|null=null;private disposed=false;private serial=0;
 private load(context:AudioContext){
  if(this.source)return Promise.resolve();if(this.loading)return this.loading;
  this.controller=new AbortController();this.loading=(async()=>{const response=await fetch(`${import.meta.env.BASE_URL}audio/fireplace.wav`,{signal:this.controller!.signal});if(!response.ok)throw new Error('벽난로 음원을 불러오지 못했어요.');const decoded=await context.decodeAudioData(await response.arrayBuffer());if(this.disposed)throw new Error('서재가 닫혔어요.');
   const channels=crossfadeLoop(Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i)),decoded.sampleRate);const buffer=context.createBuffer(channels.length,channels[0].length,decoded.sampleRate);channels.forEach((channel,i)=>buffer.copyToChannel(new Float32Array(channel),i));
   const source=context.createBufferSource();source.buffer=buffer;source.loop=true;const compressor=context.createDynamicsCompressor();compressor.threshold.value=-26;compressor.knee.value=18;compressor.ratio.value=4;compressor.attack.value=.003;compressor.release.value=.2;this.gain=context.createGain();this.gain.gain.value=0;source.connect(compressor).connect(this.gain).connect(context.destination);source.start();this.source=source;
  })().finally(()=>{this.loading=null});return this.loading;
 }
 async play(volume:number){if(this.disposed)throw new Error('서재가 닫혔어요.');this.serial++;if(!this.context)this.context=new AudioContext();const context=this.context;
  try{await Promise.all([context.resume(),this.load(context)]);if(this.disposed)return;this.volume(volume)}catch(error){if(context.state!=='closed')await context.suspend();throw error}
 }
 volume(value:number){if(this.gain&&this.context)this.gain.gain.setTargetAtTime(Math.max(0,Math.min(1,value))*.8,this.context.currentTime,.12)}
 async mute(){const serial=++this.serial;const context=this.context;if(!context)return;this.gain?.gain.setTargetAtTime(0,context.currentTime,.025);await new Promise(resolve=>setTimeout(resolve,100));if(serial===this.serial&&context.state!=='closed')await context.suspend()}
 dispose(){this.disposed=true;this.serial++;this.controller?.abort();this.source?.stop();if(this.context&&this.context.state!=='closed')void this.context.close()}
}
