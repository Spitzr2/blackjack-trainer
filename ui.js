/* Blackjack Strategie-Trainer – Spiel und Anzeige (nutzt engine.js und texte.js, startet die App) */
/* ---- Spiel ---- */
const SU=['♠','♥','♦','♣'];
const rs=()=>SU[Math.random()*4|0];
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const tenFace=()=>['10','B','D','K'][rnd(0,3)];
const face=v=>v===11?'A':v===10?tenFace():String(v);
function mkHard(){for(;;){const a=rnd(2,10),b=rnd(2,10);if(a!==b&&a+b>=5&&a+b<=17)return{t:'hard',c:[a,b],tot:a+b}}}
function mkSoft(){const x=rnd(2,9);return{t:'soft',c:[11,x],x}}
function mkPair(){const p=rnd(2,11);return{t:'pair',c:[p,p],p}}
let mode='all',cur=null,done=false;
let st={n:0,ok:0,streak:0,best:0,miss:[]};
try{const s=JSON.parse(localStorage.getItem('bjst'));if(s&&typeof s.n==='number')st=Object.assign(st,s)}catch(e){}
const save=()=>{try{localStorage.setItem('bjst',JSON.stringify(st))}catch(e){}};
const key=h=>cls(h)+':'+h.d;
function fromKey(k){const[t,v,d]=k.split(':');const n=+v;let h;
 if(t==='hard'){let x=Math.min(10,Math.max(2,n-2)),y=n-x;if(x===y){x--;y++}h={t,c:[x,y],tot:n}}
 else if(t==='soft')h={t,c:[11,n],x:n};else h={t,c:[n,n],p:n};h.d=+d;return h}
function mkHardTotal(t){for(;;){const a=rnd(2,10),b=t-a;if(b>=2&&b<=10&&a!==b)return{t:'hard',c:[a,b],tot:t}}}
function playCell(c,d){
 const[t,v]=c.split(':');const n=+v;let h;
 if(t==='hard')h=mkHardTotal(v==='7'&&c==='hard:7'&&Math.random()<.67?rnd(5,7):n);
 else if(t==='soft')h={t,c:[11,n],x:n};else h={t,c:[n,n],p:n};
 h.d=d;h.ans=stratFor(h);h.suits=[rs(),rs(),rs()];
 cur=h;done=false;render();
 document.getElementById('note').textContent='Aus der Strategietabelle gewählt';
 const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;window.scrollTo({top:0,behavior:rm?'auto':'smooth'});
}
function deal(){
 let h;
 if(mode==='miss'&&st.miss.length)h=fromKey(st.miss[rnd(0,st.miss.length-1)]);
 else{const m=mode==='all'||mode==='miss'?['hard','hard','soft','pair'][rnd(0,3)]:mode;
  h=m==='hard'?mkHard():m==='soft'?mkSoft():mkPair();h.d=UP[rnd(0,9)];}
 h.ans=stratFor(h);
 h.suits=[rs(),rs(),rs()];
 cur=h;done=false;render();
}
function cardHTML(v,s){const f=face(v),r=s==='♥'||s==='♦',fc=['B','D','K'].includes(f);
 return`<div class="card${r?' r':''}"><span class="cx tl">${f}<i>${s}</i></span><div class="pip${fc?' face':''}">${fc?`<span>${f}</span>`:s}</div></div>`}
