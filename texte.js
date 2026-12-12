/* Blackjack Strategie-Trainer – Erklärtexte und EV-Vergleich (nutzt engine.js) */
/* ---- Erklärungen ---- */
function why(h,X,r){
 const d=h.d,a=h.ans,db=pc(X.D[5]),dl=lbl(d);
 const weak=d<=6;
 const dealerS=(weak
  ?`Der Dealer zeigt eine ${dl} – eine schwache Karte. Er muss ziehen, bis er mindestens 17 hat, und überkauft sich dabei in rund ${db} der Fälle.`
  :`Der Dealer zeigt eine ${dl} – eine starke Karte. Er überkauft sich nur in rund ${db} der Fälle und landet meist auf 17 bis 21.`)
  +(R.fb?` Eine 22 des Dealers zählt bei Free Bet nur als Push (rund ${pc(X.D[6])} zusätzlich) – das macht Stehenbleiben mit schwachen Händen weniger attraktiv.`:'');
 const tip=`${handName(h)}: ${rowRule(h)}.`;
 const[t0,s0]=startState(h);
 const noDbl=h.sit||!canD(t0,s0,false); /* h.sit: Hand mit mehr als zwei Karten */
 let ex='';
 if(a==='R'){
  const alt=Object.keys(r).filter(k=>k!=='R').reduce((x,y)=>r[y].ev>r[x].ev?y:x);
  ex=`Diese Hand ist gegen die ${dl} so schlecht, dass selbst die beste andere Option (${N[alt]}) im Schnitt ${evMoney(r[alt].ev).replace('−','')} pro 100 $ kostet. Beim Aufgeben bekommst du sofort die Hälfte deines Einsatzes zurück und verlierst genau 50 $ – das ist hier das kleinere Übel.`;
  return{ex,tip};
 }
 if(h.t==='pair'){
  const p=h.p,tot=p===11?12:p*2;
  if(R.fb&&p!==10&&p!==5){
   ex=a==='P'?`Bei Free Bet kostet dich dieser Split nichts: Die zweite Hand spielt mit einem Gratis-Einsatz des Casinos. Gewinnt sie, bekommst du den Gewinn; verliert sie, verlierst du nichts. ${p===11?'Zwei Asse als Soft 12 sind ohnehin schwach – gesplittet startet jede Hand mit 11.':p>=8?`Statt einer ${p===9?'18':'16'} hast du so eine Hand mit echtem Einsatz und eine Gratis-Chance dazu.`:`Eine ${tot} als eine Hand ist schwach – zwei Hände mit je ${p}, eine davon gratis, sind deutlich mehr wert.`}`
    :`Der Split wäre gratis – trotzdem ist ${N[a]} hier knapp besser.`;
   return{ex,tip};
  }
  if(p===11)ex='Zwei Asse zählen zusammen nur als Soft 12 – eine schwache Hand. Gesplittet startet jede Hand mit 11, und fast ein Drittel aller Karten (alle Zehner und Bilder) macht daraus 21. Du bekommst pro Ass zwar nur noch eine Karte, aber das ist trotzdem mit Abstand am besten.';
  else if(p===8)ex=a==='P'?'Zwei Achten sind 16 – die schlechteste Hand im Blackjack: Stehen gewinnt fast nur, wenn der Dealer überkauft, und Ziehen überkauft dich in über 60 % der Fälle. Zwei Hände, die jeweils mit 8 starten, sind viel besser – selbst gegen starke Dealer-Karten verlierst du gesplittet im Schnitt weniger Geld.':`Zwei Achten sind 16 – eigentlich splittet man sie. Gegen die ${dl} ist bei diesen Regeln aber ${N[a]} knapp besser.`;
  else if(p===10)ex='Zwei Zehner sind 20 – nach Blackjack die beste Hand, die du haben kannst. Sie gewinnt gegen fast jede Dealer-Karte deutlich öfter, als sie verliert. Zwei Hände, die mit 10 starten, sind im Schnitt schlechter als eine sichere 20.';
  else if(p===5)ex='Zwei Fünfer sind eine harte 10 – eine der besten Startsummen zum Verdoppeln. Zwei Hände mit je 5 wären dagegen schwach (15 nach einer Zehn). Spiel die Hand also genau wie eine 10: '+(a==='D'?'gegen die '+dl+' verdoppeln'+(R.fb?' – bei Free Bet sogar gratis.':'.'):noDbl?'Verdoppeln ist bei deinen Regeln hier nicht erlaubt, also ziehen.':'gegen die '+dl+' nur ziehen, weil der Dealer selbst stark ist.');
  else if(p===9){
   if(a==='P')ex=`18 klingt gut, reicht aber gegen eine ${dl} nicht sicher. ${weak?'Gegen die schwache Karte startest du lieber zwei Hände mit je 9, die beide gute Chancen haben – so verdienst du an der Schwäche des Dealers doppelt.':'Der Dealer kommt oft auf 19 oder 20. Zwei Hände mit je 9 (eine Zehn macht 19) schlagen ihn häufiger als eine einzelne 18.'}`;
   else ex=d===7?'Gegen eine 7 landet der Dealer am häufigsten auf 17 – und die schlägt deine 18 bereits. Deshalb behältst du die 18.':`Gegen eine ${dl} wären auch zwei 9er-Hände Außenseiter. Die 18 als eine Hand verliert weniger Geld als zwei Hände mit doppeltem Einsatz.`;
  }else{
   ex=a==='P'
    ?`Als ${tot} hast du eine schwache Hand. ${dealerS} Darum setzt du lieber auf zwei Hände, die jeweils mit ${p} starten${R.das?' – und nach dem Split darfst du sogar verdoppeln, wenn eine gute Karte kommt':''}.`
    :`Als ${tot} hast du eine schwache Hand, aber gegen die ${dl} würden auch zwei Hände mit je ${p} meistens verlieren – nur eben mit doppeltem Einsatz${R.das?'':' (und ohne Verdoppeln nach dem Split fehlt die Chance, gute Karten auszunutzen)'}. Behalte die eine Hand und ${a==='S'?'bleib stehen':a==='D'?'verdopple':'ziehe'}.`;
  }
  return{ex,tip};
 }
 if(h.t==='soft'){
  const s=11+h.x;
  const base=`„Soft“ heißt: Das Ass zählt als 11, kann aber jederzeit zu 1 werden. Mit Soft ${s} kannst du durch eine weitere Karte also nicht überkaufen.`;
  if(a==='S'&&h.x>=8)ex=`Soft ${s} ist eine starke Hand – ${s} schlägt alle Dealer-Ergebnisse von 17 bis ${s-1}. Ziehen würde dich meistens nur verschlechtern.`;
  else if(a==='D')ex=`${base} ${dealerS} Darum ziehst du nicht nur, sondern verdoppelst: Du bekommst genau eine Karte bei doppeltem Einsatz und nutzt die Schwäche des Dealers aus.${R.fb?' Achtung: Bei Free Bet ist ein Soft-Double nicht gratis, es kostet echtes Geld.':''}`;
  else if(h.sit&&a==='H')ex=`${base} Soft ${s} ist ${h.x===7?'gegen die '+dl+' zu schwach – der Dealer kommt oft auf 19 oder 20':'zu schwach, um damit stehen zu bleiben'}. Verdoppeln geht mit mehr als zwei Karten nicht mehr, also ziehst du – risikolos, weil du nicht überkaufen kannst.`;
  else if(a==='S')ex=`Soft 18 ist gegen die ${dl} im Vorteil – der Dealer landet oft auf 17 oder 18. ${noDbl?'':'Verdoppeln bringt hier nicht genug zusätzlich, '}also einfach stehen.`;
  else ex=`${base} Soft ${s} ist ${h.x===7?'gegen die '+dl+' zu schwach – der Dealer kommt oft auf 19 oder 20':'zu schwach, um damit stehen zu bleiben – sie gewinnt nur, wenn der Dealer überkauft'}. ${noDbl&&weak?'Verdoppeln wäre gegen die schwache '+dl+' interessant, ist bei deinen Regeln mit Soft-Händen aber nicht erlaubt.':weak?'Die '+dl+' ist aber nicht schwach genug, um zu verdoppeln.':''} Ziehen ist risikolos.`;
  return{ex,tip};
 }
 const t=h.tot;
 const bp=pc(CARDS.filter(c=>c<11&&t+c>21).reduce((s,c)=>s+X.CP(c),0));
 if(t>=17)ex=`Mit ${t} würdest du beim Ziehen in rund ${bp} der Fälle überkaufen. Das Risiko ist viel zu hoch – stehen und hoffen, dass der Dealer schlechter abschneidet.`;
 else if(t<=11){
  const ten=t===11?'21':t===10?'20':t===9?'19':String(t+10);
  if(a==='D'&&freeDbl(t,0))ex=`Harte ${t} verdoppelst du bei Free Bet gratis: Gewinnst du, bekommst du den doppelten Gewinn – verlierst du, kostet es nur deinen Grundeinsatz. Mit ${t} kannst du nicht überkaufen, und fast ein Drittel aller Karten macht daraus ${ten}. Darum verdoppelst du gegen jede Dealer-Karte.`;
  else if(a==='D')ex=`Mit ${t} kannst du nicht überkaufen, und fast ein Drittel aller Karten (alle Zehner und Bilder) macht daraus ${ten}. ${dealerS} Du bist hier Favorit, also legst du nach: doppelter Einsatz, eine Karte.`;
  else if(t<=8&&!(noDbl===false&&r.D&&r.D.ev>r.H.ev-0.03))ex=`Mit ${t} kannst du durch eine Karte nicht überkaufen. Stehen wäre fatal: Du gewinnst dann nur, wenn der Dealer überkauft. Jede weitere Karte kann dich nur verbessern.`;
  else if(noDbl&&t>=9)ex=`Mit ${t} ziehst du auf jeden Fall. Verdoppeln wäre ${weak?'gegen die schwache '+dl+' gut':'eine Überlegung'}, ist bei deinen Tischregeln mit ${t} aber nicht erlaubt.`;
  else ex=`Mit ${t} ziehst du auf jeden Fall. Verdoppeln lohnt sich aber nur, wenn du klar Favorit bist – ${d>=10?'gegen eine '+dl+' kommt der Dealer selbst oft auf 20 oder 21.':weak?'gegen die '+dl+' ist der Vorteil noch zu klein.':'gegen die '+dl+' ist der Dealer zu stark.'}`;
 }else{
  if(a==='S')ex=`Mit ${t} überkaufst du dich beim Ziehen in rund ${bp} der Fälle. ${dealerS} Lass ihn das Risiko tragen: Du bleibst stehen und gewinnst, wenn er überkauft.`;
  else if(t===12&&weak)ex=`12 ist ein Sonderfall: Beim Ziehen überkaufen dich nur die Zehner (rund ${bp}). Gegen die ${dl} überkauft sich der Dealer nur in ${db} der Fälle – zu selten, um mit 12 zu warten.`;
  else ex=`${dealerS} Bleibst du mit ${t} stehen, gewinnst du nur, wenn er überkauft. Ziehen überkauft dich zwar in rund ${bp} der Fälle, aber es ist trotzdem das kleinere Übel – beide Optionen verlieren im Schnitt, Hit verliert weniger.`;
 }
 return{ex,tip};
}
function evHTML(h,pick,r,X){
 const keys=Object.keys(r),best=bestOf(r),[t0,s0]=startState(h);
 const sub={H:'',S:'',D:R.fb&&freeDbl(t0,s0)?'gratis':'2× Einsatz',P:R.fb&&h.p!==10?'2 Hände, gratis':'2 Hände',R:'½ Einsatz zurück'};
 const rows=['H','S','D','P','R'].filter(k=>r[k]).map(k=>{const o=r[k];
  return`<div class="opt${k===best?' best':''}${k===pick?' pick':''}"><div class="n">${N[k]}${sub[k]?'<small>'+sub[k]+'</small>':''}</div>
  <div class="bar" aria-hidden="true"><i class="bw" style="width:${o.w*100}%"></i><i class="bp" style="width:${o.p*100}%"></i><i class="bl" style="width:${o.l*100}%"></i></div>
  <div class="evv ${o.ev>=0?'pos':'neg'}">${evMoney(o.ev)}</div>
  <div class="pct">${k==='R'?'<span>Fester Verlust: halber Einsatz</span>':`<span>Gewinn ${pc(o.w)}</span><span>Push ${pc(o.p)}</span><span>Verlust ${pc(o.l)}</span>`}</div></div>`}).join('');
 const gap=v=>Math.abs(v*100).toFixed(1).replace('.',',')+' $';
 let cost='';
 if(pick!==best)cost=`<p class="cost">Dein Zug kostet dich im Schnitt <b>${gap(r[best].ev-r[pick].ev)}</b> pro 100 $ Einsatz gegenüber ${N[best]}.</p>`;
 else{const sec=keys.filter(k=>k!==best).reduce((a,b)=>r[b].ev>r[a].ev?b:a);cost=`<p class="cost">Vorsprung vor der zweitbesten Option (${N[sec]}): <b>${gap(r[best].ev-r[sec].ev)}</b> pro 100 $ Einsatz.</p>`}
 if(best!==h.ans)cost+=`<p class="evnote">Hinweis: Bei genau diesen Karten liegt ${N[best]} um ${gap(r[best].ev-r[h.ans].ev)} vorn. Das hängt an den konkreten Karten, die schon aus dem Schuh sind – ${curVar()==='count'?`mit Hi-Lo spielst du trotzdem nach Index: ${N[h.ans]}. Der True Count ist nur eine Schätzung, genau gerechnet liegen beide Züge hier nah beieinander.`:`die Basic Strategy für ${handName(h)} gegen ${lbl(h.d)} bleibt trotzdem ${N[h.ans]}.`}</p>`;
 let bj='';
 if(h.d===11||h.d===10)bj=peeks(h.d)?` Der Dealer hat bereits nachgesehen und keinen Blackjack – die Werte gelten für diese Situation.`:`${R.peek==='ace'?' Bei deinen Regeln sieht der Dealer nur bei einem Ass nach, nicht bei einer Zehn.':''} Ohne Nachsehen hat der Dealer in ${pc(X.pBJ)} der Fälle Blackjack; dann verlierst du ${R.obo?'nur deinen Grundeinsatz – zusätzliche Einsätze für Double und Split bekommst du zurück':'alles, auch verdoppelte und gesplittete Einsätze'}. Das ist eingerechnet.`;
 return`<div class="ev"><h3>Alle Optionen im Vergleich (pro 100 $ Einsatz)</h3>${rows}${cost}<p class="evnote">Der Betrag rechts zeigt, was du mit dieser Option auf lange Sicht im Schnitt gewinnst oder verlierst – der faire Vergleich, weil Double und Split mehr Geld riskieren${R.fb?' (bei Free Bet zählt ein Gratis-Einsatz beim Gewinn mit, beim Verlust nicht)':''}. Der Balken zeigt, wie oft die Hand gewinnt (grün), unentschieden ausgeht (grau) oder verliert (rot)${h.t==='pair'?'; bei Split pro Hand':''}. Gerechnet mit deinen Tischregeln (${rulesSum()}).${bj}</p></div>`;
}


