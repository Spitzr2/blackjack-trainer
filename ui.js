/* Blackjack Strategie-Trainer – Spiel und Anzeige (nutzt engine.js und texte.js, startet die App) */
/* ---- Modi (Menü oben links, Variable app) ----
   'game':  Spiel wie am Tisch mit Einsatz und Konto, alle Hände echt aus dem Schuh.
            phase 'bet' → 'play' → 'dealer' → 'bet'. Jeder Zug wird bewertet (erster Zug: Strategietabelle,
            Folgezüge: optionsAfter). Split mit Resplit bis R.rsp Hände.
   'quick': Quick Training – nur Entscheidungen, auf Tempo. Auswahl der Hände (pick) inkl. „Meine Fehler“.
            phase 'play' (Frage) → 'shown' (richtig: kurz, dann nächste Hand; falsch: Erklärung + Weiter).
   'count': Card Counting – noch Platzhalter. */
const SU=['♠','♥','♦','♣'];
const rs=()=>SU[Math.random()*4|0];
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const tenFace=()=>['10','B','D','K'][rnd(0,3)];
const face=v=>v===11?'A':v===10?tenFace():String(v);
const mkCard=v=>({v,s:rs(),f:face(v)}); /* Bild und Farbe werden einmal festgelegt */
const vals=cs=>cs.map(c=>c.v);
const $=id=>document.getElementById(id);
function mkHard(){for(;;){const a=rnd(2,10),b=rnd(2,10);if(a!==b&&a+b>=5&&a+b<=17)return{t:'hard',c:[a,b],tot:a+b}}}
function mkSoft(){const x=rnd(2,9);return{t:'soft',c:[11,x],x}}
function mkPair(){const p=rnd(2,11);return{t:'pair',c:[p,p],p}}
function mkHardTotal(t){for(;;){const a=rnd(2,10),b=t-a;if(b>=2&&b<=10&&a!==b)return{t:'hard',c:[a,b],tot:t}}}
/* Hand mit mehr als zwei Karten (für Folgezug-Fehler): gleiche Summe, keine Zwischensumme ab 21 */
function mkSit(t,v){
 const T=t==='soft'?11+v:v;
 for(let n=3;n<=5;n++)for(let i=0;i<800;i++){
  const cs=Array.from({length:n},()=>CARDS[rnd(0,9)]);let ok=true;
  for(let j=2;j<n&&ok;j++)if(handVal(cs.slice(0,j))[0]>=21)ok=false;
  const[a,s]=handVal(cs);
  if(ok&&a===T&&(s>0)===(t==='soft'))return t==='soft'?{t,x:v,c:cs,sit:true}:{t,tot:v,c:cs,sit:true};
 }
 return t==='soft'?{t,x:v,c:[11,v],sit:true}:mkHardTotal(v);
}
const APPS=['game','quick','count'],PICKS=['all','hard','soft','pair','miss'];
const APP_NAME={game:'Spiel',quick:'Quick Training',count:'Card Counting'};
let app='game',pick='all',phase='bet',round=null,nd=0;
try{const s=JSON.parse(localStorage.getItem('bjmode'));if(s){if(APPS.includes(s.app))app=s.app;if(PICKS.includes(s.pick))pick=s.pick}}catch(e){}
const saveMode=()=>{try{localStorage.setItem('bjmode',JSON.stringify({app,pick}))}catch(e){}};
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,RM()?Math.min(ms,120):ms));
const toTop=()=>window.scrollTo({top:0,behavior:RM()?'auto':'smooth'});
function setNote(txt,cls){const n=$('note');n.className='note'+(cls?' '+cls:'');n.textContent=txt||''}

/* ---- Statistik und „Meine Fehler“ ----
   st: n/ok/streak/best über alle bewerteten Züge, qn/qt = Anzahl und Summe der Antwortzeiten (Quick Training).
   miss: Fehler mit wachsenden Abständen (Spaced Repetition): {k, c = richtige Antworten in Folge, due = fällig ab Zug st.n}.
   Nach einem Fehler kommt die Hand nach 3 Zügen wieder, nach richtigen Antworten nach 8 bzw. 20 Zügen;
   dreimal in Folge richtig = gelernt (fliegt raus). k = Starthand ('hard:16:10') oder Folgezug-Situation ('xhard:16:10'). */
let st={n:0,ok:0,streak:0,best:0,miss:[],qn:0,qt:0};
try{const s=JSON.parse(localStorage.getItem('bjst'));if(s&&typeof s.n==='number')st=Object.assign(st,s)}catch(e){}
st.miss=(Array.isArray(st.miss)?st.miss:[]).map(e=>typeof e==='string'?{k:e,c:0,due:0}:e).filter(e=>e&&typeof e.k==='string');
const save=()=>{try{localStorage.setItem('bjst',JSON.stringify(st))}catch(e){}};
const MISS_GAP=[3,8,20],MISS_DONE=3;
const key=h=>(h.sit?'x':'')+cls(h)+':'+h.d;
function fromKey(k){
 const sit=k[0]==='x',[t,v,d]=(sit?k.slice(1):k).split(':'),n=+v;let h;
 if(sit)h=mkSit(t,n);
 else if(t==='hard'){let x=Math.min(10,Math.max(2,n-2)),y=n-x;if(x===y){x--;y++}h={t,c:[x,y],tot:n}}
 else if(t==='soft')h={t,c:[11,n],x:n};else h={t,c:[n,n],p:n};
 h.d=+d;return h;
}
function missWrong(k){let e=st.miss.find(x=>x.k===k);if(!e){e={k};st.miss.push(e);if(st.miss.length>80)st.miss.shift()}e.c=0;e.due=st.n+MISS_GAP[0]}
/* zählt nur, wenn die Hand fällig war oder gezielt aus der Fehlerliste kam */
function missRight(k,served){const e=st.miss.find(x=>x.k===k);if(!e||(!served&&e.due>st.n))return;
 e.c++;if(e.c>=MISS_DONE)st.miss=st.miss.filter(x=>x!==e);else e.due=st.n+MISS_GAP[e.c]}
