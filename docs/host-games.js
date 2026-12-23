/* 협동게임 7종의 심판 코드. 선생님 화면에서만 돈다. sfx()는 효과음(sound.js).
   만들 때 받는 값: A = 이번 게임 참가 학생 번호 배열, B = 그중 가상 학생(?bots=n) 집합
   input(i,m): 학생 i의 입력. m = {act, taps(새로 늘어난 탭 수), k(누른 횟수), t(누른 시각, 서버 시계 ms)}
   away(i): 게임 도중 나간 학생인지(host.html이 넣어 준다). 나간 학생 차례는 저절로 넘어간다
   pub(): 태블릿에 공개하는 상태 / assign(i): 그 학생에게만 보내는 값 */
const TUNE={
 tapPerKid:160, tapSec:20,
 bellFake:.5,            // 2번째 판부터 가짜 종이 끼어들 확률
 bellWindow:.6,          // 종이 빛난 뒤 눌러야 하는 시간(초)
 lateGrace:.5,           // 늦게 도착한 입력을 기다려 주는 시간(초). 판정은 누른 시각으로 한다
 orderSec:20,
 // 탑: 흔들리는 속도(rad/s)와 층마다 빨라지는 정도. 지금 값이면 18명이 성공할 확률이 약 70%
 stackMiss:40, stackLean:35, stackSwing:130, stackSpeed:1.7, stackSpeedUp:.045, stackWait:6,
 stackGold:12, stackShield:2,       // 황금 선물: 아래 선물에서 이만큼 안에 놓으면 보호막 +1, 최대 개수
 iceSec:8, fogCycle:2.6, fogOpen:.7, // 안개: 2.6초마다 끝의 0.7초 동안 걷힌다
 memoShow:8, memoFill:75, memoHint:2,   // 36장을 한 장씩 차례로 채우므로 한 장에 약 2초
 bossPerKid:150, bossSec:40, bossGrace:.5, bossRage:.3, bossWeak:.1, // 체력이 30% 아래면 분노, 10% 아래면 어질어질
                       // 빨간불 뒤 봐주는 시간(초)
};
// 한 명씩 차례로 하는 게임의 제한 시간: 18명 기준 시간을 참가 인원에 비례해 맞춘다
const byN=(sec,n,min)=>Math.max(min,Math.round(sec*n/18));
const pipsHtml=ok=>Array.from({length:3},(_,k)=>`<i class="${k<ok?'ok':''}"></i>`).join('');

