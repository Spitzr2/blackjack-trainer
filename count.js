/* Blackjack Strategie-Trainer – Card Counting mit Hi-Lo (nutzt engine.js, texte.js und ui.js; startet die App in der letzten Zeile)
   Zwei Teile (Umschalter oben):
   - Am Tisch (app 'game', Variante vr 'count'): durchgehender Schuh bis zur Schnittkarte, Mitspieler, Count-Schild mit
     Hilfe-Stufen, genauer Vorteil für den Restschuh, Count-Abfragen, Einsatzstaffel, Versicherung, Abweichungen (IDX).
   - Zähl-Training (app 'count'): Kartenwerte, Deck runterzählen, Hände zählen, True Count.
   Einstellungen und Statistik in 'bjcc'. */

/* ---- Einstellungen und Statistik ---- */
const CC_OPTS=[
 {k:'help',t:'Hilfe am Tisch',o:[['all','Alles zeigen'],['edge','Nur Vorteil'],['off','Aus (Prüfung)']]},
 {k:'bots',t:'Mitspieler am Tisch',o:[[0,'Keine'],[1,'1'],[2,'2'],[3,'3']]},
 {k:'pen',t:'Penetration (so tief wird gespielt)',o:[[.5,'50 %'],[.65,'65 %'],[.75,'75 %'],[.85,'85 %']]},
 {k:'spread',t:'Einsatzstaffel',o:[['1-4','1–4 Einheiten'],['1-8','1–8'],['1-12','1–12']]},
 {k:'unit',t:'Einheit',o:[[10,'10 $'],[25,'25 $'],[50,'50 $']]},
 {k:'chk',t:'Count-Abfragen (wenn der Count verborgen ist)',o:[['often','Oft'],['normal','Normal'],['off','Nie']]}
];
const CC_DEF={help:'all',bots:1,pen:.75,spread:'1-8',unit:25,chk:'normal',speed:'tap',deck:'full'};
const ccZero=()=>({n:0,ok:0});
const CC_ST0=()=>({chk:ccZero(),tcc:ccZero(),bet:ccZero(),dev:ccZero(),peek:0,shoes:0,rounds:0});
const CC_DR0=()=>({vals:{n:0,ok:0,best:0},deck:{n:0,ok:0,best:0,fast:''},hands:{n:0,ok:0,best:0,fast:''},tc:ccZero()});
let ccs={set:Object.assign({},CC_DEF),st:CC_ST0(),dr:CC_DR0(),hist:[]};
try{const s=JSON.parse(localStorage.getItem('bjcc'));if(s){
 for(const g of CC_OPTS)if(s.set&&g.o.some(o=>o[0]===s.set[g.k]))ccs.set[g.k]=s.set[g.k];
 if(s.set&&['tap','slow','mid','fast'].includes(s.set.speed))ccs.set.speed=s.set.speed;
 if(s.set&&['full','half'].includes(s.set.deck))ccs.set.deck=s.set.deck;
 if(s.st)ccs.st=Object.assign(CC_ST0(),s.st);
 if(s.dr)for(const k in ccs.dr)ccs.dr[k]=Object.assign(ccs.dr[k],s.dr[k]||{});
 if(Array.isArray(s.hist))ccs.hist=s.hist.filter(x=>Array.isArray(x)&&x.length===2);
}}catch(e){}
/* in einer Lektion gelten eigene Einstellungen (LX.setSave = deine eigenen) – gespeichert werden immer deine eigenen */
const ccSave=()=>{try{localStorage.setItem('bjcc',JSON.stringify(LX&&LX.setSave?Object.assign({},ccs,{set:LX.setSave}):ccs))}catch(e){}};
const CS=()=>ccs.set;
const ccHidden=()=>CS().help!=='all'; /* Count verborgen → Abfragen */

