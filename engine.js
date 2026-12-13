/* Blackjack Strategie-Trainer – Regeln, Rechenmodell, Strategietabelle, Hausvorteil */
const UP=[2,3,4,5,6,7,8,9,10,11];
const CARDS=UP;
const N={H:'Hit',S:'Stand',D:'Double',P:'Split',R:'Aufgeben'};
const lbl=v=>v===11?'A':String(v);
const pc=v=>Math.round(v*100)+'\u00a0%';
const evMoney=v=>(v>=0?'+':'−')+Math.abs(v*100).toFixed(1).replace('.',',')+' $';

/* ---- Tischregeln ---- */
/* Zwei Varianten mit eigenen Regeln (gespeichert in 'bjrules' bzw. 'bjrulesfb'):
   classic = klassisches Blackjack, free = Free Bet Blackjack (R.fb): Double auf harte 9–11 gratis (sonst für Geld),
   Split gratis außer 10er (auch Resplit), Dealer-22 = Push. Einstellbar: Gratis-Double auf 9–11 oder 10–11 (fdbl),
   Double mit eigenem Geld (pdbl), Gratis-Double nach Split (fdas) für alle noch lebenden Hände, kein Surrender, Dealer prüft auf Blackjack.
   R zeigt immer auf die Regeln der gerade aktiven Variante (RS[...]). */
