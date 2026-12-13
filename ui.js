/* Blackjack Strategie-Trainer – Spiel und Anzeige (nutzt engine.js und texte.js, startet die App) */
/* ---- Modi (Menü oben links, Variable app) ----
   'game':  Spiel wie am Tisch mit Einsatz und Konto, alle Hände echt aus dem Schuh. Zwei Varianten (vr):
            'classic' = Klassisches Blackjack, 'free' = Free Bet Blackjack (Gratis-Double/-Split, Dealer-22 = Push).
            phase 'bet' → 'play' → 'dealer' → 'bet'. Jeder Zug wird bewertet (erster Zug: Strategietabelle,
            Folgezüge: optionsAfter). Split mit Resplit bis R.rsp Hände.
   'quick': Quick Training – nur Entscheidungen, ohne Zeitdruck. Variante (qv) und Auswahl der Hände (pick) inkl. „Fehler“.
            phase 'play' (Frage) → 'shown' (richtig: kurz, dann nächste Hand; falsch: EV auf den Tasten,
            Kurz-Erklärung über „Weiter“, ausführliche Erklärung eingeklappt im Fenster „Erklärung“).
   'count': Card Counting – Zähl-Training (count.js). Der Tisch mit Count ist das Spiel mit Variante vr 'count'
            (durchgehender Schuh, Mitspieler, Versicherung, Einsatzstaffel, Abweichungen – alles in count.js, hier nur Haken).
   Jede Variante hat eigene Regeln (RS in engine.js), Strategietabelle und Hausvorteil (rulesCalc, useVar).
   Weitere Bereiche (Regeln, Tabelle, Statistik, Info) sind Fenster von unten (Sheets, openSheet);
   am Desktop stehen Auswertung und Strategietabelle fest rechts neben dem Tisch. */
const SU=['♠','♥','♦','♣'];
const SUIT_NAME={'♠':'Pik','♥':'Herz','♦':'Karo','♣':'Kreuz'},FACE_NAME={A:'Ass',B:'Bube',D:'Dame',K:'König'};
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
const APPS=['game','quick','count','learn'],PICKS=['all','hard','soft','pair','miss'];
const VARS=['classic','free','count'],VAR_NAME={classic:'Klassisch',free:'Free Bet',count:'Counting'};
const APP_NAME={quick:'Quick Training',count:'Card Counting'};
let app='game',pick='all',vr='classic',qv='classic',cm='drill',phase='bet',round=null,nd=0;
let LX=null; /* laufende Lektion aus dem Lernpfad (lern.js), sonst null */
try{const s=JSON.parse(localStorage.getItem('bjmode'));if(s){if(APPS.includes(s.app))app=s.app;if(PICKS.includes(s.pick))pick=s.pick;
 if(VARS.includes(s.vr))vr=s.vr;if(VARS.includes(s.qv))qv=s.qv;if(s.cm==='table')cm='table'}}catch(e){}
/* cm = zuletzt genutzter Teil von Card Counting ('drill' = Zähl-Training, 'table' = am Tisch) */
const saveMode=()=>{if(LX)return;try{localStorage.setItem('bjmode',JSON.stringify({app,pick,vr,qv,cm}))}catch(e){}};
/* Titel oben links (kurz, passt aufs Handy) und Unterzeile */
const appName=()=>app==='learn'?['Lernpfad',lvSub()]:app==='game'?(vr==='count'?['Card Counting','Am Tisch · Hi-Lo']:[vr==='free'?'Free Bet':'Klassisch','Blackjack-Tisch']):app==='quick'?['Quick Training','Strategie: '+VAR_NAME[qv]]:[APP_NAME[app],'Zähl-Training · Hi-Lo'];
/* aktive Variante: Spiel → vr, Quick Training → qv, Zähl-Training → count */
const curVar=()=>app==='quick'?qv:app==='game'?vr:app==='learn'?'classic':'count';
const CC=()=>app==='game'&&vr==='count'; /* Tisch mit Card Counting */
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDesk=()=>matchMedia('(min-width:1000px)').matches;
const wait=ms=>new Promise(r=>setTimeout(r,RM()?Math.min(ms,120):ms));
const toTop=()=>window.scrollTo({top:0,behavior:RM()?'auto':'smooth'});
function setNote(txt,cls){const n=$('note');n.className='note'+(cls?' '+cls:'');n.textContent=txt||''}