const handName=h=>h.t==='hard'?'Harte '+h.tot:h.t==='soft'?'Soft '+(11+h.x):h.p===11?'Paar Asse':h.p===10?'Paar Zehner':'Paar '+h.p+'er';

/* ---- Card Counting: Texte zu Abweichungen (Hi-Lo) ---- */
const tcTxt=v=>(v>0?'+':v<0?'−':'±')+Math.abs(Math.round(v*10)/10).toString().replace('.',',');
const idxName=e=>(e.c.startsWith('pair')?'Paar Zehner':'Harte '+e.c.split(':')[1])+' gegen '+lbl(e.d);
/* Merksatz einer Abweichung, z. B. „12 gegen 3: ab TC +2 Stand, sonst Hit“ */
const idxRule=e=>`${idxName(e)}: ab TC ${tcTxt(idxOf(e))} ${N[e.a]}, darunter ${N[e.b]}`;
function devWhy(ix,tc){
 const e=ix.e,i=idxOf(e),basic=STRAT[e.c+':'+e.d];
 const why={S:'Bei hohem Count liegen viele Zehner und Asse im Schuh: Der Dealer überkauft sich öfter, und du überkaufst dich beim Ziehen leichter. Darum bleibst du stehen.',
  H:'Bei niedrigem Count liegen viele kleine Karten im Schuh: Ziehen ist sicherer, und der Dealer kommt seltener ins Überkaufen. Darum ziehst du.',
  D:'Bei hohem Count kommen öfter Zehner – genau die Karte, die du beim Verdoppeln brauchst. Darum lohnt sich der doppelte Einsatz.',
  P:'Bei sehr hohem Count lohnt es sich, eine 20 zu teilen: Jede Zehn startet eine neue starke Hand gegen einen Dealer, der sich oft überkauft. Am echten Tisch fällt dieser Zug allerdings auf.',
  R:'Bei hohem Count kommen viele Zehner – deine schwache Hand überkauft sich beim Ziehen fast sicher, und der Dealer kommt öfter auf 20. Aufgeben verliert hier weniger.'};
 const now=`Der True Count ist gerade ${tcTxt(tc)}.`;
 if(ix.on)return{ex:`${now} Das ist eine Abweichung von der Basic Strategy: ${idxName(e)} spielst du ab TC ${tcTxt(i)} mit ${N[e.a]}, darunter mit ${N[e.b]}. Normal wäre ${N[basic]}. ${why[ix.a]||''}`,tip:idxRule(e)+'.'};
 return{ex:`${now} ${idxName(e)} gehört zu den Abweichungen (${idxRule(e)}). Beim jetzigen Count bleibt es bei der Basic Strategy: ${N[ix.a]}.`,tip:idxRule(e)+'.'};
}