const DEF={bj:1.5,decks:6,h17:false,dbl:'any',das:true,rsp:4,rsa:false,hsa:false,sur:false,peek:'all',obo:false,fb:false};
const DEF_FB=Object.assign({},DEF,{h17:true,rsa:true,fb:true,fdbl:'9-11',pdbl:true,fdas:true});
const FB_FIXED={dbl:'any',sur:false,peek:'all',obo:false,fb:true}; /* bei Free Bet fest */
const DEF_CC=Object.assign({},DEF,{h17:true,sur:true}); /* Card Counting: klassische Regeln, eigener Regelsatz */
let R=Object.assign({},DEF);
const RULES=[
 {k:'bj',t:'Blackjack zahlt',o:[[1.5,'3 zu 2'],[1.2,'6 zu 5'],[1,'1 zu 1']]},
 {k:'decks',t:'Anzahl Decks',o:[[1,'1'],[2,'2'],[4,'4'],[6,'6'],[8,'8']]},
 {k:'h17',t:'Dealer bei Soft 17',o:[[false,'Bleibt stehen (S17)'],[true,'Zieht (H17)']]},
 {k:'fdbl',t:'Gratis-Double auf',fb:true,o:[['9-11','Harte 9, 10, 11'],['10-11','Nur harte 10, 11']]},
 {k:'pdbl',t:'Verdoppeln mit eigenem Geld (alle anderen 2 Karten)',fb:true,o:[[true,'Erlaubt'],[false,'Nicht erlaubt']]},
 {k:'dbl',t:'Verdoppeln erlaubt',o:[['any','Mit allen 2 Karten'],['9-11','Nur 9–11'],['10-11','Nur 10–11']]},
 {k:'das',t:'Verdoppeln nach Split',o:[[true,'Erlaubt'],[false,'Nicht erlaubt']]},
 {k:'fdas',t:'Gratis-Double auch nach Split',fb:true,o:[[true,'Ja'],[false,'Nein, nur mit eigenem Geld']],show:()=>R.das},
 {k:'rsp',t:'Erneut splitten (Resplit)',o:[[2,'Nicht erlaubt'],[3,'Bis 3 Hände'],[4,'Bis 4 Hände']]},
 {k:'rsa',t:'Asse erneut splitten',o:[[false,'Nicht erlaubt'],[true,'Erlaubt']],show:()=>R.rsp>2},
 {k:'hsa',t:'Nach Split-Assen',o:[[false,'Nur eine Karte'],[true,'Weiter ziehen']]},
 {k:'sur',t:'Aufgeben (Late Surrender)',o:[[false,'Nicht erlaubt'],[true,'Erlaubt']]},
 {k:'peek',t:'Dealer prüft auf Blackjack (Peek)',o:[['all','Bei Ass und Zehn (USA)'],['ace','Nur bei Ass'],['none','Nie (Europa)']]},
 {k:'obo',t:'Dealer-Blackjack ohne Peek: du verlierst',o:[[false,'Alle Einsätze'],[true,'Nur den Grundeinsatz (OBO)']],show:()=>R.peek!=='all'}
];
function loadRules(key,def){
 const r=Object.assign({},def);
 try{const s=JSON.parse(localStorage.getItem(key));if(s)Object.assign(r,s)}catch(e){}
 if(r.peek===true)r.peek='all';else if(r.peek===false)r.peek='none'; /* alte gespeicherte Regeln */
 for(const g of RULES)if((!g.fb||def.fb)&&!g.o.some(o=>o[0]===r[g.k]))r[g.k]=def[g.k];
 if(def.fb)Object.assign(r,FB_FIXED);else r.fb=false;
 return r;
}
const RS={classic:loadRules('bjrules',DEF),free:loadRules('bjrulesfb',DEF_FB),count:loadRules('bjrulescc',DEF_CC)};
R=RS.classic;
/* Regel-Knopf bei der aktiven Variante sichtbar? (Free Bet: Double, Surrender und Peek sind fest) */
const ruleVisible=g=>!(R.fb&&g.k in FB_FIXED)&&!(g.fb&&!R.fb)&&(!g.show||g.show());
/* Hat der Dealer bei dieser offenen Karte schon auf Blackjack geprüft? */
const peeks=up=>up===11?R.peek!=='none':up===10?R.peek==='all':true;
const PAY={1.5:'3 zu 2',1.2:'6 zu 5',1:'1 zu 1'};
function rulesSum(){
 if(R.fb)return`BJ ${PAY[R.bj].replace(' zu ',':')} · ${R.decks} ${R.decks===1?'Deck':'Decks'} · ${R.h17?'H17':'S17'} · Gratis-Double ${R.fdbl==='10-11'?'10–11':'9–11'}${R.das&&!R.fdas?' (nicht nach Split)':''} · ${R.pdbl?'Double für Geld alle':'kein Double für Geld'} · ${R.das?'DAS':'kein DAS'} · ${R.rsp>2?'Resplit '+R.rsp+(R.rsa?' inkl. Asse':''):'kein Resplit'}${R.hsa?' · Ziehen nach Split-Assen':''}`;
 const pk={all:'Peek',ace:'Peek nur bei Ass',none:'kein Peek'}[R.peek]+(R.peek!=='all'&&R.obo?' (OBO)':'');
 return`BJ ${PAY[R.bj].replace(' zu ',':')} · ${R.decks} ${R.decks===1?'Deck':'Decks'} · ${R.h17?'H17':'S17'} · ${R.dbl==='any'?'Double alle':R.dbl==='9-11'?'Double 9–11':'Double 10–11'} · ${R.das?'DAS':'kein DAS'} · ${R.rsp>2?'Resplit '+R.rsp+(R.rsa?' inkl. Asse':''):'kein Resplit'}${R.hsa?' · Ziehen nach Split-Assen':''} · ${R.sur?'Surrender':'kein Surrender'} · ${pk}`;
}

/* ---- Rechenmodell ----
   Schuh mit R.decks Decks, die sichtbaren Karten (deine 2 + Dealer-Karte) sind entfernt.
   Dealer zieht nach den Regeln (S17/H17). D = Wahrscheinlichkeit für 17, 18, 19, 20, 21, überkauft, genau 22 (nur Free Bet: Push). Gerechnet wird für den Fall "Dealer hat keinen Blackjack";
   ohne Peek wird das Blackjack-Risiko danach eingerechnet. Split: erneutes Splitten bis R.rsp Hände. */