const dueMiss=()=>st.miss.filter(e=>e.due<=st.n);

/* ---- Konto und Einsatz (nur im Spiel) ----
   Der Einsatz wird vor dem Austeilen mit Chips gesetzt und bleibt für die nächste Hand liegen.
   Rückgängig (letzte Änderung), ½, 2× und Löschen; Enter/Leertaste teilt aus.
   Beim Austeilen wird er vom Konto abgezogen; Double und Split brauchen weiteres Geld (sonst "for less").
   Gespeichert in localStorage 'bjbank' ({bal, bet}); Geld auf dem Tisch zählt dabei zum Konto. */
const MIN_BET=5,MAX_BET=500,START_BAL=1000;
let bank={bal:START_BAL,bet:25},betHist=[];
try{const s=JSON.parse(localStorage.getItem('bjbank'));if(s&&typeof s.bal==='number'&&typeof s.bet==='number')bank={bal:s.bal,bet:s.bet}}catch(e){}
bank.bet=Math.min(MAX_BET,Math.max(MIN_BET,Math.round(bank.bet)||MIN_BET));
const onTable=()=>app==='game'&&phase!=='bet'&&round?round.hands.reduce((a,h)=>a+h.base+h.extra,0):0;
const saveBank=()=>{try{localStorage.setItem('bjbank',JSON.stringify({bal:Math.round((bank.bal+onTable())*100)/100,bet:bank.bet}))}catch(e){}};
const num=v=>v.toLocaleString('de-DE',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const money=v=>num(v)+' $';
const smoney=v=>(v>0?'+':v<0?'−':'±')+money(Math.abs(v));
const capBet=()=>Math.min(MAX_BET,Math.floor(bank.bal));
const tableBet=()=>bank.bal>=MIN_BET&&bank.bet>=MIN_BET?Math.min(bank.bet,capBet()):0;
const chipCls=v=>v>=500?'c500':v>=100?'c100':v>=25?'c25':'c5';
const chipHTML=(v,cl='')=>v?`<div class="chip betchip ${chipCls(v)}${cl}" aria-label="Einsatz ${money(v)}">${num(v)}</div>`:'';
function bankUI(){$('bal').textContent=money(bank.bal)}
function flashDelta(v){
 const e=$('bdelta');e.className='';void e.offsetWidth;
 e.textContent=smoney(v);e.className='show '+(v>0?'pos':v<0?'neg':'nul');
}
function setBet(v){
 if(app!=='game'||phase!=='bet'||bank.bal<MIN_BET)return;
 v=Math.max(0,Math.min(capBet(),v));if(v===bank.bet)return;
 betHist.push(bank.bet);if(betHist.length>30)betHist.shift();
 bank.bet=v;saveBank();betUI(true);
}
function betUI(bump){
 const broke=bank.bal<MIN_BET,b=tableBet(),cap=capBet();
 $('dealBtn').disabled=!broke&&!b;
 $('dealTxt').textContent=broke?'Ohne Einsatz austeilen':b?'Austeilen':'Einsatz setzen';
 $('dealSub').textContent=broke?'Konto leer':b?`Einsatz ${money(b)}${b<bank.bet?' (mehr ist nicht auf dem Konto)':''}`:`Chips antippen · ${money(MIN_BET)}–${money(MAX_BET)}`;
 document.querySelectorAll('#chips .chip').forEach(c=>c.setAttribute('aria-disabled',String(broke||bank.bet>=cap)));
 const dis=(id,x)=>{$(id).disabled=x};
 dis('betUndo',broke||!betHist.length);dis('betClr',broke||!bank.bet);
 dis('betHalf',broke||bank.bet<=MIN_BET);dis('betDbl',broke||!bank.bet||bank.bet>=cap);
 $('refill').hidden=!broke;
 if(!round)renderTable(bump);
}
function refill(){bank.bal=START_BAL;saveBank();bankUI();if(app==='game'&&phase==='bet')betUI()}

/* ---- Tisch zeichnen ----
   Karten, die schon zu sehen sind, werden nicht neu animiert; neue Karten kommen nacheinander. */
function cardHTML(c,isNew){const r=c.s==='♥'||c.s==='♦',fc=['B','D','K'].includes(c.f);
 return`<div class="card${r?' r':''}${isNew?' new':''}"${isNew?` style="animation-delay:${(nd++*.12).toFixed(2)}s"`:''}><span class="cx tl">${c.f}<i>${c.s}</i></span><div class="pip${fc?' face':''}">${fc?`<span>${c.f}</span>`:c.s}</div></div>`}
function cardsHTML(cs,hide=-1){return cs.map((c,i)=>{
 if(i===hide){const n=!c.bs;c.bs=true;return`<div class="card back${n?' new':''}"${n?` style="animation-delay:${(nd++*.12).toFixed(2)}s"`:''} aria-label="verdeckte Karte"></div>`}
 const n=!c.shown;c.shown=true;return cardHTML(c,n)}).join('')}
function totTxt(cs){const[t,s]=handVal(vals(cs));return s>0&&t<21?`${t-10}/${t}`:String(t)}
const RES={win:'Gewonnen',push:'Push',lose:'Verloren',bust:'Überkauft',sur:'Aufgegeben',dbj:'Dealer-Blackjack',bj:'Blackjack!'};
function dealerTxt(){const t=handVal(vals(round.dc))[0];return round.dbj?'Blackjack':t>21?'überkauft ('+t+')':String(t)}
const sitName=h=>handName(h)+(h.sit?` (${h.c.length} Karten)`:'');
function renderTable(bump){
 nd=0;
 const dl=$('dealer'),pl=$('player'),seat=$('seat'),hres=$('hres'),tot=$('total');
 if(!round){
  dl.innerHTML='';dl.removeAttribute('data-n');pl.className='hand idle';pl.removeAttribute('data-n');pl.removeAttribute('data-hn');
  pl.innerHTML='<div class="ring"></div>'+chipHTML(tableBet(),bump?' bump':'');seat.textContent='Dealer';hres.innerHTML='';
  tot.textContent=bank.bal<MIN_BET?'Konto leer – du spielst ohne Einsatz':'Einsatz setzen und austeilen';return;
 }
 const r=round,playing=phase==='play';
 dl.innerHTML=cardsHTML(r.dc,r.holeUp?-1:1);dl.dataset.n=Math.min(5,r.dc.length);
 seat.innerHTML=r.holeUp?'Dealer · <b>'+dealerTxt()+'</b>':'Dealer';
 if(r.hands.length===1){
  const hd=r.hands[0],tt=totTxt(hd.cs);pl.className='hand';pl.dataset.n=Math.min(5,hd.cs.length);pl.removeAttribute('data-hn');
  pl.innerHTML='<div class="ring"></div>'+cardsHTML(hd.cs)+(hd.res?'':`<div class="tot${tt.includes('/')?' soft':''}">${tt}</div>`)+chipHTML(hd.base+hd.extra);
 }else{
  pl.className='hand split'+(playing?' playing':'');pl.removeAttribute('data-n');pl.dataset.hn=r.hands.length;
  pl.innerHTML='<div class="ring"></div>'+r.hands.map((hd,i)=>`<div class="sub${playing&&i===r.act?' act':''}" data-n="${Math.min(5,hd.cs.length)}">${cardsHTML(hd.cs)}</div>`).join('');
 }
 if(r.quick){hres.innerHTML='';tot.textContent=sitName(r.h)+' gegen Dealer '+lbl(r.h.d);return}
 const lab=(hd,i)=>{
  const pre=r.hands.length>2?`${i+1}: `:r.hands.length>1?`Hand ${i+1} · `:'';
  if(!hd.res)return`<span class="rl${playing&&i===r.act?' on':''}">${pre}${totTxt(hd.cs)}${hd.base+hd.extra?` <b>${money(hd.base+hd.extra)}</b>`:''}</span>`;
  const c=!r.bet||hd.net===0?'nul':hd.net>0?'pos':'neg';
  const what=hd.res==='dbj'||hd.res==='bj'||hd.res==='sur'?RES[hd.res]:hd.tot+' · '+RES[hd.res];
  return`<span class="rl ${c}">${pre}${what}${r.bet?` <b>${smoney(hd.net)}</b>`:''}</span>`};
 hres.innerHTML=(r.hands.length>1||r.hands[0].res?r.hands.map(lab).join(''):'')+(phase==='bet'?'<button type="button" class="rl more" id="toFb">Auswertung ↓</button>':'');
 tot.textContent=r.h.t==='bj'?'Blackjack – 21 mit zwei Karten':handName(r.h)+' gegen Dealer '+lbl(r.h.d);
}
function feltUI(){
 $('paytxt').textContent='BLACKJACK ZAHLT '+PAY[R.bj].toUpperCase();
 $('felttxt').textContent=R.h17?'DEALER ZIEHT BIS 16 UND AUF SOFT 17':'DEALER ZIEHT BIS 16 · STEHT AUF ALLEN 17';
}
const ICO={H:'<path d="M12 5v14M5 12h14"/>',S:'<path d="M6 12h12"/><path d="M6 7h12M6 17h12" opacity=".5"/>',D:'<path d="M5 8l6 8M11 8l-6 8"/><path d="M14 9.5a2.5 2.5 0 015 0c0 2-5 3.5-5 6.5h5"/>',P:'<path d="M12 20v-6M12 14L6 6M12 14l6-8"/><path d="M4 9V5h4M20 9V5h-4"/>',R:'<path d="M6 6l12 12M18 6L6 18"/>'};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
/* Leiste unten: Einsatz (Spiel zwischen zwei Händen), Aktionen, im Quick Training nach einem Fehler zusätzlich „Weiter“ */
function buttons(){
 const acts=$('acts'),showBet=app==='game'&&phase==='bet';
 const last=round&&round.moves[round.moves.length-1],shown=app==='quick'&&phase==='shown'&&last;
 $('betbar').hidden=!showBet;acts.hidden=showBet;$('nextBtn').hidden=!(shown&&!last.ok);
 if(showBet){betUI();return}
 acts.className='acts'+(shown&&!last.ok?' done':'');
 acts.querySelectorAll('button').forEach(b=>{const k=b.dataset.a;b.className=k;b.innerHTML=(k==='R'?'':icon(k))+`<span class="bn">${N[k]}</span>`;
  const ok=shown?round.av.includes(k):availNow(k);if(!ok)b.classList.add('off');b.setAttribute('aria-disabled',String(!ok||!!shown));
   if(shown){if(k===last.ans)b.classList.add('best');if(k===last.a&&!last.ok)b.classList.add('pick')}
  if(k==='R')b.hidden=!R.sur});
}

/* ---- Züge (Spiel und Quick Training) ---- */
const curHand=()=>round.hands[round.act];
const firstMove=()=>round.moves.length===0&&round.hands.length===1;
const draw=()=>mkCard(round.shoe.draw());
const acesOnly=()=>round.aces&&!R.hsa; /* gesplittete Asse ohne Ziehen: nur Stand oder erneut splitten */
function canSplitNow(){
 const cs=curHand().cs;if(cs.length!==2||cs[0].v!==cs[1].v||round.h.sit)return false;
 return firstMove()||(round.split&&round.hands.length<maxHands(cs[0].v));
}
/* wie viele Hände aus diesem Paar noch entstehen dürfen */
const splitLeft=()=>maxHands(curHand().cs[0].v)-round.hands.length+1;
function availNow(a){
 if(phase!=='play')return false;
 const vs=vals(curHand().cs),[t,s]=handVal(vs);
 if(a==='S')return true;
 if(a==='H')return!acesOnly();
 if(a==='D')return vs.length===2&&!acesOnly()&&!round.h.sit&&canD(t,s,round.split);
 if(a==='P')return canSplitNow();
 if(a==='R')return firstMove()&&!round.h.sit&&R.sur;
 return false;
}
/* Bewertung des aktuellen Zugs: erster Zug nach der Strategietabelle, danach (und bei Situationen mit 3+ Karten) nach optionsAfter */
function grade(){
 const h=round.h,vs=vals(curHand().cs);
 if(firstMove()&&!h.sit){h.ans=stratFor(h);const e=evaluate(h);
  return{r:e.r,X:e.X,ans:h.ans,first:true,key:key(h),label:handName(h)+' gegen '+lbl(h.d)}}
 const[t,s]=handVal(vs),pair=vs.length===2&&vs[0]===vs[1];
 const r=optionsAfter(vs,h.d,{dbl:availNow('D'),hit:!acesOnly(),split:canSplitNow()?splitLeft():0});
 const label=(round.split?`Hand ${round.act+1}: `:'')+(pair?handName({t:'pair',p:vs[0]}):(s>0?'Soft ':'Harte ')+t+(vs.length>2?` (${vs.length} Karten)`:''))+' gegen '+lbl(h.d);
 /* Fehler mit 3+ Karten werden als Situation gemerkt (für „Meine Fehler“) */
 const sk=vs.length>=3&&(s>0?t>=13&&t<=20:t>=12&&t<=20)?'x'+(s>0?'soft:'+(t-11):'hard:'+t)+':'+h.d:null;
 return{r,X:makeCtx([h.d],h.d),ans:bestOf(r),first:false,key:sk,label};
}
function act(a){
 if(phase!=='play'||!availNow(a))return;
 const g=grade(),ok=a===g.ans;
 round.av=['H','S','D','P','R'].filter(availNow);
 round.moves.push(Object.assign({a,ok},g));
 st.n++;
 if(ok){st.ok++;st.streak++;st.best=Math.max(st.best,st.streak)}else st.streak=0;
 if(g.key){if(ok)missRight(g.key,round.fromMiss&&round.moves.length===1);else missWrong(g.key)}
 if(round.quick){quickAnswer(a,g,ok);return}
 save();stats();
 setNote(ok?`✓ ${N[a]} ist richtig`:`✕ ${N[a]} – besser wäre ${N[g.ans]}`,ok?'ok':'no');
 const hd=curHand();
 if(a==='H'){hd.cs.push(draw());if(handVal(vals(hd.cs))[0]>=21)hd.done=true}
 else if(a==='S')hd.done=true;
 else if(a==='R'){hd.sur=true;hd.done=true}
 else if(a==='D'){const x=Math.max(0,Math.min(hd.base,bank.bal));bank.bal-=x;hd.extra=x;hd.cs.push(draw());hd.done=true}
 else if(a==='P'){const b2=Math.max(0,Math.min(hd.base,bank.bal));bank.bal-=b2;round.split=true;if(hd.cs[0].v===11)round.aces=true;
  round.hands.splice(round.act,1,{cs:[hd.cs[0]],base:hd.base,extra:0},{cs:[hd.cs[1]],base:b2,extra:0})}
 saveBank();bankUI();advance();
}

/* ---- Spiel: Runde ---- */
/* Neue Runde: Einsatz vom Konto, Karten echt aus einem frisch gemischten Schuh */
function newRound(){
 if(app!=='game'||phase!=='bet')return;
 if(!(bank.bal<MIN_BET||tableBet()))return;
 const shoe=makeShoe([]),c1=shoe.draw(),up=shoe.draw(),c2=shoe.draw(),hole=shoe.draw();
 const isBJ=c=>(up===11&&c===10)||(up===10&&c===11);
 const bet=tableBet();bank.bal=Math.round((bank.bal-bet)*100)/100;betHist=[];
 round={h:startHand(c1,c2,up),shoe,bet,dc:[mkCard(up),mkCard(hole)],hands:[{cs:[mkCard(c1),mkCard(c2)],base:bet,extra:0}],
  act:0,moves:[],split:false,aces:false,dbj:isBJ(hole),holeUp:false};
 phase='play';saveBank();bankUI();
 const fb=$('fb');fb.hidden=true;fb.innerHTML='';
 setNote('');hl(null);renderTable();
 if(round.h.t==='bj'||(round.dbj&&peeks(up))){natural();return}
 buttons();
}
/* Zur nächsten offenen Hand (gesplittete Hände bekommen ihre zweite Karte, wenn sie dran sind) oder zum Dealer */
function advance(){
 const hs=round.hands;
 while(round.act<hs.length){
  const hd=hs[round.act];
  if(hd.cs.length===1){hd.cs.push(draw());
   if(handVal(vals(hd.cs))[0]>=21||(acesOnly()&&!canSplitNow()))hd.done=true}
  if(!hd.done)break;
  round.act++;
 }
 renderTable();
 if(round.act>=hs.length)dealerTurn();else buttons();
}
async function dealerTurn(){
 phase='dealer';buttons();
 const live=round.hands.some(h=>!h.sur&&handVal(vals(h.cs))[0]<=21);
 await wait(450);round.holeUp=true;renderTable();
 if(!round.dbj&&live)for(;;){
  const[t,s]=handVal(vals(round.dc));if(t>=17&&!(R.h17&&t===17&&s>0))break;
  await wait(700);round.dc.push(draw());renderTable();
 }
 await wait(400);
 const dt=handVal(vals(round.dc))[0];let net=0;
 round.hands.forEach((hd,i)=>{const stake=hd.base+hd.extra,t=hd.tot=handVal(vals(hd.cs))[0];
  hd.res=round.dbj?'dbj':hd.sur?'sur':t>21?'bust':dt>21||t>dt?'win':t===dt?'push':'lose';
  /* OBO: bei Dealer-Blackjack ohne Peek geht nur der Grundeinsatz der ersten Hand verloren */
  const ret=hd.res==='win'?2*stake:hd.res==='push'?stake:hd.res==='sur'?hd.base/2:hd.res==='dbj'&&R.obo?stake-(i===0?hd.base:0):0;
  hd.net=ret-stake;bank.bal+=ret;net+=hd.net});
 endRound(net);
}
/* Blackjack beim Austeilen (Spieler oder – mit Peek – Dealer): keine Entscheidung, sofort abrechnen */
async function natural(){
 phase='dealer';buttons();
 await wait(600);round.holeUp=true;
 const hd=round.hands[0],pb=round.h.t==='bj';
 hd.tot=handVal(vals(hd.cs))[0];hd.res=pb?(round.dbj?'push':'bj'):'dbj';
 const ret=hd.res==='bj'?hd.base*(1+R.bj):hd.res==='push'?hd.base:0;
 hd.net=ret-hd.base;bank.bal+=ret;
 endRound(hd.net);
}
function endRound(net){
 bank.bal=Math.round(bank.bal*100)/100;phase='bet';saveBank();bankUI();
 if(round.bet)flashDelta(net);
 renderTable();feedback();buttons();
 if(round.moves.length)hl(round.h);
}

/* ---- Quick Training ---- */
let sess={n:0,ok:0,t:0,tn:0,streak:0},qTimer=0;
const secs=ms=>(ms/1000).toFixed(1).replace('.',',')+' s';
function genHand(){
 const m=pick==='hard'||pick==='soft'||pick==='pair'?pick:['hard','hard','soft','pair'][rnd(0,3)];
 const h=m==='hard'?mkHard():m==='soft'?mkSoft():mkPair();h.d=UP[rnd(0,9)];return h;
}
/* nächste Frage; h0 = feste Hand (aus der Strategietabelle) */
function quickNew(h0){
 clearTimeout(qTimer);
 let h=h0,fromMiss=false,info=h0?'Aus der Strategietabelle gewählt':'';
 if(!h){const due=dueMiss();
  if(pick==='miss'){
   if(due.length){h=fromKey(due.sort((a,b)=>a.due-b.due)[0].k);fromMiss=true}
   else{h=genHand();info=st.miss.length?'Gerade ist kein Fehler fällig – gemischte Hände, bis der nächste dran ist':'Keine offenen Fehler – gemischte Hände'}
  }else if(pick==='all'&&due.length&&Math.random()<.4){h=fromKey(due[rnd(0,due.length-1)].k);fromMiss=true}
  else h=genHand();
 }
 const ex=[...h.c,h.d],isBJ=c=>(h.d===11&&c===10)||(h.d===10&&c===11),shoe=makeShoe(ex);
 let hole=shoe.draw();while(isBJ(hole)){shoe.put(hole);hole=shoe.draw()}
 round={h,quick:true,fromMiss,shoe,dc:[mkCard(h.d),mkCard(hole)],hands:[{cs:h.c.map(mkCard),base:0,extra:0}],
  act:0,moves:[],split:false,aces:false,holeUp:false,t0:performance.now()};
 phase='play';
 const fb=$('fb');fb.hidden=true;fb.innerHTML='';
 setNote(fromMiss?'Aus deinen Fehlern':info);hl(null);renderTable();buttons();
}
function quickAnswer(a,g,ok){
 const dt=performance.now()-round.t0,r=round;
 if(dt<15000){st.qn++;st.qt+=dt;sess.t+=dt;sess.tn++} /* lange Pausen zählen nicht fürs Tempo */
 sess.n++;if(ok){sess.ok++;sess.streak++}else sess.streak=0;
 save();stats();quickHUD();
 phase='shown';
 if(!r.h.sit)hl(r.h);
 if(ok){setNote(`✓ ${N[a]} · ${secs(dt)}`,'ok');buttons();qTimer=setTimeout(()=>{if(app==='quick'&&round===r)quickNew()},RM()?150:450);return}
 setNote(`✕ ${N[a]} – richtig ist ${N[g.ans]}`,'no');
 const h=r.h;h.ans=g.ans;
 const w=why(h,g.X,g.r);
 const tip=h.sit?`Mit mehr als zwei Karten gibt es kein Verdoppeln${R.sur?' und kein Aufgeben':''} – es bleibt Hit oder Stand.`:w.tip;
 const fb=$('fb');fb.className='fb no';
 fb.innerHTML=`<div class="fbh"><span class="ic" aria-hidden="true">✕</span><div><span class="vd">Richtig wäre ${N[g.ans]}</span><span class="ctx">${sitName(h)} gegen Dealer ${lbl(h.d)} · du: ${N[a]}</span></div></div><div class="fbb"><p class="ex">${w.ex}</p><p class="tip">${tip}</p>${evHTML(h,a,g.r,g.X)}</div>`;
 fb.hidden=false;buttons();
}
function quickHUD(){
 $('qN').textContent=sess.n;
 $('qAcc').textContent=sess.n?Math.round(sess.ok/sess.n*100)+' %':'–';
 $('qT').textContent=sess.tn?secs(sess.t/sess.tn):'–';
 $('qS').textContent=sess.streak;
 $('qpillV').textContent=sess.tn?secs(sess.t/sess.tn):'–';
 const due=dueMiss().length;
 $('missCnt').textContent=st.miss.length?(due?due+'/':'')+st.miss.length:'';
 $('missCnt').title=st.miss.length?`${st.miss.length} offen, ${due} fällig`:'';
}

/* ---- Auswertung nach einer Spiel-Hand ---- */
function outcomeHTML(){
 const r=round,B=r.bet>0,ok=r.moves.every(m=>m.ok),net=r.hands.reduce((a,h)=>a+h.net,0);
 const one=hd=>`${hd.res==='sur'||hd.res==='dbj'||hd.res==='bj'?RES[hd.res]:hd.tot>21?'überkauft ('+hd.tot+')':hd.tot+' – '+RES[hd.res]}${B?` <b class="${hd.net>0?'pos':hd.net<0?'neg':''}">${smoney(hd.net)}</b>`:''}`;
 const hands=r.hands.length===1?'Du: '+one(r.hands[0]):r.hands.map((hd,i)=>`Hand ${i+1}: ${one(hd)}`).join(' · ');
 let small=B?`Kontostand jetzt ${money(bank.bal)}.`:'Diese Hand lief ohne Einsatz.';
 if(B&&r.moves.length&&!ok&&net>0)small+=' Glück gehabt – trotz Fehler gewonnen. Auf Dauer kosten solche Züge aber Geld.';
 else if(B&&r.moves.length&&ok&&net<0)small+=' Pech – richtig gespielt, aber die Karten waren dagegen. Auf lange Sicht zahlt sich richtiges Spiel aus.';
 return`<p class="outc">${hands} · Dealer: ${dealerTxt()}<small>${small}</small></p>`;
}
function feedback(){
 const fb=$('fb'),r=round,mv=r.moves;
 if(!mv.length){
  const hd=r.hands[0],t=hd.res==='bj'?'Blackjack!':hd.res==='push'?'Blackjack – aber der Dealer auch':'Dealer hat Blackjack';
  fb.className='fb '+(hd.res==='dbj'?'no':'ok');
  fb.innerHTML=`<div class="fbh"><span class="ic" aria-hidden="true">${hd.res==='dbj'?'!':'★'}</span><div><span class="vd">${t}</span><span class="ctx">Keine Entscheidung nötig${hd.res==='dbj'?' – der Dealer hat nachgesehen':''}</span></div></div><div class="fbb">${outcomeHTML()}</div>`;
  fb.hidden=false;return;
 }
 const first=mv[0],wrong=mv.filter(m=>!m.ok),ok=!wrong.length;
 const gap=m=>((m.r[m.ans].ev-m.r[m.a].ev)*100).toFixed(1).replace('.',',')+' $';
 const title=ok?'Richtig gespielt!':!first.ok?'Falsch – richtig ist '+N[first.ans]:(wrong.length===1?'Ein Fehler':wrong.length+' Fehler')+' bei den weiteren Zügen';
 const list=mv.length>1?`<div class="dlist"><h3>Deine Züge</h3>${mv.map(m=>`<p class="${m.ok?'ok':'no'}"><b aria-hidden="true">${m.ok?'✓':'✕'}</b><span>${m.label}: ${N[m.a]}${m.ok?'':` – richtig: <strong>${N[m.ans]}</strong> <small>(kostet im Schnitt ${gap(m)} pro 100 $)</small>`}</span></p>`).join('')}</div>`:'';
 const w=why(r.h,first.X,first.r);
 fb.className='fb '+(ok?'ok':'no');
 fb.innerHTML=`<div class="fbh"><span class="ic" aria-hidden="true">${ok?'✓':'✕'}</span><div><span class="vd">${title}</span><span class="ctx">${handName(r.h)} gegen Dealer ${lbl(r.h.d)} · du: ${mv.map(m=>N[m.a]).join(', ')}</span></div></div><div class="fbb">${outcomeHTML()}${list}${mv.length>1?`<h3 class="fsub">Erster Zug: ${first.label}</h3>`:''}<p class="ex">${w.ex}</p><p class="tip">${w.tip}</p>${evHTML(r.h,first.a,first.r,first.X)}</div>`;
 fb.hidden=false;
}
/* Feld der Strategietabelle: genau diese Hand im Quick Training üben */
function playCell(c,d){
 if(app==='game'&&phase!=='bet'){setNote('Spiel erst die laufende Hand zu Ende.');return}
 const[t,v]=c.split(':');const n=+v;let h;
 if(t==='hard')h=mkHardTotal(c==='hard:7'&&Math.random()<.67?rnd(5,7):n);
 else if(t==='soft')h={t,c:[11,n],x:n};else h={t,c:[n,n],p:n};
 h.d=d;
 if(app==='quick')quickNew(h);else setApp('quick',h);
 toTop();
}

/* ---- Statistik und Strategietabelle ---- */
function stats(){
 const acc=st.n?Math.round(st.ok/st.n*100)+' %':'–';
 $('sAcc').textContent=acc;$('sAcc2').textContent=acc;
 $('sN').textContent=st.n;
 $('sStreak').textContent=st.streak;$('sStreak2').textContent=st.streak;
 $('sBest').textContent=st.best;
 $('sQt').textContent=st.qn?secs(st.qt/st.qn):'–';
 $('sMiss').textContent=st.miss.length;
}
function table(){
 const code={H:'H',S:'S',D:'D',P:'Sp',R:'Su'};
 const head='<tr><th></th>'+UP.map(d=>`<th>${lbl(d)}</th>`).join('')+'</tr>';
 const row=(id,name,c)=>`<tr><th>${name}</th>`+UP.map(d=>{const a=STRAT[c+':'+d];return`<td class="${a}" id="${id}-${d}" data-c="${c}" data-d="${d}" tabindex="0" role="button" aria-label="${c.startsWith('hard:7')?'Harte 5 bis 7':name} gegen ${lbl(d)} üben">${code[a]}</td>`}).join('')+'</tr>';
 const sep=t=>`<tr class="sep"><th colspan="11">${t}</th></tr>`;
 let h='<thead>'+head+'</thead><tbody>'+sep('Harte Hände');
 h+=row('hard-low','5–7','hard:7');
 for(let t=8;t<=17;t++)h+=row('hard-'+t,t===17?'17+':t,'hard:'+t);
 h+=sep('Soft-Hände');for(let x=2;x<=9;x++)h+=row('soft-'+x,'A,'+x,'soft:'+x);
 h+=sep('Paare');for(let p=2;p<=11;p++)h+=row('pair-'+p,lbl(p)+','+lbl(p),'pair:'+p);
 $('tbl').innerHTML=h+'</tbody>';
 $('tnote').textContent=`Berechnet für deine Regeln: ${rulesSum()}. Spalten = Dealer-Karte. Tippe auf ein Feld, um genau diese Hand im Quick Training zu üben. Das Feld zur aktuellen Hand wird nach deiner Antwort weiß umrandet.`;
 $('legR').hidden=!R.sur;
}
function hl(h){
 document.querySelectorAll('td.hl').forEach(e=>e.classList.remove('hl'));
 if(!h||h.t==='bj')return;let id;
 if(h.t==='hard')id=h.tot<8?'hard-low':'hard-'+Math.min(17,h.tot);else if(h.t==='soft')id='soft-'+h.x;else id='pair-'+h.p;
 const c=$(id+'-'+h.d);if(c)c.classList.add('hl');
}
/* ---- Hausvorteil anzeigen ---- */
const hePct=v=>Math.abs(v*100).toFixed(2).replace('.',',')+' %';
function heLevel(v){v*=100;return v<0?['g','Vorteil für dich']:v<0.5?['g','sehr gut']:v<1?['y','ordentlich']:v<2?['o','schlecht']:['r','sehr schlecht']}
function heUI(){
 const[lv]=heLevel(HE),lb=HE<0?'Spielervorteil':'Hausvorteil',pl=$('placard');
 pl.className='placard lv-'+lv;
 $('heLbl').textContent=lb;
 $('heVal').textContent=hePct(HE);
 pl.setAttribute('aria-label',`${lb} ${hePct(HE)} – Tischregeln öffnen`);
}
function heHTML(){
 const[lv,word]=heLevel(HE),pos=Math.min(100,Math.max(0,(HE*100+0.5)/3*100));
 const amt=Math.abs(HE*100).toFixed(2).replace('.',',')+' $';
 const txt=HE<0?`Mit perfekter Basic Strategy gewinnst du hier auf lange Sicht im Schnitt <b>${amt}</b> pro 100 $ Einsatz – ${word}.`:`Mit perfekter Basic Strategy verlierst du im Schnitt <b>${amt}</b> pro 100 $ Einsatz – ${word}.`;
 return`<div class="hebox lv-${lv}"><div class="hehead"><span>${HE<0?'Spielervorteil':'Hausvorteil'} bei diesen Regeln</span><b>${hePct(HE)}</b></div>
 <div class="hebar" aria-hidden="true"><i style="left:${pos}%"></i></div>
 <div class="hescale" aria-hidden="true"><span style="left:16.67%">0 %</span><span style="left:50%">1 %</span><span style="left:83.33%">2 %</span></div>
 <p>${txt} Die kleinen Zahlen an den Knöpfen zeigen, wie sich der Hausvorteil ändert, wenn du nur diese eine Regel umstellst (rot = schlechter für dich, grün = besser).</p></div>`;
}
/* Wirkung jeder einzelnen Regeländerung, nacheinander im Hintergrund berechnet */
let dJob=0;
function calcDeltas(){
 const job=++dJob,base=R,baseS=STRAT,todo=[];
 for(const g of RULES){if(g.show&&!g.show())continue;g.o.forEach((o,i)=>{if(o[0]!==base[g.k])todo.push([g.k,i,o[0]])})}
 const step=()=>{
  if(job!==dJob||!todo.length)return;
  const[k,i,v]=todo.shift();let he;
  R=Object.assign({},base,{[k]:v});
  try{buildStrat();he=houseEdge()}finally{R=base;STRAT=baseS}
  const el=document.querySelector(`#rulesForm small[data-k="${k}"][data-i="${i}"]`);
  if(el){const d=(he-HE)*100,a=Math.abs(d).toFixed(2).replace('.',',');
   el.className=Math.abs(d)<0.005?'eq':d>0?'up':'dn';el.textContent=(Math.abs(d)<0.005?'±':d>0?'+':'−')+a+' %'}
  setTimeout(step,0);
 };
 setTimeout(step,0);
}
function rulesUI(){
 $('rsum').textContent=rulesSum();
 $('rulesForm').innerHTML=heHTML()+RULES.filter(g=>!g.show||g.show()).map(g=>`<fieldset class="seg"><legend>${g.t}</legend><div>${g.o.map((o,i)=>`<button type="button" data-k="${g.k}" data-i="${i}" aria-pressed="${R[g.k]===o[0]}">${o[1]}<small data-k="${g.k}" data-i="${i}"></small></button>`).join('')}</div></fieldset>`).join('')
  +`<p class="rnote">Strategietabelle, richtige Antworten, Hausvorteil und alle Wahrscheinlichkeiten werden aus diesen Regeln neu berechnet. Der Hausvorteil ist eine Näherung (die Ziehwahrscheinlichkeiten bleiben nach den ersten drei Karten fest).</p><button type="button" class="reset" id="rdef">Standardregeln wiederherstellen</button>`;
}
function applyRules(){
 try{localStorage.setItem('bjrules',JSON.stringify(R))}catch(e){}
 buildStrat();HE=houseEdge();table();rulesUI();heUI();feltUI();
 if(phase==='bet'||phase==='play'||phase==='shown'){renderTable();buttons()}
 calcDeltas();
}

/* ---- Modus-Menü ---- */
function modeUI(){
 document.body.dataset.app=app;
 $('appName').textContent=APP_NAME[app];
 document.querySelectorAll('#menu [data-app]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.app===app)));
 document.querySelectorAll('#picks button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===pick)));
 quickHUD();
}
function openMenu(o){
 const m=$('menu'),b=$('menuBtn');m.hidden=!o;b.setAttribute('aria-expanded',String(o));
 if(o)(m.querySelector('[aria-checked=true]')||m.querySelector('button')).focus();
}
function setApp(a,h0){
 openMenu(false);
 if(a===app&&!h0)return;
 if(app==='game'&&phase!=='bet'){setNote('Spiel erst die laufende Hand zu Ende.');return}
 clearTimeout(qTimer);
 app=a;saveMode();
 $('fb').hidden=true;setNote('');hl(null);
 if(a==='game'){phase='bet';round=null;renderTable()}
 else if(a==='quick')quickNew(h0);
 else{phase='idle';round=null}
 modeUI();buttons();toTop();
}

/* ---- Ereignisse ---- */
$('menuBtn').onclick=e=>{e.stopPropagation();openMenu($('menu').hidden)};
$('menu').addEventListener('click',e=>{const b=e.target.closest('[data-app]');if(b)setApp(b.dataset.app)});
document.addEventListener('click',e=>{if(!$('menu').hidden&&!e.target.closest('#menu'))openMenu(false)});
$('menu').addEventListener('keydown',e=>{
 const items=[...$('menu').querySelectorAll('button')],i=items.indexOf(document.activeElement);
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()}
});
$('countPh').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)setApp(b.dataset.go)});
$('placard').addEventListener('click',()=>{
 const box=$('rulesBox');box.open=true;box.scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'});
});
$('rulesForm').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='rdef'){R=Object.assign({},DEF);applyRules();return}
 const g=RULES.find(x=>x.k===b.dataset.k);if(!g)return;
 R[g.k]=g.o[+b.dataset.i][0];applyRules();
});
const tblEl=$('tbl');
tblEl.addEventListener('click',e=>{const c=e.target.closest('td[data-c]');if(c)playCell(c.dataset.c,+c.dataset.d)});
tblEl.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('td[data-c]')){e.preventDefault();e.stopPropagation();playCell(e.target.dataset.c,+e.target.dataset.d)}});
$('acts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)act(b.dataset.a)});
$('nextBtn').onclick=()=>{if(app==='quick'&&phase==='shown')quickNew()};
$('picks').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pick=b.dataset.m;saveMode();modeUI();quickNew()});
$('qReset').onclick=()=>{sess={n:0,ok:0,t:0,tn:0,streak:0};quickHUD()};
$('dealBtn').onclick=()=>{newRound();toTop()};
$('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c&&c.getAttribute('aria-disabled')!=='true')setBet(bank.bet+ +c.dataset.add)});
$('betClr').onclick=()=>setBet(0);
$('betHalf').onclick=()=>setBet(Math.max(MIN_BET,Math.floor(bank.bet/2/5)*5));
$('betDbl').onclick=()=>setBet(bank.bet*2);
$('betUndo').onclick=()=>{if(app!=='game'||phase!=='bet'||!betHist.length)return;bank.bet=betHist.pop();saveBank();betUI(true)};
$('refill').onclick=$('refill2').onclick=refill;
$('reset').onclick=()=>{st={n:0,ok:0,streak:0,best:0,miss:[],qn:0,qt:0};save();stats();quickHUD()};
$('statPl').onclick=()=>{const box=$('statBox');box.open=true;box.scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})};
$('hres').addEventListener('click',e=>{if(e.target.closest('#toFb'))$('fb').scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('menu').hidden){openMenu(false);$('menuBtn').focus();return}
 if(e.target.closest&&e.target.closest('#rulesForm,#tbl,button,summary,#menu'))return;
 const k=e.key.toUpperCase();
 if('HSDPR'.includes(k)&&k.length===1)act(k);
 else if(e.key===' '||e.key==='Enter'){
  if(app==='game'&&phase==='bet'){e.preventDefault();newRound();window.scrollTo(0,0)}
  else if(app==='quick'&&phase==='shown'){e.preventDefault();quickNew()}
 }
});
/* Offline-Fähigkeit (nur über http/https, nicht beim direkten Öffnen der Datei) */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

buildStrat();HE=houseEdge();table();rulesUI();heUI();feltUI();stats();bankUI();
modeUI();
if(app==='quick')quickNew();else if(app==='count')phase='idle';
renderTable();buttons();calcDeltas();