/* ---- Sound (im Browser erzeugt, keine Dateien; an/aus im Menü, gespeichert in 'bjsound') ---- */
let sndOn=localStorage.getItem('bjsound')!=='0',actx=null,noiseBuf=null;
function snd(type,delay=0){
 if(!sndOn)return;
 try{
  if(!actx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;actx=new C()}
  if(actx.state==='suspended')actx.resume();
  SND[type](actx.currentTime+.01+delay);
 }catch(e){}
}
function tone(t,f,d,type='sine',v=.15,f2){
 const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
 if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g).connect(actx.destination);o.start(t);o.stop(t+d+.03);
}
function noise(t,d,f,v=.3){
 if(!noiseBuf){noiseBuf=actx.createBuffer(1,actx.sampleRate*.3|0,actx.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 const s=actx.createBufferSource(),bp=actx.createBiquadFilter(),g=actx.createGain();
 s.buffer=noiseBuf;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=.9;
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(bp).connect(g).connect(actx.destination);s.start(t);s.stop(t+d+.03);
}
const SND={
 card:t=>noise(t,.07,2800,.32),
 flip:t=>noise(t,.1,1700,.28),
 chip:t=>{tone(t,2900,.05,'triangle',.07);tone(t+.04,3500,.07,'triangle',.05)},
 win:t=>{tone(t,660,.14,'triangle',.11);tone(t+.1,880,.16,'triangle',.11);tone(t+.2,1320,.3,'triangle',.09)},
 bj:t=>[660,880,1100,1320].forEach((f,i)=>tone(t+i*.08,f,.24,'triangle',.1)),
 lose:t=>tone(t,330,.32,'sine',.12,210),
 push:t=>tone(t,520,.18,'sine',.08),
 ok:t=>tone(t,1250,.09,'sine',.08),
 no:t=>tone(t,200,.22,'square',.045,150)
};
function sndUI(){$('sndBtn').setAttribute('aria-checked',String(sndOn));$('sndTxt').textContent=sndOn?'Sound an':'Sound aus'}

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
/* jeder Fehler gehört zu einer Variante (v; alte Einträge ohne v = klassisch) */
const missV=e=>e.v||'classic';
const findMiss=k=>st.miss.find(x=>x.k===k&&missV(x)===curVar());
function missWrong(k){let e=findMiss(k);if(!e){e={k,v:curVar()};st.miss.push(e);if(st.miss.length>80)st.miss.shift()}e.c=0;e.due=st.n+MISS_GAP[0]}
/* zählt nur, wenn die Hand fällig war oder gezielt aus der Fehlerliste kam */
function missRight(k,served){const e=findMiss(k);if(!e||(!served&&e.due>st.n))return;
 e.c++;if(e.c>=MISS_DONE)st.miss=st.miss.filter(x=>x!==e);else e.due=st.n+MISS_GAP[e.c]}
const missOf=v=>st.miss.filter(e=>missV(e)===v);
const dueMiss=()=>missOf(curVar()).filter(e=>e.due<=st.n);

/* ---- Konto und Einsatz (nur im Spiel) ----
   Der Einsatz bleibt für die nächste Hand liegen. Die Leiste zeigt ihn eingeklappt neben „Austeilen“;
   Antippen klappt Chips, Zurück, ½, 2× und Löschen auf. Beim Austeilen wird er vom Konto abgezogen;
   Double und Split brauchen weiteres Geld (sonst "for less").
   Gespeichert in 'bjbank' ({bal, bet}); Geld auf dem Tisch zählt dabei zum Konto. Kontoverlauf in 'bjhist'. */
const MIN_BET=5,MAX_BET=500,START_BAL=1000;
let bank={bal:START_BAL,bet:25},betHist=[];
try{const s=JSON.parse(localStorage.getItem('bjbank'));if(s&&typeof s.bal==='number'&&typeof s.bet==='number')bank={bal:s.bal,bet:s.bet}}catch(e){}
bank.bet=Math.min(MAX_BET,Math.max(MIN_BET,Math.round(bank.bet)||MIN_BET));
let balHist=[];
try{const s=JSON.parse(localStorage.getItem('bjhist'));if(Array.isArray(s))balHist=s.filter(x=>typeof x==='number')}catch(e){}
function pushHist(v){balHist.push(Math.round(v*100)/100);if(balHist.length>300)balHist=balHist.slice(-300);try{localStorage.setItem('bjhist',JSON.stringify(balHist))}catch(e){}}
const onTable=()=>app==='game'&&phase!=='bet'&&round?round.hands.reduce((a,h)=>a+h.base+h.extra,0):0;
const saveBank=()=>{try{localStorage.setItem('bjbank',JSON.stringify({bal:Math.round((bank.bal+onTable())*100)/100,bet:bank.bet}))}catch(e){}};
const num=v=>v.toLocaleString('de-DE',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2});
const money=v=>num(v)+' $';
const smoney=v=>(v>0?'+':v<0?'−':'±')+money(Math.abs(v));
const capBet=()=>Math.min(MAX_BET,Math.floor(bank.bal));
const tableBet=()=>bank.bal>=MIN_BET&&bank.bet>=MIN_BET?Math.min(bank.bet,capBet()):0;
const chipCls=v=>v>=500?'c500':v>=100?'c100':v>=25?'c25':v>=5?'c5':'c1';
function bankUI(){$('bal').textContent=money(bank.bal)}
let dTimer=0;
function flashDelta(v){
 const e=$('balLbl');clearTimeout(dTimer);
 e.textContent=smoney(v);e.className=v>0?'pos':v<0?'neg':'nul';
 dTimer=setTimeout(()=>{e.textContent='Konto';e.className=''},2800);
}
function setBet(v){
 if(app!=='game'||phase!=='bet'||bank.bal<MIN_BET)return;
 v=Math.max(0,Math.min(capBet(),v));if(v===bank.bet)return;
 betHist.push(bank.bet);if(betHist.length>30)betHist.shift();
 bank.bet=v;saveBank();snd('chip');betUI(true);
}
function setEdit(o){$('betEdit').hidden=!o;$('betToggle').setAttribute('aria-expanded',String(o))}
function betUI(bump){
 const broke=bank.bal<MIN_BET,b=tableBet(),cap=capBet();
 $('dealBtn').disabled=!broke&&!b;
 $('dealTxt').textContent=broke?'Ohne Einsatz austeilen':b?'Austeilen':'Einsatz setzen';
 $('dealSub').textContent=broke?'Konto leer':!b?`Chips antippen · ${money(MIN_BET)}–${money(MAX_BET)}`:b<bank.bet?'Mehr ist nicht auf dem Konto':'';
 $('betAmt').textContent=broke?'–':money(b);
 $('betToggle').disabled=broke;
 document.querySelectorAll('#chips .chip').forEach(c=>c.setAttribute('aria-disabled',String(broke||bank.bet>=cap)));
 const dis=(id,x)=>{$(id).disabled=x};
 dis('betUndo',broke||!betHist.length);dis('betClr',broke||!bank.bet);
 dis('betHalf',broke||bank.bet<=MIN_BET);dis('betDbl',broke||!bank.bet||bank.bet>=cap);
 $('refill').hidden=!broke;
 if(!b&&!broke)setEdit(true);
 if(broke)setEdit(false);
 ccBetUI();
 if(!round)renderTable(bump);
}
function refill(){bank.bal=START_BAL;pushHist(START_BAL);saveBank();bankUI();if(app==='game'&&phase==='bet')betUI();chartUI()}

/* ---- Karten ----
   Zahlenkarten mit echter Symbol-Anordnung, Wert in beiden Ecken, Bildkarten mit eigener Grafik.
   Neue Karten kommen aus dem Kartenschuh (Spiel) bzw. von oben (Quick Training); die Hole Card wird umgedreht. */
const PIPS={2:[[50,20],[50,80,1]],3:[[50,20],[50,50],[50,80,1]],4:[[34,20],[66,20],[34,80,1],[66,80,1]],
 5:[[34,20],[66,20],[50,50],[34,80,1],[66,80,1]],6:[[34,20],[66,20],[34,50],[66,50],[34,80,1],[66,80,1]],
 7:[[34,20],[66,20],[50,35],[34,50],[66,50],[34,80,1],[66,80,1]],8:[[34,20],[66,20],[50,35],[34,50],[66,50],[50,65,1],[34,80,1],[66,80,1]],
 9:[[34,19],[66,19],[34,39],[66,39],[50,50],[34,61,1],[66,61,1],[34,81,1],[66,81,1]],
 10:[[34,19],[66,19],[50,30],[34,40],[66,40],[34,60,1],[66,60,1],[50,70,1],[34,81,1],[66,81,1]]};
const EMBLEM={
 K:'<path d="M4 16.5l1.6-9.5 4.2 4.6L12 4l2.2 7.6 4.2-4.6 1.6 9.5z"/><rect x="4" y="17.3" width="16" height="2.6" rx="1"/><circle cx="12" cy="3.6" r="1.3"/>',
 D:'<path d="M5.5 16.5C5.5 10.5 8.5 7 12 5.5c3.5 1.5 6.5 5 6.5 11z"/><circle cx="12" cy="3.8" r="1.5"/><circle cx="8.6" cy="12.4" r=".9"/><circle cx="15.4" cy="12.4" r=".9"/><rect x="5" y="17.3" width="14" height="2.6" rx="1"/>',
 B:'<path d="M4.5 16.5c1-4 3.8-7 7.5-7s6.5 3 7.5 7z"/><path d="M12 9.5c1.2-3.4 3.8-5.6 7.5-6.5-.8 3.4-3 5.9-6.2 7.2"/><rect x="4" y="17.3" width="16" height="2.6" rx="1"/>'
};
const cardName=c=>SUIT_NAME[c.s]+' '+(FACE_NAME[c.f]||c.f);
function cardHTML(c,cl='',style=''){
 const red=c.s==='♥'||c.s==='♦',fc=!!EMBLEM[c.f],ace=c.f==='A';
 const body=fc?`<div class="fc"><svg viewBox="0 0 24 21" aria-hidden="true">${EMBLEM[c.f]}</svg><b>${c.f}</b><i class="a">${c.s}</i><i class="b">${c.s}</i></div>`
  :ace?'':`<div class="pips">${PIPS[+c.f].map(([x,y,f])=>`<i${f?' class="f"':''} style="left:${x}%;top:${y}%">${c.s}</i>`).join('')}</div>`;
 return`<div class="card${red?' r':''}${ace?' ace':''}${cl}"${style} role="img" aria-label="${cardName(c)}"><span class="cx tl" aria-hidden="true">${c.f}<i>${c.s}</i></span>${body}<div class="pip1" aria-hidden="true">${c.s}</div><span class="cx br" aria-hidden="true">${c.f}<i>${c.s}</i></span></div>`;
}
let newCards=0;
const dly=()=>{const q=round&&round.quick,d=nd++*(q?.05:.14);newCards++;if(!q)snd('card',d);return` style="animation-delay:${d.toFixed(2)}s"`};
function cardsHTML(cs,hide=-1){return cs.map((c,i)=>{
 if(i===hide){const n=!c.bs;c.bs=true;return`<div class="card back${n?' new':''}"${n?dly():''} role="img" aria-label="verdeckte Karte"></div>`}
 if(c.flipIn){c.flipIn=false;c.shown=true;return cardHTML(c,' flipin')}
 const n=!c.shown;c.shown=true;return n?cardHTML(c,' new',dly()):cardHTML(c)}).join('')}
/* Breite einer Kartenreihe in Kartenbreiten (für Summen-Kreis und Chips daneben) */
const rowW=n=>n<=1?1:n===2?1.86:1+(n-1)*(n===3?.6:n===4?.5:.4);
/* neue Karten fliegen aus dem Kartenschuh */
function flyFromShoe(){
 const shoe=$('shoe');if(!shoe.offsetParent||RM())return;
 const s=shoe.getBoundingClientRect(),sx=s.left+s.width/2,sy=s.top+20;
 document.querySelectorAll('#board .card.new').forEach(c=>{
  const p=c.offsetParent;if(!p)return;const r=p.getBoundingClientRect();
  const cx=r.left+c.offsetLeft+c.offsetWidth/2,cy=r.top+c.offsetTop+c.offsetHeight/2;
  c.style.setProperty('--fx',(sx-cx).toFixed(0)+'px');c.style.setProperty('--fy',(sy-cy).toFixed(0)+'px');c.style.setProperty('--fo','1');
 });
}

/* ---- Chips auf dem Tisch ----
   Stapel aus 500/100/25/5 (Rest grau). Nach der Abrechnung: verlorene Chips wandern zum Dealer,
   Gewinne kommen vom Dealer dazu (Animation nur beim ersten Zeichnen). */
/* cl ' free': Gratis-Einsatz bei Free Bet (goldene Chips) */
function stackHTML(v,cl=''){
 const chips=[],fr=cl.includes('free');let rest=Math.round(v*100)/100;
 for(const d of[500,100,25,5])while(rest>=d&&chips.length<7){chips.push(d);rest=Math.round((rest-d)*100)/100}
 if(rest>0&&chips.length<8)chips.push(1);
 return`<div class="stack${cl}" style="--n:${chips.length}" role="img" aria-label="${fr?'Gratis-Einsatz':'Chips'} ${money(v)}">${chips.map((d,i)=>`<i class="chip ${fr?'cf':chipCls(d)}" style="--i:${i}"></i>`).join('')}<span class="amt">${fr?'frei ':''}${num(v)}</span></div>`;
}
/* Einsatz einer Hand: base/extra = echtes Geld (Grundeinsatz, Double), fb/fx = Gratis-Einsatz (Free Bet: Split, Double) */
const freeOf=hd=>(hd.fb||0)+(hd.fx||0);
function handStacks(hd){
 const stake=hd.base+hd.extra,fr=freeOf(hd);if(!stake&&!fr)return'';
 if(hd.ret===undefined)return`<div class="stacks">${stake?stackHTML(stake):''}${fr?stackHTML(fr,' free'):''}</div>`;
 const kept=Math.min(stake,hd.ret),win=Math.max(0,Math.round((hd.ret-stake)*100)/100),loss=Math.round((stake-kept)*100)/100,first=!hd.chipsDone;
 hd.chipsDone=true;
 const html=(win?stackHTML(win,first?' pay':''):'')+(kept?stackHTML(kept):'')+(loss&&first?stackHTML(loss,' lose'):'');
 return html?`<div class="stacks">${html}</div>`:'';
}

/* ---- Tisch zeichnen ---- */
function totTxt(cs){const[t,s]=handVal(vals(cs));return s>0&&t<21?`${t-10}/${t}`:String(t)}
const RES={win:'Gewonnen',push:'Push',p22:'Push (Dealer 22)',lose:'Verloren',bust:'Überkauft',sur:'Aufgegeben',dbj:'Dealer-Blackjack',bj:'Blackjack!'};
function dealerTxt(){const t=handVal(vals(round.dc))[0];return round.dbj?'Blackjack':R.fb&&t===22?'22 – Push':t>21?'überkauft ('+t+')':String(t)}
const sitName=h=>handName(h)+(h.sit?` (${h.c.length} Karten)`:'');
function dealerTot(){
 const r=round;
 if(!r.holeUp){const u=r.dc[0].v;return`<div class="tot dt" aria-label="Dealer zeigt ${lbl(u)}">${u===11?'A':u}</div>`}
 const[t]=handVal(vals(r.dc)),tt=t>=17?String(t):totTxt(r.dc);
 if(R.fb&&t===22&&r.dc.length>2)return'<div class="tot dt p22" aria-label="Dealer 22 – Push">22<small>Push</small></div>';
 return r.dbj?'<div class="tot dt bj">BJ</div>':`<div class="tot dt${t>21?' bust':''}${tt.includes('/')?' soft':''}">${tt}</div>`;
}
function renderTable(bump){
 nd=0;newCards=0;
 const dl=$('dealer'),pl=$('player'),hres=$('hres'),tot=$('total');
 if(CC())ccHUD();
 if(!round||!round.cc)$('bots').innerHTML='';
 if(!round){
  dl.innerHTML='<div class="slot"></div><div class="slot"></div>';dl.style.setProperty('--h',.93);
  pl.className='hand idle';pl.removeAttribute('data-n');pl.removeAttribute('data-hn');
  pl.innerHTML='<div class="ring"></div>'+(tableBet()?`<div class="stacks" title="Einsatz ändern">${stackHTML(tableBet(),bump?' bump':'')}</div>`:'');
  hres.innerHTML='';
  tot.textContent=bank.bal<MIN_BET?'Konto leer – du spielst ohne Einsatz':'Einsatz setzen und austeilen';return;
 }
 const r=round,playing=phase==='play';
 dl.dataset.n=Math.min(5,r.dc.length);dl.style.setProperty('--h',(rowW(r.dc.length)/2).toFixed(3));
 dl.innerHTML=cardsHTML(r.dc,r.holeUp?-1:1)+dealerTot();
 if(r.cc)$('bots').innerHTML=ccBotsHTML();
 if(r.out){pl.className='hand idle';pl.removeAttribute('data-n');pl.removeAttribute('data-hn');pl.innerHTML='<div class="ring"></div><p class="outtxt">Du setzt aus</p>';
  hres.innerHTML='';tot.textContent='Diese Runde ohne dich – zähl trotzdem mit';flyFromShoe();return}
 if(r.hands.length===1){
  const hd=r.hands[0],[t]=handVal(vals(hd.cs)),tt=hd.done||phase!=='play'&&!r.quick?String(t):totTxt(hd.cs); /* nach der Hand nur die Endsumme */
  pl.className='hand';pl.dataset.n=Math.min(5,hd.cs.length);pl.removeAttribute('data-hn');pl.style.setProperty('--h',(rowW(hd.cs.length)/2).toFixed(3));
  pl.innerHTML='<div class="ring"></div>'+cardsHTML(hd.cs)+`<div class="tot${tt.includes('/')?' soft':''}${t>21?' bust':''}${r.h.t==='bj'?' bj':''}">${r.h.t==='bj'?'BJ':tt}</div>`+handStacks(hd);
 }else{
  pl.className='hand split'+(playing?' playing':'');pl.removeAttribute('data-n');pl.dataset.hn=r.hands.length;
  pl.innerHTML='<div class="ring"></div>'+r.hands.map((hd,i)=>`<div class="sub${playing&&i===r.act?' act':''}" data-n="${Math.min(5,hd.cs.length)}">${cardsHTML(hd.cs)}${handStacks(hd)}</div>`).join('');
 }
 flyFromShoe();
 if(r.quick){hres.innerHTML='';tot.textContent=sitName(r.h)+' gegen Dealer '+lbl(r.h.d);return}
 const lab=(hd,i)=>{
  const fr=freeOf(hd)&&!hd.base?' frei':'';
  const pre=r.hands.length>2?`${i+1}${fr}: `:r.hands.length>1?`Hand ${i+1}${fr} · `:'';
  if(!hd.res)return r.hands.length>1?`<span class="rl${playing&&i===r.act?' on':''}">${pre}${totTxt(hd.cs)}</span>`:'';
  const c=!r.bet||hd.net===0?'nul':hd.net>0?'pos':'neg';
  const what=hd.res==='dbj'||hd.res==='bj'||hd.res==='sur'?RES[hd.res]:hd.tot+' · '+RES[hd.res];
  return`<span class="rl ${c}">${pre}${what}${r.bet?` <b>${smoney(hd.net)}</b>`:''}</span>`};
 hres.innerHTML=r.hands.map(lab).join('');
 tot.textContent=r.h.t==='bj'?'Blackjack – 21 mit zwei Karten':handName(r.h)+' gegen Dealer '+lbl(r.h.d);
}
/* Hole Card umdrehen */
async function revealHole(){
 const b=$('dealer').querySelector('.card.back');
 if(b&&!RM()){b.classList.remove('new');b.classList.add('flipout');snd('flip');await wait(160)}
 round.holeUp=true;round.dc[1].flipIn=true;if(round.cc)ccSee(round.dc[1]);renderTable();
}
/* großes Ergebnis über dem Tisch, verschwindet nach kurzer Zeit */
let bTimer=0;
function showBanner(kind,title,amt){
 const b=$('banner'),d=$('dealer');clearTimeout(bTimer);
 b.style.top=(d.offsetTop+d.offsetHeight+34)+'px';
 b.className='banner '+kind;b.innerHTML=`<b>${title}</b>${amt?`<span>${amt}</span>`:''}`;b.hidden=false;
 bTimer=setTimeout(()=>{b.classList.add('out');bTimer=setTimeout(()=>{b.hidden=true},400)},2300);
}
function hideBanner(){clearTimeout(bTimer);$('banner').hidden=true}
/* Filzdruck: Auszahlung, Dealer-Regel im Bogen; bei Free Bet darunter eine eigene Zeile (Dealer 22 = Push) */
function feltUI(){
 $('paytxt').textContent='BLACKJACK ZAHLT '+PAY[R.bj].toUpperCase();
 $('felttxt').textContent=R.h17?'DEALER ZIEHT BIS 16 UND AUF SOFT 17':'DEALER ZIEHT BIS 16 · STEHT AUF ALLEN 17';
 const cc=curVar()==='count';
 $('fbtxt').textContent=R.fb?'FREE BET · DEALER 22 IST PUSH':cc?'VERSICHERUNG ZAHLT 2 ZU 1':'';
 $('print').setAttribute('viewBox',R.fb||cc?'0 0 440 86':'0 0 440 72');
}

/* ---- Leiste unten ----
   Spiel zwischen den Händen: Zusammenfassung + Einsatz/Austeilen. Während der Dealer zieht: Statuszeile.
   Sonst die Aktionstasten; im Quick Training nach einem Fehler mit EV je Option und Kurz-Erklärung darüber. */
const ICO={H:'<path d="M12 5v14M5 12h14"/>',S:'<path d="M6 12h12"/><path d="M6 7h12M6 17h12" opacity=".5"/>',D:'<path d="M5 8l6 8M11 8l-6 8"/><path d="M14 9.5a2.5 2.5 0 015 0c0 2-5 3.5-5 6.5h5"/>',P:'<path d="M12 20v-6M12 14L6 6M12 14l6-8"/><path d="M4 9V5h4M20 9V5h-4"/>',R:'<path d="M6 6l12 12M18 6L6 18"/>'};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg>`;
function dockUI(){
 const g=app==='game',acts=$('acts'),showBet=g&&phase==='bet',dealer=g&&phase==='dealer',ins=g&&phase==='ins';
 const last=round&&round.moves[round.moves.length-1],shown=app==='quick'&&phase==='shown'&&last,wrong=shown&&!last.ok;
 $('betbar').hidden=!showBet;$('status').hidden=!dealer;$('insbar').hidden=!ins;acts.hidden=showBet||dealer||ins;
 $('sumbar').hidden=!((showBet&&round)||wrong);
 if(ins){ccInsUI();return}
 if(showBet){betUI();return}
 if(acts.hidden)return;
 acts.className='acts'+(wrong?' done':'');
 /* Free Bet: Gratis-Züge auf den Tasten kennzeichnen */
 const vs=round?vals(curHand().cs):[],[ft,fs]=handVal(vs),two=vs.length===2;
 const fr={D:R.fb&&two&&freeDbl(ft,fs,round&&round.split),P:R.fb&&two&&vs[0]===vs[1]&&freeSplit(vs[0])};
 /* was ein bezahltes Double/Split kostet (nur im Spiel mit Einsatz) */
 const price=g&&round&&round.bet?Math.min(R.fb?round.bet:curHand().base,bank.bal):0;
 acts.querySelectorAll('button').forEach(b=>{const k=b.dataset.a;b.className=k;
  const ev=wrong&&last.r[k]?`<span class="be">${evMoney(last.r[k].ev)}</span>`:'';
  const on=shown?round.av.includes(k):availNow(k),free=on&&fr[k],cost=on&&!free&&price&&(k==='D'||k==='P')&&!shown;
  b.innerHTML=(free?'<span class="gr">Gratis</span>':'')+(k==='R'||wrong?'':icon(k))+`<span class="bn">${N[k]}</span>${cost?`<small class="cs">+${money(price)}</small>`:''}${ev}<kbd>${k}</kbd>`;
  if(free)b.classList.add('free');
  const ok=shown?round.av.includes(k):availNow(k);if(!ok)b.classList.add('off');b.setAttribute('aria-disabled',String(!ok||!!shown));
  if(shown){if(k===last.ans)b.classList.add('best');if(k===last.a&&!last.ok)b.classList.add('pick')}
  b.setAttribute('aria-label',N[k]+(free?' gratis':cost?' kostet '+money(price):'')+(ev?' '+evMoney(last.r[k].ev)+' pro 100 $':''));
  if(k==='R')b.hidden=!R.sur});
}
function setStatus(t){$('status').textContent=t}

/* ---- Züge (Spiel und Quick Training) ---- */
const curHand=()=>round.hands[round.act];
const firstMove=()=>round.moves.length===0&&round.hands.length===1;
/* Karte offen ziehen (Card Counting: echte Karte aus dem durchgehenden Schuh, wird gezählt) */
const draw=()=>{const c=round.shoe.card?round.shoe.card():mkCard(round.shoe.draw());if(round.cc)ccSee(c);return c};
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
/* Card Counting: mit der echten Zusammensetzung des Schuhs rechnen und Abweichungen (Index) anwenden */
function grade(){
 if(curVar()!=='count')return gradeBase();
 const h=round.h,vs=vals(curHand().cs),first=firstMove()&&!h.sit;
 const g=withComp(ccComp(first?[h.c[0],h.c[1],h.d]:[h.d]),gradeBase);
 const tc=ccTCnow(),[t,s]=handVal(vs),pair=vs.length===2&&vs[0]===vs[1]&&canSplitNow()&&vs[0]!==5;
 const c=pair?'pair:'+vs[0]:s===0?'hard:'+t:null,ix=c?idxAns(c,h.d,tc,availNow):null;
 g.tc=tc;
 if(ix&&g.r[ix.a]){g.ans=ix.a;g.dev=ix;if(g.first)h.ans=ix.a}
 return g;
}
function gradeBase(){
 const h=round.h,hd=curHand(),vs=vals(hd.cs),free=R.fb&&!hd.base&&hd.fb>0; /* Free Bet: Gratis-Hand nach Split */
 if(firstMove()&&!h.sit){h.ans=stratFor(h);const e=evaluate(h);
  return{r:e.r,X:e.X,ans:h.ans,first:true,key:key(h),label:handName(h)+' gegen '+lbl(h.d)}}
 const[t,s]=handVal(vs),pair=vs.length===2&&vs[0]===vs[1];
 const r=optionsAfter(vs,h.d,{dbl:availNow('D'),hit:!acesOnly(),split:canSplitNow()?splitLeft():0,free,afterSplit:round.split});
 const label=(round.split?`Hand ${round.act+1}${free?' (gratis)':''}: `:'')+(pair?handName({t:'pair',p:vs[0]}):(s>0?'Soft ':'Harte ')+t+(vs.length>2?` (${vs.length} Karten)`:''))+' gegen '+lbl(h.d);
 /* Fehler mit 3+ Karten werden als Situation gemerkt (für „Meine Fehler“) */
 const sk=!free&&vs.length>=3&&(s>0?t>=13&&t<=20:t>=12&&t<=20)?'x'+(s>0?'soft:'+(t-11):'hard:'+t)+':'+h.d:null;
 return{r,X:makeCtx([h.d],h.d),ans:bestOf(r),first:false,key:sk,label,free};
}
function act(a){
 if(phase!=='play'||!availNow(a))return;
 const g=grade(),ok=a===g.ans;
 round.av=['H','S','D','P','R'].filter(availNow);
 round.moves.push(Object.assign({a,ok},g));
 st.n++;
 if(ok){st.ok++;st.streak++;st.best=Math.max(st.best,st.streak)}else st.streak=0;
 if(g.key){if(ok)missRight(g.key,round.fromMiss&&round.moves.length===1);else missWrong(g.key)}
 if(g.dev)ccTick('dev',ok);
 markMiss();lxMove(ok,g,a);
 if(round.quick){quickAnswer(a,g,ok);return}
 save();stats();
 const dv=g.dev&&g.dev.on?` (Abweichung bei TC ${tcTxt(g.tc)})`:g.dev&&!ok?` (Index-Hand, TC ${tcTxt(g.tc)})`:'';
 setNote(ok?`✓ ${N[a]} ist richtig${dv}`:`✕ ${N[a]} – besser wäre ${N[g.ans]}${dv}${g.free?' (Gratis-Hand: Verlust kostet nichts)':''}`,ok?'ok':'no');
 const hd=curHand();
 if(a==='H'){hd.cs.push(draw());if(handVal(vals(hd.cs))[0]>=21)hd.done=true}
 else if(a==='S')hd.done=true;
 else if(a==='R'){hd.sur=true;hd.done=true}
/* Free Bet: Gratis-Double/-Split setzen den Gratis-Einsatz (round.bet); bezahlte Züge kosten round.bet (bzw. was noch da ist) */
 const unit=R.fb?round.bet:hd.base;
 if(a==='D'){const[t0,s0]=handVal(vals(hd.cs));
  if(freeDbl(t0,s0,round.split)){hd.fx=round.bet;if(round.bet)snd('chip')}
  else{const x=Math.max(0,Math.min(unit,bank.bal));bank.bal-=x;hd.extra=x;if(x)snd('chip')}
  hd.cs.push(draw());hd.done=true}
 else if(a==='P'){let nh;
  if(freeSplit(hd.cs[0].v)){nh={cs:[hd.cs[1]],base:0,extra:0,fb:round.bet};if(round.bet)snd('chip')}
  else{const b2=Math.max(0,Math.min(unit,bank.bal));bank.bal-=b2;if(b2)snd('chip');nh={cs:[hd.cs[1]],base:b2,extra:0}}
  round.split=true;if(hd.cs[0].v===11)round.aces=true;
  round.hands.splice(round.act,1,{cs:[hd.cs[0]],base:hd.base,extra:0,fb:hd.fb||0},nh)}
 saveBank();bankUI();advance();
}

/* ---- Spiel: Runde ---- */
/* Neue Runde: Einsatz vom Konto, Karten echt aus einem frisch gemischten Schuh */
function newRound(){
 if(app!=='game'||phase!=='bet'||(LX&&LX.cur&&LX.cur.ending))return; /* Lektion fertig: Auswertung kommt gleich */
 if(!(bank.bal<MIN_BET||tableBet()))return;
 if(CC()){ccNewRound();return}
 const shoe=makeShoe([]),c1=shoe.draw(),up=shoe.draw(),c2=shoe.draw(),hole=shoe.draw();
 const isBJ=c=>(up===11&&c===10)||(up===10&&c===11);
 const bet=tableBet();if(!balHist.length)pushHist(bank.bal);
 bank.bal=Math.round((bank.bal-bet)*100)/100;betHist=[];setEdit(false);
 /* Reihenfolge wie am Tisch: Spieler, Dealer offen, Spieler, Dealer verdeckt */
 const pc1=mkCard(c1),pc2=mkCard(c2),dc1=mkCard(up),dc2=mkCard(hole);
 round={h:startHand(c1,c2,up),shoe,bet,dc:[dc1,dc2],hands:[{cs:[pc1,pc2],base:bet,extra:0,fb:0,fx:0}],
  act:0,moves:[],split:false,aces:false,dbj:isBJ(hole),holeUp:false};
 phase='play';saveBank();bankUI();if(bet)snd('chip');
 setFb('');hideBanner();setNote('');hl(null);lockUI();renderTable();
 if(round.h.t==='bj'||(round.dbj&&peeks(up))){natural();return}
 dockUI();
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
 if(round.act>=hs.length)dealerTurn();else dockUI();
}
async function dealerTurn(){
 phase='dealer';setStatus('Dealer deckt auf …');dockUI();
 if(round.cc){await ccBotsPlay('a');setStatus('Dealer deckt auf …')}
 const live=round.hands.some(h=>!h.sur&&!h.bj&&handVal(vals(h.cs))[0]<=21)||(round.cc&&ccBotsLive());
 await wait(550);await revealHole();
 if(!round.dbj&&live)for(;;){
  const[t,s]=handVal(vals(round.dc));if(t>=17&&!(R.h17&&t===17&&s>0)){setStatus('Dealer steht auf '+t);break}
  setStatus('Dealer zieht …');
  await wait(720);round.dc.push(draw());renderTable();
  const t2=handVal(vals(round.dc))[0];if(t2>21){setStatus(R.fb&&t2===22?'Dealer hat 22 – Push':'Dealer überkauft sich');break}
 }
 if(!live)setStatus('Abrechnung …');
 await wait(450);
 const dt=handVal(vals(round.dc))[0],p22=R.fb&&dt===22;let net=0;
 round.hands.forEach((hd,i)=>{const stake=hd.base+hd.extra,t=hd.tot=handVal(vals(hd.cs))[0];
  hd.res=hd.bj?(round.dbj?'push':'bj'):round.dbj?'dbj':hd.sur?'sur':t>21?'bust':p22?'p22':dt>21||t>dt?'win':t===dt?'push':'lose';
  /* Free Bet: Gratis-Einsätze werden beim Gewinn mit ausgezahlt, sonst nimmt sie der Dealer zurück.
     OBO: bei Dealer-Blackjack ohne Peek geht nur der Grundeinsatz der ersten Hand verloren */
  const ret=hd.res==='bj'?hd.base*(1+R.bj):hd.res==='win'?2*stake+freeOf(hd):hd.res==='push'||hd.res==='p22'?stake:hd.res==='sur'?hd.base/2:hd.res==='dbj'&&R.obo?stake-(i===0?hd.base:0):0;
  hd.ret=ret;hd.net=ret-stake;bank.bal+=ret;net+=hd.net});
 if(round.cc){ccBotsSettle();net+=ccInsSettle()}
 endRound(net);
}
/* Blackjack beim Austeilen (Spieler oder – mit Peek – Dealer): keine Entscheidung, sofort abrechnen */
async function natural(){
 phase='dealer';setStatus(round.h&&round.h.t==='bj'?'Blackjack! Dealer deckt auf …':'Dealer prüft auf Blackjack …');dockUI();
 await wait(700);await revealHole();await wait(300);
 if(round.cc)ccBotsSettle();
 if(!round.hands.length){endRound(ccInsSettle());return}
 const hd=round.hands[0],pb=round.h.t==='bj';
 hd.tot=handVal(vals(hd.cs))[0];hd.res=pb?(round.dbj?'push':'bj'):'dbj';
 const ret=hd.res==='bj'?hd.base*(1+R.bj):hd.res==='push'?hd.base:0;
 hd.ret=ret;hd.net=ret-hd.base;bank.bal+=ret;
 endRound(hd.net+(round.cc?ccInsSettle():0));
}
function endRound(net){
 bank.bal=Math.round(bank.bal*100)/100;phase='bet';saveBank();bankUI();
 if(round.bet){flashDelta(net);pushHist(bank.bal)}
 const hs=round.hands,bj=hs.some(h=>h.res==='bj'),dbj=hs.every(h=>h.res==='dbj'),bust=hs.every(h=>h.res==='bust');
 const amt=round.bet||net?smoney(net):'';
 if(round.out){showBanner('push','Ausgesetzt',net?amt:'Dealer: '+dealerTxt());snd('push')}
 else if(bj){showBanner('bj','Blackjack!',amt);snd('bj')}
 else if(dbj){showBanner('lose','Dealer-Blackjack',amt);snd('lose')}
 else if(net>0||(!round.bet&&hs.some(h=>h.res==='win'))){showBanner('win',hs.length>1?'Gewonnen (gesamt)':'Gewonnen',amt);snd('win')}
 else if(net<0||(!round.bet&&hs.some(h=>h.res==='lose'||h.res==='bust'))){showBanner('lose',bust?'Überkauft':hs.every(h=>h.res==='sur')?'Aufgegeben':'Verloren',amt);snd('lose')}
 else{const p=hs.some(h=>h.res==='p22');showBanner('push',p?'Push 22':'Push',p?'Dealer hat 22':round.bet?'Einsatz zurück':'');snd('push')}
 if(round.bet&&hs.some(h=>h.ret>0))snd('chip',.35);
 renderTable();feedback();lockUI();dockUI();chartUI();
 if(round.moves.length)hl(round.h);
 if(round.cc)ccEndRound(net);
 lxRound();
}

/* ---- Quick Training ---- */
let sess={n:0,ok:0,t:0,tn:0,streak:0},qTimer=0;
const secs=ms=>(ms/1000).toFixed(1).replace('.',',')+' s';
function genHand(){
 if(qv==='count'&&pick==='all'){const x=ccQuickHand();if(x)return x}
 const m=pick==='hard'||pick==='soft'||pick==='pair'?pick:['hard','hard','soft','pair'][rnd(0,3)];
 const h=m==='hard'?mkHard():m==='soft'?mkSoft():mkPair();h.d=UP[rnd(0,9)];return h;
}
/* nächste Frage; h0 = feste Hand (aus der Strategietabelle) */
function quickNew(h0){
 clearTimeout(qTimer);
 if(!h0&&LX&&lxQuickDone())return; /* Lektion: genug Hände oder zu viele Fehler */
 let h=h0||(LX?lxHand():null),fromMiss=false,info=h0?'Aus der Strategietabelle gewählt':'';
 if(!h){const due=dueMiss();
  if(pick==='miss'){
   if(due.length){h=fromKey(due.sort((a,b)=>a.due-b.due)[0].k);fromMiss=true}
   else{h=genHand();info=st.miss.length?'Gerade ist kein Fehler fällig – gemischte Hände, bis der nächste dran ist':'Keine offenen Fehler – gemischte Hände'}
  }else if(pick==='all'&&due.length&&Math.random()<.4){h=fromKey(due[rnd(0,due.length-1)].k);fromMiss=true}
  else h=genHand();
 }
 if(qv==='count'&&h.tc===undefined)h.tc=ccQuickTC(h);
 $('tcChip').hidden=qv!=='count';if(qv==='count')$('tcChip').innerHTML=`True Count <b>${tcTxt(h.tc)}</b>`;
 const ex=[...h.c,h.d],isBJ=c=>(h.d===11&&c===10)||(h.d===10&&c===11),shoe=makeShoe(ex);
 let hole=shoe.draw();while(isBJ(hole)){shoe.put(hole);hole=shoe.draw()}
 round={h,quick:true,fromMiss,shoe,dc:[mkCard(h.d),mkCard(hole)],hands:[{cs:h.c.map(mkCard),base:0,extra:0}],
  act:0,moves:[],split:false,aces:false,holeUp:false,t0:performance.now(),tc:h.tc};
 phase='play';
 setFb('');$('sumbar').hidden=true;
 setNote(fromMiss?'Aus deinen Fehlern':info);hl(null);renderTable();dockUI();
}
function quickAnswer(a,g,ok){
 const dt=performance.now()-round.t0,r=round;
 if(dt<15000){st.qn++;st.qt+=dt;sess.t+=dt;sess.tn++} /* lange Pausen zählen nicht in die Ø Zeit */
 sess.n++;if(ok){sess.ok++;sess.streak++}else sess.streak=0;
 save();stats();quickHUD();
 phase='shown';
 if(!r.h.sit)hl(r.h);
 if(ok){snd('ok');setNote(`✓ ${N[a]} · ${secs(dt)}`,'ok');dockUI();qTimer=setTimeout(()=>{if(app==='quick'&&round===r)quickNew()},RM()?150:450);return}
 snd('no');setNote(`✕ ${N[a]} – richtig ist ${N[g.ans]}`,'no');
 const h=r.h;h.ans=g.ans;
 const w=g.dev?devWhy(g.dev,g.tc):why(h,g.X,g.r);
 const tip=h.sit?`Mit mehr als zwei Karten gibt es kein Verdoppeln${R.sur?' und kein Aufgeben':''} – es bleibt Hit oder Stand.`:w.tip;
 const d=g.r[g.ans].ev-g.r[a].ev,gap=(d*100).toFixed(1).replace('.',',')+' $';
 /* ausführliche Erklärung (eingeklappt im Fenster „Erklärung“, am Desktop rechts) */
 setFb(`<div class="fbh"><span class="ic" aria-hidden="true">✕</span><div><span class="vd">Richtig wäre ${N[g.ans]}</span><span class="ctx">${sitName(h)} gegen Dealer ${lbl(h.d)}${g.tc!==undefined?' · TC '+tcTxt(g.tc):''} · du: ${N[a]}</span></div></div><p class="ex">${w.ex}</p><p class="tip">${tip}</p>${evHTML(h,a,g.r,g.X)}`,'no');
 /* Kurzfassung über „Weiter“ */
 const sb=$('sumbar');sb.className='sumbar qx';
 sb.innerHTML=`<div class="qt"><b>✕ Richtig: ${N[g.ans]}</b></div><p>${d>0.0005?`${N[g.ans]} bringt hier im Schnitt <b>${gap}</b> pro 100 $ mehr als ${N[a]}.`:`Laut Hi-Lo-Index bei TC ${tcTxt(g.tc)} ${N[g.ans]} – der Count ist nur eine Schätzung, beide Züge liegen hier sehr nah beieinander.`}</p><p class="mk"><strong>Merksatz:</strong> ${tip}</p><div class="qb"><button type="button" class="det" data-open="fb">Erklärung</button><button type="button" class="nx" data-next>Weiter <kbd>Leertaste</kbd></button></div>`;
 dockUI();
}
function quickHUD(){
 $('qN').textContent=sess.n;
 $('qAcc').textContent=sess.n?Math.round(sess.ok/sess.n*100)+' %':'–';
 $('qT').textContent=sess.tn?secs(sess.t/sess.tn):'–';
 $('qS').textContent=sess.streak;
 const due=dueMiss().length;
 const open=missOf(qv).length;
 $('missCnt').textContent=open?(due?due+'/':'')+open:'';
 $('missCnt').title=open?`${open} offen, ${due} fällig`:'';
}

/* ---- Auswertung ---- */
function setFb(html,cls){
 const fb=$('fb');fb.className='fb'+(cls?' '+cls:'');
 fb.innerHTML=html||`<p class="ph">${app==='quick'?'Nach einer falschen Antwort steht hier die ausführliche Erklärung mit allen Optionen im Vergleich.':'Nach deiner Hand steht hier die Auswertung: Ergebnis, deine Züge und die Erklärung zum ersten Zug.'}</p>`;
 $('t-fb').textContent=app==='quick'?'Erklärung':'Auswertung';
}
function outcomeHTML(){
 const r=round,B=r.bet>0,ok=r.moves.every(m=>m.ok),net=r.hands.reduce((a,h)=>a+h.net,0);
 const one=hd=>`${hd.res==='sur'||hd.res==='dbj'||hd.res==='bj'?RES[hd.res]:hd.tot>21?'überkauft ('+hd.tot+')':hd.tot+' – '+RES[hd.res]}${B?` <b class="${hd.net>0?'pos':hd.net<0?'neg':''}">${smoney(hd.net)}</b>`:''}`;
 const hands=r.hands.length===1?'Du: '+one(r.hands[0]):r.hands.map((hd,i)=>`Hand ${i+1}: ${one(hd)}`).join(' · ');
 let small=B?`Kontostand jetzt ${money(bank.bal)}.`:'Diese Hand lief ohne Einsatz.';
 const fIn=r.hands.reduce((a,h)=>a+freeOf(h),0);
 if(B&&fIn){const fWon=r.hands.reduce((a,h)=>a+(h.res==='win'?freeOf(h):0),0);
  small+=` Gratis-Einsätze: ${money(fIn)} – davon ${fWon?money(fWon)+' als Gewinn ausgezahlt':'nichts gewonnen'}, gekostet haben sie dich nichts.`}
 if(r.cc)small+=ccOutTxt(r);
 if(r.hands.some(h=>h.res==='p22'))small+=' Der Dealer hatte 22 – bei Free Bet ist das Push statt Gewinn.';
 if(B&&r.moves.length&&!ok&&net>0)small+=' Glück gehabt – trotz Fehler gewonnen. Auf Dauer kosten solche Züge aber Geld.';
 else if(B&&r.moves.length&&ok&&net<0)small+=' Pech – richtig gespielt, aber die Karten waren dagegen. Auf lange Sicht zahlt sich richtiges Spiel aus.';
 return`<p class="outc">${hands} · Dealer: ${dealerTxt()}<small>${small}</small></p>`;
}
function feedback(){
 const r=round,mv=r.moves,sb=$('sumbar'),net=r.hands.reduce((a,h)=>a+h.net,0);
 const money_=r.bet?` · <b class="${net>0?'pos':net<0?'neg':''}">${smoney(net)}</b>`:'';
 sb.className='sumbar';
 if(r.out){const ok=r.betChk&&r.betChk.ok;
  setFb(`<div class="fbh"><span class="ic" aria-hidden="true">${ok?'✓':'✕'}</span><div><span class="vd">Runde ausgesetzt</span><span class="ctx">Dealer: ${dealerTxt()}</span></div></div><p class="outc">Du hast diese Runde nur zugeschaut.<small>${ccOutTxt(r)}</small></p>`,ok?'ok':'no');
  sb.innerHTML=`<span class="ic ${ok?'ok':'no'}" aria-hidden="true">${ok?'✓':'✕'}</span><span class="sm"><b>Ausgesetzt</b><small>TC ${tcTxt(r.betChk.tc)}</small></span><button type="button" class="det" data-open="fb">Details</button>`;return}
 if(!mv.length){
  const hd=r.hands[0],t=hd.res==='bj'?'Blackjack!':hd.res==='push'?'Blackjack – aber der Dealer auch':'Dealer hat Blackjack';
  setFb(`<div class="fbh"><span class="ic" aria-hidden="true">${hd.res==='dbj'?'!':'★'}</span><div><span class="vd">${t}</span><span class="ctx">Keine Entscheidung nötig${hd.res==='dbj'?' – der Dealer hat nachgesehen':''}</span></div></div>${outcomeHTML()}`,hd.res==='dbj'?'no':'ok');
  sb.innerHTML=`<span class="ic ${hd.res==='dbj'?'no':'bj'}" aria-hidden="true">${hd.res==='dbj'?'!':'★'}</span><span class="sm"><b>${t}</b><small>Keine Entscheidung nötig${money_}</small></span><button type="button" class="det" data-open="fb">Details</button>`;
  return;
 }
 const first=mv[0],wrong=mv.filter(m=>!m.ok),ok=!wrong.length;
 const gap=m=>((m.r[m.ans].ev-m.r[m.a].ev)*100).toFixed(1).replace('.',',')+' $';
 const title=ok?'Richtig gespielt!':!first.ok?'Falsch – richtig ist '+N[first.ans]:(wrong.length===1?'Ein Fehler':wrong.length+' Fehler')+' bei den weiteren Zügen';
 const list=mv.length>1?`<div class="dlist"><h3>Deine Züge</h3>${mv.map(m=>`<p class="${m.ok?'ok':'no'}"><b aria-hidden="true">${m.ok?'✓':'✕'}</b><span>${m.label}: ${N[m.a]}${m.dev&&m.dev.on?' <em class="dvt">Abweichung</em>':''}${m.ok?'':` – richtig: <strong>${N[m.ans]}</strong> <small>(kostet im Schnitt ${gap(m)} pro 100 $)</small>`}</span></p>`).join('')}</div>`:'';
 const w=first.dev?devWhy(first.dev,first.tc):why(r.h,first.X,first.r);
 setFb(`<div class="fbh"><span class="ic" aria-hidden="true">${ok?'✓':'✕'}</span><div><span class="vd">${title}</span><span class="ctx">${handName(r.h)} gegen Dealer ${lbl(r.h.d)} · du: ${mv.map(m=>N[m.a]).join(', ')}</span></div></div>${outcomeHTML()}${list}${mv.length>1?`<h3 class="fsub">Erster Zug: ${first.label}</h3>`:''}<p class="ex">${w.ex}</p><p class="tip">${w.tip}</p>${evHTML(r.h,first.a,first.r,first.X)}`,ok?'ok':'no');
 const res=r.hands.length===1?(r.hands[0].res==='sur'?'Aufgegeben':RES[r.hands[0].res]):r.hands.length+' Hände';
 sb.innerHTML=`<span class="ic ${ok?'ok':'no'}" aria-hidden="true">${ok?'✓':'✕'}</span><span class="sm"><b>${title}</b><small>${res}${money_}</small></span><button type="button" class="det" data-open="fb">Details</button>`;
}
/* Feld der Strategietabelle: genau diese Hand im Quick Training üben */
function playCell(c,d){
 if(app==='game'&&phase!=='bet'){closeSheet();setNote('Spiel erst die laufende Hand zu Ende.');return}
 const[t,v]=c.split(':');const n=+v;let h;
 if(t==='hard')h=mkHardTotal(c==='hard:7'&&Math.random()<.67?rnd(5,7):n);
 else if(t==='soft')h={t,c:[11,n],x:n};else h={t,c:[n,n],p:n};
 h.d=d;closeSheet(true);
 setApp('quick',{h0:h,qv:tv});
 toTop();
}

/* ---- Statistik, Kontoverlauf und Strategietabelle ---- */
function stats(){
 const acc=st.n?Math.round(st.ok/st.n*100)+' %':'–';
 $('sAcc').textContent=acc;$('sAcc2').textContent=acc;
 $('sN').textContent=st.n;
 $('sStreak').textContent=st.streak;$('sStreak2').textContent=st.streak;
 $('sBest').textContent=st.best;
 $('sQt').textContent=st.qn?secs(st.qt/st.qn):'–';
 $('sMiss').textContent=st.miss.length;
 ccStatsUI();
}
function chartUI(){
 const el=$('balChart'),h=balHist;
 if(h.length<2){el.innerHTML='<p class="ph">Spiel ein paar Hände im Modus „Spiel“ – dann siehst du hier, wie sich dein Konto entwickelt.</p>';return}
 const W=300,H=110,P=6,mn=Math.min(...h,START_BAL),mx=Math.max(...h,START_BAL),last=h[h.length-1];
 const sx=i=>P+i*(W-2*P)/(h.length-1),sy=v=>H-P-(v-mn)/((mx-mn)||1)*(H-2*P);
 const pts=h.map((v,i)=>sx(i).toFixed(1)+','+sy(v).toFixed(1)).join(' ');
 el.innerHTML=`<div class="chh"><span>Kontoverlauf · letzte ${h.length-1} ${h.length===2?'Hand':'Hände'}</span><b class="${last>=START_BAL?'pos':'neg'}">${money(last)}</b></div>
 <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Kontoverlauf von ${money(h[0])} bis ${money(last)}, tiefster Stand ${money(Math.min(...h))}, höchster ${money(Math.max(...h))}">
 <line class="base" x1="0" x2="${W}" y1="${sy(START_BAL).toFixed(1)}" y2="${sy(START_BAL).toFixed(1)}"/>
 <polygon class="ar" points="${sx(0).toFixed(1)},${H} ${pts} ${sx(h.length-1).toFixed(1)},${H}"/><polyline class="ln" points="${pts}"/></svg>
 <div class="chs"><span>Tief ${money(Math.min(...h))}</span><span>gestrichelt: Start ${money(START_BAL)}</span><span>Hoch ${money(Math.max(...h))}</span></div>`;
}
/* Strategietabelle für Variante tv (Umschalter oben im Fenster, startet bei der aktiven Variante).
   Free Bet: Felder, die anders sind als klassisch bei sonst gleichen Regeln, tragen eine Ecke (df);
   darunter ein Block für Gratis-Hände nach einem Split (dort kostet ein Verlust nichts). */
let tv='classic';
const withRules=(rules,fn)=>{const R0=R;R=rules;try{return fn()}finally{R=R0}};
function table(){
 const v=tv,fr=v==='free',cv=v==='count',c=v===curVar()?{s:STRAT,f:FSTRAT}:rulesCalc(RS[v]),S=c.s;
 /* Card Counting: Index je Feld (mit den Regeln und der Tabelle der Counting-Variante) */
 const inCC=fn=>withRules(RS.count,()=>{const S0=STRAT;STRAT=S;try{return fn()}finally{STRAT=S0}});
 const B=fr?rulesCalc(Object.assign({},RS.free,{fb:false}),true).s:null;
 const code={H:'H',S:'S',D:'D',P:'Sp',R:'Su'};
 const head='<tr><th></th>'+UP.map(d=>`<th>${lbl(d)}</th>`).join('')+'</tr>';
 const row=(id,name,c,M,base,click=true)=>`<tr><th>${name}</th>`+UP.map(d=>{const a=M[c+':'+d],b=base&&base[c+':'+d],df=b&&b!==a;
  const nm=c.startsWith('hard:7')?'Harte 5 bis 7':name,ix=cv&&click?inCC(()=>ccIdxCell(c,d)):null;
  return`<td class="${a}${df?' df':''}${ix?' ix':''}" id="${id}-${d}"${click?` data-c="${c}" data-d="${d}" tabindex="0" role="button"`:''} aria-label="${nm} gegen ${lbl(d)}: ${N[a]}${df?' (anders als '+(base===B?'klassisch':'mit echtem Einsatz')+': '+N[b]+')':''}${ix?`; ab True Count ${tcTxt(ix.i)}: ${N[ix.e.a]}`:''}${click?' – üben':''}">${code[a]}${ix?`<i class="ixn">${tcTxt(ix.i).replace('±','')}</i>`:''}</td>`}).join('')+'</tr>';
 const sep=t=>`<tr class="sep"><th colspan="11">${t}</th></tr>`;
 let h='<thead>'+head+'</thead><tbody>'+sep('Harte Hände');
 h+=row('hard-low','5–7','hard:7',S,B);
 for(let t=8;t<=17;t++)h+=row('hard-'+t,t===17?'17+':t,'hard:'+t,S,B);
 h+=sep('Soft-Hände');for(let x=2;x<=9;x++)h+=row('soft-'+x,'A,'+x,'soft:'+x,S,B);
 h+=sep('Paare');for(let p=2;p<=11;p++)h+=row('pair-'+p,lbl(p)+','+lbl(p),'pair:'+p,S,B);
 if(fr&&c.f){h+=sep('Gratis-Hand nach Split – Verlust kostet nichts');
  for(let t=12;t<=17;t++)h+=row('fh-'+t,t,'hard:'+t,c.f,S,false);
  for(let x=6;x<=9;x++)h+=row('fs-'+x,'A,'+x,'soft:'+x,c.f,S,false)}
 $('tbl').innerHTML=h+'</tbody>';
 $('tvar').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));
 $('tnote').textContent=(fr?`Gratis: Double auf harte ${RS.free.fdbl==='10-11'?'10–11':'9–11'} und Split außer 10er. Eine 22 des Dealers ist Push.`+' Felder mit Ecke spielst du anders als klassisch. ':cv?'Basic Strategy für deine Counting-Regeln. Die kleine Zahl ist der Index: ab diesem True Count spielst du die andere Aktion (Liste unten). ':'Spalten = Dealer-Karte. ')
  +'Berechnet für deine Tischregeln. Tippe auf ein Feld, um die Hand im Quick Training zu üben'+(cv?' – mit passendem True Count.':'.');
 $('insNote').innerHTML=cv?`<b>Versicherung und Even Money:</b> erst ab True Count +${INS_IDX}.`:'<b>Versicherung und Even Money:</b> nimmst du nie – sie kosten auf Dauer Geld.';
 $('ixList').innerHTML=cv?inCC(ccIdxList):'';
 $('legR').hidden=!RS[v].sur;$('legDf').hidden=!fr;$('legIx').hidden=!cv;
 markMiss();
}
const cellId=(t,n)=>t==='hard'?(n<8?'hard-low':'hard-'+Math.min(17,n)):t==='soft'?'soft-'+n:'pair-'+n;
function hl(h){
 document.querySelectorAll('td.hl').forEach(e=>e.classList.remove('hl'));
 if(!h||h.t==='bj'||tv!==curVar())return;
 const c=$(cellId(h.t,h.t==='hard'?h.tot:h.t==='soft'?h.x:h.p)+'-'+h.d);if(c)c.classList.add('hl');
}
/* offene Fehler als Punkt in der Tabelle */
function markMiss(){
 document.querySelectorAll('#tbl td.mx').forEach(e=>e.classList.remove('mx'));
 for(const e of missOf(tv)){const[t,v,d]=e.k.replace(/^x/,'').split(':');const c=$(cellId(t,+v)+'-'+d);if(c)c.classList.add('mx')}
}

/* ---- Hausvorteil anzeigen ---- */
const hePct=v=>Math.abs(v*100).toFixed(2).replace('.',',')+' %';
function heLevel(v){v*=100;return v<0?['g','Vorteil für dich']:v<0.5?['g','sehr gut']:v<1?['y','ordentlich']:v<2?['o','schlecht']:['r','sehr schlecht']}
function heUI(){
 if(CC()){ccHUD();return}
 const[lv]=heLevel(HE),lb=HE<0?'Spielervorteil':'Hausvorteil',pl=$('placard');
 pl.className='placard g-only lv-'+lv;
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
 ${R.fb?`<p>Zum Vergleich: Klassisches Blackjack mit sonst gleichen Regeln hätte <b>${hePct(rulesCalc(Object.assign({},R,{fb:false}),true).he)}</b> Hausvorteil. Die Gratis-Einsätze helfen dir, die Dealer-22 kostet aber mehr.</p>`:''}
 <p>${txt} Die kleinen Zahlen an den Knöpfen zeigen, wie sich der Hausvorteil ändert, wenn du nur diese eine Regel umstellst (rot = schlechter für dich, grün = besser).</p></div>`;
}
/* fertige Regelsätze (typische Beispiele) und Gruppen im Regel-Fenster */
const PRESETS=[['Standard (USA)',{}],['Las Vegas (H17)',{h17:true,sur:true,rsa:true}],['Atlantic City',{decks:8,sur:true}],['Europa (ohne Hole Card)',{peek:'none',dbl:'9-11'}],['6:5-Tisch',{bj:1.2,h17:true}]]
 .map(([n,o])=>({n,r:Object.assign({},DEF,o)}));