function add(t,s,c){t+=c;if(c===11)s++;while(t>21&&s){t-=10;s--}return[t,s]}
/* COMP = Zusammensetzung des Restschuhs (Card Counting: {2:…, …, 11:…}); null = voller Schuh mit R.decks Decks */
let COMP=null;
const fullCnt=()=>{const cnt={};for(const c of CARDS)cnt[c]=COMP?Math.max(0,COMP[c]):(c===10?16:4)*R.decks;return cnt};
const withComp=(comp,fn)=>{const C0=COMP;COMP=comp;try{return fn()}finally{COMP=C0}};
function makeCtx(visible,up){
 const cnt=fullCnt();
 for(const v of visible)cnt[v]=Math.max(0,cnt[v]-1);
 const tot=CARDS.reduce((a,c)=>a+cnt[c],0);
 const CP=c=>cnt[c]/tot;
 const memo={};
 function dFrom(t,s){
  if(t>21)return R.fb&&t===22?[0,0,0,0,0,0,1]:[0,0,0,0,0,1,0];
  if(t>=17&&!(R.h17&&t===17&&s>0)){const r=[0,0,0,0,0,0,0];r[t-17]=1;return r}
  const k=t+'/'+s;if(memo[k])return memo[k];
  const r=[0,0,0,0,0,0,0];
  for(const c of CARDS){const[a,b]=add(t,s,c);const x=dFrom(a,b);for(let i=0;i<7;i++)r[i]+=CP(c)*x[i]}
  return memo[k]=r;
 }
 const D=[0,0,0,0,0,0,0];let n=0;
 for(const h of CARDS){
  if((up===11&&h===10)||(up===10&&h===11))continue;
  const p=CP(h);n+=p;const[a,b]=add(up,up===11?1:0,h);const x=dFrom(a,b);
  for(let i=0;i<7;i++)D[i]+=p*x[i];
 }
 for(let i=0;i<7;i++)D[i]/=n;
 const pBJ=up===11?CP(10):up===10?CP(11):0;
 return{CP,D,pBJ};
}
/* Ergebnis einer Option: Gewinn-/Push-/Verlust-Wahrscheinlichkeit, ev = Erwartungswert bei echtem Grundeinsatz,
   evF = Erwartungswert, wenn der Grundeinsatz ein Gratis-Einsatz ist (Free Bet: gratis gesplittete Hand – verliert sie, kostet es nichts) */
const O=(w,p,l,ev,evF)=>({w,p,l,ev:ev===undefined?w-l:ev,evF:evF===undefined?w:evF});
function mix(list){const r=O(0,0,0,0,0);for(const[p,o]of list){r.w+=p*o.w;r.p+=p*o.p;r.l+=p*o.l;r.ev+=p*o.ev;r.evF+=p*o.evF}return r}
/* Free Bet: gratis verdoppeln auf harte 9–11 (zwei Karten), gratis splitten außer 10er */
/* split = Hand nach einem Split */
const freeDbl=(t,s,split)=>R.fb&&s===0&&t>=(R.fdbl==='10-11'?10:9)&&t<=11&&!(split&&!R.fdas);
const freeSplit=p=>R.fb&&p!==10;
function canD(t,s,split){
 if(split&&!R.das)return false;
 if(R.fb)return freeDbl(t,s,split)||R.pdbl;
 if(R.dbl==='any')return true;
 if(s>0)return false;
 return R.dbl==='9-11'?t>=9&&t<=11:t>=10&&t<=11;
}
function standO(T,D){
 if(T>21)return O(0,0,1);
 let w=D[5],p=D[6]; /* Dealer 22: Push (nur Free Bet) */
 for(let i=0;i<5;i++){const v=17+i;if(T>v)w+=D[i];else if(T===v)p+=D[i]}
 return O(w,p,1-w-p);
}
/* f = true: Hand mit Gratis-Einsatz (Free Bet) – entschieden wird nach evF statt ev; eigenes Memo m verwenden */
const val=(o,f)=>f?o.evF:o.ev;
function hitO(t,s,X,m,f){
 const k=t+'/'+s;if(m[k])return m[k];
 const r=mix(CARDS.map(c=>{const[a,b]=add(t,s,c);if(a>21)return[X.CP(c),O(0,0,1)];
  const st=standO(a,X.D),hi=a>=21?st:hitO(a,b,X,m,f);return[X.CP(c),val(hi,f)>val(st,f)?hi:st]}));
 return m[k]=r;
}
function dblO(t,s,X,split){
 const r=mix(CARDS.map(c=>{const[a]=add(t,s,c);return[X.CP(c),standO(a,X.D)]}));
 /* gratis: Gewinn zählt doppelt, Verlust kostet nur den Grundeinsatz; bezahlt: alles doppelt */
 if(freeDbl(t,s,split)){r.ev=2*r.w-r.l;r.evF=2*r.w}else{r.ev=2*(r.w-r.l);r.evF=2*r.w-r.l}
 return r;
}
/* Split eines Paars p. maxH = wie viele Hände aus diesem Paar höchstens entstehen dürfen (Resplit).
   Jede Hand bekommt eine Karte; ist es wieder p und noch Platz, wird erneut gesplittet (Näherung: immer).
   Ergebnis: w/p/l pro Hand, ev für alle entstehenden Hände zusammen.
   Free Bet (außer 10er): nur die erste Hand spielt mit echtem Geld, alle weiteren mit Gratis-Einsatz (evF).
   Gratis-Hände werden für sich optimal gespielt (nach evF: ein Verlust kostet dort nichts). */
