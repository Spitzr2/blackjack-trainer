/* Blackjack Strategie-Trainer – Spiel und Anzeige (nutzt engine.js und texte.js, startet die App) */
/* ---- Spielablauf ----
   phase 'bet':    Einsatz setzen (bleibt von Hand zu Hand liegen) und austeilen.
   phase 'play':   du spielst jede Hand selbst: Hit (beliebig oft), Stand, Double, Split (jede Hand einzeln), Aufgeben.
                   Jeder Zug wird sofort bewertet (erster Zug: Strategietabelle, Folgezüge: optionsAfter).
   phase 'dealer': Hole Card aufdecken, Dealer zieht Karte für Karte, Abrechnung → wieder 'bet'.
   Jede Runde nutzt einen frisch gemischten Schuh (wie eine Mischmaschine). */
const SU=['♠','♥','♦','♣'];
const rs=()=>SU[Math.random()*4|0];
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const tenFace=()=>['10','B','D','K'][rnd(0,3)];
const face=v=>v===11?'A':v===10?tenFace():String(v);
const mkCard=v=>({v,s:rs(),f:face(v)}); /* Bild und Farbe werden einmal festgelegt */
const vals=cs=>cs.map(c=>c.v);
function mkHard(){for(;;){const a=rnd(2,10),b=rnd(2,10);if(a!==b&&a+b>=5&&a+b<=17)return{t:'hard',c:[a,b],tot:a+b}}}
function mkSoft(){const x=rnd(2,9);return{t:'soft',c:[11,x],x}}
function mkPair(){const p=rnd(2,11);return{t:'pair',c:[p,p],p}}
let mode='all',phase='bet',round=null,nd=0;
let st={n:0,ok:0,streak:0,best:0,miss:[]};
try{const s=JSON.parse(localStorage.getItem('bjst'));if(s&&typeof s.n==='number')st=Object.assign(st,s)}catch(e){}
const save=()=>{try{localStorage.setItem('bjst',JSON.stringify(st))}catch(e){}};
const key=h=>cls(h)+':'+h.d;
function fromKey(k){const[t,v,d]=k.split(':');const n=+v;let h;
 if(t==='hard'){let x=Math.min(10,Math.max(2,n-2)),y=n-x;if(x===y){x--;y++}h={t,c:[x,y],tot:n}}
 else if(t==='soft')h={t,c:[11,n],x:n};else h={t,c:[n,n],p:n};h.d=+d;return h}
function mkHardTotal(t){for(;;){const a=rnd(2,10),b=t-a;if(b>=2&&b<=10&&a!==b)return{t:'hard',c:[a,b],tot:t}}}
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,RM()?Math.min(ms,120):ms));
const MODE_TXT={all:'Alle Hände – echtes Austeilen aus dem Schuh',hard:'Übungsmodus: harte Hände',soft:'Übungsmodus: Soft-Hände',pair:'Übungsmodus: Paare',miss:'Übungsmodus: deine Fehler'};

/* ---- Konto und Einsatz ----
   Der Einsatz wird vor dem Austeilen mit Chips gesetzt und bleibt für die nächste Hand liegen.
   Beim Austeilen wird er vom Konto abgezogen; Double und Split brauchen weiteres Geld (sonst "for less").
   Gespeichert in localStorage 'bjbank' ({bal, bet}); Geld auf dem Tisch zählt dabei zum Konto. */
