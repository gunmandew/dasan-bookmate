export class Ambience{
 private context:AudioContext|null=null;private gain:GainNode|null=null;
 async play(volume:number){if(!this.context){this.context=new AudioContext();const ctx=this.context;const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);const data=buffer.getChannelData(0);let last=0;for(let i=0;i<data.length;i++){last=(last+Math.random()*.04-.02)/1.02;data[i]=last*4}const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true;const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=550;this.gain=ctx.createGain();noise.connect(filter).connect(this.gain).connect(ctx.destination);noise.start()}this.volume(volume);await this.context.resume()}
 volume(value:number){if(this.gain&&this.context)this.gain.gain.setTargetAtTime(value*.3,this.context.currentTime,.2)}
 async mute(){await this.context?.suspend()}
 dispose(){void this.context?.close()}
}