const maxHands=p=>p===11&&!R.rsa?2:R.rsp;
function splitO(p,X,m,maxH){
 if(maxH===undefined)maxH=maxHands(p);
 const ace=p===11,one=ace&&!R.hsa,q=X.CP(p),mf={};
 const handWith=(c,f)=>{const[a,b]=add(p,ace?1:0,c);if(one)return standO(a,X.D);
  const opts=[standO(a,X.D),hitO(a,b,X,f?mf:m,f)];if(canD(a,b,true))opts.push(dblO(a,b,X,true));
  return opts.reduce((x,y)=>val(y,f)>val(x,f)?y:x)};
 const others=CARDS.filter(c=>c!==p),qo=1-q;
 const per=f=>[qo>0?mix(others.map(c=>[X.CP(c)/qo,handWith(c,f)])):O(0,0,0,0,0),handWith(p,f)];
 const[np,pp]=per(false),[npF,ppF]=freeSplit(p)?per(true):[np,pp];
 /* erwartete Anzahl Hände ohne (A) bzw. mit nicht mehr splitbarem Paar (B); k offene Hände, h Hände gesamt */
 const memo={};
 const cnt=(k,h)=>{if(!k)return[0,0];const id=k+'/'+h;if(memo[id])return memo[id];
  const r1=cnt(k-1,h);let A=qo*(1+r1[0]),B=qo*r1[1];
  if(h<maxH){const r2=cnt(k+1,h+1);A+=q*r2[0];B+=q*r2[1]}else{A+=q*r1[0];B+=q*(1+r1[1])}
  return memo[id]=[A,B]};
 const[A,B]=cnt(2,2),n=A+B,ev=A*np.ev+B*pp.ev;
 const evF=A*npF.evF+B*ppF.evF; /* alle Hände gratis gespielt */
 /* Free Bet: eine Hand mit echtem Geld (ev/n), die übrigen gratis */
 return{w:(A*np.w+B*pp.w)/n,p:(A*np.p+B*pp.p)/n,l:(A*np.l+B*pp.l)/n,ev:freeSplit(p)?ev/n+evF*(n-1)/n:ev,evF};
}
function startState(h){
 if(h.t==='hard')return[h.tot,0];if(h.t==='soft')return[11+h.x,1];
 return add(h.p,h.p===11?1:0,h.p);
}
function evaluate(h){
 const X=makeCtx([h.c[0],h.c[1],h.d],h.d),m={};
 const[t,s]=startState(h);
 const r={H:hitO(t,s,X,m),S:standO(t,X.D)};
 if(canD(t,s,false))r.D=dblO(t,s,X);
 if(h.t==='pair')r.P=splitO(h.p,X,m);
 if(R.sur)r.R=O(0,0,1,-0.5);
 if(!peeks(h.d)&&X.pBJ>0){
  const pb=X.pBJ,stake=R.obo?{H:1,S:1,D:1,P:1,R:1}:{H:1,S:1,D:2,P:2,R:1};
  for(const k in r){const o=r[k];r[k]={w:o.w*(1-pb),p:o.p*(1-pb),l:o.l*(1-pb)+pb,ev:o.ev*(1-pb)-stake[k]*pb}}
 }
 return{r,X};
}
const bestOf=r=>Object.keys(r).reduce((a,b)=>r[b].ev>r[a].ev?b:a);