/* ---- Schuh ---- */
const FACES=[[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6'],[7,'7'],[8,'8'],[9,'9'],[10,'10'],[10,'B'],[10,'D'],[10,'K'],[11,'A']];
let shoeCC=null;
function ccNewShoe(){
 const cards=[];for(let d=0;d<R.decks;d++)for(const s of SU)for(const[v,f]of FACES)cards.push({v,s,f});
 for(let i=cards.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[cards[i],cards[j]]=[cards[j],cards[i]]}
 shoeCC={cards,pos:1,decks:R.decks,cut:Math.round(cards.length*CS().pen),cutOut:false,rc:0,edge:null,edges:[],since:0,next:ccNextChk(),
  s:{chk:ccZero(),bet:ccZero(),dev:ccZero(),peek:0,net:0,exp:0,maxTC:0,rounds:0},
  card(){const c=this.cards[this.pos++]||mkCard(CARDS[rnd(0,9)]);if(this.pos>=this.cut)this.cutOut=true;return c}};
 ccEdgeCalc();
}
const ccNextChk=()=>CS().chk==='often'?rnd(2,4):rnd(3,6);
const ccLeft=()=>shoeCC.cards.length-shoeCC.pos;
const ccDecksLeft=()=>Math.max(.25,ccLeft()/52);
const ccTC=()=>shoeCC?shoeCC.rc/ccDecksLeft():0;
/* True Count für die Bewertung: im Quick Training vorgegeben, am Tisch aus dem Schuh */
const ccTCnow=()=>round&&round.quick?round.tc:ccTC();
function ccSee(c){if(c&&!c.cnt&&shoeCC){c.cnt=1;shoeCC.rc+=HILO[c.v];shoeCC.s.maxTC=Math.max(shoeCC.s.maxTC,ccTC())}}
/* Zusammensetzung des Restschuhs (plus Karten, die die Rechnung selbst wieder entfernt) */
function ccRest(){const n={};for(const c of CARDS)n[c]=0;for(let i=shoeCC.pos;i<shoeCC.cards.length;i++)n[shoeCC.cards[i].v]++;return n}
function ccComp(add){
 let n;
 if(round&&round.quick)n=ccSynth(round.tc);
 else{n=ccRest();if(round&&!round.holeUp&&round.dc[1])n[round.dc[1].v]++}
 for(const v of add)n[v]++;
 return n;
}
/* Quick Training: Restschuh (3 Decks) mit passendem True Count – Low Cards bzw. High Cards fehlen */
function ccSynth(tc){
 const n={};for(const c of CARDS)n[c]=(c===10?16:4)*3;
 let rc=Math.round(tc*3);
 for(let i=0;rc>0&&i<200;i++){const c=2+i%5;if(n[c]>0){n[c]--;rc--}}
 for(let i=0;rc<0&&i<200;i++){const c=i%5===4?11:10;if(n[c]>0){n[c]--;rc++}}
 return n;
}
/* genauer Vorteil für den Restschuh – im Hintergrund (worker.js). edge = so, wie die App es lehrt: Basic Strategy mit
   Abweichungen beim aktuellen True Count und Versicherung / Even Money ab TC +3. Dazu edgeB = nur Basic Strategy,
   edgeBest = bestmöglich (jede Hand mit dem besten Zug für genau diese Karten). */
let edgeJob=0;
function ccEdgeCalc(){
 if(!shoeCC)return;const job=++edgeJob,sh=shoeCC,tc=ccTC();sh.edge=null;ccHUD();
 calcBg({job:'edge',rules:RS.count,strat:rulesCalc(RS.count,true).s,comp:ccRest(),tc}).then(r=>{
  if(job!==edgeJob||sh!==shoeCC||!r||r.err)return;
  sh.edge=r.idx;sh.edgeB=r.basic;sh.edgeBest=r.best;sh.edgeTc=tc;ccHUD();if(sheetOpen&&sheetOpen.id==='sh-cc')ccSheetUI()});
}
const ccEst=()=>-rulesCalc(RS.count,true).he+.005*ccTC(); /* Hi-Lo-Faustregel: +0,5 % je True Count */
const pctS=v=>(v>0?'+':v<0?'−':'±')+Math.abs(v*100).toFixed(2).replace('.',',')+' %';

/* ---- Count-Schild oben links (Hilfe-Stufen) ---- */
let peekTimer=0,peeking=false;
function ccHUD(){
 if(!(app==='game'&&vr==='count'))return;
 if((!shoeCC||shoeCC.decks!==R.decks)&&phase==='bet')ccNewShoe(); /* Schuh gleich beim Betreten des Tisches */
 const pl=$('placard'),h=CS().help,sh=shoeCC,e=sh&&sh.edge!==null?sh.edge:null;
 const lv=e===null?'y':e>0?'g':e>-.005?'y':'r';
 pl.className='placard g-only ccp lv-'+lv;
 const cnt=sh?`RC ${tcTxt(sh.rc).replace('±','')} · TC ${tcTxt(ccTC())}`:'RC 0 · TC 0';
 const ev=e===null?'…':pctS(e);
 if(h==='all'||peeking){$('heLbl').textContent=cnt;$('heVal').textContent=ev}
 else if(h==='edge'){$('heLbl').textContent='Dein Vorteil';$('heVal').textContent=ev}
 else{$('heLbl').textContent='Count';$('heVal').textContent='?'}
 ccTrayUI();
 pl.setAttribute('aria-label',h==='off'&&!peeking?'Count verborgen – antippen zum Nachsehen':`${h==='edge'&&!peeking?'':cnt+', '}Vorteil ${ev} – Details`);
}
/* Ablagestapel links und Kartenschuh rechts zeigen, wie weit der Schuh gespielt ist */
function ccTrayUI(){
 const t=$('tray');if(!shoeCC){t.innerHTML='';return}
 const n=shoeCC.cards.length,pl=Math.min(n,shoeCC.pos);
 t.innerHTML=`<div class="tin"><i style="height:${Math.max(4,pl/n*100)}%"></i></div><small>Ablage</small>`;
 t.setAttribute('aria-label',`Ablagestapel: ${num(Math.round(pl/52*10)/10)} von ${shoeCC.decks} Decks gespielt`);
}
function ccPlacard(){
 if(CS().help==='off'){
  if(!shoeCC)return;
  ccs.st.peek++;shoeCC.s.peek++;ccSave();peeking=true;ccHUD();clearTimeout(peekTimer);
  peekTimer=setTimeout(()=>{peeking=false;ccHUD()},2500);setNote('Nachgeschaut – zählt in der Statistik mit','no');return}
 openSheet('cc');
}

/* ---- Einsatzstaffel ---- */
const RAMP={'1-4':[1,1,2,3,4],'1-8':[1,1,2,4,6,8],'1-12':[1,1,2,4,8,12]};
const ccUnits=tc=>{const r=RAMP[CS().spread];return r[Math.max(0,Math.min(r.length-1,Math.floor(tc)))]};
const ccRec=tc=>Math.min(MAX_BET,ccUnits(tc)*CS().unit);
function ccBetUI(){
 const row=$('ccRow');if(!(app==='game'&&vr==='count')||!shoeCC){row.hidden=true;return}
 row.hidden=false;const h=CS().help,tc=ccTC(),rec=ccRec(tc);
 const r=$('ccRec');r.hidden=h==='off'||bank.bal<MIN_BET;
 r.innerHTML=h==='all'?`Empfohlen bei TC ${tcTxt(tc)}: <b>${money(rec)}</b> <small>(${ccUnits(tc)} ${ccUnits(tc)===1?'Einheit':'Einheiten'}) · antippen</small>`:`Empfohlen: <b>${money(rec)}</b> <small>· antippen</small>`;
 $('ccOut').hidden=!CS().bots;
}

/* ---- Runde am Tisch ---- */
const ccSeats=()=>{const n=CS().bots,b=Math.ceil(n/2);return Array.from({length:n},(_,i)=>({seat:i<b?i+1:i+2,side:i<b?'b':'a',cs:[],done:false}))};
function ccTick(k,ok){ccs.st[k].n++;if(ok)ccs.st[k].ok++;if(shoeCC&&shoeCC.s[k]){shoeCC.s[k].n++;if(ok)shoeCC.s[k].ok++}ccSave();lxTick(k,ok)}
/* Austeilen: erst ggf. Count-Abfrage, dann Einsatz bewerten, dann wie am Tisch reihum austeilen */
function ccNewRound(out,noChk){
 if(!shoeCC||shoeCC.decks!==R.decks)ccNewShoe();
 const seatsN=CS().bots+1;
 if(shoeCC.cutOut||ccLeft()<7*(seatsN+1)){shoeCC.cutOut=true;ccShoeEnd();return}
 if(!noChk&&ccHidden()&&CS().chk!=='off'&&shoeCC.since>=shoeCC.next){ccCheck(Math.random()<.5?'rc':'tc',()=>ccNewRound(out,true));return}
 const tc=ccTC(),bet=out?0:tableBet(),rec=ccRec(tc);
 let betChk=null;
 if(out){betChk={out:true,tc,ok:tc<=-1};ccTick('bet',betChk.ok)}
 else if(bank.bal>=MIN_BET){const ok=(bet>=rec*.75&&bet<=rec*1.5)||(ccUnits(tc)===1&&bet<=CS().unit*1.5)||(bet===capBet()&&bet<rec);
  betChk={bet,rec,tc,ok,u:ccUnits(tc)};ccTick('bet',ok)}
 if(!balHist.length)pushHist(bank.bal);
 bank.bal=Math.round((bank.bal-bet)*100)/100;betHist=[];setEdit(false);
 const sh=shoeCC,bots=ccSeats(),before=bots.filter(b=>b.side==='b'),after=bots.filter(b=>b.side==='a');
 const pcs=[];
 /* zwei Runden: Mitspieler vor dir, du, Mitspieler nach dir, Dealer (2. Karte verdeckt) */
 const dc=[];
 for(let k=0;k<2;k++){
  for(const b of before){const c=sh.card();ccSee(c);b.cs.push(c)}
  if(!out){const c=sh.card();ccSee(c);pcs.push(c)}
  for(const b of after){const c=sh.card();ccSee(c);b.cs.push(c)}
  const c=sh.card();if(k===0)ccSee(c);dc.push(c);
 }
 for(const b of bots)b.bj=handVal(vals(b.cs))[0]===21;
 const up=dc[0].v,hole=dc[1].v,dbj=(up===11&&hole===10)||(up===10&&hole===11);
 round={cc:true,out,h:out?null:startHand(pcs[0].v,pcs[1].v,up),shoe:sh,bet,dc,hands:out?[]:[{cs:pcs,base:bet,extra:0,fb:0,fx:0}],
  bots,act:0,moves:[],split:false,aces:false,dbj,holeUp:false,betChk,edge:sh.edge!==null?sh.edge:ccEst(),ins:null};
 sh.s.rounds++;sh.since++;ccs.st.rounds++;
 phase='dealer';saveBank();bankUI();if(bet)snd('chip');
 setFb('');hideBanner();hl(null);lockUI();renderTable();ccHUD();
 setNote(betChk?(betChk.out?(betChk.ok?`✓ Aussetzen passt (TC ${tcTxt(tc)})`:`Aussetzen lohnt sich erst bei TC −1 oder tiefer (jetzt ${tcTxt(tc)})`):
  betChk.ok?`✓ Einsatz passt zum Count`:`✕ Einsatz: bei TC ${tcTxt(tc)} wären ${money(rec)} richtig`):'',betChk&&!betChk.ok?'no':'ok');
 setStatus(out?'Du setzt diese Runde aus …':'Karten werden ausgeteilt …');dockUI();
 setTimeout(ccAfterDeal,RM()?100:650);
}
/* Versicherung, wenn der Dealer ein Ass zeigt */
function ccAfterDeal(){
 if(!round||!round.cc)return;
 if(!round.out&&round.dc[0].v===11){phase='ins';dockUI();return}
 ccAfterIns();
}
function ccInsUI(){
 const em=round.h&&round.h.t==='bj',amt=Math.min(round.bet/2,bank.bal);
 $('insQ').innerHTML=em?`<b>Even Money?</b><small>Du hast Blackjack, der Dealer zeigt ein Ass. Even Money = sicher 1:1 statt ${PAY[R.bj]}.</small>`
  :`<b>Versicherung?</b><small>${round.bet?`Kostet ${money(amt)} (halber Einsatz) und zahlt 2:1, wenn der Dealer Blackjack hat.`:'Ohne Einsatz – nur die Entscheidung zählt.'}</small>`;
}
function ccIns(take){
 if(phase!=='ins')return;
 const tc=ccTC(),ok=take===(tc>=INS_IDX),em=round.h&&round.h.t==='bj';
 const amt=take&&round.bet?Math.min(round.bet/2,bank.bal):0;
 bank.bal-=amt;round.ins={take,ok,tc,amt,em};if(amt)snd('chip');
 ccTick('dev',ok);st.n++;if(ok){st.ok++;st.streak++;st.best=Math.max(st.best,st.streak)}else st.streak=0;save();stats();
 setNote(ok?`✓ ${take?'Versichern':'Nicht versichern'} ist richtig (TC ${tcTxt(tc)})`:`✕ ${em?'Even Money':'Versicherung'} erst ab TC +${INS_IDX} – jetzt ${tcTxt(tc)}${take?'':', also hier nehmen'}`,ok?'ok':'no');
 saveBank();bankUI();ccAfterIns();
}
async function ccAfterIns(){
 const up=round.dc[0].v;
 if(round.dbj&&peeks(up)){natural();return}
 phase='dealer';dockUI();
 await ccBotsPlay('b');
 if(round.out){advance();return}
 phase='play';
 if(round.h.t==='bj'){const hd=round.hands[0];hd.done=true;hd.bj=true;advance();return}
 renderTable();dockUI();
}
/* Mitspieler spielen fehlerfrei nach Basic Strategy (ohne Split) */
function ccBotMove(cs,up){
 const vs=vals(cs),[t,s]=handVal(vs),two=vs.length===2;
 if(t>=21)return'S';
 let a;
 if(s>0){const x=t-11;a=x>=2&&x<=9?STRAT['soft:'+x+':'+up]:x>=10?'S':'H';if(a==='D'&&!(two&&canD(t,s,false)))a=t>=18?'S':'H'}
 else{a=t>17?'S':t<5?'H':STRAT['hard:'+t+':'+up]||'H';if(a==='D'&&!(two&&canD(t,s,false)))a='H'}
 if(a==='R'&&!(two&&R.sur))a='H';if(a==='P')a='H';
 return a;
}
async function ccBotsPlay(side){
 for(const b of round.bots.filter(x=>x.side===side)){
  if(b.bj){b.done=true;continue}
  round.botAct=b.seat;renderTable();
  for(let g=0;g<12&&!b.done;g++){
   const a=ccBotMove(b.cs,round.dc[0].v);
   if(a==='S'){b.done=true;break}
   if(a==='R'){b.sur=true;b.done=true;setStatus(`Platz ${b.seat} gibt auf`);await wait(450);break}
   setStatus(`Platz ${b.seat}: ${N[a]}`);await wait(520);
   const c=round.shoe.card();ccSee(c);b.cs.push(c);renderTable();ccHUD();
   if(a==='D'||handVal(vals(b.cs))[0]>=21)b.done=true;
  }
  await wait(250);
 }
 round.botAct=0;renderTable();
}
const ccBotsLive=()=>round.bots.some(b=>!b.sur&&!b.bj&&handVal(vals(b.cs))[0]<=21);
function ccBotsSettle(){
 const dt=handVal(vals(round.dc))[0];
 for(const b of round.bots){const t=handVal(vals(b.cs))[0];
  b.res=round.dbj?(b.bj?'push':'lose'):b.bj?'bj':b.sur?'sur':t>21?'bust':dt>21||t>dt?'win':t===dt?'push':'lose'}
}
/* Versicherung abrechnen: zahlt 2:1 bei Dealer-Blackjack */
function ccInsSettle(){const i=round.ins;if(!i||!i.amt)return 0;if(round.dbj){bank.bal+=3*i.amt;return 2*i.amt}return-i.amt}
const BRES={win:'✓',bj:'BJ',push:'=',lose:'✕',bust:'✕',sur:'½'};
function ccBotsHTML(){
 const r=round;if(!r||!r.cc||!r.bots.length)return'';
 const seat=b=>{const[t]=handVal(vals(b.cs));
  return`<div class="bot${r.botAct===b.seat?' act':''}" data-n="${Math.min(5,b.cs.length)}"><div class="bc">${cardsHTML(b.cs)}</div>
  <span class="bt${t>21?' bust':''}${b.bj?' bj':''}">${b.bj?'BJ':t}</span>${b.res?`<em class="br ${b.res}">${BRES[b.res]}</em>`:''}<small>Platz ${b.seat}</small></div>`};
 return r.bots.filter(b=>b.side==='b').map(seat).join('')+`<div class="bot me"><small>${r.out?'Du (aus)':'Du'}</small></div>`+r.bots.filter(b=>b.side==='a').map(seat).join('');
}
/* nach der Abrechnung: Verlauf, erwarteter Gewinn, Vorteil neu, Schnittkarte */
function ccEndRound(net){
 const sh=shoeCC,r=round;if(!sh)return;
 const exp=(r.edge||0)*r.bet;sh.s.net+=net;sh.s.exp+=exp;
 const last=ccs.hist.length?ccs.hist[ccs.hist.length-1]:[0,0];
 if(r.bet){ccs.hist.push([Math.round((last[0]+net)*100)/100,Math.round((last[1]+exp)*100)/100]);if(ccs.hist.length>300)ccs.hist=ccs.hist.slice(-300)}
 sh.edges.push(ccTC());ccSave();ccEdgeCalc();ccHUD();
 if(sh.cutOut)setTimeout(()=>{if(app==='game'&&vr==='count'&&phase==='bet'&&shoeCC===sh&&$('ccdlg').hidden)ccShoeEnd()},RM()?300:1900);
}
/* Einsatz und Versicherung in der Auswertung */
function ccOutTxt(r){
 let t='';const b=r.betChk,eh=u=>u+' '+(u===1?'Einheit':'Einheiten');
 if(b)t+=b.out?(b.ok?` Aussetzen bei TC ${tcTxt(b.tc)} war richtig.`:` Aussetzen lohnt sich erst ab TC −1 abwärts (es war ${tcTxt(b.tc)}).`)
  :b.ok?` Einsatz passend zum Count (TC ${tcTxt(b.tc)}: ${eh(b.u)}).`:` Einsatz: Bei TC ${tcTxt(b.tc)} wären ${money(b.rec)} richtig gewesen (${eh(b.u)}), du hattest ${money(b.bet)}.`;
 const i=r.ins;
 if(i)t+=` ${i.em?'Even Money':'Versicherung'} ${i.take?'genommen':'abgelehnt'} – ${i.ok?'richtig':'falsch'} bei TC ${tcTxt(i.tc)} (erst ab +${INS_IDX} nehmen)${i.amt?(r.dbj?`, sie zahlte ${money(2*i.amt)}`:`, ${money(i.amt)} verloren`):''}.`;
 if(r.bet&&r.edge!==undefined)t+=` Dein Vorteil in dieser Runde: ${pctS(r.edge)}.`;
 return t;
}

/* ---- Dialog (Abfragen, Schuh-Auswertung) mit Zahlenfeld ---- */
let dlgRet=null,dlgDone=null;
function dlgOpen(html,done){dlgRet=document.activeElement;dlgDone=done||null;$('ccdBox').innerHTML=html;$('ccdlg').hidden=false;
 const f=$('ccdBox').querySelector('.deal,button');if(f)f.focus()}
function dlgClose(){$('ccdlg').hidden=true;pad=null;const d=dlgDone;dlgDone=null;if(d)d();else if(dlgRet&&dlgRet.focus)dlgRet.focus({preventScroll:true})}
let pad=null;
const padHTML=(lbl='Prüfen')=>`<div class="pad"><output class="pv" id="padV" aria-live="polite">?</output><div class="pk">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-pk="${n}">${n}</button>`).join('')}<button type="button" data-pk="±" aria-label="Vorzeichen wechseln">+/−</button><button type="button" data-pk="0">0</button><button type="button" data-pk="⌫" aria-label="Löschen">⌫</button></div><button type="button" class="deal pok" data-pk="ok">${lbl} <kbd>Enter</kbd></button></div>`;
function padOpen(cb){pad={v:'',neg:false,cb};padShow()}
function padShow(){const e=$('padV');if(!e||!pad)return;e.textContent=pad.v===''?'?':(pad.neg&&+pad.v?'−':+pad.v?'+':'')+pad.v;e.classList.toggle('neg',pad.neg)}
function padKey(k){
 if(!pad)return;
 if(k==='ok'){if(pad.v==='')return;const v=(pad.neg?-1:1)*+pad.v,cb=pad.cb;pad=null;cb(v);return}
 if(k==='⌫')pad.v=pad.v.slice(0,-1);else if(k==='±'||k==='-'||k==='+')pad.neg=k==='-'?true:k==='+'?false:!pad.neg;
 else if(/^\d$/.test(k)&&pad.v.length<2)pad.v=(pad.v==='0'?'':pad.v)+k;
 padShow();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pk]');if(b)padKey(b.dataset.pk)});
/* Count-Abfrage am Tisch */
function ccCheck(kind,then){
 const q=kind==='rc'?'Wie hoch ist der <b>Running Count</b>?':'Wie hoch ist der <b>True Count</b>? <small>Running Count ÷ restliche Decks, als ganze Zahl</small>';
 dlgOpen(`<div class="islide"><div class="iic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.5M12 17v.5"/><circle cx="12" cy="12" r="9"/></svg></div><h2 id="ccdT">Kurze Abfrage</h2><p class="pq">${q}</p></div>${padHTML()}<button type="button" class="reset skip" data-dlgx>Überspringen</button>`,then);
 padOpen(v=>{
  const sh=shoeCC,rc=sh.rc,tc=ccTC(),ok=kind==='rc'?v===rc:[Math.floor(tc),Math.round(tc),Math.trunc(tc)].includes(v);
  ccTick(kind==='rc'?'chk':'tcc',ok);if(kind!=='rc'){sh.s.chk.n++;if(ok)sh.s.chk.ok++}
  sh.since=0;sh.next=ccNextChk();snd(ok?'ok':'no');
  const exp=kind==='rc'?`Running Count: <b>${tcTxt(rc).replace('±','')}</b>`:`Running Count ${tcTxt(rc).replace('±','')} ÷ ${num(Math.round(ccDecksLeft()*10)/10)} Decks = <b>${tcTxt(tc)}</b>`;
  $('ccdBox').innerHTML=`<div class="islide res ${ok?'ok':'no'}"><div class="iic">${ok?'✓':'✕'}</div><h2 id="ccdT">${ok?'Richtig!':'Leider daneben'}</h2><p>${exp}${ok?'':` – du hattest ${tcTxt(v).replace('±','')}.`}</p>${ok?'':'<p>Gezählt wird ab jetzt mit dem richtigen Wert weiter.</p>'}</div><button type="button" class="deal" data-dlgx>Weiter <kbd>Enter</kbd></button>`;
  $('ccdBox').querySelector('.deal').focus();
 });
}
/* Schnittkarte erreicht: Auswertung des Schuhs, dann neu mischen */
function ccShoeEnd(){
 const sh=shoeCC;if(!sh)return;
 if(ccHidden()&&CS().chk!=='off'&&!sh.finalChk){sh.finalChk=true;ccCheck('rc',ccShoeEnd);return}
 const s=sh.s,q=x=>x.n?`${x.ok}/${x.n}`:'–',luck=s.net-s.exp;
 dlgOpen(`<div class="islide"><div class="iic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="11" rx="2"/><path d="M7 9V6h10v3M9 4h6"/></svg></div><h2 id="ccdT">Schnittkarte – Schuh zu Ende</h2>
 <div class="sumg"><div><b>${q(s.chk)}</b><span>Count-Abfragen</span></div><div><b>${q(s.bet)}</b><span>Einsätze passend</span></div><div><b>${q(s.dev)}</b><span>Abweichungen</span></div><div><b>${tcTxt(s.maxTC)}</b><span>Höchster TC</span></div></div>
 ${s.exp||s.net?`<p>Ergebnis <b class="${s.net>=0?'pos':'neg'}">${smoney(s.net)}</b> · erwartet ${smoney(Math.round(s.exp*100)/100)}. ${Math.abs(luck)<1?'':luck>0?'Du hattest Glück – die Karten waren besser als der Schnitt.':'Pech – die Karten liefen schlechter als der Schnitt. Auf lange Sicht zählt nur der erwartete Wert.'}</p>`:''}
 ${s.peek?`<p>${s.peek}× nachgeschaut.</p>`:''}${ccCurve(sh.edges)}</div><button type="button" class="deal" data-dlgx>Neu mischen <kbd>Enter</kbd></button>`,()=>{ccs.st.shoes++;ccSave();ccNewShoe();round=null;renderTable();dockUI();setNote('Neu gemischt – eine Karte wird verbrannt. Der Count beginnt bei 0.','ok');lxShoe(s)});
}
/* True Count im Verlauf des Schuhs */
function ccCurve(a){
 if(a.length<2)return'';
 const W=300,H=70,mn=Math.min(-2,...a),mx=Math.max(2,...a),sx=i=>i*W/(a.length-1),sy=v=>H-(v-mn)/(mx-mn)*H;
 return`<div class="cvb"><span>True Count im Verlauf</span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="True Count von ${tcTxt(a[0])} bis ${tcTxt(a[a.length-1])}"><line class="base" x1="0" x2="${W}" y1="${sy(0)}" y2="${sy(0)}"/><polyline class="ln" points="${a.map((v,i)=>sx(i).toFixed(1)+','+sy(v).toFixed(1)).join(' ')}"/></svg></div>`;
}

/* ---- Fenster „Count und Vorteil“ ---- */
function ccSheetUI(){
 const sh=shoeCC,b=$('ccBody');
 if(!sh){b.innerHTML='<p class="ph">Teile die erste Hand aus – dann siehst du hier Count und Vorteil.</p>';return}
 const tc=ccTC(),e=sh.edge,est=ccEst();
 b.innerHTML=`<div class="stats"><div class="st"><div class="v">${tcTxt(sh.rc).replace('±','')}</div><div class="k">Running Count</div></div><div class="st"><div class="v">${tcTxt(tc)}</div><div class="k">True Count</div></div>
 <div class="st"><div class="v">${num(Math.round(ccDecksLeft()*10)/10)}</div><div class="k">Decks im Schuh (${ccLeft()} Karten)</div></div><div class="st"><div class="v ${e>0?'pos':'neg'}">${e===null?'…':pctS(e)}</div><div class="k">Dein Vorteil, genau</div></div></div>
 <p class="tnote" style="margin-top:10px">Genau berechnet für die Karten, die wirklich noch im Schuh liegen – so gespielt, wie du es lernst: Basic Strategy mit den Abweichungen beim jetzigen True Count und Versicherung ab TC +${INS_IDX}.</p>
 ${e!==null&&sh.edgeB!==undefined?`<div class="edgeb"><span>Nur Basic Strategy <b>${pctS(sh.edgeB)}</b></span><span>Abweichungen und Versicherung <b class="${e-sh.edgeB>=0?'pos':'neg'}">${pctS(e-sh.edgeB)}</b></span><span>Bestmöglich <b>${pctS(sh.edgeBest)}</b></span></div>`:''}
 <p class="tnote">„Bestmöglich“ heißt: jede Hand mit dem Zug, der bei genau diesen Karten am meisten bringt – mehr geht nicht. Die Hi-Lo-Faustregel (Hausvorteil der Regeln plus 0,5 % je True Count) ergibt <b>${pctS(est)}</b>.</p>
 ${ccCurve(sh.edges.concat([tc]))}
 <h3 class="rg">Einsatzstaffel (${CS().spread.replace('-','–')}, Einheit ${money(CS().unit)})</h3>${rampHTML(tc)}
 ${ccSeg(CC_OPTS[0])}<p class="tnote">Versicherung und Even Money nimmst du ab True Count +${INS_IDX}.</p>`;
}
function rampHTML(tc){
 const r=RAMP[CS().spread],L=r.length-1,cur=Math.max(1,Math.min(L,Math.floor(tc)));
 return`<div class="ramp">${r.slice(1).map((x,j)=>{const i=j+1;return`<span class="${i===cur?'on':''}"><small>TC ${i===1?'≤ +1':i===L?'≥ +'+i:'+'+i}</small><b>${x}×</b><small>${money(Math.min(MAX_BET,x*CS().unit))}</small></span>`}).join('')}</div>`;
}
const ccSeg=g=>`<fieldset class="seg"><legend>${g.t}</legend><div>${g.o.map((o,i)=>`<button type="button" data-ck="${g.k}" data-i="${i}" aria-pressed="${CS()[g.k]===o[0]}">${o[1]}</button>`).join('')}</div></fieldset>`;
function ccRulesHTML(){return`<h3 class="rg">Card Counting</h3>${CC_OPTS.map(g=>g.k==='chk'&&!ccHidden()?'':ccSeg(g)).join('')}<p class="rnote">Penetration gilt ab dem nächsten Schuh. Abfragen gibt es nur, wenn der Count verborgen ist (Hilfe „Nur Vorteil“ oder „Aus“).</p>`}
function ccSet(k,i){
 const g=CC_OPTS.find(x=>x.k===k);if(!g)return;CS()[k]=g.o[+i][0];ccSave();
 if(k==='pen'&&shoeCC&&!shoeCC.s.rounds)shoeCC.cut=Math.round(shoeCC.cards.length*CS().pen);
 rulesUI();ccHUD();if(sheetOpen&&sheetOpen.id==='sh-cc')ccSheetUI();if(app==='game'&&phase==='bet')betUI();renderTable();
}

/* ---- Zähl-Training ---- */
const DRILLS=[
 {k:'vals',t:'Kartenwerte',d:'Eine Karte erscheint – tippe +1, 0 oder −1. 20 Karten auf Zeit.'},
 {k:'deck',t:'Deck runterzählen',d:'Karte für Karte durch ein Deck (ein paar Karten bleiben verdeckt). Am Ende den Running Count eingeben.'},
 {k:'hands',t:'Hände zählen',d:'Es kommen 2–3 Karten gleichzeitig wie bei einer Runde. Paare verrechnen: K + 5 = 0.'},
 {k:'tc',t:'True Count',d:'Running Count und Ablagestapel sind gegeben – schätze die restlichen Decks und rechne um.'}
];
const SPEEDS=[['tap','Eigenes Tempo'],['slow','Langsam'],['mid','Mittel'],['fast','Schnell']];
const SPD={slow:1100,mid:650,fast:380};
let drill=null,drTimer=0;
const deckCards=()=>{const a=[];for(const s of SU)for(const[v,f]of FACES)a.push({v,s,f});for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const hv=v=>HILO[v]>0?'+1':HILO[v]<0?'−1':'0';
function ccDrillUI(){
 clearTimeout(drTimer);const el=$('ccDrill');
 if(!drill){
  const D=ccs.dr,best=k=>{const x=D[k];return k==='tc'?(x.n?`${Math.round(x.ok/x.n*100)} % richtig`:'Noch nicht geübt'):x.best?`Bestzeit ${secs(x.best)}${x.fast?' · bis Tempo '+SPEEDS.find(s=>s[0]===x.fast)[1]:''}`:x.n?`${x.ok}/${x.n} richtig`:'Noch nicht geübt'};
  el.innerHTML=`<p class="drh">Hi-Lo: <b>2–6 = +1</b> · <b>7–9 = 0</b> · <b>10, Bild, Ass = −1</b></p>
  <div class="dgrid">${DRILLS.map((d,i)=>`<button type="button" class="dcard" data-drill="${d.k}"><span class="dn">${i+1}</span><b>${d.t}</b><small>${d.d}</small><em>${best(d.k)}</em></button>`).join('')}</div>
  ${ccSegS('speed','Tempo (Deck und Hände)',SPEEDS)}${ccSegS('deck','Deck runterzählen',[['full','Ganzes Deck'],['half','Halbes Deck']])}
  <button type="button" class="reset" data-go="table">Zum Tisch mit Count</button>`;
  return;
 }
 el.innerHTML=drill.html();
 if(drill.after)drill.after();
}
const ccSegS=(k,t,o)=>`<fieldset class="seg"><legend>${t}</legend><div>${o.map(([v,n])=>`<button type="button" data-cs="${k}" data-v="${v}" aria-pressed="${CS()[k]===v}">${n}</button>`).join('')}</div></fieldset>`;
const bigCard=c=>`<div class="dc" style="--cw:clamp(96px,30vw,132px)">${cardHTML(c,' new')}</div>`;
const drHead=(t,p)=>`<div class="drtop"><button type="button" class="det" data-drx>Beenden</button><b>${t}</b><span>${p||''}</span></div>`;
function drStart(k){
 const sp=CS().speed;
 if(k==='vals'){const cs=deckCards().slice(0,20);
  drill={k,cs,i:0,ok:0,t0:0,fb:'',html(){if(this.i>=this.cs.length)return drResult(this);
   return drHead('Kartenwerte',`${this.i+1}/20`)+bigCard(this.cs[this.i])+`<p class="dfb">${this.fb}</p><div class="hl3">${['+1','0','−1'].map((x,j)=>`<button type="button" data-hv="${1-j}" class="hv${j}">${x}<kbd>${['+','0','−'][j]}</kbd></button>`).join('')}</div>`}}}
 else if(k==='deck'||k==='hands'){
  let cs=deckCards(),groups;
  if(k==='deck'){cs=CS().deck==='half'?cs.slice(0,26):cs.slice(0,52-rnd(3,8));groups=cs.map(c=>[c])}
  else{groups=[];let i=0;while(groups.length<12){const n=rnd(2,3);groups.push(cs.slice(i,i+n));i+=n}cs=groups.flat()}
  drill={k,groups,i:0,t0:0,sp,html(){
   if(this.ans!==undefined)return drResult(this);
   if(this.i>=this.groups.length)return drHead(this.k==='deck'?'Deck runterzählen':'Hände zählen','Fertig')+`<p class="pq">Wie hoch ist der <b>Running Count</b>?</p>${padHTML()}`;
   const g=this.groups[this.i];
   return drHead(this.k==='deck'?'Deck runterzählen':'Hände zählen',`${this.i+1}/${this.groups.length}`)+`<div class="dprog"><i style="width:${this.i/this.groups.length*100}%"></i></div><div class="dc grp" style="--cw:${g.length>1?'clamp(80px,24vw,110px)':'clamp(96px,30vw,132px)'}" ${this.sp==='tap'?'data-tapnext role="button" tabindex="0" aria-label="Nächste Karte"':''}>${g.map(c=>cardHTML(c,' new')).join('')}</div>`+(this.sp==='tap'?'<button type="button" class="deal" data-tapnext>Weiter <kbd>Leertaste</kbd></button>':'<p class="dfb">Läuft automatisch …</p>')},
   after(){if(this.ans!==undefined)return;
    if(this.i>=this.groups.length){if(!this.t1)this.t1=performance.now();padOpen(v=>{this.ans=v;drFinish(this)});return}
    if(!this.t0)this.t0=performance.now();
    if(this.sp!=='tap')drTimer=setTimeout(()=>{this.i++;ccDrillUI()},SPD[this.sp]*(this.k==='hands'?1.5:1))}};
 }
 else{drill={k,q:0,ok:0,qn:LX&&LX.qn||10,html(){if(this.q>=this.qn)return drResult(this);if(!this.cur)this.cur=tcQ();const c=this.cur;
  if(c.ans!==undefined){const okv=c.ok;return drHead('True Count',`${this.q+1}/${this.qn}`)+`<div class="tcq"><div><small>Running Count</small><b>${tcTxt(c.rc).replace('±','')}</b></div>${trayHTML(c.played,c.D,true)}</div><div class="islide res ${okv?'ok':'no'}"><p><b>${okv?'✓ Richtig':'✕ Richtig wäre '+tcTxt(Math.round(c.tc))}</b> – abgelegt sind ${num(c.played)} Decks, im Schuh also noch ${num(c.D-c.played)}. ${tcTxt(c.rc).replace('±','')} ÷ ${num(c.D-c.played)} = ${tcTxt(c.tc)}.</p></div><button type="button" class="deal" data-tcnext>Weiter <kbd>Enter</kbd></button>`}
  return drHead('True Count',`${this.q+1}/${this.qn}`)+`<div class="tcq"><div><small>Running Count</small><b>${tcTxt(c.rc).replace('±','')}</b></div>${trayHTML(c.played,c.D,true)}</div><p class="pq">True Count? <small>Schuh mit ${c.D} Decks</small></p>${padHTML()}`},
  after(){const c=this.cur;if(c&&c.ans===undefined&&this.q<this.qn)padOpen(v=>{c.ans=v;c.ok=[Math.floor(c.tc),Math.round(c.tc),Math.trunc(c.tc)].includes(v);if(c.ok)this.ok++;ccs.dr.tc.n++;if(c.ok)ccs.dr.tc.ok++;ccSave();snd(c.ok?'ok':'no');ccDrillUI()})}};
 }
 ccDrillUI();
}
function tcQ(){const D=Math.max(2,RS.count.decks),steps=(D-1)*2,played=rnd(1,steps)/2,rem=D-played,t=rnd(-3,6)+(Math.random()<.5?.5:0),rc=Math.round(t*rem)||1;return{D,played,rc,tc:rc/rem}}
/* Ablagestapel: Höhe nach abgespielten Decks, mit Strichen je Deck */
function trayHTML(played,total,ticks){
 const h=Math.max(3,played/total*100);
 return`<div class="tray big" role="img" aria-label="Ablagestapel"><div class="tin"><i style="height:${h}%"></i>${ticks?Array.from({length:total-1},(_,j)=>`<u style="bottom:${(j+1)/total*100}%"></u>`).join(''):''}</div><small>Ablage</small></div>`;
}
function drVal(v){
 const d=drill;if(!d||d.k!=='vals'||d.i>=d.cs.length)return;if(!d.t0)d.t0=performance.now();
 const c=d.cs[d.i],ok=HILO[c.v]===v;if(ok)d.ok++;snd(ok?'ok':'no');
 d.fb=ok?'':`✕ ${c.f} zählt ${hv(c.v)}`;d.i++;if(d.i>=d.cs.length){d.t1=performance.now();drFinish(d)}ccDrillUI();
}
function drFinish(d){
 const D=ccs.dr[d.k],time=(d.t1||performance.now())-d.t0;d.time=time;
 if(d.k==='vals'){D.n++;if(d.ok===20){D.ok++;if(!D.best||time<D.best)D.best=time}}
 else{const rc=d.groups.flat().reduce((a,c)=>a+HILO[c.v],0);d.rc=rc;d.ok=d.ans===rc;D.n++;
  if(d.ok){D.ok++;if(d.sp==='tap'){if(!D.best||time<D.best)D.best=time}else{const o=['slow','mid','fast'];if(o.indexOf(d.sp)>o.indexOf(D.fast||''))D.fast=d.sp}}
  snd(d.ok?'ok':'no')}
 ccSave();ccDrillUI();
}
function drResult(d){
 if(!d.lxDone){d.lxDone=true;lxDrill(d)} /* Lernpfad: XP, Lektion auswerten */
 const again=`<div class="ibtns"><button type="button" class="reset" data-drx>Übersicht</button><button type="button" class="deal" data-drill="${d.k}">Nochmal</button></div>`;
 if(d.k==='vals')return drHead('Kartenwerte','Ergebnis')+`<div class="islide res ${d.ok===20?'ok':'no'}"><div class="iic">${d.ok===20?'✓':d.ok}</div><h2>${d.ok}/20 richtig</h2><p>Zeit ${secs(d.time)} · Ø ${secs(d.time/20)} pro Karte${d.ok===20&&ccs.dr.vals.best===d.time?' – neue Bestzeit!':''}</p>${d.ok<20?'<p>Bestzeiten zählen nur bei 20/20.</p>':''}</div>`+again;
 if(d.k==='tc')return drHead('True Count','Ergebnis')+`<div class="islide res ${d.ok>=d.qn*.8?'ok':'no'}"><div class="iic">${d.ok}</div><h2>${d.ok}/${d.qn} richtig</h2><p>Gezählt wird ganzzahlig: Abrunden und normales Runden gelten beide.</p></div>`+again;
 const nx={slow:'mid',mid:'fast'}[d.sp];
 let run=0;const seq=d.ok?'':`<div class="seq"><h3>So lief der Count</h3>${d.groups.map(g=>{const n=g.reduce((a,c)=>a+HILO[c.v],0);run+=n;return`<span><i>${g.map(c=>c.f).join(' ')}</i><small>${d.k==='hands'?tcTxt(n).replace('±','0')+' → ':''}${tcTxt(run).replace('±','')}</small></span>`}).join('')}</div>`;
 return drHead(d.k==='deck'?'Deck runterzählen':'Hände zählen','Ergebnis')+`<div class="islide res ${d.ok?'ok':'no'}"><div class="iic">${d.ok?'✓':'✕'}</div><h2>${d.ok?'Richtig!':'Richtig wäre '+tcTxt(d.rc).replace('±','')}</h2><p>${d.ok?'':'Du hattest '+tcTxt(d.ans).replace('±','')+'. '}${d.sp==='tap'?'Zeit '+secs(d.time)+'.':'Tempo '+SPEEDS.find(s=>s[0]===d.sp)[1]+'.'}${d.k==='deck'&&d.ok&&CS().deck==='full'?' Die verdeckten Karten hatten zusammen '+tcTxt(-d.rc).replace('±','0')+' – ein ganzes Deck ergibt immer 0.':''}</p>${d.ok&&nx?`<p class="tip2">Stark! Probier als Nächstes Tempo <b>${SPEEDS.find(s=>s[0]===nx)[1]}</b>.</p>`:''}</div>${seq}`+again;
}
$('ccDrill').addEventListener('click',e=>{
 const t=e.target.closest('[data-drill],[data-drx],[data-hv],[data-tapnext],[data-tcnext],[data-cs],[data-go]');if(!t)return;
 if(t.dataset.drill){drStart(t.dataset.drill);return}
 if(t.hasAttribute('data-drx')){if(LX){lxAbort();return}drill=null;pad=null;ccDrillUI();return}
 if(t.dataset.hv!==undefined){drVal(+t.dataset.hv);return}
 if(t.hasAttribute('data-tapnext')&&drill&&drill.i<drill.groups.length){drill.i++;ccDrillUI();return}
 if(t.hasAttribute('data-tcnext')&&drill){drill.q++;drill.cur=null;ccDrillUI();return}
 if(t.dataset.cs){CS()[t.dataset.cs]=t.dataset.v;ccSave();ccDrillUI();return}
 if(t.dataset.go==='table')setApp('game',{v:'count'});
});

/* ---- Quick Training mit Count (Abweichungen) ---- */
/* Hand für das Training: meist eine Hand mit Abweichung, True Count in der Nähe des Index */
function ccQuickHand(){
 const list=IDX.filter(e=>idxFor(e.c,e.d).includes(e));
 if(list.length&&Math.random()<.7){const e=list[rnd(0,list.length-1)],[t,v]=e.c.split(':'),n=+v;
  const h=t==='pair'?{t:'pair',c:[n,n],p:n}:mkHardTotal(n);h.d=e.d;return h}
 return null;
}
function ccQuickTC(h){
 const c=h.t==='pair'?'pair:'+h.p:h.t==='hard'?'hard:'+h.tot:null,e=c&&idxFor(c,h.d)[0];
 return e?idxOf(e)+rnd(-3,3)+(Math.random()<.3?.5:0):rnd(-3,5);
}

/* ---- Strategietabelle: Index je Feld ---- */
function ccIdxCell(c,d){const e=idxFor(c,d)[0];return e?{e,i:idxOf(e)}:null}
function ccIdxList(){
 const all=IDX.filter(e=>idxFor(e.c,e.d).includes(e)),row=e=>`<li><b>${idxName(e)}</b> ab TC ${tcTxt(idxOf(e))}: ${N[e.a]}, darunter ${N[e.b]}</li>`;
 return`<div class="ixl"><h3 class="rg">Abweichungen für deine Regeln (Hi-Lo, True Count)</h3><ul><li><b>Versicherung / Even Money</b> ab TC +${INS_IDX}, sonst nie</li>${all.filter(e=>e.g==='I18').map(row).join('')}</ul>${all.some(e=>e.g==='F4')?`<h3 class="rg">Aufgeben (Fab 4)</h3><ul>${all.filter(e=>e.g==='F4').map(row).join('')}</ul>`:''}<p class="rnote">Illustrious 18 und Fab 4 (Werte für Mehrdeck-Schuhe, ${R.h17?'H17':'S17'}). Abweichungen, die bei deinen Regeln nicht zur Basic Strategy passen, sind ausgeblendet.</p></div>`;
}

/* ---- Statistik ---- */
function ccStatsUI(){
 const s=ccs.st,D=ccs.dr,q=x=>x.n?Math.round(x.ok/x.n*100)+' %':'–';
 const has=s.rounds||D.vals.n||D.deck.n||D.hands.n||D.tc.n;
 let h=`<h3 class="rg">Card Counting</h3>`;
 if(!has){$('ccStats').innerHTML=h+'<p class="ph">Noch keine Daten – starte das Zähl-Training oder spiel am Tisch mit Count.</p>';return}
 h+=`<div class="stats"><div class="st"><div class="v">${q(s.chk)}</div><div class="k">Running Count richtig (${s.chk.n})</div></div><div class="st"><div class="v">${q(s.tcc)}</div><div class="k">True Count richtig (${s.tcc.n})</div></div>
 <div class="st"><div class="v">${q(s.bet)}</div><div class="k">Einsatz passend (${s.bet.n})</div></div><div class="st"><div class="v">${q(s.dev)}</div><div class="k">Abweichungen richtig (${s.dev.n})</div></div>
 <div class="st"><div class="v">${s.shoes}</div><div class="k">Schuhe gespielt</div></div><div class="st"><div class="v">${s.peek}</div><div class="k">Nachgeschaut</div></div>
 <div class="st"><div class="v">${D.vals.best?secs(D.vals.best):'–'}</div><div class="k">Bestzeit Kartenwerte</div></div><div class="st"><div class="v">${D.deck.best?secs(D.deck.best):'–'}</div><div class="k">Bestzeit Deck</div></div></div>`;
 const a=ccs.hist;
 if(a.length>=2){const W=300,H=110,P=6,all=a.flat().concat([0]),mn=Math.min(...all),mx=Math.max(...all),sx=i=>P+i*(W-2*P)/(a.length-1),sy=v=>H-P-(v-mn)/((mx-mn)||1)*(H-2*P);
  const pl=k=>a.map((x,i)=>sx(i).toFixed(1)+','+sy(x[k]).toFixed(1)).join(' '),l=a[a.length-1];
  h+=`<div class="chart"><div class="chh"><span>Am Tisch mit Count · ${a.length} Hände</span><b class="${l[0]>=0?'pos':'neg'}">${smoney(l[0])}</b></div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Ergebnis ${smoney(l[0])}, erwartet ${smoney(l[1])}"><line class="base" x1="0" x2="${W}" y1="${sy(0)}" y2="${sy(0)}"/><polyline class="ln" points="${pl(0)}"/><polyline class="ln exp" points="${pl(1)}"/></svg><div class="chs"><span>Gold: dein Ergebnis</span><span>Weiß: erwartet ${smoney(l[1])}</span></div></div>`}
 $('ccStats').innerHTML=h;
}

