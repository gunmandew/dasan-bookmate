export function crossfadeLoop(channels:Float32Array[],sampleRate:number,overlap=.7):Float32Array[]{
 const fade=Math.floor(sampleRate*overlap);return channels.map(source=>{if(fade<1||source.length<=fade*2)return source.slice();const length=source.length-fade;const loop=source.slice(0,length);for(let i=0;i<fade;i++){const mix=i/fade;loop[i]=source[length+i]*(1-mix)+source[i]*mix}return loop});
}
export function makeRainLoop(sampleRate=16000,seconds=24):Float32Array[]{
 const length=Math.floor(sampleRate*seconds);
 const left=new Float32Array(length),right=new Float32Array(length);
 let seed=0x6c0f120d,low=0,body=0,droplets=0;
 const noise=()=>{
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  return (seed>>>0)/0x80000000-1;
 };
 const lowRate=1-Math.exp(-2*Math.PI*150/sampleRate);
 const bodyRate=1-Math.exp(-2*Math.PI*3300/sampleRate);
 const decay=Math.exp(-1/(sampleRate*.009));
 const dropRate=55/sampleRate;
 for(let i=0;i<length;i++){
  const white=noise();
  low+=(white-low)*lowRate;
  body+=(white-body)*bodyRate;
  droplets*=decay;
  if(noise()>1-2*dropRate)droplets+=.012+.019*Math.abs(noise());
  const wash=.93+.07*Math.sin(2*Math.PI*i/length);
  const middle=(body-low)*.09*wash;
  left[i]=middle+noise()*(.012+droplets);
  right[i]=middle+noise()*(.012+droplets);
 }
 return crossfadeLoop([left,right],sampleRate);
}
export type AmbienceSound = 'fireplace' | 'rain';

export class Ambience {
 private context:AudioContext|null=null;
 private master:GainNode|null=null;
 private tracks=new Map<AmbienceSound,{source:AudioBufferSourceNode;gain:GainNode}>();
 private disposed=false;
 private serial=0;
 private controller:AbortController|null=null;

 private async prepare(context:AudioContext,sound:AmbienceSound){
  if(this.tracks.has(sound))return;
  let channels:Float32Array[],sampleRate:number;
  if(sound==='rain'){
   sampleRate=16000;
   channels=makeRainLoop(sampleRate);
  }else{
   this.controller=new AbortController();
   const response=await fetch(`${import.meta.env.BASE_URL}audio/fireplace.wav`,{signal:this.controller.signal});
   if(!response.ok)throw Error('벽난로 음원을 불러오지 못했어요.');
   const decoded=await context.decodeAudioData(await response.arrayBuffer());
   sampleRate=decoded.sampleRate;
   channels=crossfadeLoop(Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i)),sampleRate);
  }
  if(this.disposed)throw Error('서재가 닫혔어요.');
  const buffer=context.createBuffer(channels.length,channels[0].length,sampleRate);
  channels.forEach((channel,i)=>buffer.copyToChannel(new Float32Array(channel),i));
  const source=context.createBufferSource();
  source.buffer=buffer;
  source.loop=true;
  const gain=context.createGain();
  gain.gain.value=0;
  if(sound==='fireplace'){
   const compressor=context.createDynamicsCompressor();
   compressor.threshold.value=-26;
   compressor.knee.value=18;
   compressor.ratio.value=4;
   compressor.attack.value=.003;
   compressor.release.value=.2;
   source.connect(compressor).connect(gain);
  }else source.connect(gain);
  gain.connect(this.master!);
  source.start();
  this.tracks.set(sound,{source,gain});
 }

 async play(volume:number,sound:AmbienceSound){
  if(this.disposed)throw Error('서재가 닫혔어요.');
  const serial=++this.serial;
  if(!this.context){
   this.context=new AudioContext();
   this.master=this.context.createGain();
   this.master.gain.value=0;
   this.master.connect(this.context.destination);
  }
  const context=this.context;
  try{
   await Promise.all([context.resume(),this.prepare(context,sound)]);
   if(this.disposed||serial!==this.serial)return;
   for(const [track,{gain}] of this.tracks)gain.gain.value=track===sound?(sound==='rain'?.6:1):0;
   this.volume(volume);
  }catch(error){
   if(this.tracks.size===0&&context.state!=='closed')await context.suspend();
   throw error;
  }
 }

 volume(value:number){
  if(this.master&&this.context)this.master.gain.setTargetAtTime(Math.max(0,Math.min(1,value))*.8,this.context.currentTime,.12);
 }

 async mute(){
  const serial=++this.serial,context=this.context;
  if(!context)return;
  this.master?.gain.setTargetAtTime(0,context.currentTime,.025);
  await new Promise(resolve=>setTimeout(resolve,100));
  if(serial===this.serial&&context.state!=='closed')await context.suspend();
 }

 dispose(){
  this.disposed=true;
  this.serial++;
  this.controller?.abort();
  for(const {source} of this.tracks.values())source.stop();
  this.tracks.clear();
  if(this.context&&this.context.state!=='closed')void this.context.close();
 }
}