const MIN_BET=5,MAX_BET=500,START_BAL=1000;
let bank={bal:START_BAL,bet:25};
try{const s=JSON.parse(localStorage.getItem('bjbank'));if(s&&typeof s.bal==='number'&&typeof s.bet==='number')bank={bal:s.bal,bet:s.bet}}catch(e){}
bank.bet=Math.min(MAX_BET,Math.max(MIN_BET,Math.round(bank.bet)||MIN_BET));
const onTable=()=>phase!=='bet'&&round?round.hands.reduce((a,h)=>a+h.base+h.extra,0):0;
const saveBank=()=>{try{localStorage.setItem('bjbank',JSON.stringify({bal:Math.round((bank.bal+onTable())*100)/100,bet:bank.bet}))}catch(e){}};
const num=v=>v.toLocaleString('de-DE',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const money=v=>num(v)+' $';
const smoney=v=>(v>0?'+':v<0?'−':'±')+money(Math.abs(v));
const capBet=()=>Math.min(MAX_BET,Math.floor(bank.bal));
const tableBet=()=>bank.bal>=MIN_BET&&bank.bet>=MIN_BET?Math.min(bank.bet,capBet()):0;
const chipCls=v=>v>=500?'c500':v>=100?'c100':v>=25?'c25':'c5';
const chipHTML=v=>v?`<div class="chip betchip ${chipCls(v)}" aria-label="Einsatz ${money(v)}">${num(v)}</div>`:'';
function bankUI(){document.getElementById('bal').textContent=money(bank.bal)}
function flashDelta(v){
 const e=document.getElementById('bdelta');e.className='';void e.offsetWidth;
 e.textContent=smoney(v);e.className='show '+(v>0?'pos':v<0?'neg':'nul');
}
function betUI(){
 const broke=bank.bal<MIN_BET,b=tableBet(),d=document.getElementById('dealBtn');
 d.disabled=!broke&&!b;
 document.getElementById('dealTxt').textContent=broke?'Ohne Einsatz austeilen':b?'Austeilen':'Einsatz setzen';
 document.getElementById('dealSub').textContent=broke?'Konto leer':b?`Einsatz ${money(b)}`:`Chips antippen · Limit ${money(MIN_BET)}–${money(MAX_BET)}`;
 document.querySelectorAll('#chips .chip').forEach(c=>c.setAttribute('aria-disabled',String(broke||bank.bet>=capBet())));
 document.getElementById('refill').hidden=!broke;
 if(!round)renderTable();
}
function refill(){bank.bal=START_BAL;saveBank();bankUI();betUI()}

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
function renderTable(){
 nd=0;
 const dl=document.getElementById('dealer'),pl=document.getElementById('player'),seat=document.getElementById('seat'),hres=document.getElementById('hres'),tot=document.getElementById('total');
 if(!round){
  dl.innerHTML='';dl.removeAttribute('data-n');pl.className='hand idle';pl.removeAttribute('data-n');
  pl.innerHTML='<div class="ring"></div>'+chipHTML(tableBet());seat.textContent='Dealer';hres.innerHTML='';
  tot.textContent=MODE_TXT[mode];return;
 }
 const r=round;
 dl.innerHTML=cardsHTML(r.dc,r.holeUp?-1:1);dl.dataset.n=Math.min(5,r.dc.length);
 seat.innerHTML=r.holeUp?'Dealer · <b>'+dealerTxt()+'</b>':'Dealer';
 if(r.hands.length===1){
  const hd=r.hands[0],tt=totTxt(hd.cs);pl.className='hand';pl.dataset.n=Math.min(5,hd.cs.length);
  pl.innerHTML='<div class="ring"></div>'+cardsHTML(hd.cs)+(hd.res?'':`<div class="tot${tt.includes('/')?' soft':''}">${tt}</div>`)+chipHTML(hd.base+hd.extra);
 }else{
  pl.className='hand split'+(phase==='play'?' playing':'');pl.removeAttribute('data-n');
  pl.innerHTML='<div class="ring"></div>'+r.hands.map((hd,i)=>`<div class="sub${phase==='play'&&i===r.act?' act':''}" data-n="${Math.min(5,hd.cs.length)}">${cardsHTML(hd.cs)}</div>`).join('');
 }
 const lab=(hd,i)=>{
  const pre=r.hands.length>1?`Hand ${i+1} · `:'';
  if(!hd.res)return`<span class="rl${phase==='play'&&i===r.act?' on':''}">${pre}${totTxt(hd.cs)}${hd.base+hd.extra?` <b>${money(hd.base+hd.extra)}</b>`:''}</span>`;
  const c=!r.bet||hd.net===0?'nul':hd.net>0?'pos':'neg';
  const what=hd.res==='dbj'||hd.res==='bj'||hd.res==='sur'?RES[hd.res]:hd.tot+' · '+RES[hd.res];
  return`<span class="rl ${c}">${pre}${what}${r.bet?` <b>${smoney(hd.net)}</b>`:''}</span>`};
 hres.innerHTML=(r.hands.length>1||r.hands[0].res?r.hands.map(lab).join(''):'')+(phase==='bet'?'<button type="button" class="rl more" id="toFb">Auswertung ↓</button>':'');
 tot.textContent=r.h.t==='bj'?'Blackjack – 21 mit zwei Karten':handName(r.h)+' gegen Dealer '+lbl(r.h.d);
}
function feltUI(){
 document.getElementById('paytxt').textContent='BLACKJACK ZAHLT '+PAY[R.bj].toUpperCase();
 document.getElementById('felttxt').textContent=R.h17?'DEALER ZIEHT BIS 16 UND AUF SOFT 17':'DEALER ZIEHT BIS 16 · STEHT AUF ALLEN 17';
}
const ICO={H:'<path d="M12 5v14M5 12h14"/>',S:'<path d="M6 12h12"/><path d="M6 7h12M6 17h12" opacity=".5"/>',D:'<path d="M5 8l6 8M11 8l-6 8"/><path d="M14 9.5a2.5 2.5 0 015 0c0 2-5 3.5-5 6.5h5"/>',P:'<path d="M12 20v-6M12 14L6 6M12 14l6-8"/><path d="M4 9V5h4M20 9V5h-4"/>',R:'<path d="M6 6l12 12M18 6L6 18"/>'};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
function buttons(){
 const play=phase!=='bet',acts=document.getElementById('acts');
 document.getElementById('betbar').hidden=play;acts.hidden=!play;
 if(!play){betUI();return}
 acts.className='acts';
 acts.querySelectorAll('button').forEach(b=>{const k=b.dataset.a;b.className=k;b.innerHTML=(k==='R'?'':icon(k))+`<span class="bn">${BN[k]}</span>`;
  const ok=availNow(k);if(!ok)b.classList.add('off');b.setAttribute('aria-disabled',String(!ok));
  if(k==='R')b.hidden=!R.sur});
}

/* ---- Runde ---- */
const curHand=()=>round.hands[round.act];
const firstMove=()=>round.moves.length===0&&round.hands.length===1;
const draw=()=>mkCard(round.shoe.draw());
function availNow(a){
 if(phase!=='play')return false;
 const hd=curHand(),[t,s]=handVal(vals(hd.cs)),two=hd.cs.length===2;
 if(a==='H'||a==='S')return true;
 if(a==='D')return two&&canD(t,s,round.split);
 if(a==='P')return firstMove()&&round.h.t==='pair';
 if(a==='R')return firstMove()&&R.sur;
 return false;
}
function genHand(){
 if(mode==='miss'&&st.miss.length)return fromKey(st.miss[rnd(0,st.miss.length-1)]);
 const m=mode==='hard'||mode==='soft'||mode==='pair'?mode:['hard','hard','soft','pair'][rnd(0,3)];
 const h=m==='hard'?mkHard():m==='soft'?mkSoft():mkPair();h.d=UP[rnd(0,9)];return h;
}
/* Neue Runde: Einsatz vom Konto, Karten austeilen. h0 = feste Starthand (aus der Strategietabelle). */
function newRound(h0){
 if(phase!=='bet')return;
 if(!(bank.bal<MIN_BET||tableBet()))return;
 let c1,c2,up,shoe;
 const real=!h0&&mode==='all';
 if(real){shoe=makeShoe([]);c1=shoe.draw();up=shoe.draw();c2=shoe.draw()}
 else{const h=h0||genHand();c1=h.c[0];c2=h.c[1];up=h.d;shoe=makeShoe([c1,c2,up])}
 const isBJ=c=>(up===11&&c===10)||(up===10&&c===11);
 let hole=shoe.draw();
 /* Übungshände sollen eine Entscheidung haben: mit Peek gibt es dort keinen Dealer-Blackjack */
 if(!real&&peeks(up))while(isBJ(hole)){shoe.put(hole);hole=shoe.draw()}
 const bet=tableBet();bank.bal=Math.round((bank.bal-bet)*100)/100;
 round={h:startHand(c1,c2,up),shoe,bet,dc:[mkCard(up),mkCard(hole)],hands:[{cs:[mkCard(c1),mkCard(c2)],base:bet,extra:0}],
  act:0,moves:[],split:false,aces:c1===11&&c2===11,dbj:isBJ(hole),holeUp:false};
 phase='play';saveBank();bankUI();
 const fb=document.getElementById('fb');fb.hidden=true;fb.innerHTML='';
 const note=document.getElementById('note');note.className='note';note.textContent=h0?'Aus der Strategietabelle gewählt':'';
 hl(null);renderTable();
 if(round.h.t==='bj'||(round.dbj&&peeks(up))){natural();return}
 buttons();
}
function act(a){
 if(phase!=='play'||!availNow(a))return;
 const g=grade(),ok=a===g.ans;
 round.moves.push(Object.assign({a,ok},g));
 st.n++;
 if(ok){st.ok++;st.streak++;st.best=Math.max(st.best,st.streak)}else st.streak=0;
 if(g.first){const k=key(round.h);if(ok)st.miss=st.miss.filter(x=>x!==k);else if(!st.miss.includes(k)){st.miss.push(k);if(st.miss.length>60)st.miss.shift()}}
 save();stats();
 const note=document.getElementById('note');note.className='note '+(ok?'ok':'no');
 note.textContent=ok?`✓ ${N[a]} ist richtig`:`✕ ${N[a]} – besser wäre ${N[g.ans]}`;
 const hd=curHand();
 if(a==='H'){hd.cs.push(draw());if(handVal(vals(hd.cs))[0]>=21)hd.done=true}
 else if(a==='S')hd.done=true;
 else if(a==='R'){hd.sur=true;hd.done=true}
 else if(a==='D'){const x=Math.max(0,Math.min(hd.base,bank.bal));bank.bal-=x;hd.extra=x;hd.cs.push(draw());hd.done=true}
 else if(a==='P'){const b2=Math.max(0,Math.min(hd.base,bank.bal));bank.bal-=b2;round.split=true;
  round.hands=[{cs:[hd.cs[0]],base:hd.base,extra:0},{cs:[hd.cs[1]],base:b2,extra:0}]}
 saveBank();bankUI();advance();
}
/* Bewertung des aktuellen Zugs: erster Zug nach der Strategietabelle, danach nach optionsAfter */
function grade(){
 const hd=curHand(),vs=vals(hd.cs);
 if(firstMove()){round.h.ans=stratFor(round.h);const e=evaluate(round.h);
  return{r:e.r,X:e.X,ans:round.h.ans,first:true,label:handName(round.h)+' gegen '+lbl(round.h.d)}}
 const[t,s]=handVal(vs),r=optionsAfter(vs,round.h.d,vs.length===2&&canD(t,s,round.split));
 const label=(round.split?`Hand ${round.act+1}: `:'')+(s>0?'Soft ':'Harte ')+t+(vs.length>2?` (${vs.length} Karten)`:'')+' gegen '+lbl(round.h.d);
 return{r,ans:bestOf(r),first:false,label};
}
/* Zur nächsten offenen Hand (gesplittete Hände bekommen ihre zweite Karte, wenn sie dran sind) oder zum Dealer */
function advance(){
 const hs=round.hands;
 while(round.act<hs.length){
  const hd=hs[round.act];
  if(hd.cs.length===1){hd.cs.push(draw());if(round.aces||handVal(vals(hd.cs))[0]>=21)hd.done=true}
  if(!hd.done)break;
  round.act++;
 }
 renderTable();
 if(round.act>=hs.length)dealerTurn();else buttons();
}
async function dealerTurn(){
 phase='dealer';buttons();
 const live=round.hands.some(h=>!h.sur&&handVal(vals(h.cs))[0]<=21);
 await wait(500);round.holeUp=true;renderTable();
 if(!round.dbj&&live)for(;;){
  const[t,s]=handVal(vals(round.dc));if(t>=17&&!(R.h17&&t===17&&s>0))break;
  await wait(800);round.dc.push(draw());renderTable();
 }
 await wait(500);
 const dt=handVal(vals(round.dc))[0];let net=0;
 round.hands.forEach((hd,i)=>{const stake=hd.base+hd.extra,t=hd.tot=handVal(vals(hd.cs))[0];
  hd.res=round.dbj?'dbj':hd.sur?'sur':t>21?'bust':dt>21||t>dt?'win':t===dt?'push':'lose';
  /* OBO: bei Dealer-Blackjack ohne Peek gehen nur der Grundeinsatz der ersten Hand verloren */
  const ret=hd.res==='win'?2*stake:hd.res==='push'?stake:hd.res==='sur'?hd.base/2:hd.res==='dbj'&&R.obo?stake-(i===0?hd.base:0):0;
  hd.net=ret-stake;bank.bal+=ret;net+=hd.net});
 endRound(net);
}
/* Blackjack beim Austeilen (Spieler oder – mit Peek – Dealer): keine Entscheidung, sofort abrechnen */
async function natural(){
 phase='dealer';buttons();
 await wait(700);round.holeUp=true;
 const hd=round.hands[0],pb=round.h.t==='bj';
 hd.tot=handVal(vals(hd.cs))[0];hd.res=pb?(round.dbj?'push':'bj'):'dbj';
 const ret=hd.res==='bj'?hd.base*(1+R.bj):hd.res==='push'?hd.base:0;
 hd.net=ret-hd.base;bank.bal+=ret;
 endRound(hd.net);
}
function endRound(net){
 bank.bal=Math.round(bank.bal*100)/100;phase='bet';saveBank();bankUI();
 if(round.bet)flashDelta(net);
 renderTable();feedback(net);buttons();
 if(round.moves.length)hl(round.h);
}

/* ---- Auswertung nach der Hand ---- */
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
 const fb=document.getElementById('fb'),r=round,mv=r.moves;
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
 fb.innerHTML=`<div class="fbh"><span class="ic" aria-hidden="true">${ok?'✓':'✕'}</span><div><span class="vd">${title}</span><span class="ctx">${handName(r.h)} gegen Dealer ${lbl(r.h.d)} · du: ${mv.map(m=>N[m.a]).join(', ')}</span></div></div><div class="fbb">${outcomeHTML()}${list}${mv.length>1?`<h3 class="fsub">Erster Zug: ${first.label}</h3>`:''}<p class="ex">${w.ex}</p><p class="tip">${w.tip.replace(/^Merksatz bei deinen Regeln – /,'')}</p>${evHTML(r.h,first.a,first.r,first.X)}</div>`;
 fb.hidden=false;
}
function playCell(c,d){
 if(phase!=='bet'){const n=document.getElementById('note');n.className='note';n.textContent='Spiel erst die laufende Hand zu Ende.';return}
 const[t,v]=c.split(':');const n=+v;let h;
 if(t==='hard')h=mkHardTotal(v==='7'&&c==='hard:7'&&Math.random()<.67?rnd(5,7):n);
 else if(t==='soft')h={t,c:[11,n],x:n};else h={t,c:[n,n],p:n};
 h.d=d;
 if(!(bank.bal<MIN_BET||tableBet())){const n2=document.getElementById('note');n2.className='note';n2.textContent='Setze zuerst einen Einsatz.';return}
 newRound(h);
 window.scrollTo({top:0,behavior:RM()?'auto':'smooth'});
}
/* ---- Statistik und Strategietabelle ---- */
function stats(){
 const acc=st.n?Math.round(st.ok/st.n*100)+' %':'–';
 document.getElementById('sAcc').textContent=acc;document.getElementById('sAcc2').textContent=acc;
 document.getElementById('sN').textContent=st.n;
 document.getElementById('sStreak').textContent=st.streak;document.getElementById('sStreak2').textContent=st.streak;
 document.getElementById('sBest').textContent=st.best;
}
function table(){
 const code={H:'H',S:'S',D:'D',P:'Sp',R:'Su'};
 const head='<tr><th></th>'+UP.map(d=>`<th>${lbl(d)}</th>`).join('')+'</tr>';
 const row=(id,name,c)=>`<tr><th>${name}</th>`+UP.map(d=>{const a=STRAT[c+':'+d];return`<td class="${a}" id="${id}-${d}" data-c="${c}" data-d="${d}" tabindex="0" role="button" aria-label="${c.startsWith('hard:7')?'Harte 5 bis 7':name} gegen ${lbl(d)} spielen">${code[a]}</td>`}).join('')+'</tr>';
 const sep=t=>`<tr class="sep"><th colspan="11">${t}</th></tr>`;
 let h='<thead>'+head+'</thead><tbody>'+sep('Harte Hände');
 h+=row('hard-low','5–7','hard:7');
 for(let t=8;t<=17;t++)h+=row('hard-'+t,t===17?'17+':t,'hard:'+t);
 h+=sep('Soft-Hände');for(let x=2;x<=9;x++)h+=row('soft-'+x,'A,'+x,'soft:'+x);
 h+=sep('Paare');for(let p=2;p<=11;p++)h+=row('pair-'+p,lbl(p)+','+lbl(p),'pair:'+p);
 document.getElementById('tbl').innerHTML=h+'</tbody>';
 document.getElementById('tnote').textContent=`Berechnet für deine Regeln: ${rulesSum()}. Spalten = Dealer-Karte. Tippe auf ein Feld, um genau diese Hand zu spielen. Das Feld zur aktuellen Hand wird nach deiner Antwort weiß umrandet.`;
 document.getElementById('legR').hidden=!R.sur;
}
function hl(h){
 document.querySelectorAll('td.hl').forEach(e=>e.classList.remove('hl'));
 if(!h)return;let id;
 if(h.t==='hard')id=h.tot<8?'hard-low':'hard-'+Math.min(17,h.tot);else if(h.t==='soft')id='soft-'+h.x;else id='pair-'+h.p;
 const c=document.getElementById(id+'-'+h.d);if(c)c.classList.add('hl');
}
/* ---- Hausvorteil anzeigen ---- */
const hePct=v=>Math.abs(v*100).toFixed(2).replace('.',',')+' %';
function heLevel(v){v*=100;return v<0?['g','Vorteil für dich']:v<0.5?['g','sehr gut']:v<1?['y','ordentlich']:v<2?['o','schlecht']:['r','sehr schlecht']}
function heUI(){
 const[lv]=heLevel(HE),lb=HE<0?'Spielervorteil':'Hausvorteil',pl=document.getElementById('placard');
 pl.className='placard lv-'+lv;
 document.getElementById('heLbl').textContent=lb;
 document.getElementById('heVal').textContent=hePct(HE);
 pl.setAttribute('aria-label',`${lb} ${hePct(HE)} – Tischregeln öffnen`);
}
function heHTML(){
 const[lv,word]=heLevel(HE),pos=Math.min(100,Math.max(0,(HE*100+0.5)/3*100));
 const eur=Math.abs(HE*100).toFixed(2).replace('.',',')+' $';
 const txt=HE<0?`Mit perfekter Basic Strategy gewinnst du hier auf lange Sicht im Schnitt <b>${eur}</b> pro 100 $ Einsatz – ${word}.`:`Mit perfekter Basic Strategy verlierst du im Schnitt <b>${eur}</b> pro 100 $ Einsatz – ${word}.`;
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
   el.className=Math.abs(d)<0.005?'eq':d>0?'up':'dn';el.textContent=(Math.abs(d)<0.005?'±':d>0?'+':'−')+a+' %'}
  setTimeout(step,0);
 };
 setTimeout(step,0);
}
function rulesUI(){
 document.getElementById('rsum').textContent=rulesSum();
 document.getElementById('rulesForm').innerHTML=heHTML()+RULES.filter(g=>!g.show||g.show()).map(g=>`<fieldset class="seg"><legend>${g.t}</legend><div>${g.o.map((o,i)=>`<button type="button" data-k="${g.k}" data-i="${i}" aria-pressed="${R[g.k]===o[0]}">${o[1]}<small data-k="${g.k}" data-i="${i}"></small></button>`).join('')}</div></fieldset>`).join('')
  +`<p class="rnote">Strategietabelle, richtige Antworten, Hausvorteil und alle Wahrscheinlichkeiten werden aus diesen Regeln neu berechnet. Der Hausvorteil ist eine Näherung: Erneutes Splitten ist nicht eingerechnet, daher liegt er etwa 0,05 % über üblichen Tabellenwerten.</p><button type="button" class="reset" id="rdef">Standardregeln wiederherstellen</button>`;
}
function applyRules(){
 try{localStorage.setItem('bjrules',JSON.stringify(R))}catch(e){}
 buildStrat();HE=houseEdge();table();rulesUI();heUI();feltUI();if(phase==='bet'){renderTable();buttons()}calcDeltas();
}
document.getElementById('placard').addEventListener('click',()=>{
 const box=document.getElementById('rulesBox');box.open=true;
 const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;box.scrollIntoView({behavior:rm?'auto':'smooth',block:'start'});
});
document.getElementById('rulesForm').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='rdef'){R=Object.assign({},DEF);applyRules();return}
 const g=RULES.find(x=>x.k===b.dataset.k);if(!g)return;
 R[g.k]=g.o[+b.dataset.i][0];applyRules();
});
const tblEl=document.getElementById('tbl');
tblEl.addEventListener('click',e=>{const c=e.target.closest('td[data-c]');if(c)playCell(c.dataset.c,+c.dataset.d)});
tblEl.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('td[data-c]')){e.preventDefault();e.stopPropagation();playCell(e.target.dataset.c,+e.target.dataset.d)}});
document.getElementById('acts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)act(b.dataset.a)});
document.getElementById('modes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;mode=b.dataset.m;document.querySelectorAll('#modes button').forEach(x=>x.setAttribute('aria-pressed',x===b));
 if(phase==='bet'){const n=document.getElementById('note');n.className='note';n.textContent=round?'Ab der nächsten Hand: '+MODE_TXT[mode]:'';if(!round)renderTable()}});