const FB_PRESETS=[['Standard Free Bet',{}],['Dealer steht auf Soft 17',{h17:false}],['8 Decks',{decks:8}],['Kein Gratis-Double nach Split',{fdas:false}],['Gratis-Double nur 10–11',{fdbl:'10-11'}],['6:5-Tisch',{bj:1.2}]]
 .map(([n,o])=>({n,r:Object.assign({},DEF_FB,o)}));
const presets=()=>R.fb?FB_PRESETS:PRESETS;
const RULE_GROUPS=[['Auszahlung und Schuh',['bj','decks']],['Dealer',['h17','peek','obo']],['Verdoppeln',['fdbl','pdbl','dbl','das','fdas']],['Split',['rsp','rsa','hsa']],['Aufgeben',['sur']]];
const sameRules=a=>RULES.every(g=>a[g.k]===R[g.k]);
/* Strategietabelle, Hausvorteil und (Free Bet) Gratis-Hand-Tabelle zu einem Regelsatz, zwischengespeichert.
   noF = ohne Gratis-Hand-Tabelle (schneller, z. B. für die Regel-Deltas) */
const SCACHE={};
function rulesCalc(rules,noF){
 const k=JSON.stringify(rules);let c=SCACHE[k];
 if(!c){const S0=STRAT;c=withRules(rules,()=>{try{buildStrat();return{s:STRAT,he:houseEdge(),f:null}}finally{STRAT=S0}});SCACHE[k]=c}
 if(!noF&&rules.fb&&!c.f)c.f=withRules(rules,buildFreeStrat);
 return c;
}
let FSTRAT=null;
/* ---- Rechnen im Hintergrund (worker.js) ----
   Hausvorteil der Regel-Knöpfe und genauer Vorteil am Count-Tisch laufen im Worker, damit Animationen nicht ruckeln.
   Ohne Worker (Datei per Doppelklick geöffnet) wird dasselbe kurz verzögert im Hauptthread gerechnet. */