/* ---- Strategietabelle aus den Regeln berechnen ---- */
const cls=h=>h.t+':'+(h.t==='hard'?h.tot:h.t==='soft'?h.x:h.p);
let STRAT={};
function buildStrat(){
 STRAT={};
 /* harte Hände: Durchschnitt über alle Kartenkombinationen dieser Summe, gewichtet nach Häufigkeit */
 for(let t=5;t<=17;t++)for(const d of UP){
  const sum={};let wsum=0;
  for(let a=2;a<=10;a++)for(let b=a+1;b<=10;b++){if(a+b!==t)continue;
   const w=(a===10?4:1)*(b===10?4:1);wsum+=w;
   const r=evaluate({t:'hard',tot:t,c:[a,b],d}).r;
   for(const k in r)sum[k]=(sum[k]||0)+w*r[k].ev}
  STRAT['hard:'+t+':'+d]=Object.keys(sum).reduce((x,y)=>sum[y]>sum[x]?y:x);
 }
 const hs=[];
 for(let x=2;x<=9;x++)hs.push({t:'soft',x,c:[11,x]});
 for(let p=2;p<=11;p++)hs.push({t:'pair',p,c:[p,p]});
 for(const h of hs)for(const d of UP){const hh=Object.assign({},h,{d});STRAT[cls(hh)+':'+d]=bestOf(evaluate(hh).r)}
}
/* Free Bet: Strategie für Gratis-Hände nach einem Split (zwei Karten, Verdoppeln erlaubt wie nach Split) */
function buildFreeStrat(){
 const F={};
 for(const d of UP){
  for(let t=5;t<=17;t++){const a=t<=11?2:t-10,b=t-a;F['hard:'+t+':'+d]=bestOf(optionsAfter([a,b],d,{dbl:canD(t,0,true),free:true,afterSplit:true}))}
  for(let x=2;x<=9;x++)F['soft:'+x+':'+d]=bestOf(optionsAfter([11,x],d,{dbl:canD(11+x,1,true),free:true,afterSplit:true}));
 }
 return F;
}
const stratFor=h=>h.t==='hard'&&h.tot>17?'S':STRAT[cls(h)+':'+h.d]; /* harte 18–20: immer Stand */

/* ---- Hausvorteil ----
   Erwartungswert einer ganzen Runde mit der Strategietabelle (STRAT), gewichtet über alle
   Startkarten und Dealer-Karten. Gleiche Näherungen wie oben (kein Resplit, feste
   Ziehwahrscheinlichkeiten nach den ersten drei Karten). Ergebnis: Hausvorteil als Anteil (0.005 = 0,5 %). */
/* EDGE = Spielweise für den Hausvorteil: null = Basic Strategy (Tabelle STRAT);
   {tc} = Card Counting beim True Count tc: Abweichungen (IDX) und Versicherung / Even Money ab INS_IDX;
   {best:true} = bestmöglich: jede Hand mit dem besten Zug für genau diese Karten, Versicherung nur wenn sie Geld bringt */