const GAMES={
tap(A,B){const goal=Math.round(A.length*TUNE.tapPerKid),dur=TUNE.tapSec;return{dur,grace:TUNE.lateGrace,maxL:3,goal:`${dur}초 안에 다 함께 ${goal}번 톡톡! · 시간 안에 못 채우면 하트 1개`,art:sleigh(),
 rules:['태블릿의 큰 버튼을 빠르게 톡톡 눌러요','모두의 탭이 합쳐져 썰매 엔진이 데워져요',`${dur}초 안에 못 채우면 하트를 잃고 처음부터 다시!`],
 init(){this.lives=3;this.n=0;this.fl=0;this.mk=0;this.b=[...B].map(()=>({r:rnd(.85,1.25)*TUNE.tapPerKid/dur,a:Math.random()}))},
 timeout(){this.lives--;this.n=0;this.t=0;this.fl=1.8;if(this.lives<=0)this.st='lose'},
 tick(dt){if(this.fl>0){this.fl-=dt;this.t=0;return}if(this.t<dur)for(const b of this.b){b.a+=dt*b.r;while(b.a>=1){b.a--;this.n++}}const m=Math.floor(this.n/goal*10);if(m!==this.mk){if(m>this.mk&&m<10)sfx('mark',m);this.mk=m}if(this.n>=goal)this.st='win'},
 input(i,m){if(this.fl<=0)this.n+=m.taps},
 pub(){return{open:this.fl<=0&&this.t<dur}},
 main(){return`<div class="track"><div id="sl" class="sleigh">${sleigh()}</div></div><div class="gauge"><i id="gb"></i></div><div class="big" id="gn"></div><div class="say" id="gs"></div>`},
 upd(){const p=Math.min(1,this.n/goal);$('gb').style.width=p*100+'%';$('sl').style.left=`calc(${p*100}% - ${p*110}px)`;$('gn').textContent=`${this.n} / ${goal}`;$('gs').textContent=this.fl>0?'시간 초과! 하트 1개를 잃었어요. 다시!':''}}},

bell(A,B){const need=Math.ceil(A.length*.8-1e-9),W=TUNE.bellWindow*1000;return{dur:0,maxL:3,goal:`종이 빛나면 ${TUNE.bellWindow}초 안에 ${need}명 이상 · 3번 성공하면 클리어`,art:bell(),
 rules:[`종이 반짝 빛나면 ${TUNE.bellWindow}초 안에 버튼을 딱 한 번만 눌러요`,'가끔 눈사람·별·트리가 대신 반짝여요. 속아서 누르면 실패!',`미리 누르거나 여러 번 눌러도 실패! 성공이 ${need}명보다 적으면 하트 1개를 잃어요`],
 init(){this.lives=3;this.ok=0;this.p=new Set();this.e=new Set();this.d=new Set();this.begin()},
 begin(){this.n=0;this.wait(rnd(1.2,2.2))},
 wait(w){this.ph='wait';this.fk=++this.n>1&&Math.random()<TUNE.bellFake?1+Math.floor(Math.random()*3):0;this.had=!!this.fk;this.pt=0;this.w=w;this.waitAt=now();this.ringAt=Infinity;this.p.clear();this.e.clear();this.d.clear()},
 tick(dt){this.pt+=dt;
  if(this.ph==='wait'){if(this.pt>=this.w){this.pt=0;
   if(this.fk){this.ph='fake';sfx('fake');for(const i of B)if(Math.random()<.02)this.e.add(i);return}
   this.ph='ring';this.ringAt=now();sfx('ding');this.sch=[...B].map(i=>({i,d:Math.random()<.95?rnd(.18,.58):9}))}}
  else if(this.ph==='fake'){if(this.pt>=.9){this.ph='wait';this.fk=0;this.pt=0;this.w=rnd(.7,1.6)}}
  else if(this.ph==='ring'||this.ph==='check'){for(const s of this.sch)if(this.pt>=s.d&&s.d<TUNE.bellWindow&&!this.e.has(s.i))this.p.add(s.i);
   if(this.ph==='ring'&&this.pt>=TUNE.bellWindow)this.ph='check';
   if(this.pt>=TUNE.bellWindow+TUNE.lateGrace){this.last=this.p.size>=need;if(this.last){this.ok++;sfx('good')}else this.lives--;this.ph='res';this.pt=0}}
  else if(this.pt>=1.2){if(this.ok>=3)this.st='win';else if(this.lives<=0)this.st='lose';else this.wait(rnd(.8,2.2))}},
 // e = 미리 누름, d = 여러 번 누름. 둘 다 그 판은 실패. 빛난 뒤 딱 한 번 누른 사람만 p에 남는다
 input(i,m){if(this.ph==='res'||m.t<this.waitAt||this.e.has(i)||this.d.has(i))return;
  if(m.t<this.ringAt)this.e.add(i);
  else if(this.p.has(i)||m.k>1){this.p.delete(i);this.d.add(i)}
  else if(m.t<=this.ringAt+W)this.p.add(i)},
 pub(){return{ph:this.ph,p:[...this.p],e:[...this.e],d:[...this.d]}},
 main(){return`<div><div id="bl" class="bellart">${bell()}</div><div class="say" id="bs"></div></div><div class="dots" id="dots">${'<i></i>'.repeat(A.length)}</div><div class="pips" id="pips"></div>`},
 upd(){const fk=this.ph==='fake'?this.fk:0;if(this._k!==fk){this._k=fk;$('bl').innerHTML=[bell,snowman,star,mtree][fk]()}
  $('bl').classList.toggle('on',this.ph==='ring'||this.ph==='fake');
  $('bs').textContent=this.ph==='wait'||this.ph==='fake'?'종이 빛나기를 기다려요…':this.ph==='ring'?'지금!':this.ph==='check'?'몇 명이 눌렀을까?':(this.last?`성공! ${this.p.size}명`:`아쉬워요, ${this.p.size}명`)+(this.e.size?` · ${this.had?'속았거나 미리':'미리'} 누름 ${this.e.size}명`:'')+(this.d.size?` · 여러 번 누름 ${this.d.size}명`:'');
  const d=$('dots').children;for(let k=0;k<d.length;k++)d[k].className=k<this.p.size?'on':'';
  $('pips').innerHTML=pipsHtml(this.ok)}}},

order(A,B){const N=A.length,T=byN(TUNE.orderSec,N,8);return{dur:T,maxL:3,goal:`${T}초 안에 화면에 놓인 숫자를 왼쪽부터 차례대로 · 순서가 틀리면 하트 1개`,art:star(),
 rules:['내 태블릿에 비밀 번호가 하나씩 나와요','화면에 뒤섞여 놓인 숫자를 왼쪽부터 하나씩, 내 번호 차례에 버튼을 눌러요','순서가 틀리면 하트를 잃고 처음부터!'],
 init(){this.lives=3;// seq[k] = k번째로 누를 학생, slot[k]+1 = 화면 k번째 칸의 숫자(그 학생의 비밀 번호)
  this.seq=shuffle([...A]);this.slot=shuffle([...Array(N).keys()]);this.cur=0;this.wt=0;this.d=rnd(.5,1.3);this.fl=0},
 reset(){this.cur=0;this.lives--;this.fl=1.4;this.wt=0;if(this.lives<=0)this.st='lose'},
 tick(dt){if(this.fl>0){this.fl-=dt;return}this.wt+=dt;
  if(B.has(this.seq[this.cur])&&this.wt>=this.d){this.d=rnd(.35,1);Math.random()<.02?this.reset():this.next()}
  else if(this.wt>=1.2&&this.away?.(this.seq[this.cur]))this.next()},
 next(){this.cur++;this.wt=0;sfx('note',this.cur);if(this.cur>=N)this.st='win'},
 // 이미 지나간 번호를 또 누른 것과, 틀린 직후 쉬는 시간의 입력은 하트를 깎지 않는다
 input(i){const n=this.seq.indexOf(i)+1;if(!n||this.fl>0||n<=this.cur)return;n===this.cur+1?this.next():this.reset()},
 pub(){return{cur:this.cur,next:(this.slot[this.cur]??-1)+1,fl:this.fl>0}},
 assign(i){const pos=this.seq.indexOf(i);return{num:this.slot[pos]+1,pos}},
 main(){return`<div class="say">지금 누를 번호</div><div class="big" id="on"></div><div class="slots" id="sl2">${this.slot.map(k=>`<i>${k+1}</i>`).join('')}</div><div class="say combo" id="os"></div>`},
 upd(){$('on').textContent=(this.slot[this.cur]??this.slot[N-1])+1;$('on').classList.toggle('bad',this.fl>0);const s=$('sl2').children;for(let k=0;k<s.length;k++)s[k].className=k<this.cur?'on':k===this.cur&&this.fl<=0?'nx':'';
  const o=this.fl>0?'삐빅! 순서가 엉켰어요. 처음부터!':this.cur>=3?`${this.cur}콤보!`:'';if(this._k!==o){this._k=o;$('os').innerHTML=o?`<span class="${this.fl>0?'':'pop'}" style="--z:${Math.min(1.5,1+this.cur/36)}">${o}</span>`:''}}}},

stack(A,B){const N=A.length;return{dur:0,maxL:1,goal:`${N}명이 한 명씩 선물 탑 쌓기 · 떨어뜨리거나 무너지면 바로 실패`,art:gift(),
 rules:['한 명씩 차례가 오면 흔들리는 선물을 떨어뜨려요','아래 선물에서 많이 벗어나거나 한쪽으로 기울면 무너져서 바로 실패!',`황금 선물을 아래 선물 한가운데에 놓으면 보호막 +1 (최대 ${TUNE.stackShield}개) · 실수를 한 번 막아 줘요`],
 init(){this.lives=1;this.ord=shuffle([...A]);this.turn=0;this.h=[];this.tt=0;this.ang=Math.random()*6;this.cool=.6;this.msg='준비…';this.plan=null;this.col=-2;this.end=0;this.at=now();this.rdy=Infinity;
  // k = 떨어뜨린 횟수(보호막으로 다시 할 때 구분), sh = 보호막, gold = 황금 선물 차례
  this.k=0;this.sh=0;this.slip=null;this.gold=new Set(N>2?shuffle(Array.from({length:N-2},(_,i)=>i+1)).slice(0,Math.max(1,Math.round(N/5))):[])},
 speed(){return TUNE.stackSpeed+this.h.length*TUNE.stackSpeedUp},
 x(back=0){return TUNE.stackSwing*Math.sin(this.ang-this.speed()*back)},
 top(){return this.h.length?this.h[this.h.length-1]:0},
 drop(x){const dx=x-this.top();this.tt=0;this.plan=null;this.cool=.8;this.rdy=Infinity;this.k++;this.slip=null;
  if(Math.abs(dx)>=TUNE.stackMiss){if(this.sh)return this.guard(x);this.lives=0;this.msg='앗, 선물이 떨어졌어요!';this.fx=x;this.end=1.6;return}
  this.h.push(x);
  for(let i=0;i<this.h.length-1;i++){const up=this.h.slice(i+1),c=up.reduce((a,b)=>a+b,0)/up.length;if(Math.abs(c-this.h[i])>TUNE.stackLean){
   if(this.sh){this.h.pop();return this.guard(x)}
   this.col=i;this.lives=0;this.msg='와르르! 탑이 무너졌어요';this.end=1.6;return}}
  const g=this.gold.has(this.turn)&&Math.abs(dx)<=TUNE.stackGold;this.turn++;
  if(g&&this.sh<TUNE.stackShield){this.sh++;this.msg='황금 선물 성공! 보호막 +1'}else this.msg=g?'황금 선물 성공! 보호막은 이미 가득':'쌓았다!';
  sfx(g?'gold':'drop');if(this.h.length>=N)this.st='win'},
 guard(x){this.sh--;this.slip=x;this.cool=1.4;this.msg='보호막이 막아 줬어요! 한 번 더!';sfx('shield')},
 tick(dt){if(this.end>0){this.end-=dt;if(this.end<=0)this.st='lose';return}
  this.ang+=dt*this.speed();this.at=now();this.cool-=dt;if(this.cool>0)return;if(this.rdy===Infinity)this.rdy=this.at;this.tt+=dt;
  if(B.has(this.ord[this.turn])||this.away?.(this.ord[this.turn])){if(!this.plan)this.plan={w:rnd(.5,1.8),tol:Math.random()<.02?999:rnd(3,17)};if(this.tt>=this.plan.w&&Math.abs(this.x()-this.top())<this.plan.tol)return this.drop(this.x())}
  if(this.tt>=TUNE.stackWait)this.drop(this.x())},
 // 신호가 오는 동안 상자가 움직인 만큼 되돌려, 학생이 누른 순간의 위치에 떨어뜨린다
 input(i,m){if(this.end>0||m.act!=='d'+this.k||this.ord[this.turn]!==i||this.rdy===Infinity)return;this.drop(this.x((this.at-Math.max(m.t,this.rdy))/1000))},
 pub(){return{turn:this.turn,k:this.k,gold:this.gold.has(this.turn),rdy:this.rdy!==Infinity,end:this.end>0}},
 assign(i){return{pos:this.ord.indexOf(i)}},
 main(){return`<div class="stackbox"><svg viewBox="-200 0 400 430" id="stk"></svg></div><div class="say" id="sts"></div>`},
 upd(){const n=this.h.length,sh=Math.max(0,n-9)*26,y0=420+sh,box=(x,y,k,r=0)=>{const au=this.gold.has(k);return`<g transform="translate(${x-35} ${y}) rotate(${r} 35 13)"><rect width="70" height="26" rx="3" fill="${au?'#ffc400':OC[k%OC.length]}" stroke="${au?'#fff7c2':'#0e2236'}" stroke-width="${au?3:2}"/><rect x="31" width="8" height="26" fill="${au?'#fff':'#f6c12c'}"/>${au?'<text x="16" y="19" text-anchor="middle" font-size="17" fill="#fff">★</text><text x="54" y="19" text-anchor="middle" font-size="17" fill="#fff">★</text>':''}</g>`};
  let g=`<rect x="-200" y="${y0}" width="400" height="40" fill="#f3f8fc"/>`;
  this.h.forEach((x,i)=>{const fall=this.col>-2&&i>this.col,k=i-this.col,dir=Math.sign(x-this.h[Math.max(0,this.col)])||1;
   g+=fall?box(x+dir*k*22,y0-(i+1)*26+k*10,i,dir*k*14):box(x,y0-(i+1)*26,i)});
  const by=y0-(n+1)*26-50;
  if(this.end>0&&this.col<-1)g+=box(this.fx,y0-26,n,30);
  else if(this.end<=0&&n<N)g+=`<line x1="0" y1="0" x2="${this.x()}" y2="${by}" stroke="#ffffff66" stroke-width="2"/>`+box(this.x(),by,n);
  if(this.slip!=null&&this.cool>0)g+=box(this.slip,y0-26,n,30);
  for(let i=0;i<TUNE.stackShield;i++)g+=`<path transform="translate(${-190+i*50} 10) scale(1.5)" d="M0 5L14 0L28 5V17Q28 29 14 35Q0 29 0 17Z" fill="${i<this.sh?'#69b7f2':'none'}" stroke="${i<this.sh?'#fff':'#ffffff55'}" stroke-width="2.5"/>`;
  $('stk').innerHTML=g;
  $('sts').textContent=this.cool>0||this.end>0?this.msg:`${this.gold.has(n)?'황금 선물! ':''}지금 차례: ${S.names[this.ord[this.turn]]??''} · 쌓은 선물 ${n} / ${N}`}}},

ice(A,B){const N=A.length;return{dur:0,maxL:3,goal:'얼음판에 딱 맞는 인원만 올라가기 · 넘치는 순간 바로 깨짐 · 3번 성공하면 클리어',art:flake(),
 rules:['화면에 "정확히 몇 명"이 나와요. 말없이 한 명씩 올라가요',`${TUNE.iceSec}초 뒤에 딱 그 인원이면 성공! 한 명이라도 넘치거나 모자라면 하트를 잃어요`,'2번 성공하면 마지막 판은 안개! 몇 명인지 잠깐씩만 보여요'],
 init(){this.lives=3;this.r=0;this.ok=0;this.up=new Set();this.bs=[...B].map(i=>({i,a:Math.random(),r:rnd(.4,.9)}));this.nr()},
 nr(){this.r++;let t,k=0;do t=Math.min(N,Math.max(1,Math.round(rnd(.25,.8)*N)));while(t===this.tg&&++k<30);this.tg=t;this.ph='go';this.pt=0;this.up.clear();this.hc=[[0,0]];this.why='';this.fog=this.ok===2;if(this.fog)sfx('fog')},
 // 안개 판에서는 주기의 끝에만 인원이 보인다
 hid(){return this.fog&&this.ph==='go'&&this.pt%TUNE.fogCycle<TUNE.fogCycle-TUNE.fogOpen},
 seen(){const tt=this.pt-.4;let c=0;for(const [t,v] of this.hc){if(t<=tt)c=v;else break}return c},
 fin(why){this.why=why;if(why==='good')sfx('good');else if(why==='over')sfx('crack');why==='good'?this.ok++:this.lives--;this.ph='res';this.pt=0},
 tick(dt){this.pt+=dt;
  if(this.ph==='go'){const sc=this.seen();
   for(const b of this.bs){if(this.up.has(b.i))continue;b.a+=dt*b.r;if(b.a<1)continue;b.a=0;if(sc<this.tg&&Math.random()<Math.min(1,(this.tg-sc)/(N-sc)*.8))this.move(b.i,true);if(this.ph!=='go')return}
   if(this.pt>=TUNE.iceSec)this.fin(this.up.size===this.tg?'good':'under')}
  else if(this.pt>=2){if(this.ok>=3)this.st='win';else if(this.lives<=0)this.st='lose';else this.nr()}},
 move(i,on){if(on===this.up.has(i))return;on?this.up.add(i):this.up.delete(i);this.hc.push([this.pt,this.up.size]);if(!this.fog)sfx('step');if(this.up.size>this.tg)this.fin('over')},
 // act = u3 / d3 : 3번째 판에서 올라감 / 내려옴
 input(i,m){if(this.ph==='go'&&+m.act.slice(1)===this.r)this.move(i,m.act[0]==='u')},
 pub(){return{ph:this.ph,r:this.r,tg:this.tg,up:[...this.up]}},
 main(){return`<div class="big" id="itg"></div><div class="ice" id="ice"><div class="slotz" id="isl">${'<i></i>'.repeat(N)}</div></div><div class="say" id="ics"></div><div class="pips" id="pips"></div>`},
 upd(){const c=this.up.size,hid=this.hid();$('itg').textContent=`정확히 ${this.tg}명!`;const s=$('isl').children;for(let k=0;k<s.length;k++)s[k].className=!hid&&k<c?'on':'';
  $('ice').className='ice'+(hid?' fog':'')+(this.ph==='res'?(this.why==='over'?' crack':this.why==='good'?' good':''):'');
  $('ics').textContent=this.ph==='go'?`${this.fog?'안개 속 ':'지금 '}얼음판 위 ${hid?'?':c}명 · ${Math.max(0,Math.ceil(TUNE.iceSec-this.pt))}초`:this.why==='good'?'얼음판이 버텼어요! 성공':this.why==='over'?'쩍! 인원이 넘쳐서 얼음이 깨졌어요':`${this.tg-c}명이 모자라 못 건넜어요`;
  $('pips').innerHTML=pipsHtml(this.ok)}}},

memo(A,B){const N=A.length,C=N*2,SH=TUNE.memoShow;return{dur:SH+byN(TUNE.memoFill,N,12),maxL:4,goal:`1번부터 ${C}번 카드까지 차례대로 채우기 · 외우는 시간 ${SH}초 · 틀리면 하트 1개`,art:gift(),
 rules:['태블릿에 내가 맡은 카드 번호 2개가 나와요',`처음 ${SH}초 동안 화면의 그림 6종류 중 내 카드 그림을 외워요`,'그림이 가려지면 1번 카드부터 차례대로! 내 번호 차례에 그림을 골라요',`막히면 선생님이 산타 찬스! 딱 한 번 ${TUNE.memoHint}초 동안 그림을 다시 보여 줘요`],
 init(){this.lives=4;this.ic=Array.from({length:C},()=>Math.floor(Math.random()*ICON.length));this.own=Array(C);shuffle([...Array(C).keys()]).forEach((c,k)=>this.own[c]=A[k%N]);
  this.fill=Array(C).fill(false);this.bad=-1;this.bf=0;this.ph='show';
  this.cur=0;this.wt=0;this.d=rnd(.8,1.6);this.pr=.95;this.hint=1;this.ht=0},
 santa(){if(this.ph!=='in'||!this.hint||this.st)return;this.hint=0;this.ht=TUNE.memoHint;this.pr=1;sfx('santa')},
 put(c,v){if(c!==this.cur||(this.bad===c&&this.bf>0))return;if(v===this.ic[c]){this.fill[c]=true;this.cur++;this.wt=0;this.pr=.95;sfx('note',c%14+1)}else{this.lives--;this.bad=c;this.bf=.8}if(this.fill.every(Boolean))this.st='win';else if(this.lives<=0)this.st='lose'},
 tick(dt){this.bf-=dt;this.ht-=dt;this.ph=this.t<SH?'show':'in';if(this.ph!=='in')return;
  this.wt+=dt;if(B.has(this.own[this.cur])&&this.wt>=this.d){this.wt=0;this.d=rnd(.5,1.4);
   const v=this.ic[this.cur];if(Math.random()<this.pr)this.put(this.cur,v);else{this.pr=1;this.put(this.cur,(v+1)%ICON.length)}}
  else if(this.wt>=1.5&&this.away?.(this.own[this.cur]))this.put(this.cur,this.ic[this.cur])},
 input(i,m){if(this.ph!=='in')return;const x=/^c(\d+)-([0-5])$/.exec(m.act);if(x&&this.own[+x[1]]===i)this.put(+x[1],+x[2])},
 // 정답 그림은 공개 상태에 넣지 않는다
 pub(){return{ph:this.ph,fill:this.fill.map(f=>f?1:0).join(''),bad:this.bf>0?this.bad:-1}},
 assign(i){return{cards:[...Array(C).keys()].filter(c=>this.own[c]===i)}},
 foot(){return`<button class="btn santa" id="sb" data-go="santa">산타 찬스</button>`},
 main(){return`<div class="say" id="ms"></div><div class="mgrid" id="mg"></div>`},
 upd(){const f=this.fill.filter(Boolean).length,key=this.ph+f+'|'+this.lives+'|'+(this.bf>0)+(this.ht>0);if(this._k!==key){this._k=key;
   $('mg').innerHTML=this.ic.map((v,c)=>`<div class="${this.fill[c]?'ok':''}${this.bf>0&&this.bad===c?' bad':''}${this.ph==='in'&&c===this.cur?' now':''}"><small>${c+1}</small>${this.ph==='show'||this.fill[c]||this.ht>0?ICON[v]():'?'}</div>`).join('')}
  const sb=$('sb');sb.disabled=this.ph!=='in'||!this.hint;sb.textContent=this.hint?'산타 찬스':'산타 찬스 사용함';
  $('ms').textContent=this.ht>0?`산타 찬스! ${Math.ceil(this.ht)}초 동안 다시 봐요`:this.ph==='show'?`외우는 시간 ${Math.ceil(SH-this.t)}초 · 내 카드 그림을 외워요!`:`지금 ${Math.min(C,this.cur+1)}번 카드 차례 · 채운 카드 ${f} / ${C}`}}},

boss(A,B){const HP=Math.round(A.length*TUNE.bossPerKid);return{dur:TUNE.bossSec,grace:.3,maxL:3,goal:`${TUNE.bossSec}초 안에 눈괴물 체력 ${HP}을 0으로 · 멈춤 신호에 던지면 하트 1개`,art:monster(),
 rules:['초록불 "던져!"일 때 버튼을 눌러 눈덩이를 던져요','빨간불 "멈춰!"가 켜지고 잠깐 뒤에도 던지면 하트를 잃어요','체력이 조금 남으면 눈괴물이 화나서 신호가 더 빨리 바뀌어요!'],
 init(){this.lives=3;this.hp=HP;this.begin();this.b=[...B].map(()=>({r:rnd(.033,.047)*TUNE.bossPerKid,re:.2,a:Math.random()}));this.hit=0;this.oops=0;this.rage=false;this.rt=0},
 begin(){this.seg=[];this.light(true,rnd(3,4.5))},
 light(go,len){if(this.go!==undefined)sfx(go?'go':'stop');this.go=go;this.lt=0;this.len=len;this.seg.unshift({go,at:now(),pen:false});this.seg.length=Math.min(this.seg.length,4)},
 // 도착이 늦어도 누른 순간의 신호등 색으로 판정한다
 hits(k,t){const s=this.seg.find(s=>s.at<=t);if(!s)return;
  if(s.go){this.hp=Math.max(0,this.hp-k);this.hit=.15;sfx('hit');if(this.hp<=0)this.st='win';else if(!this.rage&&this.hp<=HP*TUNE.bossRage){this.rage=true;this.rt=2.2;sfx('rage')}}
  else if(t-s.at>TUNE.bossGrace*1000&&!s.pen){s.pen=true;this.lives--;this.oops=1.4;if(this.lives<=0)this.st='lose'}},
 tick(dt){this.lt+=dt;this.hit-=dt;this.oops-=dt;this.rt-=dt;
  if(this.lt>=this.len){const f=this.rage;this.light(!this.go,this.go?(f?rnd(.9,1.5):rnd(1.5,2.5)):(f?rnd(1.2,2.2):rnd(2.5,4.5)));
   if(!this.go){for(const b of this.b)b.re=rnd(.05,.28);if(this.b.length&&Math.random()<.07)this.b[Math.floor(Math.random()*this.b.length)].re=.8}}
  for(const b of this.b){if(!this.go&&this.lt>b.re)continue;b.a+=dt*b.r;while(b.a>=1){b.a--;this.hits(1,now());if(this.st)return}}},
 input(i,m){this.hits(m.k,m.t)},
 pub(){return{go:this.go,hp:this.hp}},
 main(){return`<div class="light" id="lt"></div><div class="bossbox"><div id="bm" class="mon"><div class="ang">${monster()}</div><div class="diz">${dizzy()}</div></div></div><div class="hp"><i id="hpb"></i></div><div class="say" id="bss"></div>`},
 upd(){const l=$('lt');l.className='light '+(this.go?'go':'stop');l.textContent=this.go?'던져!':'멈춰!';$('bm').classList.toggle('shake',this.hit>0);$('bm').classList.toggle('rage',this.rage);$('bm').classList.toggle('weak',this.hp<=HP*TUNE.bossWeak);
  $('hpb').style.width=this.hp/HP*100+'%';$('bss').textContent=this.oops>0?'앗! 멈춰야 할 때 던져서 하트를 잃었어요':this.rt>0?'눈괴물이 화났다! 신호가 빨라져요!':`남은 체력 ${this.hp}`}}}
};
