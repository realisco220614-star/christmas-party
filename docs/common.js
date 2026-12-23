/* 선생님 화면과 태블릿이 함께 쓰는 코드: 상수, 그림, Firebase 연결 */
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

const STAGES=[
 {key:'tap',name:'썰매 시동 걸기',place:'산타 마을 입구'},
 {key:'bell',name:'종소리 맞추기',place:'종탑 광장'},
 {key:'order',name:'숫자 릴레이',place:'순록 마구간'},
 {key:'stack',name:'선물 탑 쌓기',place:'트리 언덕'},
 {key:'ice',name:'얼음판 건너기',place:'얼음 호수'},
 {key:'memo',name:'기억 카드 채우기',place:'선물 창고'},
 {key:'boss',name:'눈괴물 무찌르기',place:'눈괴물 성'}
];
const QS=[
 '나는 체육시간에 피구할 때 공을 맞아도 안 맞았다고 한 적이 있다.',
 '난 수업시간에 몰래 방귀를 뀐 적이 있다.',
 '나 정도 외모면 괜찮다고 생각한다.',
 '나는 5학년 때 고백을 받아본 적이 있다.',
 '나는 5학년 때 마음이 있는데 마음 없는 척 틱틱대면서 나쁘게 한 적이 있다.',
 '나는 지금 학년 상관없이 좋아하는 사람이 있다.',
 '나는 지금 우리 반에 좋아하는 사람이 있다.'
];

/* ---------- 그림 (img 폴더) ----------
   크기 조절이 쉽도록 SVG 안에 이미지를 넣어 돌려준다 */
const pic=(n,w=100,h=100,st='')=>`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"${st&&` style="${st}"`}><image href="img/${n}.webp" width="${w}" height="${h}"/></svg>`;
const sleigh=()=>pic('sleigh',120,100),bell=()=>pic('bell'),monster=()=>pic('monster'),dizzy=()=>pic('dizzy'),star=()=>pic('star'),
 mtree=()=>pic('tree'),flake=()=>pic('flake'),snowman=()=>pic('snowman'),gift=(old=false)=>pic('gift',100,100,old===true?'filter:grayscale(1)':'');
const ICON=[star,mtree,bell,flake,gift,snowman], ICN=['별','트리','종','눈송이','선물','눈사람'];
const OC=['#d93a32','#f6c12c','#69b7f2','#ffffff','#c46be0','#ff8a3d'];

/* ---------- 시작 페이지 ---------- */
const bulbs=()=>`<div class="bulbs" aria-hidden="true">${Array.from({length:17},(_,i)=>`<i class="tw${i%3}" style="--c:${['#ff5a4d','#f6c12c','#4fd08b','#69b7f2'][i%4]};--y:${Math.round(Math.sin(i%4/4*Math.PI)*16)}px"></i>`).join('')}</div>`;
/** 게임 중에 그림이 늦게 뜨지 않게 미리 받아 둔다. */
const KEEP=[];
const preload=a=>a.forEach(n=>{const i=new Image();i.src=`img/${n}.webp`;KEEP.push(i)});

/* ---------- Firebase ---------- */
const TS=()=>firebase.database.ServerValue.TIMESTAMP;
let clockOffset=0;
/** 서버 시계 기준 현재 시각(ms). 기기마다 시계가 달라도 같은 값이 된다. */
const now=()=>Date.now()+clockOffset;

async function connect(){
 const local=['localhost','127.0.0.1'].includes(location.hostname);
 let conf=FIREBASE_CONFIG;
 if(!conf&&local)conf={apiKey:'demo',projectId:'demo-xmas',databaseURL:'http://127.0.0.1:9000?ns=demo-xmas-default-rtdb'};
 if(!conf){const r=await fetch('/__/firebase/init.json');if(!r.ok)throw new Error('Firebase 설정을 찾지 못했어요');conf=await r.json()}
 if(!conf.databaseURL)throw new Error('Realtime Database 주소(databaseURL)가 없어요');
 firebase.initializeApp(conf);
 const auth=firebase.auth(),db=firebase.database();
 if(local&&!FIREBASE_CONFIG)auth.useEmulator('http://127.0.0.1:9099',{disableWarnings:true});
 await new Promise(r=>{const off=auth.onAuthStateChanged(()=>{off();r()})});
 const user=auth.currentUser||(await auth.signInAnonymously()).user;
 db.ref('.info/serverTimeOffset').on('value',s=>{clockOffset=s.val()||0});
 return{db,uid:user.uid}}

/** 연결이 끊기면 위쪽에 띠를 보여 준다. 처음 접속하는 동안에는 띄우지 않는다. */
function watchConnection(db,onUp){
 const bar=document.createElement('div');bar.id='offbar';bar.textContent='연결이 끊겼어요. 다시 연결하는 중…';bar.hidden=true;
 bar.style.cssText='position:fixed;top:0;left:0;right:0;z-index:50;background:#d93a32;color:#fff;text-align:center;padding:8px;font:18px Jua,sans-serif';
 document.body.append(bar);let seen=false,tm;
 db.ref('.info/connected').on('value',s=>{clearTimeout(tm);
  if(s.val()){seen=true;bar.hidden=true;onUp&&onUp()}
  else if(seen)tm=setTimeout(()=>bar.hidden=false,1500)})}

/** 수업 중에 화면이 꺼지지 않게 한다(지원하는 브라우저만). */
function keepAwake(){
 const ask=()=>{if(document.visibilityState==='visible'&&navigator.wakeLock)navigator.wakeLock.request('screen').catch(()=>{})};
 ask();document.addEventListener('visibilitychange',ask);document.addEventListener('pointerdown',ask,{once:true})}