let EDGE=null;
function roundEV(a,b,d){ /* a<=b, Ass = 11 */
 const ins=pb=>EDGE&&d===11&&(EDGE.best?3*pb>1:EDGE.tc>=INS_IDX); /* Versicherung nehmen? */
 if(a===10&&b===11){const pb=makeCtx([a,b,d],d).pBJ;return ins(pb)?1:(1-pb)*R.bj} /* Blackjack: Push gegen Dealer-Blackjack; Even Money = sicher 1:1 */
 const h=a===b?{t:'pair',p:a,c:[a,b],d}:b===11?{t:'soft',x:a,c:[11,a],d}:{t:'hard',tot:a+b,c:[a,b],d};
 const{r,X}=evaluate(h);
 let act=h.t==='hard'&&h.tot>17?'S':stratFor(h);
 if(EDGE&&EDGE.best)act=bestOf(r);
 else if(EDGE&&h.t!=='soft'){const ix=idxAns(h.t==='pair'?'pair:'+h.p:'hard:'+h.tot,d,EDGE.tc,k=>k in r);if(ix&&r[ix.a])act=ix.a}
 const v=r[act].ev;
 let ev=peeks(d)?(1-X.pBJ)*v-X.pBJ:v; /* mit Peek: bei Dealer-Blackjack nur Grundeinsatz verloren */
 if(ins(X.pBJ))ev+=.5*(3*X.pBJ-1); /* Versicherung: halber Einsatz, zahlt 2:1 */
 return ev;
}
function houseEdge(edge){
 const E0=EDGE;EDGE=edge||null;
 try{return houseEdge0()}finally{EDGE=E0}
}
function houseEdge0(){
 const cnt=fullCnt();
 const n=CARDS.reduce((a,c)=>a+cnt[c],0),cache={};let ev=0;
 for(const a of CARDS){const pa=cnt[a]/n;cnt[a]--;
  for(const b of CARDS){const pb=cnt[b]/(n-1);cnt[b]--;
   for(const d of CARDS){const pd=cnt[d]/(n-2),lo=Math.min(a,b),hi=Math.max(a,b),k=lo+','+hi+','+d;
    if(cache[k]===undefined)cache[k]=roundEV(lo,hi,d);
    ev+=pa*pb*pd*cache[k]}
   cnt[b]++}
  cnt[a]++}
 return-ev;
}
let HE=0;
function rowRule(h){
 if(h.t==='hard'&&h.tot>=18)return'immer Stand'; /* harte 18–20 stehen nicht in der Tabelle */
 const acts={};
 for(const d of UP){const a=STRAT[cls(h)+':'+d];(acts[a]=acts[a]||[]).push(d)}
 const keys=Object.keys(acts);
 if(keys.length===1)return'immer '+N[keys[0]];
 const rng=ds=>{const out=[];let s=ds[0],p=ds[0];for(const d of ds.slice(1).concat([99])){if(d===p+1){p=d;continue}out.push(s===p?lbl(s):lbl(s)+'–'+lbl(p));s=p=d}return out.join(', ')};
 return keys.map(k=>`${N[k]} gegen ${rng(acts[k])}`).join(' · ');
}


/* ---- Echtes Spiel: Schuh, Starthand, Folgezüge ---- */
/* Schuh mit R.decks Decks ohne die schon sichtbaren Karten; Ziehen ohne Zurücklegen. */
function makeShoe(visible){
 const cnt={};for(const c of CARDS)cnt[c]=(c===10?16:4)*R.decks;
 for(const v of visible)cnt[v]--;
 return{
  draw(){let n=0;for(const c of CARDS)n+=cnt[c];let x=Math.random()*n;
   for(const c of CARDS){if(x<cnt[c]){cnt[c]--;return c}x-=cnt[c]}return 10},
  put(c){cnt[c]++}
 };
}
const handVal=cs=>cs.reduce(([t,s],c)=>add(t,s,c),[0,0]); /* [Summe, Anzahl Asse als 11] */
/* Zwei Startkarten → Hand-Objekt wie im Trainer ({t:'hard'|'soft'|'pair'|'bj', ...}) */
function startHand(c1,c2,up){
 if(c1===c2)return{t:'pair',p:c1,c:[c1,c2],d:up};
 if(c1===11||c2===11){const x=c1===11?c2:c1;return x===10?{t:'bj',c:[11,10],d:up}:{t:'soft',x,c:[11,x],d:up}}
 return{t:'hard',tot:c1+c2,c:[c1,c2],d:up};
}
/* Optionen für einen Folgezug (nach Hit oder Split): Stand, Hit und – wenn erlaubt – Double und erneuter Split.
   o = {dbl, hit (Standard true), split: wie viele Hände aus diesem Paar noch entstehen dürfen (0 = kein Split),
        afterSplit: Hand nach einem Split (für Gratis-Double nach Split),
        free: Free-Bet-Hand mit Gratis-Einsatz – dann ist ev der Wert für dich (evF), ein Verlust kostet nur zusätzliches echtes Geld}.
   Gerechnet mit einem Schuh, aus dem nur die Dealer-Karte fehlt (total-dependent wie Strategietabellen),
   ohne Peek inkl. Dealer-Blackjack-Risiko. */