const backHTML=()=>'<div class="card back" aria-label="verdeckte Karte"></div>';
const ICO={H:'<path d="M12 5v14M5 12h14"/>',S:'<path d="M6 12h12"/><path d="M6 7h12M6 17h12" opacity=".5"/>',D:'<path d="M5 8l6 8M11 8l-6 8"/><path d="M14 9.5a2.5 2.5 0 015 0c0 2-5 3.5-5 6.5h5"/>',P:'<path d="M12 20v-6M12 14L6 6M12 14l6-8"/><path d="M4 9V5h4M20 9V5h-4"/>',R:'<path d="M6 6l12 12M18 6L6 18"/>'};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
function totBadge(h){
 if(h.t==='hard')return`<div class="tot">${h.tot}</div>`;
 if(h.t==='soft')return`<div class="tot soft">${1+h.x}/${11+h.x}</div>`;
 return h.p===11?'<div class="tot soft">2/12</div>':`<div class="tot">${h.p*2}</div>`;
}
function resetBtns(h){
 const acts=document.getElementById('acts');acts.className='acts';
 acts.querySelectorAll('button').forEach(b=>{const k=b.dataset.a;b.className=k;b.innerHTML=(k==='R'?'':icon(k))+`<span class="bn">${BN[k]}</span>`;
  const ok=avail(h,k);if(!ok)b.classList.add('off');b.setAttribute('aria-disabled',String(!ok));
  if(k==='R')b.hidden=!R.sur});
}
function render(){
 const h=cur;
 h.bet=tableBet();
 const dl=document.getElementById('dealer'),pl=document.getElementById('player');
 dl.innerHTML=cardHTML(h.d,h.suits[0])+backHTML();dl.removeAttribute('data-n');
 pl.className='hand';pl.removeAttribute('data-n');
 pl.innerHTML='<div class="ring"></div>'+cardHTML(h.c[0],h.suits[1])+cardHTML(h.c[1],h.suits[2])+totBadge(h)+chipHTML(h.bet);
 document.getElementById('seat').textContent='Dealer';
 document.getElementById('hres').innerHTML='';
 document.getElementById('total').textContent=handName(h)+' gegen Dealer '+lbl(h.d);
 document.getElementById('note').textContent=mode==='miss'&&!st.miss.length?'Noch keine Fehler gespeichert – du bekommst zufällige Hände':h.bet?'':'Konto leer – diese Hand läuft ohne Einsatz. Unten beim Einsatz kannst du neu aufladen.';
 bankUI();
 document.getElementById('paytxt').textContent='BLACKJACK ZAHLT '+PAY[R.bj].toUpperCase();
 document.getElementById('felttxt').textContent=R.h17?'DEALER ZIEHT BIS 16 UND AUF SOFT 17':'DEALER ZIEHT BIS 16 · STEHT AUF ALLEN 17';
 resetBtns(h);
 document.getElementById('next').classList.remove('on');
 const fb=document.getElementById('fb');fb.hidden=true;fb.innerHTML='';
 hl(null);
}
function answer(a){
 if(done||!cur||!avail(cur,a))return;
 done=true;const ok=a===cur.ans,k=key(cur);
 st.n++;if(ok){st.ok++;st.streak++;st.best=Math.max(st.best,st.streak);st.miss=st.miss.filter(x=>x!==k)}
 else{st.streak=0;if(!st.miss.includes(k))st.miss.push(k);if(st.miss.length>60)st.miss.shift()}
 save();stats();
 const{r,X}=evaluate(cur),best=bestOf(r);
 const eur=v=>(v>=0?'+':'−')+Math.abs(v*100).toFixed(0)+' $';
 const acts=document.getElementById('acts');acts.className='acts done';
 acts.querySelectorAll('button').forEach(b=>{const kk=b.dataset.a,o=r[kk];
  if(kk===best)b.classList.add('best');if(kk===a)b.classList.add('pick');
  if(!o)return;
  if(kk==='R')b.innerHTML=`<span class="bn">${BN[kk]}</span><span class="be">${eur(o.ev)}</span><span class="bs">½ Einsatz zurück</span>`;
  else b.innerHTML=`<span class="bn">${BN[kk]}</span><span class="be">${eur(o.ev)}</span><span class="bs">Gew. ${pc(o.w)}</span><span class="bs">Verl. ${pc(o.l)}</span>`;});
 const fb=document.getElementById('fb');fb.className='fb '+(ok?'ok':'no');
 const w=why(cur,X,r);
 const o=playOut(cur,a),B=cur.bet,net=B?settle(o,B):0;
 if(B){bank.bal=Math.round((bank.bal+net)*100)/100;saveBank();bankUI();flashDelta(net)}
 showOutcome(o,B);
 fb.innerHTML=`<div class="fbh"><span class="ic" aria-hidden="true">${ok?'✓':'✕'}</span><div><span class="vd">${ok?'Richtig!':'Falsch – richtig ist '+N[cur.ans]}</span><span class="ctx">${handName(cur)} gegen Dealer ${lbl(cur.d)} · du: ${N[a]}</span></div></div><div class="fbb">${outcomeHTML(o,B,net,ok)}<p class="ex">${w.ex}</p><p class="tip">${w.tip.replace(/^Merksatz bei deinen Regeln – /,'')}</p>${evHTML(cur,a,r,X)}</div>`;
 fb.hidden=false;
 document.getElementById('next').classList.add('on');
 hl(cur);
 const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 fb.scrollIntoView({behavior:rm?'auto':'smooth',block:'start'});
}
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
/* ---- Konto und Einsatz ----
   Der Einsatz wird einmal gewählt und gilt für jede weitere Hand, bis man ihn über den Einsatz-Knopf
   in der Aktionsleiste ändert. Jede Hand wird mit echten Zufallskarten ausgespielt (playOut) und abgerechnet.
   Gespeichert in localStorage 'bjbank' ({bal, bet}). */
