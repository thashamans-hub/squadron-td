/* ============================================================
   Procedural sound engine - no external audio assets required.
   Every effect is synthesized with the Web Audio API.
   ============================================================ */
export class AudioEngine {
  constructor(){
    this.ctx=null;
    this.muted=false;
    this.volume=0.45;
    this.last={};
  }

  ensure(){
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(AC) this.ctx=new AC();
    }
    if(this.ctx&&this.ctx.state==='suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq,dur,type='sine',gain=0.3,slide=0,delay=0){
    const ctx=this.ensure(); if(!ctx||this.muted) return;
    const t=ctx.currentTime+delay;
    const osc=ctx.createOscillator(), g=ctx.createGain();
    osc.type=type; osc.frequency.setValueAtTime(freq,t);
    if(slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002,gain*this.volume),t+0.012);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t+dur+0.03);
  }

  noise(dur,gain=0.2,filterFreq=1200){
    const ctx=this.ensure(); if(!ctx||this.muted) return;
    const n=Math.floor(ctx.sampleRate*dur);
    const buf=ctx.createBuffer(1,n,ctx.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
    const src=ctx.createBufferSource(); src.buffer=buf;
    const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=filterFreq;
    const g=ctx.createGain(); g.gain.value=gain*this.volume;
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start();
  }

  play(name){
    if(this.muted) return;
    const now=performance.now();
    if(this.last[name]&&now-this.last[name]<(name==='hit'?90:40)) return;
    this.last[name]=now;
    switch(name){
      case 'build':   this.tone(420,0.12,'triangle',0.35,180); this.tone(700,0.09,'sine',0.2,0,0.06); break;
      case 'upgrade': this.tone(520,0.1,'square',0.22,240); this.tone(780,0.14,'sine',0.28,300,0.08); break;
      case 'sell':    this.tone(600,0.12,'triangle',0.25,-300); break;
      case 'worker':  this.tone(330,0.09,'sine',0.22,120); break;
      case 'gas':     this.tone(880,0.07,'sine',0.18,240); break;
      case 'wave':    this.tone(180,0.35,'sawtooth',0.3,120); this.tone(360,0.4,'triangle',0.22,180,0.1); break;
      case 'shot':    this.tone(760,0.05,'square',0.06,-300); break;
      case 'hit':     this.noise(0.06,0.07,900); break;
      case 'death':   this.noise(0.18,0.14,500); this.tone(160,0.2,'sawtooth',0.12,-90); break;
      case 'leak':    this.tone(140,0.45,'sawtooth',0.32,-60); break;
      case 'send':    this.tone(300,0.18,'triangle',0.25,260); break;
      case 'income':  this.tone(660,0.09,'sine',0.24); this.tone(990,0.12,'sine',0.22,0,0.08); break;
      case 'win':     [523,659,784,1046].forEach((f,i)=>this.tone(f,0.35,'triangle',0.28,0,i*0.13)); break;
      case 'lose':    [392,330,262,196].forEach((f,i)=>this.tone(f,0.4,'sawtooth',0.24,0,i*0.16)); break;
      case 'click':   this.tone(520,0.04,'sine',0.12); break;
    }
  }
}

export const Audio = new AudioEngine();