document.getElementById('dealBtn').onclick=()=>{newRound();window.scrollTo({top:0,behavior:RM()?'auto':'smooth'})};
document.getElementById('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c||phase!=='bet'||bank.bal<MIN_BET)return;
 bank.bet=Math.min(capBet(),bank.bet+ +c.dataset.add);saveBank();betUI()});
document.getElementById('betClr').onclick=()=>{if(phase!=='bet')return;bank.bet=0;saveBank();betUI()};
document.getElementById('refill').onclick=document.getElementById('refill2').onclick=refill;
document.getElementById('reset').onclick=()=>{st={n:0,ok:0,streak:0,best:0,miss:[]};save();stats()};
document.getElementById('statPl').onclick=()=>{const box=document.getElementById('statBox');box.open=true;box.scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})};
document.getElementById('hres').addEventListener('click',e=>{if(e.target.closest('#toFb'))document.getElementById('fb').scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})});
document.addEventListener('keydown',e=>{
 if(e.target.closest&&e.target.closest('#rulesForm,#tbl,button,summary'))return;
 const k=e.key.toUpperCase();
 if('HSDPR'.includes(k)&&k.length===1)act(k);
 else if((e.key===' '||e.key==='Enter')&&phase==='bet'){e.preventDefault();newRound();window.scrollTo(0,0)}
});
buildStrat();HE=houseEdge();table();rulesUI();heUI();feltUI();stats();bankUI();renderTable();buttons();calcDeltas();