const MIN_BET=5,MAX_BET=500,START_BAL=1000;
let bank={bal:START_BAL,bet:25};
try{const s=JSON.parse(localStorage.getItem('bjbank'));if(s&&typeof s.bal==='number'&&typeof s.bet==='number')bank={bal:s.bal,bet:s.bet}}catch(e){}
bank.bet=Math.min(MAX_BET,Math.max(MIN_BET,Math.round(bank.bet)||MIN_BET));
const saveBank=()=>{try{localStorage.setItem('bjbank',JSON.stringify(bank))}catch(e){}};
const num=v=>v.toLocaleString('de-DE',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const money=v=>num(v)+'\u00a0$';
const smoney=v=>(v>0?'+':v<0?'−':'±')+money(Math.abs(v));
const tableBet=()=>bank.bal>=MIN_BET?Math.min(bank.bet,bank.bal):0; /* Einsatz für die nächste Hand */
const capBet=()=>Math.min(MAX_BET,Math.floor(bank.bal));
const chipCls=v=>v>=500?'c500':v>=100?'c100':v>=25?'c25':'c5';
const chipHTML=v=>v?`<div class="chip betchip ${chipCls(v)}" aria-label="Einsatz ${money(v)}">${num(v)}</div>`:'';
/* Geld pro Hand: zusätzliche Einsätze (Double, zweite Split-Hand) nur, soweit das Konto reicht ("for less") */
function settle(o,B){
 let free=bank.bal-B,net=0;
 const take=v=>{const t=Math.max(0,Math.min(v,free));free-=t;return t};
 o.hands.forEach((x,i)=>{
  const base=i===0?B:take(B);x.bet=base+(x.stake===2?take(base):0);
  x.net=x.res==='win'?x.bet:x.res==='push'?0:x.res==='sur'?-base/2:x.res==='dbj'&&R.obo?-base:-x.bet;
  net+=x.net});
 return net;
}
const RES={win:'Gewonnen',push:'Push',lose:'Verloren',bust:'Überkauft',sur:'Aufgegeben',dbj:'Dealer-Blackjack'};
const dealerTxt=o=>o.dbj?'Blackjack':o.dt>21?'überkauft ('+o.dt+')':String(o.dt);
const delayed=(html,d)=>html.replace('<div class="card','<div style="animation-delay:'+d.toFixed(2)+'s" class="card');
function showOutcome(o,B){
 const dl=document.getElementById('dealer'),pl=document.getElementById('player');let d=0;
 if(o.hands.length===1){
  const x=o.hands[0];pl.querySelector('.tot')?.remove();
  for(const c of x.cs.slice(2)){[...pl.querySelectorAll('.card')].pop().insertAdjacentHTML('afterend',delayed(cardHTML(c,rs()),d));d+=.15} /* direkt hinter die letzte Karte, damit .card+.card greift */
  pl.dataset.n=Math.min(5,x.cs.length);
  const ch=pl.querySelector('.betchip');if(ch&&x.bet!==B)ch.outerHTML=chipHTML(x.bet);
 }else{
  pl.className='hand split';
  pl.innerHTML='<div class="ring"></div>'+o.hands.map((x,i)=>`<div class="sub" data-n="${Math.min(5,x.cs.length)}">`+x.cs.map((c,j)=>{const h=delayed(cardHTML(c,j===0?cur.suits[1+i]:rs()),d);d+=.12;return h}).join('')+'</div>').join('');
 }
 dl.querySelector('.back').outerHTML=delayed(cardHTML(o.dc[1],rs()),d);d+=.2;
 for(const c of o.dc.slice(2)){dl.insertAdjacentHTML('beforeend',delayed(cardHTML(c,rs()),d));d+=.2}
 dl.dataset.n=Math.min(5,o.dc.length);
 document.getElementById('seat').innerHTML='Dealer · <b>'+dealerTxt(o)+'</b>';
 document.getElementById('hres').innerHTML=o.hands.map(x=>{const v=B?x.net:0,c=!B||v===0?'nul':v>0?'pos':'neg';
  return`<span class="rl ${c}">${x.res==='dbj'?'':x.tot+' · '}${RES[x.res]}${B?` <b>${smoney(v)}</b>`:''}</span>`}).join('');
}
function outcomeHTML(o,B,net,ok){
 const one=x=>`${x.res==='sur'||x.res==='dbj'?RES[x.res]:x.tot>21?'überkauft ('+x.tot+')':x.tot}${B?` <b class="${x.net>0?'pos':x.net<0?'neg':''}">${smoney(x.net)}</b>`:` – ${RES[x.res]}`}`;
 const hands=o.hands.length===1?'Du: '+one(o.hands[0]):o.hands.map((x,i)=>`Hand ${i+1}: ${one(x)}`).join(' · ');
 let small=B?`Kontostand jetzt ${money(bank.bal)}.`:'Diese Hand lief ohne Einsatz.';
 if(B&&!ok&&net>0)small+=' Glück gehabt – trotz des falschen Zugs gewonnen. Auf Dauer kostet dieser Zug aber Geld.';
 else if(B&&ok&&net<0)small+=' Pech – der Zug war richtig, die Karten nicht. Auf lange Sicht zahlt sich der richtige Zug aus.';
 return`<p class="outc">${hands} · Dealer: ${dealerTxt(o)}<small>${small}</small></p>`;
}
function flashDelta(v){
 const e=document.getElementById('bdelta');e.className='';void e.offsetWidth;
 e.textContent=smoney(v);e.className='show '+(v>0?'pos':v<0?'neg':'nul');
}
function bankUI(){
 document.getElementById('bal').textContent=money(bank.bal);
 const ok=bank.bal>=MIN_BET,b=document.getElementById('betBtn'),v=cur&&!done?cur.bet:tableBet();
 document.getElementById('betVal').textContent=ok||v?money(v):'Konto leer';
 b.classList.toggle('empty',!ok&&!v);
 b.setAttribute('aria-label',`Einsatz ${ok||v?money(v):'– Konto leer'}, ändern`);
}
function updateTableChip(){
 if(!cur||done)return;cur.bet=tableBet();
 const pl=document.getElementById('player');pl.querySelector('.betchip')?.remove();pl.insertAdjacentHTML('beforeend',chipHTML(cur.bet));
 document.getElementById('note').textContent=cur.bet?'':'Konto leer – diese Hand läuft ohne Einsatz. Unten beim Einsatz kannst du neu aufladen.';
}
let tmpBet=0;
function sheetUI(){
 const cap=capBet();
 document.getElementById('betEdit').textContent=money(tmpBet);
 document.querySelectorAll('#chips .chip').forEach(c=>c.setAttribute('aria-disabled',String(tmpBet>=cap)));
 document.getElementById('betOk').disabled=tmpBet<MIN_BET;
 document.getElementById('betNote').textContent=bank.bal<MIN_BET
  ?`Dein Konto reicht nicht mehr für den Mindesteinsatz von ${money(MIN_BET)}.`
  :`Tischlimit ${money(MIN_BET)} bis ${money(MAX_BET)}${cap<MAX_BET?`, mit deinem Konto höchstens ${money(cap)}`:''}. Der Einsatz bleibt für alle weiteren Hände gleich, bis du ihn hier änderst.`;
 document.getElementById('refill').hidden=bank.bal>=MIN_BET;
}
function openSheet(on){
 const sh=document.getElementById('betSheet');sh.hidden=!on;
 document.getElementById('betBtn').setAttribute('aria-expanded',String(on));
 if(on){tmpBet=Math.min(bank.bet,capBet());if(tmpBet<MIN_BET)tmpBet=0;sheetUI()}
}
function refill(){bank.bal=START_BAL;saveBank();updateTableChip();bankUI();if(!document.getElementById('betSheet').hidden)openSheet(true)}
document.getElementById('betBtn').onclick=()=>openSheet(document.getElementById('betSheet').hidden);
document.getElementById('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;tmpBet=Math.min(capBet(),tmpBet+ +c.dataset.add);sheetUI()});
document.getElementById('betClr').onclick=()=>{tmpBet=0;sheetUI()};
document.getElementById('betMin').onclick=()=>{tmpBet=Math.min(MIN_BET,capBet());sheetUI()};
document.getElementById('betMax').onclick=()=>{tmpBet=capBet();sheetUI()};
document.getElementById('betOk').onclick=()=>{if(tmpBet<MIN_BET)return;bank.bet=tmpBet;saveBank();updateTableChip();bankUI();openSheet(false)};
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
 buildStrat();HE=houseEdge();table();rulesUI();heUI();deal();calcDeltas();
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
document.getElementById('acts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)answer(b.dataset.a)});
document.getElementById('modes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;mode=b.dataset.m;document.querySelectorAll('#modes button').forEach(x=>x.setAttribute('aria-pressed',x===b));deal()});
document.getElementById('next').onclick=()=>{deal();window.scrollTo(0,0)};
document.getElementById('reset').onclick=()=>{st={n:0,ok:0,streak:0,best:0,miss:[]};save();stats()};
document.getElementById('refill').onclick=document.getElementById('refill2').onclick=refill;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.getElementById('betSheet').hidden){openSheet(false);return}if(e.target.closest&&e.target.closest('#rulesForm,#tbl'))return;const k=e.key.toUpperCase();if('HSDPR'.includes(k)&&k.length===1)answer(k);else if(e.key===' '&&done){e.preventDefault();deal();window.scrollTo(0,0)}});
buildStrat();HE=houseEdge();table();rulesUI();heUI();stats();deal();calcDeltas();