/* ---- Einführung ---- */
const CC_INTRO=[
 {ic:'<rect x="4" y="5" width="11" height="15" rx="2"/><path d="M9 3.5h8.5a2 2 0 012 2V17"/><path d="M9.5 10.5v4M7.5 12.5h4"/>',t:'Warum Zählen funktioniert',
  p:'<p>Im Schuh bleiben die Karten liegen, bis gemischt wird. Sind schon viele <b>kleine Karten</b> raus, liegen mehr <b>Zehner und Asse</b> im Rest – das hilft dir: mehr Blackjacks (3:2), bessere Doubles, und der Dealer überkauft sich öfter.</p><p>Zählen sagt dir, wann der Schuh für dich gut ist.</p>'},
 {ic:'<path d="M5 12h14M12 5v14"/>',t:'Hi-Lo: drei Werte',
  p:'<ul><li><b>2, 3, 4, 5, 6</b> zählen <b>+1</b></li><li><b>7, 8, 9</b> zählen <b>0</b></li><li><b>10, Bilder, Asse</b> zählen <b>−1</b></li></ul><p style="margin-top:10px">Jede Karte, die du siehst, zählst du dazu: das ist der <b>Running Count</b>. Ein ganzes Deck ergibt genau 0.</p>'},
 {ic:'<path d="M4 19h16M7 15h10M10 11h4"/>',t:'Running → True Count',
  p:'<p>+6 ist in einem fast vollen Schuh wenig, kurz vor dem Mischen viel. Darum teilst du durch die <b>restlichen Decks</b> (am Ablagestapel schätzen):</p><p><b>True Count = Running Count ÷ Decks im Schuh</b></p><p>Beispiel: +6 bei noch 3 Decks = TC +2. Jeder Punkt True Count bringt dir rund 0,5 % Vorteil.</p>'},
 {ic:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',t:'Setzen und Abweichen',
  p:'<ul><li><b>Einsatz</b> nach dem True Count: niedrig bei TC +1 und darunter, steigend ab +2.</li><li><b>Abweichungen</b>: bei manchen Händen spielst du je nach Count anders (z. B. 16 gegen 10 ab TC 0 stehen). Versicherung nur ab TC +3.</li><li>Starte im <b>Zähl-Training</b>, dann <b>am Tisch</b> – erst mit sichtbarem Count, später als Prüfung.</li></ul><p style="margin-top:10px">Zählen ist legal, Casinos dürfen Zähler aber abweisen. Hier spielst du nur mit Spielgeld.</p>'}
];
function maybeCcIntro(){if(curVar()==='count'&&app!=='quick'&&$('intro').hidden&&!localStorage.getItem('bjccintro'))showIntro(CC_INTRO,'bjccintro')}
const NEWS2=[{ic:CC_INTRO[0].ic,t:'Neu: Card Counting',
 p:()=>`<p>Lerne Karten zählen mit <b>Hi-Lo</b>: vier Zähl-Übungen und ein Tisch mit durchgehendem Schuh, Mitspielern, Count-Anzeige, Einsatzstaffel, Versicherung und den wichtigsten Abweichungen.</p>${localStorage.getItem('bjfbintro')?'':'<p>Außerdem neu: <b>Free Bet Blackjack</b> mit Gratis-Double und Gratis-Split.</p>'}<p>Beides findest du im Menü oben links.</p>`,next:'Ausprobieren',skip:'Später'}];