let calcW=null,calcN=0;const calcCb={};
function calcMain(m){
 return withRules(m.rules,()=>{const S0=STRAT;try{
  if(m.job==='rules'){buildStrat();return{s:STRAT,he:houseEdge()}}
  STRAT=m.strat;return withComp(m.comp,()=>({basic:-houseEdge(),idx:-houseEdge({tc:m.tc}),best:-houseEdge({best:true})}))
 }finally{STRAT=S0}});
}
function calcFail(){calcW=null;for(const id in calcCb){const f=calcCb[id];delete calcCb[id];f(null)}}
try{if(window.Worker&&location.protocol.startsWith('http')){calcW=new Worker('worker.js');
 calcW.onmessage=e=>{const f=calcCb[e.data.id];delete calcCb[e.data.id];if(f)f(e.data.res)};calcW.onerror=calcFail}}catch(e){calcW=null}
function calcBg(m){return new Promise(res=>{
 if(calcW){const id=++calcN;calcCb[id]=r=>res(r||calcMain(m));calcW.postMessage(Object.assign({id},m));return}
 setTimeout(()=>{try{res(calcMain(m))}catch(e){res(null)}},0)})}
/* aktive Variante übernehmen: Regeln, Tabelle, Hausvorteil, Filz */
function useVar(){
 const v=curVar();R=RS[v];const c=rulesCalc(R);STRAT=c.s;HE=c.he;FSTRAT=c.f;tv=v;
 table();rulesUI();heUI();feltUI();calcDeltas();
}
/* Wirkung jeder einzelnen Regeländerung und Hausvorteil der Regelsätze, nacheinander im Hintergrund berechnet */
let dJob=0;
function calcDeltas(){
 const job=++dJob,base=R,todo=[];
 presets().forEach((p,i)=>todo.push(['p',i,p.r]));
 for(const g of RULES){if(!ruleVisible(g))continue;g.o.forEach((o,i)=>{if(o[0]!==base[g.k])todo.push([g.k,i,o[0]])})}
 const step=()=>{
  if(job!==dJob||!todo.length)return;
  const[k,i,v]=todo.shift(),rules=k==='p'?v:Object.assign({},base,{[k]:v}),ck=JSON.stringify(rules);
  if(!SCACHE[ck]){calcBg({job:'rules',rules}).then(r=>{if(r&&!r.err&&!SCACHE[ck])SCACHE[ck]={s:r.s,he:r.he,f:null};todo.unshift([k,i,v]);step()});return}
  const he=SCACHE[ck].he;
  if(k==='p'){const el=document.querySelector(`#rulesForm small[data-p="${i}"]`);if(el)el.textContent=(he<0?'Vorteil ':'Hausvorteil ')+hePct(he)}
  else{const el=document.querySelector(`#rulesForm small[data-k="${k}"][data-i="${i}"]`);
   if(el){const d=(he-HE)*100,a=Math.abs(d).toFixed(2).replace('.',',');
    el.className=Math.abs(d)<0.005?'eq':d>0?'up':'dn';el.textContent=(Math.abs(d)<0.005?'±':d>0?'+':'−')+a+' %'}}
  setTimeout(step,0);
 };
 setTimeout(step,0);
}
function rulesUI(){
 $('t-rules').textContent='Tischregeln · '+(R.fb?'Free Bet':curVar()==='count'?'Card Counting':'Klassisch');
 $('rsum').textContent=rulesSum();
 const seg=g=>`<fieldset class="seg"><legend>${g.t}</legend><div>${g.o.map((o,i)=>`<button type="button" data-k="${g.k}" data-i="${i}" aria-pressed="${R[g.k]===o[0]}">${o[1]}<small data-k="${g.k}" data-i="${i}"></small></button>`).join('')}</div></fieldset>`;
 $('rulesForm').innerHTML=heHTML()
  +(R.fb?`<div class="fbfix"><h3>Immer so bei Free Bet</h3><ul><li><b>Split gratis</b> bei allen Paaren außer 10er, auch beim erneuten Splitten. 10er splittest du mit eigenem Geld.</li><li><b>Dealer 22 = Push</b> für alle Hände, die noch im Spiel sind. Dein Blackjack wird trotzdem ausgezahlt.</li><li>Der Dealer prüft auf Blackjack, Aufgeben gibt es nicht.</li></ul><button type="button" class="reset" data-fbintro>So funktioniert Free Bet</button></div>`:'')
  +`<div class="presets"><h3>Fertige Regelsätze</h3><div>${presets().map((p,i)=>`<button type="button" data-p="${i}" aria-pressed="${sameRules(p.r)}">${p.n}<small data-p="${i}">…</small></button>`).join('')}</div></div>`
  +RULE_GROUPS.map(([t,keys])=>{const gs=keys.map(k=>RULES.find(g=>g.k===k)).filter(g=>g&&ruleVisible(g));return gs.length?`<h3 class="rg">${t}</h3>`+gs.map(seg).join(''):''}).join('')
  +(curVar()==='count'?ccRulesHTML():'')
  +`<p class="rnote">Strategietabelle, richtige Antworten, Hausvorteil und alle Wahrscheinlichkeiten werden aus diesen Regeln neu berechnet. Der Hausvorteil ist eine Näherung (die Ziehwahrscheinlichkeiten bleiben nach den ersten drei Karten fest). ${R.fb?'Gratis-Hände nach einem Split werden dabei für sich optimal gespielt. ':''}Die Regelsätze sind typische Beispiele – echte Tische weichen oft ab.</p><button type="button" class="reset" id="rdef">Standardregeln wiederherstellen</button>`;
 lockUI();
}
/* während einer Spiel-Hand sind die Regeln gesperrt */
const rulesLocked=()=>(app==='game'&&phase!=='bet')||!!LX; /* im Lernpfad gelten feste Regeln */
function lockUI(){const l=rulesLocked();$('rulesForm').classList.toggle('locked',l);$('rlock').hidden=!l}
function applyRules(){
 const v=curVar();RS[v]=R;
 try{localStorage.setItem(v==='free'?'bjrulesfb':v==='count'?'bjrulescc':'bjrules',JSON.stringify(R))}catch(e){}
 useVar();
 if(v==='count')ccEdgeCalc();
 if(phase==='bet'||phase==='play'||phase==='shown'){renderTable();dockUI()}
}

