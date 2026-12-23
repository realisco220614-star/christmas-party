/* 효과음. 파일 없이 브라우저가 바로 만들어 낸다. 선생님 화면에서만 쓴다.
   브라우저 규칙 때문에 화면을 한 번 누른 뒤부터 소리가 난다. */
const SND={on:localStorage.getItem('xmas-sound')!=='off',ac:null,at:{}};
function sfx(name,n=0){
 const ac=SND.ac;if(!SND.on||!ac||ac.state!=='running'||!SFX[name])return;
 const t=ac.currentTime,gap={hit:.09,spin:.03,step:.06}[name]||0;if(gap&&t-(SND.at[name]||0)<gap)return;SND.at[name]=t;
 // f = 음높이(Hz), d = 길이(초), after = 몇 초 뒤, to = 미끄러질 음높이
 const tone=(f,d,{type='triangle',v=.2,after=0,to=0}={})=>{const o=ac.createOscillator(),g=ac.createGain(),s=t+after;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+.01);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g).connect(SND.out);o.start(s);o.stop(s+d+.02)};
 const noise=(d,f,v=.25)=>{const b=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();b.buffer=SND.nz;q.type='bandpass';q.frequency.value=f;
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);b.connect(q).connect(g).connect(SND.out);b.start(t,Math.random()*.4,d)};
 SFX[name](tone,noise,n)}
const SCALE=[262,294,330,392,440,523,587,659,784,880,1047,1175,1319,1568];
const SFX={
 count:t=>t(520,.16,{type:'square',v:.08}),
 start:t=>{t(784,.4,{type:'square',v:.09});t(1047,.4,{after:.02,v:.12})},
 bad:t=>{t(240,.35,{type:'sawtooth',v:.13,to:110});t(180,.35,{type:'square',v:.06,to:90})},
 good:t=>{t(659,.15);t(988,.3,{after:.1})},
 win:t=>[523,659,784,1047,784,1047].forEach((f,i)=>t(f,i===5?.7:.18,{after:i*.12,v:.22})),
 lose:t=>[392,349,311,247].forEach((f,i)=>t(f,i===3?.7:.24,{after:i*.2,v:.18})),
 mark:(t,_,n)=>t(SCALE[Math.min(n,13)],.18,{v:.16}),                       // 썰매 10%마다
 ding:t=>{t(1319,1.1,{type:'sine',v:.3});t(2637,.8,{type:'sine',v:.12});t(3950,.4,{type:'sine',v:.05})},
 fake:t=>{t(700,.18,{type:'sine',v:.22,to:320});t(420,.2,{type:'sine',v:.18,after:.14,to:760})},
 note:(t,_,n)=>t(SCALE[(n-1)%14],.25,{v:.22}),
 drop:(t,z)=>{t(150,.16,{type:'sine',v:.35,to:70});z(.08,900,.15)},
 gold:t=>[1047,1319,1568,2093].forEach((f,i)=>t(f,.3,{type:'sine',after:i*.07,v:.18})),
 shield:t=>{t(300,.3,{type:'sine',v:.25,to:900});t(900,.4,{type:'sine',v:.15,after:.2})},
 step:t=>t(600,.08,{type:'sine',v:.18,to:800}),
 crack:(t,z)=>{z(.4,2600,.5);t(120,.35,{type:'sawtooth',v:.12,to:50})},
 fog:t=>t(220,.9,{type:'sine',v:.2,to:140}),
 santa:t=>[1568,1319,1568,1319,2093].forEach((f,i)=>t(f,.18,{type:'sine',after:i*.09,v:.16})),
 hit:(t,z)=>{z(.07,1400,.18)},
 go:t=>t(880,.14,{type:'square',v:.08}),
 stop:t=>t(196,.28,{type:'square',v:.12}),
 rage:t=>{t(90,.9,{type:'sawtooth',v:.25,to:45});t(135,.8,{type:'square',v:.1,to:60})},
 spin:t=>t(900,.04,{type:'square',v:.05}),
 prize:t=>[784,988,1175,1568].forEach((f,i)=>t(f,i===3?.8:.16,{after:i*.09,v:.2}))};
function wakeSound(){
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 if(!SND.ac){const ac=SND.ac=new C(),n=ac.sampleRate,b=SND.nz=ac.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  SND.out=ac.createDynamicsCompressor();SND.out.connect(ac.destination)}
 if(SND.ac.state!=='running')SND.ac.resume().catch(()=>{})}
for(const e of ['pointerdown','keydown'])document.addEventListener(e,wakeSound,true);