/* ---- Ereignisse ---- */
$('ccdlg').addEventListener('click',e=>{if(e.target.closest('[data-dlgx]'))dlgClose()});
$('insbar').addEventListener('click',e=>{const b=e.target.closest('[data-ins]');if(b)ccIns(b.dataset.ins==='1')});
$('ccRec').onclick=()=>{if(app==='game'&&phase==='bet'&&shoeCC)setBet(ccRec(ccTC()))};
$('ccOut').onclick=()=>{if(app==='game'&&vr==='count'&&phase==='bet'&&!(LX&&LX.cur&&LX.cur.ending)){ccNewRound(true);toTop()}};
$('cvar').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.dataset.m==='drill'?setApp('count'):setApp('game',{v:'count'})});
$('ccBody').addEventListener('click',e=>{const b=e.target.closest('[data-ck]');if(b)ccSet(b.dataset.ck,b.dataset.i)});
/* Tasten: Zahlenfeld, Übungen, Versicherung. true = erledigt */
function ccKey(e){
 if(pad&&(!$('ccdlg').hidden||app==='count')){
  if(/^[0-9]$/.test(e.key)||e.key==='-'||e.key==='+'){padKey(e.key);e.preventDefault();return true}
  if(e.key==='Backspace'){padKey('⌫');e.preventDefault();return true}
  if(e.key==='Enter'){padKey('ok');e.preventDefault();return true}
 }
 if(!$('ccdlg').hidden){if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();dlgClose()}return true}
 if(app==='count'&&drill&&$('intro').hidden&&!sheetOpen){
  if(drill.k==='vals'&&!e.repeat){const m={'+':1,'1':1,'0':0,'-':-1,'2':-1}[e.key];if(m!==undefined){drVal(m);e.preventDefault();return true}}
  if(e.key===' '&&drill.groups&&drill.sp==='tap'&&drill.i<drill.groups.length){drill.i++;ccDrillUI();e.preventDefault();return true}
  if(e.key==='Enter'&&drill.k==='tc'&&drill.cur&&drill.cur.ans!==undefined){drill.q++;drill.cur=null;ccDrillUI();e.preventDefault();return true}
 }
 if(app==='game'&&phase==='ins'&&$('intro').hidden&&!sheetOpen){const k=e.key.toUpperCase();if(k==='J'||k==='Y'){ccIns(true);return true}if(k==='N'){ccIns(false);return true}}
 return false;
}

/* Start der App: am Ende von lern.js (lädt nach dieser Datei) */