function optionsAfter(vals,up,o={}){
 const X=makeCtx([up],up),m={},[t,s]=handVal(vals),f=!!o.free;
 const r={S:standO(t,X.D)};
 if(o.hit!==false)r.H=hitO(t,s,X,m,f);
 if(o.dbl)r.D=dblO(t,s,X,o.afterSplit);
 if(o.split>=2&&vals.length===2&&vals[0]===vals[1])r.P=splitO(vals[0],X,{},o.split);
 if(f)for(const k in r)r[k]=Object.assign({},r[k],{ev:r[k].evF});
 if(!peeks(up)&&X.pBJ>0){
  const pb=X.pBJ,stake={H:1,S:1,D:R.obo?1:2,P:R.obo?1:2};
  for(const k in r){const v=r[k];r[k]={w:v.w*(1-pb),p:v.p*(1-pb),l:v.l*(1-pb)+pb,ev:v.ev*(1-pb)-stake[k]*pb}}
 }
 return r;
}

/* ---- Card Counting (Hi-Lo) ----
   Kartenwerte: 2–6 = +1, 7–9 = 0, 10/Bild/Ass = −1. True Count = Running Count ÷ restliche Decks. */
const HILO={2:1,3:1,4:1,5:1,6:1,7:0,8:0,9:0,10:-1,11:-1};
/* Abweichungen von der Basic Strategy (Illustrious 18 + Fab 4, Mehrdeck-Werte nach Schlesinger; H17-Werte wo abweichend).
   [Hand, Dealer, Aktion ab Index, Aktion darunter, Index S17, Index H17, Gruppe]. Eine Abweichung gilt nur, wenn die
   berechnete Basic Strategy eine der beiden Aktionen ist (sonst sind die Regeln zu verschieden, z. B. Surrender statt Stand). */
const IDX=[
 ['hard:16',10,'S','H',0,0,'I18'],['hard:15',10,'S','H',4,4,'I18'],['pair:10',5,'P','S',5,5,'I18'],['pair:10',6,'P','S',4,4,'I18'],
 ['hard:10',10,'D','H',4,4,'I18'],['hard:12',3,'S','H',2,2,'I18'],['hard:12',2,'S','H',3,3,'I18'],['hard:11',11,'D','H',1,-1,'I18'],
 ['hard:9',2,'D','H',1,1,'I18'],['hard:10',11,'D','H',4,3,'I18'],['hard:9',7,'D','H',3,3,'I18'],['hard:16',9,'S','H',5,5,'I18'],
 ['hard:13',2,'S','H',-1,-1,'I18'],['hard:12',4,'S','H',0,0,'I18'],['hard:12',5,'S','H',-2,-2,'I18'],['hard:12',6,'S','H',-1,-1,'I18'],
 ['hard:13',3,'S','H',-2,-2,'I18'],
 ['hard:14',10,'R','H',3,3,'F4'],['hard:15',10,'R','H',0,0,'F4'],['hard:15',9,'R','H',2,2,'F4'],['hard:15',11,'R','H',1,-1,'F4']
].map(([c,d,a,b,s17,h17,g])=>({c,d,a,b,s17,h17,g}));
const INS_IDX=3; /* Versicherung / Even Money ab True Count +3 */
const idxOf=e=>R.h17?e.h17:e.s17;
/* gültige Abweichungen für eine Zelle der Strategietabelle (Surrender zuerst) */
function idxFor(c,d){
 return IDX.filter(e=>e.c===c&&e.d===d&&(e.a!=='R'||R.sur)&&[e.a,e.b].includes(STRAT[c+':'+d]))
  .sort((x,y)=>(y.a==='R')-(x.a==='R'));
}
/* Antwort mit Count: o = {avail: Aktion→erlaubt?}. Liefert {a, e (Abweichung), on (anders als Basic)} oder null */
function idxAns(c,d,tc,avail){
 for(const e of idxFor(c,d)){
  if(avail&&!avail(e.a)&&e.a!=='D')continue; /* z. B. Surrender nicht mehr möglich */
  let a=tc>=idxOf(e)?e.a:e.b;if(a==='D'&&avail&&!avail('D'))a='H';
  return{a,e,on:a!==STRAT[c+':'+d]&&!(a==='H'&&e.a==='D'&&STRAT[c+':'+d]==='D')};
 }
 return null;
}