/* ---- Fenster von unten (Sheets) ----
   Handy: Regeln, Tabelle, Statistik, Info, Auswertung/Erklärung schieben sich von unten hoch.
   Desktop: Auswertung und Tabelle stehen fest rechts (class side), die anderen erscheinen als Dialog. */
let sheetOpen=null,sheetRet=null;
function openSheet(id){
 const s=$('sh-'+id);if(!s)return;
 openMenu(false);
 if(id==='stats')chartUI();
 if(id==='cc')ccSheetUI();
 if(id==='prof')profUI();
 if(id==='table'&&tv!==curVar()){tv=curVar();table()}
 if(s.classList.contains('side')&&isDesk()){s.scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'});s.classList.add('pulse');setTimeout(()=>s.classList.remove('pulse'),900);return}
 if(sheetOpen)closeSheet(true);
 sheetRet=document.activeElement;sheetOpen=s;
 s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.classList.add('open');
 $('scrim').hidden=false;document.body.classList.add('noscroll');
 if(id==='table'){const c=s.querySelector('td.hl');if(c)setTimeout(()=>c.scrollIntoView({block:'center'}),320)}
 setTimeout(()=>s.querySelector('.sh-x').focus({preventScroll:true}),60);
}
function closeSheet(quiet){
 if(!sheetOpen)return;
 sheetOpen.classList.remove('open');sheetOpen.removeAttribute('aria-modal');if(sheetOpen.classList.contains('side'))sheetOpen.removeAttribute('role');
 sheetOpen=null;$('scrim').hidden=true;document.body.classList.remove('noscroll');
 if(!quiet&&sheetRet&&sheetRet.focus)sheetRet.focus({preventScroll:true});
}

/* ---- Menü und Moduswechsel ---- */
function modeUI(){
 document.body.dataset.app=app;
 document.body.dataset.v=curVar();
 const[t,sub]=appName();$('appName').textContent=t;$('appSub').textContent=sub;
 document.querySelectorAll('#menu [data-app]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.app==='count'?curVar()==='count'&&app!=='quick':b.dataset.app===app&&(!b.dataset.v||b.dataset.v===vr))));
 document.querySelectorAll('#cvar button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.m==='drill')===(app==='count'))));
 document.querySelectorAll('#qvar button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===qv)));
 document.querySelectorAll('#picks button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===pick)));
 quickHUD();lxModeUI();
}
function openMenu(o){
 const m=$('menu'),b=$('menuBtn');m.hidden=!o;b.setAttribute('aria-expanded',String(o));
 if(o)(m.querySelector('[aria-checked=true]')||m.querySelector('button')).focus();
}
/* o = {v: Variante fürs Spiel, qv: Variante fürs Quick Training, h0: feste Hand fürs Quick Training} */
function setApp(a,o={}){
 openMenu(false);
 let nv=a==='game'&&o.v?o.v:vr;
 if(a===app&&nv===vr&&!o.h0&&!o.qv&&!o.lx)return;
 if(app==='game'&&phase!=='bet'){setNote('Spiel erst die laufende Hand zu Ende.');return}
 if(!o.lx){if(!lxAllow(a,o))return;nv=a==='game'&&o.v?o.v:vr} /* gesperrte Modi (Level) bzw. laufende Lektion beenden */
 clearTimeout(qTimer);clearTimeout(drTimer);hideBanner();closeSheet(true);
 app=a;vr=nv;if(o.qv)qv=o.qv;if(a==='count')cm='drill';else if(a==='game'&&nv==='count')cm='table';saveMode();modeUI();useVar();
 setNote('');hl(null);$('sumbar').hidden=true;
 if(a==='game'){phase='bet';round=null;setFb('');renderTable()}
 else if(a==='quick')quickNew(o.h0);
 else if(a==='learn'){phase='idle';round=null;setFb('');learnUI()}
 else{phase='idle';round=null;setFb('');if(!o.lx)drill=null;ccDrillUI()}
 lockUI();dockUI();toTop();if(!LX){maybeFbIntro();maybeCcIntro()} /* in Lektionen keine Einführungen dazwischen */
}

/* ---- Einführung beim ersten Öffnen (auch über das Menü) ---- */
const INTRO=[
 {ic:'<rect x="3" y="5" width="10" height="14" rx="2"/><rect x="11" y="4" width="10" height="14" rx="2" transform="rotate(8 16 11)"/>',t:'Willkommen am Tisch',
  p:'<p>Hier lernst du Blackjack nach der Basic Strategy – berechnet genau für die Tischregeln, die du einstellst. Gespielt wird nur mit Spielgeld.</p>'},
 {ic:'<path d="M4 7h16M4 12h16M4 17h16"/>',t:'Die Modi',
  p:'<ul><li><b>Lernpfad</b> – von Level 1 bis 100: Lektionen, Prüfungen, XP und Abzeichen. Weitere Modi schaltest du dabei frei.</li><li><b>Klassisches Blackjack</b> – echter Tisch mit Einsatz und Konto, der Dealer spielt aus.</li><li><b>Free Bet Blackjack</b> – Double auf 9–11 und Split gratis, dafür ist eine Dealer-22 nur Push. Mit eigener Strategietabelle.</li><li><b>Quick Training</b> – nur Entscheidungen, so viel Zeit wie du willst. Deine Fehler kommen gezielt wieder.</li><li><b>Card Counting</b> – Karten zählen mit Hi-Lo: Zähl-Training und ein Tisch mit durchgehendem Schuh.</li></ul><p style="margin-top:10px">Umschalten kannst du oben links im Menü.</p>'},
 {ic:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',t:'So spielst du',
  p:'<p>Tippe unten auf den Einsatz, um ihn zu ändern – er bleibt für die nächsten Hände liegen. Dann <b>Austeilen</b> und selbst entscheiden: Hit, Stand, Double, Split.</p><p>Jeder Zug wird sofort bewertet. Nach der Hand zeigt die Leiste unten, ob du richtig gespielt hast – unter <b>Details</b> steht die ganze Auswertung.</p>'},
 {ic:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 4v16"/>',t:'Gut zu wissen',
  p:'<ul><li>Strategietabelle, Tischregeln und Statistik findest du im Menü.</li><li>Am Computer: Tasten <b>H S D P R</b>, Leertaste zum Austeilen und Weiter.</li><li>Auf dem Handy: „Zum Startbildschirm hinzufügen“ – dann läuft die App wie eine normale App, auch offline.</li></ul>'}
];
/* kurze Erklärung beim ersten Wechsel zu Free Bet (auch über „So funktioniert Free Bet“ in den Tischregeln) */
const FB_INTRO=[
 {ic:'<circle cx="12" cy="12" r="8.5"/><path d="M9 8.5h6M9 8.5v7M9 12h4.5"/>',t:'Free Bet Blackjack',
  p:()=>'<p>Gespielt wird wie beim klassischen Blackjack – aber das Casino legt dir in zwei Fällen einen <b>Gratis-Einsatz</b> dazu:</p><ul><li><b>Double gratis</b> mit harter '+(RS.free.fdbl==='10-11'?'10 oder 11':'9, 10 oder 11')+'</li><li><b>Split gratis</b> bei allen Paaren außer 10er – auch erneutes Splitten</li></ul><p style="margin-top:10px">Die Tasten zeigen dann ein goldenes <b>GRATIS</b>. Kostet ein Zug Geld, steht der Betrag darunter.</p>'},
 {ic:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',t:'So zählt ein Gratis-Einsatz',
  p:'<p>Er liegt als goldener Chip „frei“ neben deinem Einsatz.</p><ul><li><b>Gewinnt</b> die Hand, wird er wie echtes Geld ausgezahlt.</li><li><b>Verliert</b> sie, nimmt der Dealer ihn zurück – dich kostet er nichts.</li></ul><p style="margin-top:10px">Beispiel: 25 $ Einsatz, Gratis-Double auf 11, du gewinnst → +50 $. Du verlierst → −25 $.</p>'},
 {ic:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',t:'Der Haken: Dealer 22',
  p:'<p>Kommt der Dealer am Ende auf genau <b>22</b>, gewinnst du nicht – jede Hand, die noch im Spiel ist, ist ein <b>Push</b>. Nur dein Blackjack wird trotzdem bezahlt.</p><p>Darum ist der Hausvorteil höher als beim klassischen Spiel. Das Schild oben links zeigt ihn.</p>'},
 {ic:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 4v16"/>',t:'Die Strategie',
  p:'<ul><li>Nimm <b>jedes</b> Gratis-Double und jeden Gratis-Split.</li><li>Mit schwachen Händen (12–16) bleibst du seltener stehen – der Dealer-22 hilft dir nicht.</li><li>Die Strategietabelle hat einen Umschalter <b>Free Bet</b>. Felder mit weißer Ecke spielst du anders als klassisch.</li></ul>'}
];
/* einmaliger Hinweis für bisherige Nutzer nach dem Update: neuer Modus */
const NEWS=[{ic:'<circle cx="12" cy="12" r="8.5"/><path d="M9 8.5h6M9 8.5v7M9 12h4.5"/>',t:'Neu: Free Bet Blackjack',
 p:'<p>Es gibt einen neuen Modus! Bei Free Bet bekommst du <b>Double</b> auf harte 9–11 und <b>Split</b> (außer 10er) <b>gratis</b> – dafür ist eine Dealer-22 nur Push.</p><p>Mit eigener Strategietabelle, eigenen Tischregeln und Hausvorteil. Du findest ihn jederzeit im Menü oben links.</p>',
 next:'Ausprobieren',skip:'Später'}];
let introI=0,introRet=null,introSet=INTRO,introKey='bjintro';
function introUI(){
 const INTRO=introSet,s=INTRO[introI];
 $('introBody').innerHTML=`<div class="islide"><div class="iic"><svg viewBox="0 0 24 24" aria-hidden="true">${s.ic}</svg></div><h2 id="introT">${s.t}</h2>${typeof s.p==='function'?s.p():s.p}</div>`;
 $('introDots').innerHTML=INTRO.map((_,i)=>`<i class="${i===introI?'on':''}"></i>`).join('');
 $('introNext').textContent=s.next||(introI===INTRO.length-1?'Los geht’s':'Weiter');
 $('introSkip').textContent=s.skip||'Überspringen';
 $('introSkip').hidden=introI===INTRO.length-1&&!s.skip;
}
function showIntro(set=INTRO,k='bjintro'){introSet=set;introKey=k;introI=0;introRet=document.activeElement;openMenu(false);introUI();$('intro').hidden=false;$('introNext').focus()}
/* Free-Bet-Erklärung einmal beim ersten Wechsel zu Free Bet */
function maybeFbIntro(){if(curVar()==='free'&&$('intro').hidden&&!localStorage.getItem('bjfbintro'))showIntro(FB_INTRO,'bjfbintro')}
/* „Neu“ im Menü, bis Free Bet einmal geöffnet wurde */
function newUI(){const f=!localStorage.getItem('bjfbintro'),c=!localStorage.getItem('bjccintro');$('fbNew').hidden=!f;$('ccNew').hidden=!c;$('menuBtn').classList.toggle('hasnew',f||c)}
function closeIntro(go){$('intro').hidden=true;const first=introKey==='bjintro'&&!localStorage.getItem('bjintro');try{localStorage.setItem(introKey,'1');if(introKey==='bjintro'){localStorage.setItem('bjnews1','1');localStorage.setItem('bjnews2','1')}}catch(e){}newUI();
 if(go===true&&introSet===NEWS){setApp('game',{v:'free'});return}
 if(go===true&&introSet===NEWS2){setApp('count');return}
 if(lxAfterIntro(first,go))return;if(introRet&&introRet.focus)introRet.focus({preventScroll:true})}

/* ---- Ereignisse ---- */
$('menuBtn').onclick=e=>{e.stopPropagation();openMenu($('menu').hidden)};
$('menu').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.app==='learn')setApp('learn');
 else if(b.dataset.app==='count')setApp(cm==='table'?'game':'count',{v:'count'});
 else if(b.dataset.app)setApp(b.dataset.app,{v:b.dataset.v});
 else if(b.dataset.sheet)openSheet(b.dataset.sheet);
 else if(b.id==='sndBtn'){sndOn=!sndOn;try{localStorage.setItem('bjsound',sndOn?'1':'0')}catch(e){}sndUI();snd('chip')}
 else if(b.hasAttribute('data-intro')){const v=curVar();showIntro(v==='free'?FB_INTRO:v==='count'?CC_INTRO:INTRO,v==='free'?'bjfbintro':v==='count'?'bjccintro':'bjintro')}
});
document.addEventListener('click',e=>{if(!$('menu').hidden&&!e.target.closest('#menu'))openMenu(false)});
$('menu').addEventListener('keydown',e=>{
 const items=[...$('menu').querySelectorAll('button')],i=items.indexOf(document.activeElement);
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()}
});
document.querySelectorAll('.sh-x').forEach(b=>b.onclick=()=>closeSheet());
$('scrim').onclick=()=>closeSheet();
$('placard').onclick=()=>CC()?ccPlacard():openSheet('rules');
$('statPl').onclick=()=>openSheet('stats');
$('rulesForm').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-fbintro')){closeSheet(true);showIntro(FB_INTRO,'bjfbintro');return}
 if(rulesLocked())return;
 if(b.dataset.ck){ccSet(b.dataset.ck,b.dataset.i);return}
 if(b.id==='rdef'){R=Object.assign({},R.fb?DEF_FB:curVar()==='count'?DEF_CC:DEF);applyRules();return}
 if(b.dataset.p!==undefined){R=Object.assign({},presets()[+b.dataset.p].r);applyRules();return}
 const g=RULES.find(x=>x.k===b.dataset.k);if(!g)return;
 R[g.k]=g.o[+b.dataset.i][0];applyRules();
});
const tblEl=$('tbl');
tblEl.addEventListener('click',e=>{const c=e.target.closest('td[data-c]');if(c)playCell(c.dataset.c,+c.dataset.d)});
tblEl.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('td[data-c]')){e.preventDefault();e.stopPropagation();playCell(e.target.dataset.c,+e.target.dataset.d)}});
$('acts').addEventListener('click',e=>{const b=e.target.closest('button');if(b)act(b.dataset.a)});
$('sumbar').addEventListener('click',e=>{
 if(e.target.closest('[data-open]'))openSheet('fb');
 else if(e.target.closest('[data-next]')&&app==='quick'&&phase==='shown')quickNew();
});
$('picks').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pick=b.dataset.m;saveMode();modeUI();quickNew()});
$('qvar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.v===qv)return;setApp('quick',{qv:b.dataset.v})});
$('tvar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.v===tv)return;tv=b.dataset.v;table();if(round&&round.moves.length)hl(round.h)});
$('qReset').onclick=()=>{sess={n:0,ok:0,t:0,tn:0,streak:0};quickHUD()};
$('dealBtn').onclick=()=>{newRound();toTop()};
$('betToggle').onclick=()=>setEdit($('betEdit').hidden);
$('player').addEventListener('click',e=>{if(e.target.closest('.hand.idle .stacks')){setEdit(true);$('chips').querySelector('.chip').focus()}});
$('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c&&c.getAttribute('aria-disabled')!=='true')setBet(bank.bet+ +c.dataset.add)});
$('betClr').onclick=()=>setBet(0);
$('betHalf').onclick=()=>setBet(Math.max(MIN_BET,Math.floor(bank.bet/2/5)*5));
$('betDbl').onclick=()=>setBet(bank.bet*2);
$('betUndo').onclick=()=>{if(app!=='game'||phase!=='bet'||!betHist.length)return;bank.bet=betHist.pop();saveBank();snd('chip');betUI(true)};
$('refill').onclick=$('refill2').onclick=refill;
$('reset').onclick=()=>{st={n:0,ok:0,streak:0,best:0,miss:[],qn:0,qt:0};balHist=[bank.bal];try{localStorage.setItem('bjhist',JSON.stringify(balHist))}catch(e){}save();stats();quickHUD();markMiss();chartUI()};
$('introNext').onclick=()=>{if(introI<introSet.length-1){introI++;introUI();$('introNext').focus()}else closeIntro(true)};
$('introSkip').onclick=()=>closeIntro();
document.addEventListener('keydown',e=>{
 if(ccKey(e))return;
 if(e.key==='Escape'){
  if(!$('intro').hidden){closeIntro();return}
  if(sheetOpen){closeSheet();return}
  if(!$('menu').hidden){openMenu(false);$('menuBtn').focus();return}
  if(!$('betEdit').hidden&&app==='game'){setEdit(false);return}
 }
 if(!$('intro').hidden||sheetOpen)return;
 if(e.target.closest&&e.target.closest('#tbl,button,summary,#menu,a'))return;
 const k=e.key.toUpperCase();
 if('HSDPR'.includes(k)&&k.length===1)act(k);
 else if(e.key===' '||e.key==='Enter'){
  if(app==='game'&&phase==='bet'){e.preventDefault();newRound();window.scrollTo(0,0)}
  else if(app==='quick'&&phase==='shown'){e.preventDefault();quickNew()}
 }
});
matchMedia('(min-width:1000px)').addEventListener('change',()=>closeSheet(true));
/* Platz unten für die Leiste freihalten (ihre Höhe ändert sich je nach Zustand) */
if(window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty('--dockh',$('dock').offsetHeight+'px')).observe($('dock'));
/* Offline-Fähigkeit (nur über http/https, nicht beim direkten Öffnen der Datei) */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* Start der App: am Ende von count.js (lädt nach dieser Datei) */
