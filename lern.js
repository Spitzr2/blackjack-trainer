/* Blackjack Strategie-Trainer – Lernpfad, Level, Profil, Abzeichen (nutzt alle anderen Dateien; startet die App in der letzten Zeile)
   - Level 1–100 (Konto-Level): XP für richtige Entscheidungen, Lektionen, Zähl-Übungen, Tagesziel.
     Level L+1 gibt es, wenn die Lektion für Level L+1 bestanden ist UND genug XP da sind (XPT).
   - Lernpfad (app 'learn'): 10 Kapitel, 99 Lektionen (für Level 2–100), jede 10. ist eine Prüfung.
     Lektionen laufen in den normalen Modi (Quick Training, Tisch, Zähl-Training) mit festen Regeln und eigenem Ziel (LX).
   - Modi werden mit Level freigeschaltet (MODE_LV), Lektionen dürfen alles.
   - Einstufungstest (kurz, schwer, streng), Profil (Name, Bild, Zahlen, Teilen), Abzeichen, Tisch-Design, Tagesziel, Hand des Tages.
   Gespeichert in 'bjlvl'. */

/* ---- Spielstand ---- */
const LV0=()=>({xp:0,lvl:1,done:{},name:'',av:0,badges:{},day:{d:'',xp:0},streak:{n:0,last:'',best:0},goal:100,c:{},sk:{},felt:'green',back:'red',placed:0,hotd:''});
let lv=LV0();
try{const s=JSON.parse(localStorage.getItem('bjlvl'));if(s&&typeof s.xp==='number'){lv=Object.assign(LV0(),s);for(const k of['done','badges','c','sk','day','streak'])if(!s[k]||typeof s[k]!=='object')lv[k]=LV0()[k]}}catch(e){}
const lvSave=()=>{try{localStorage.setItem('bjlvl',JSON.stringify(lv))}catch(e){}};
const XPN=n=>50+10*n;                    /* XP von Level n zu n+1 */
const XPT=L=>50*(L-1)+5*L*(L-1);         /* XP insgesamt bis Level L */
function lvlOf(){let L=1;while(L<100&&lv.done[L+1]&&lv.xp>=XPT(L+1))L++;return L}
const RANKS=[[1,'Anfänger'],[10,'Stammgast'],[20,'Verdoppler'],[30,'Splitter'],[40,'Basic-Strategy-Profi'],[50,'Zähler'],[60,'True Counter'],[70,'Bankroll-Manager'],[80,'Index-Spieler'],[90,'Schattenzähler'],[100,'Großmeister']];
const rankOf=L=>RANKS.filter(r=>L>=r[0]).pop()[1];
const lvSub=()=>`Level ${lv.lvl} · ${rankOf(lv.lvl)}`;
const today=(o=0)=>{const d=new Date(Date.now()+o*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cnt=k=>lv.c[k]||0;
const inc=(k,n=1)=>{lv.c[k]=cnt(k)+n};

/* ---- Freischalten ---- */
const MODE_LV={quick:3,free:20,count:40};
const modeNeed=(a,v)=>a==='quick'?Math.max(MODE_LV.quick,v==='free'?MODE_LV.free:v==='count'?MODE_LV.count:0):a==='count'||v==='count'?MODE_LV.count:v==='free'?MODE_LV.free:1;
const FELTS=[['green','Klassisch grün',1,'#13784c','#073a24','#0a3321'],['blue','Ozeanblau',15,'#1d5f92','#0a2740','#0c2a42'],['red','Casino-Rot',30,'#8e2434','#3a0b13','#33101a'],['purple','Mitternacht',45,'#5a3c8e','#201236','#221a3b'],['black','High Limit',60,'#2e3431','#0b0d0c','#151a18'],['gold','Goldener Salon',80,'#8a6a1c','#2f2206','#2a2210']];
const BACKS=[['red','Rot',1],['blue','Blau',10],['black','Schwarz',35],['green','Grün',55],['gold','Gold',100]];
/* Profilbilder: fiktive Blackjack-Spieler, mit einem Augenzwinkern */
const AVS=[
 {n:'Lucky Lutz',q:'Trägt seit 1998 dieselben Glückssocken. Gewaschen? Nie.',lv:1},
 {n:'Oma Ingrid',q:'Splittet Zehner. Aus Prinzip. Und gewinnt trotzdem.',lv:1},
 {n:'Sonnenbrillen-Sven',q:'Perfektes Pokerface. Leider am falschen Tisch.',lv:1},
 {n:'Versicherungs-Vera',q:'Versichert sogar ihre Versicherung.',lv:1},
 {n:'Cowboy Kalle',q:'Zieht auf 17. Immer. Yeehaw.',lv:1},
 {n:'Tourist Tom',q:'Findet den 6:5-Tisch total fair.',lv:1},
 {n:'Mathe-Mia',q:'Hat den Hausvorteil schon im Kopf ausgerechnet.',lv:1},
 {n:'Pechvogel Paul',q:'Dealer hat Blackjack. Schon wieder.',lv:1},
 {n:'High Roller Hugo',q:'Setzt das Maximum. Auch bei True Count −3.',lv:25},
 {n:'Dealer-Dieter',q:'Hat die Seite gewechselt. Kennt alle Tricks.',lv:40},
 {n:'Kartenzähler-Karla',q:'Zählt sogar Schafe in Hi-Lo.',lv:60},
 {n:'Robo-Rudi',q:'Spielt perfekt. Fühlt nichts. Gar nichts.',lv:100}
];
function avSVG(i){
 const P=[
  /* bg, skin, shirt, extra (vor dem Kopf), extra (danach), Mund */
  ['#2f8a57','#f2c39b','#1f6b3f','<path d="M18 26c0-10 7-15 14-15s14 5 14 15c-3-4-6-6-9-6-2 3-8 3-10 0-3 0-6 2-9 6z" fill="#d2642a"/>','<g transform="translate(40 50)"><circle r="3" fill="#7ee08f"/><circle cx="4" r="3" fill="#7ee08f"/><circle cy="-4" r="3" fill="#7ee08f"/><circle cx="4" cy="-4" r="3" fill="#7ee08f"/></g>','M26 35q6 6 12 0'],
  ['#8a4f7d','#f1caa9','#b74f8f','<circle cx="32" cy="13" r="6" fill="#d9d9de"/><path d="M17 31c0-12 7-17 15-17s15 5 15 17c-2-6-5-9-15-9s-13 3-15 9z" fill="#d9d9de"/>','<g fill="none" stroke="#333" stroke-width="1.6"><circle cx="26.5" cy="29" r="4"/><circle cx="37.5" cy="29" r="4"/><path d="M30.5 29h3"/></g><path d="M23 50q9 5 18 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="0.1 3.6" stroke-linecap="round"/>','M27 36q5 4 10 0'],
  ['#2b2f3a','#e0ac85','#14161c','<path d="M18 27c-1-11 6-16 14-16 9 0 15 5 14 16-2-5-7-8-14-8s-12 3-14 8z" fill="#111"/>','<path d="M20 26h24v3c0 4-3 5-6 5h-2c-2 0-3-2-4-3-1 1-2 3-4 3h-2c-3 0-6-1-6-5z" fill="#0d0d0d"/><path d="M23 27h5M36 27h5" stroke="#5a6a8a" stroke-width="1.2"/>','M27 37q5 1 9-2'],
  ['#3b6fa8','#f3cfb1','#e6e9ee','<path d="M16 34c0-14 7-20 16-20s16 6 16 20l-3-1c0-8-5-12-13-12s-13 4-13 12z" fill="#f0cf63"/><path d="M15 21c2-8 9-12 17-12s15 4 17 12z" fill="#ffd23f"/><rect x="13" y="20" width="38" height="3.5" rx="1.7" fill="#e6b400"/>','<path d="M44 46l4 18" stroke="#3b6fa8" stroke-width="2"/>','M27 37q2-2 3.5 0t3.5 0 3.5 0'],
  ['#a0612f','#e5a77c','#5a7fb0','','<path d="M10 22c4 1 8 1 10 0l2-9c3-2 7-2 10 0 3-2 7-2 10 0l2 9c2 1 6 1 10 0-2 5-10 7-22 7s-20-2-22-7z" fill="#6b3f1f"/><path d="M22 18h20" stroke="#3d2410" stroke-width="2"/><path d="M24 35c3-3 5-1 8-1s5-2 8 1c-3 0-5 1-8 1s-5-1-8-1z" fill="#4a2c14"/>','M28 39q4 2 8 0'],
  ['#2a9bb5','#f4b99a','#ff7a3d','<path d="M16 23c0-8 7-12 16-12s16 4 16 12z" fill="#f3e5b8"/><path d="M12 23h40" stroke="#d9c78f" stroke-width="3" stroke-linecap="round"/>','<circle cx="23" cy="34" r="2.6" fill="#ff7c7c" opacity=".7"/><circle cx="41" cy="34" r="2.6" fill="#ff7c7c" opacity=".7"/><rect x="26" y="50" width="12" height="8" rx="2" fill="#222"/><circle cx="32" cy="54" r="2.4" fill="#6aa9ff"/><circle cx="18" cy="56" r="1.6" fill="#ffe14d"/><circle cx="46" cy="53" r="1.6" fill="#7cf0b0"/>','M26 35q6 5 12 0'],
  ['#5a4bb0','#d9a27a','#2d2d6b','<path d="M17 30c-1-12 6-18 15-18s16 6 15 18c-2-6-6-9-15-9s-13 3-15 9z" fill="#2a1a12"/><circle cx="47" cy="24" r="4.5" fill="#2a1a12"/>','<g fill="none" stroke="#9fe0ff" stroke-width="1.8"><rect x="21.5" y="25.5" width="9" height="7" rx="1.5"/><rect x="33.5" y="25.5" width="9" height="7" rx="1.5"/><path d="M30.5 28.5h3"/></g><text x="32" y="60" font-size="10" font-weight="800" fill="#9fe0ff" text-anchor="middle" font-family="Rubik,sans-serif">π</text>','M28 36q4 2 8 0'],
  ['#55606e','#e9c2a2','#7b8796','<path d="M19 26c0-9 6-13 13-13s13 4 13 13c-4-3-8-4-13-4s-9 1-13 4z" fill="#7a5a3a"/>','<g fill="#cdd6e0"><circle cx="24" cy="8" r="5"/><circle cx="31" cy="6" r="6.5"/><circle cx="39" cy="8" r="5"/><rect x="20" y="8" width="23" height="5" rx="2.5"/></g><path d="M25 15l-1 4M32 15l-1 4M39 15l-1 4" stroke="#6ab0ff" stroke-width="1.6" stroke-linecap="round"/><path d="M24 26.5l4 1.5M40 26.5l-4 1.5" stroke="#333" stroke-width="1.4"/>','M27 38q5-4 10 0'],
  ['#6b1e2e','#f0c09a','#121212','<path d="M20 16h24l-2-11H22z" fill="#111"/><rect x="16" y="15" width="32" height="3.5" rx="1.7" fill="#111"/><rect x="22" y="11" width="20" height="2.5" fill="#b8202f"/>','<circle cx="37.5" cy="29" r="3.6" fill="none" stroke="#e3c06f" stroke-width="1.4"/><path d="M41 31l2 9" stroke="#e3c06f" stroke-width=".9"/><path d="M27 48l5 3 5-3-5 3-5 3zM32 51l5 3v-6z" fill="#e3c06f"/><path d="M27 48v6l5-3z" fill="#e3c06f"/>','M27 36q5 3 10 0'],
  ['#1f6b4a','#e8b48e','#fafafa','<path d="M18 27c0-9 6-14 14-14s14 5 14 14c-3-4-8-6-14-6s-11 2-14 6z" fill="#3b2a1e"/><path d="M14 22c5-2 11-3 18-3s13 1 18 3l-3 4c-4-2-9-3-15-3s-11 1-15 3z" fill="#2ea36b" opacity=".92"/>','<path d="M22 46h20v18H22z" fill="#1d1d1d"/><path d="M27 48l5 3 5-3v6l-5-3-5 3z" fill="#c8102e"/>','M27 36q5 3 10 0'],
  ['#3c3f8f','#d69c76','#e0465e','<path d="M12 64c0-16 6-30 20-30s20 14 20 30z" fill="#e0465e"/><path d="M14 36c0-15 8-24 18-24s18 9 18 24c-3-8-9-13-18-13s-15 5-18 13z" fill="#c0344c"/><path d="M19 30c0-9 6-14 13-14s13 5 13 14c-3-4-7-6-13-6s-10 2-13 6z" fill="#4a2a1a"/>','<rect x="41" y="50" width="11" height="8" rx="2" fill="#fff"/><text x="46.5" y="56.6" font-size="7" font-weight="800" fill="#c0344c" text-anchor="middle" font-family="Rubik,sans-serif">+1</text>','M28 36q4 2 8 0'],
  ['#3a4a5c','#b9c4cf','#6c7a89','<path d="M32 4v8" stroke="#9aa7b4" stroke-width="2"/><circle cx="32" cy="4" r="2.6" fill="#ff4d5e"/>','<rect x="22.5" y="26" width="7" height="5" rx="1" fill="#4dfff0"/><rect x="34.5" y="26" width="7" height="5" rx="1" fill="#4dfff0"/><rect x="25" y="35" width="14" height="5" rx="1" fill="#2b3540"/><path d="M28.5 35v5M32 35v5M35.5 35v5" stroke="#4dfff0" stroke-width=".9"/><circle cx="16" cy="31" r="2.5" fill="#9aa7b4"/><circle cx="48" cy="31" r="2.5" fill="#9aa7b4"/>','']
 ][i]||[];
 const[bg,skin,shirt,pre,post,mouth]=P,robo=i===11;
 const head=robo?`<rect x="17" y="15" width="30" height="30" rx="6" fill="${skin}"/>`:`<circle cx="32" cy="30" r="14" fill="${skin}"/>`;
 const eyes=robo||i===2?'':`<circle cx="26.5" cy="29" r="1.8" fill="#222"/><circle cx="37.5" cy="29" r="1.8" fill="#222"/>`;
 return`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${bg}"/><path d="M8 64c2-12 12-19 24-19s22 7 24 19z" fill="${shirt}"/>${i===10?pre:''}${head}${i===10?'':pre}${eyes}${mouth?`<path d="${mouth}" fill="none" stroke="#3a2418" stroke-width="2" stroke-linecap="round"/>`:''}${post}</svg>`;
}
const avOk=i=>AVS[i]&&lv.lvl>=AVS[i].lv;

/* ---- Lektionen ---- */
const UPS=[2,3,4,5,6,7,8,9,10,11],rg=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const K=(t,vs,ds=UPS)=>vs.flatMap(v=>ds.map(d=>`${t}:${v}:${d}`));
const PL={
 low:[...K('hard',[5,6,7,8]),...K('hard',[17])],weak:K('hard',[13,14,15,16],[2,3,4,5,6]),strong:K('hard',[13,14,15,16],[7,8,9,10,11]),
 h12:K('hard',[12]),hs:K('hard',rg(12,17)),d11:K('hard',[11]),d10:K('hard',[10]),d9:K('hard',[9]),dbl:K('hard',[9,10,11]),hard:K('hard',rg(5,17)),
 s1:K('soft',[2,3,4,5]),s2:K('soft',[6,7]),s3:K('soft',[8,9]),soft:K('soft',rg(2,9)),
 pa:K('pair',[11,8,5,10]),pb:K('pair',[2,3,6,7]),pc:K('pair',[4,9]),pair:K('pair',rg(2,11)),
 sur:[...K('hard',[14,15,16,17],[9,10,11]),'pair:8:11','pair:8:10'],sit:[...K('xhard',rg(12,16)),...K('xsoft',[6,7])],
 hardX:['hard:12:2','hard:12:3','hard:12:4','hard:12:5','hard:12:6','hard:13:2','hard:13:3','hard:16:7','hard:16:10','hard:15:10','hard:11:11','hard:10:10','hard:10:11','hard:10:9','hard:9:2','hard:9:3','hard:9:7','hard:8:6','hard:14:10','hard:17:11'],
 tough:['hard:12:2','hard:12:3','hard:12:4','hard:13:2','hard:16:10','hard:16:7','hard:15:10','hard:15:11','hard:11:11','hard:10:10','hard:9:2','hard:9:7','soft:7:2','soft:7:9','soft:7:10','soft:8:6','soft:6:2','soft:4:4','soft:2:5','soft:3:4','pair:9:7','pair:9:11','pair:4:5','pair:2:2','pair:3:8','pair:6:2','pair:7:8','pair:2:8','pair:10:6','pair:8:11','hard:14:10','hard:17:11','xhard:16:10','xsoft:7:9','xhard:12:4']
};
PL.all=[...PL.hard,...PL.soft,...PL.pair];
/* Abweichungen, die bei den Lernregeln gelten (Gruppen: S = 12/13 stehen, D = Verdoppeln, P = 10er, R = Aufgeben) */
const ixPool=f=>()=>IDX.filter(e=>idxFor(e.c,e.d).includes(e)&&(!f||f(e))).map(e=>e.c+':'+e.d);
/* Regeln im Lernpfad: bis Level 30 ohne Aufgeben, danach wie beim Counting (6 Decks, H17, DAS, Late Surrender) */
const LR0=Object.assign({},DEF,{h17:true}),LR1=Object.assign({},DEF_CC);
const lrFor=k=>k>=31?LR1:LR0;
const rr=(t,v,k)=>withRules(lrFor(k),()=>{const S0=STRAT;STRAT=rulesCalc(lrFor(k),true).s;try{return rowRule(t==='hard'?{t,tot:v}:t==='soft'?{t,x:v}:{t,p:v})}finally{STRAT=S0}});

/* Quiz-Fragen: [Frage, [Antworten], Index der richtigen, Erklärung] */
const QZ={
 basics:[['Was ist das Ziel beim Blackjack?',['Möglichst genau 21 Punkte','Näher an 21 als der Dealer, ohne über 21 zu kommen','Mehr Karten als der Dealer'],1,'Du spielst nur gegen den Dealer. Wer näher an 21 ist, gewinnt – über 21 hat sofort verloren.'],
  ['Wie viel zählt ein König?',['10','13','11'],0,'Alle Bilder zählen 10. Das Ass zählt 1 oder 11 – wie es besser passt.'],
  ['Du hast 22 Punkte. Was passiert?',['Push','Du hast verloren – auch wenn der Dealer danach überkauft','Der Dealer muss ziehen'],1,'Wer sich überkauft, verliert sofort. Darum hat das Casino seinen Vorteil: Du musst zuerst entscheiden.'],
  ['Wann zieht der Dealer?',['Wann er will','Bis 16 muss er ziehen, ab 17 steht er (bei „H17“ zieht er auch auf Soft 17)','Nur bei weniger als 12'],1,'Der Dealer hat keine Wahl – er folgt festen Regeln. Genau das macht die Basic Strategy berechenbar.']],
 bust:[['Mit welcher offenen Karte überkauft sich der Dealer am häufigsten?',['6','10','Ass'],0,'Mit 5 oder 6 überkauft er sich in über 40 % der Fälle – er muss meist zweimal ziehen.'],
  ['Warum bleibst du mit 13 gegen eine 4 stehen?',['Weil 13 eine gute Hand ist','Weil der Dealer sich oft überkauft – und du dich beim Ziehen auch','Weil man nie auf 13 zieht'],1,'13 ist schwach. Aber gegen 2–6 lässt du den Dealer das Risiko tragen.'],
  ['Warum ziehst du mit 16 gegen eine 10?',['Weil 16 gegen 10 fast immer verliert, wenn du stehst','Weil die 10 Glück bringt','Weil der Dealer dann nachsieht'],0,'Mit 16 stehen gewinnt nur, wenn der Dealer sich überkauft – gegen eine 10 selten. Ziehen verliert etwas weniger.'],
  ['Welche Dealer-Karten gelten als „schwach“?',['2 bis 6','7 bis Ass','Nur die 2'],0,'2–6 sind schwach (er muss oft ziehen und überkauft sich), 7–Ass sind stark.']],
 dbl:[['Was bedeutet Verdoppeln (Double)?',['Du bekommst zwei Karten','Doppelter Einsatz, genau eine Karte','Du spielst zwei Hände'],1,'Du verdoppelst den Einsatz und bekommst genau eine Karte. Darum nur, wenn du im Vorteil bist.'],
  ['Warum ist die harte 11 so stark?',['Jede Karte zählt mindestens 1 – eine Zehn gibt 21','Weil 11 eine Primzahl ist','Weil der Dealer dann nicht ziehen darf'],0,'Fast ein Drittel der Karten zählt 10 – dann hast du 21. Darum immer verdoppeln.'],
  ['Mit welcher Hand verdoppelst du gegen eine 7?',['Harte 9','Harte 10','Harte 12'],1,'Die 10 verdoppelst du gegen 2–9, die 9 nur gegen 3–6.'],
  ['Wann verdoppelst du nicht?',['Wenn der Dealer eine starke Karte zeigt und deine Hand nicht stark genug ist','Nie bei 11','Immer bei 12'],0,'Verdoppeln lohnt sich nur, wenn du öfter gewinnst als verlierst – dann bringt der doppelte Einsatz mehr.']],
 soft:[['Was ist eine „Soft“-Hand?',['Eine Hand mit einem Ass, das als 11 zählt','Eine Hand unter 12','Eine Hand mit Bildern'],0,'A,6 ist Soft 17: Das Ass kann später als 1 zählen – du kannst dich mit einer Karte nicht überkaufen.'],
  ['Ass + 7 – wie viel ist das?',['Nur 8','Soft 18 (oder 8)','Immer 18'],1,'Das Ass zählt 11, solange du nicht über 21 kommst. Darum Soft 18.'],
  ['Warum ziehst du mit Soft 17?',['17 ist zu schwach – und Ziehen kostet dich nichts','Weil 17 immer verliert','Weil der Dealer sonst gewinnt'],0,'17 gewinnt selten. Mit einer Soft-Hand kannst du dich mit einer Karte nicht überkaufen – also ziehen oder verdoppeln.'],
  ['Soft 18 gegen eine 9 oder 10?',['Stand','Hit','Aufgeben'],1,'18 ist gegen 9, 10 und Ass zu wenig. Ziehen ist hier besser – ohne Risiko, sich mit einer Karte zu überkaufen.']],
 surins:[['Was bringt Aufgeben (Late Surrender)?',['Du bekommst den halben Einsatz zurück','Du darfst neu anfangen','Der Dealer zieht nicht'],0,'Du gibst die Hand auf und verlierst nur die Hälfte. Lohnt sich, wenn du sonst mehr als 50 % verlierst.'],
  ['Wann gibst du auf (6 Decks, H17)?',['16 gegen 9, 10, Ass · 15 gegen 10, Ass · 17 gegen Ass','Bei jeder 12','Nie'],0,'Das sind die Hände, die so oft verlieren, dass die Hälfte zurück besser ist.'],
  ['Der Dealer zeigt ein Ass. Nimmst du Versicherung?',['Ja, immer','Nie (ohne Zählen)','Nur mit Blackjack'],1,'Versicherung zahlt 2:1 – fair wäre sie nur, wenn ein Drittel der Karten Zehner wären. Es sind aber nur 4 von 13.'],
  ['Du hast Blackjack, der Dealer ein Ass. „Even Money“?',['Ja – sicherer Gewinn','Nein – Even Money ist dieselbe Versicherung','Nur bei 6:5'],1,'Even Money ist genau eine Versicherung. Ohne Zählen lohnt sie sich nie – auch nicht mit Blackjack.']],
 rules:[['Welche Regel ist am schlechtesten für dich?',['Blackjack zahlt 6:5','Dealer zieht auf Soft 17','8 Decks statt 6'],0,'6:5 statt 3:2 kostet rund 1,4 % – mehr als alle anderen Regeln zusammen.'],
  ['„H17“ bedeutet …',['Der Dealer zieht auf Soft 17','Hit bei 17','17 Decks'],0,'Zieht der Dealer auf Soft 17, steigt der Hausvorteil um etwa 0,2 %.'],
  ['Was bringt „Double nach Split“ (DAS)?',['Nach einem Split darfst du verdoppeln – gut für dich','Du darfst zweimal splitten','Nichts'],0,'DAS senkt den Hausvorteil um gut 0,1 % und macht mehr Splits lohnend (z. B. 4,4 gegen 5 und 6).'],
  ['Weniger Decks im Schuh sind …',['besser für dich','schlechter für dich','egal'],0,'Mit weniger Decks gibt es mehr Blackjacks und bessere Doubles – ein Deck ist am besten.']],
 hilo:[['Wie zählt eine 5 im Hi-Lo?',['+1','0','−1'],0,'2 bis 6 zählen +1. Sind sie raus, bleiben mehr hohe Karten im Schuh.'],
  ['Wie zählt eine Dame?',['+1','0','−1'],2,'10er, Bilder und Asse zählen −1.'],
  ['Welche Karten zählen 0?',['7, 8, 9','2, 3, 4','10 bis Ass'],0,'7, 8 und 9 sind neutral.'],
  ['Running Count +4: Was heißt das?',['Es sind mehr kleine als große Karten raus – gut für dich','Der Dealer hat einen Vorteil','Du musst Versicherung nehmen'],0,'Ein positiver Count heißt: Im Rest liegen mehr Zehner und Asse.']],
 tc:[['Running Count +6, noch 3 Decks im Schuh. True Count?',['+2','+3','+6'],0,'6 ÷ 3 = 2.'],
  ['Warum teilst du durch die restlichen Decks?',['+6 bei 6 Decks ist weniger wert als +6 bei 1 Deck','Weil es kürzer ist','Damit der Count negativ wird'],0,'Der True Count misst den Überschuss an hohen Karten pro Deck – nur so ist er vergleichbar.'],
  ['Running Count −4, noch 2 Decks. True Count?',['−2','−8','+2'],0,'−4 ÷ 2 = −2.'],
  ['Wie viel Vorteil bringt ein Punkt True Count etwa?',['0,5 %','5 %','0,05 %'],0,'Faustregel Hi-Lo: rund 0,5 % pro True Count.']],
 decks:[['Woran schätzt du die restlichen Decks?',['Am Ablagestapel','An den Chips','Am Dealer'],0,'Wie hoch der Ablagestapel ist, zeigt, wie viel schon gespielt wurde. Rest = Schuh − Ablage.'],
  ['6-Deck-Schuh, abgelegt sind 2 Decks. Rest?',['4 Decks','2 Decks','8 Decks'],0,'6 − 2 = 4.'],
  ['8-Deck-Schuh, 5,5 Decks abgelegt, Running Count +5. True Count?',['+2','+1','+5'],0,'Rest 2,5 Decks: 5 ÷ 2,5 = 2.'],
  ['Wie genau musst du schätzen?',['Auf ein halbes Deck reicht','Auf die Karte genau','Gar nicht'],0,'Ein halbes Deck Genauigkeit reicht völlig – der Count ist ohnehin eine Schätzung.']],
 edge:[['Ab welchem True Count hast du etwa Vorteil (6 Decks, H17)?',['ab etwa +1 bis +2','ab −1','ab +6'],0,'Der Hausvorteil liegt bei rund 0,5 %. Mit 0,5 % pro TC kippt es ab etwa +1.'],
  ['Was steigt bei hohem Count?',['Blackjacks, gute Doubles, Dealer überkauft öfter','Der Hausvorteil','Die Zahl der Decks'],0,'Mehr Zehner und Asse helfen dir: Blackjack zahlt 3:2, der Dealer muss mit 12–16 öfter ziehen.'],
  ['Und bei negativem Count?',['Kleiner Einsatz oder aussetzen','Maximaler Einsatz','Versicherung'],0,'Dann spielt das Casino mit Vorteil – du setzt so wenig wie möglich.'],
  ['Warum gewinnt man trotz Vorteil oft nicht?',['Die Schwankungen (Varianz) sind groß','Der Count lügt','Casinos mischen falsch'],0,'1–2 % Vorteil zeigen sich erst nach Tausenden Händen.']],
 ramp:[['Was ist eine Einsatzstaffel?',['Einsatz je nach True Count','Einsatz je nach Gewinn','Immer gleicher Einsatz'],0,'Bei hohem True Count setzt du mehr Einheiten, bei niedrigem die kleinste.'],
  ['Staffel 1–8: TC +1 oder weniger?',['1 Einheit','4 Einheiten','8 Einheiten'],0,'Ohne Vorteil setzt du das Minimum.'],
  ['Warum nicht einfach immer viel setzen?',['Ohne Vorteil verlierst du dann schneller','Weil der Dealer es verbietet','Weil Chips knapp sind'],0,'Großer Einsatz nur dann, wenn du im Vorteil bist – sonst arbeitet der Hausvorteil gegen dich.'],
  ['Was verrät dich im Casino am ehesten?',['Große, plötzliche Sprünge im Einsatz','Gute Laune','Langsames Spielen'],0,'Starke Einsatzsprünge fallen auf. In der App spielst du nur mit Spielgeld – zählen ist trotzdem legal.']],
 bank:[['Was ist eine Bankroll?',['Das Geld, das du nur fürs Spielen reservierst','Der Chipstapel des Dealers','Dein Gewinn'],0,'Die Bankroll muss Schwankungen aushalten – setze nie Geld, das du brauchst.'],
  ['Warum braucht man viele Einheiten Bankroll?',['Weil Verlustserien auch mit Vorteil lang sein können','Weil der Count schwankt','Weil Chips teuer sind'],0,'Profis rechnen mit 500–1.000 Einheiten, um das Ruinrisiko klein zu halten.'],
  ['Was passiert mit dem Risiko bei größerer Staffel?',['Mehr Gewinn pro Stunde, aber auch mehr Schwankung','Weniger Schwankung','Nichts'],0,'Mehr Spread bringt mehr Erwartung – und höhere Varianz.'],
  ['Das wichtigste Ziel für dich hier?',['Fehlerfrei spielen und zählen','Schnell gewinnen','Möglichst viel setzen'],0,'Der Vorteil kommt nur, wenn Strategie, Count und Einsatz stimmen.']],
 wong:[['Was heißt „Aussetzen“ (Wonging)?',['Bei schlechtem Count eine Runde nicht spielen','Den Tisch wechseln','Doppelt setzen'],0,'Am Tisch mit Mitspielern kannst du eine Runde aussetzen und trotzdem weiterzählen.'],
  ['Ab wann setzt du in dieser App aus?',['ab True Count −1 und tiefer','ab +1','nie'],0,'Bei negativem Count ist der Hausvorteil höher als sonst – dann lieber zuschauen.'],
  ['Zählst du beim Aussetzen weiter?',['Ja, alle offenen Karten','Nein','Nur die eigenen'],0,'Jede Karte, die du siehst, zählt – auch wenn du nicht spielst.'],
  ['Warum geht Aussetzen nur mit Mitspielern?',['Ohne Mitspieler wird keine Runde ausgeteilt','Weil es sonst verboten ist','Geht immer'],0,'Ohne andere Spieler gäbe es keine Karten zum Zählen.']],
 var:[['Du hast einen Schuh mit perfektem Spiel verloren. Was nun?',['Normal – nur der erwartete Wert zählt auf Dauer','Mehr setzen','Die Strategie ändern'],0,'Kurzfristig entscheidet Glück. Die Auswertung zeigt dir „Ergebnis vs. erwartet“.'],
  ['Was ist der erwartete Wert eines Einsatzes?',['Vorteil × Einsatz','Der Gewinn der letzten Hand','Die Hälfte des Einsatzes'],0,'Bei +1 % Vorteil und 100 $ Einsatz sind das +1 $ im Schnitt.'],
  ['Warum bewertet die App Züge statt Ergebnisse?',['Gute Entscheidungen zahlen sich auf Dauer aus','Weil Ergebnisse egal sind','Damit es schneller geht'],0,'Ein richtiger Zug bleibt richtig – auch wenn die Hand verliert.'],
  ['„Glück gehabt“ in der Auswertung heißt …',['Du hast mehr gewonnen als erwartet','Du hast richtig gespielt','Der Dealer hat falsch gespielt'],0,'Das Ergebnis lag über dem erwarteten Wert – reiner Zufall.']],
 idx:[['Was ist ein Index?',['Der True Count, ab dem du anders spielst','Die Nummer der Hand','Der Einsatz'],0,'Beispiel: 12 gegen 3 – ab TC +2 bleibst du stehen, darunter ziehst du.'],
  ['Warum ändert sich die richtige Entscheidung mit dem Count?',['Weil die Zusammensetzung des Schuhs anders ist','Weil der Dealer anders spielt','Weil die Regeln wechseln'],0,'Viele Zehner im Rest machen Stehen und Verdoppeln stärker.'],
  ['Hohe Zahl = …',['Die Abweichung kommt erst bei hohem Count','Die Abweichung ist sehr wichtig','Immer anders spielen'],0,'Je höher der Index, desto seltener kommt die Abweichung vor.'],
  ['Wie viel bringen Abweichungen etwa?',['Ein paar Zehntelprozent – vor allem bei hohem Count','Das Doppelte des Vorteils','Nichts'],0,'Der Einsatz bringt das meiste. Die Abweichungen holen bei hohem Count noch etwas mehr heraus – die App rechnet sie in den Vorteil ein.']],
 ins:[['Ab welchem True Count nimmst du Versicherung?',['+3','0','Nie'],0,'Ab TC +3 ist rund ein Drittel der Karten eine Zehn – dann lohnt sich 2:1.'],
  ['Versicherung kostet …',['den halben Einsatz','den ganzen Einsatz','nichts'],0,'Sie zahlt 2:1, wenn der Dealer Blackjack hat.'],
  ['TC +4, du hast Blackjack, Dealer zeigt Ass. Even Money?',['Ja','Nein'],0,'Ab +3 ist Even Money richtig – auch mit Blackjack.'],
  ['TC +1, Dealer zeigt Ass?',['Keine Versicherung','Versicherung'],0,'Unter +3 verlierst du mit der Versicherung Geld.']],
 hidden:[['Warum mit verborgenem Count üben?',['Im Casino zeigt dir niemand den Count','Weil es schneller geht','Weil es mehr XP gibt'],0,'Du musst den Count im Kopf behalten – auch zwischen den Runden.'],
  ['Was zählst du?',['Alle offenen Karten – auch die der Mitspieler','Nur deine','Nur die des Dealers'],0,'Jede gesehene Karte zählt. Die Hole Card erst, wenn sie aufgedeckt wird.'],
  ['Wann rechnest du den True Count?',['Vor dem Einsatz und vor Entscheidungen mit Index','Nach jeder Karte','Nie'],0,'Den Running Count führst du laufend, den True Count brauchst du nur bei Entscheidungen.'],
  ['Nach dem Mischen beginnt der Count bei …',['0','dem alten Wert','+1'],0,'Neuer Schuh, neuer Count.']],
 pro:[['Was zählt am meisten für den Vorteil eines Zählers?',['Einsatzstaffel','Abweichungen','Versicherung'],0,'Grob 70–80 % des Gewinns kommen aus dem Spread, der Rest aus Abweichungen und Versicherung.'],
  ['Was ist Penetration?',['Wie tief in den Schuh gespielt wird','Die Zahl der Decks','Die Einsatzhöhe'],0,'Je tiefer gespielt wird, desto öfter erreichst du hohe Counts.'],
  ['16 gegen 10, TC 0, ohne Aufgeben?',['Stand','Hit'],0,'Bekannteste Abweichung: ab TC 0 stehen statt ziehen.'],
  ['10,10 gegen 6 – ab welchem TC splitten?',['+4','0','+1'],0,'Der berühmteste Index: 10er gegen 6 ab +4, gegen 5 ab +5 – im Casino ein starkes Signal.']]
};

/* Lektionen: L[k] ist die Lektion für Level k (2–100). Typen: q = Quick Training, g = Tisch, t = Tisch mit Count, d = Zähl-Übung, z = Quiz */
const CH=[
 {t:'Grundlagen',d:'Hit oder Stand – das Fundament',a:2,b:10},
 {t:'Verdoppeln',d:'Wann sich der doppelte Einsatz lohnt',a:11,b:20},
 {t:'Soft-Hände und Paare',d:'Asse und Splits richtig spielen',a:21,b:30},
 {t:'Profi-Strategie',d:'Aufgeben, Folgezüge, Tempo',a:31,b:40},
 {t:'Running Count',d:'Karten zählen mit Hi-Lo',a:41,b:50},
 {t:'True Count',d:'Umrechnen und am Tisch zählen',a:51,b:60},
 {t:'Einsatz und Bankroll',d:'Setzen nach dem Count',a:61,b:70},
 {t:'Abweichungen',d:'Anders spielen bei hohem Count',a:71,b:80},
 {t:'Verborgener Count',d:'Zählen ganz ohne Hilfe',a:81,b:90},
 {t:'Meister',d:'Alles zusammen, auf Tempo',a:91,b:100}
];
const L={};
const q=(k,t,x,pool,n,e,o={})=>L[k]=Object.assign({t,x,k:'q',pool,n,e},o);
const z=(k,t,x,qs,e=1)=>L[k]={t,x,k:'z',qs,e};
const dr=(k,t,x,dk,o)=>L[k]=Object.assign({t,x,k:'d',dk},o);
const tb=(k,t,x,n,o={})=>L[k]=Object.assign({t,x,k:'t',n},o);
const gm=(k,t,x,n,acc)=>L[k]={t,x,k:'g',n,acc};
/* Kapitel 1 */
z(2,'Das Ziel des Spiels','<p>Du spielst gegen den Dealer: Wer näher an 21 ist, gewinnt. Über 21 („überkauft“) verliert sofort. Bilder zählen 10, das Ass 1 oder 11.</p>',QZ.basics);
q(3,'Kleine Hände ziehen',()=>`<p>Mit <b>8 oder weniger</b> kannst du dich nicht überkaufen – also immer <b>Hit</b>. Mit <b>17 und mehr</b> bleibst du stehen: Ziehen würde zu oft überkaufen.</p>`,PL.low,10,1);
q(4,'Schwacher Dealer',()=>`<p>Zeigt der Dealer <b>2 bis 6</b>, muss er oft zweimal ziehen und überkauft sich. Mit 13–16 bleibst du dann <b>stehen</b> und lässt ihn das Risiko tragen.</p>`,PL.weak,10,1);
q(5,'Starker Dealer',()=>`<p>Gegen <b>7 bis Ass</b> kommt der Dealer meist auf 17–21. Mit 13–16 verlierst du im Stehen fast immer – darum <b>Hit</b>.</p>`,PL.strong,10,1);
q(6,'Die Problemhand 12',k=>`<p>Die 12 überkauft nur mit einer Zehn. Deshalb: <b>${rr('hard',12,k)}</b>.</p>`,PL.h12,10,1);
z(7,'Warum sich der Dealer überkauft','<p>Der Dealer muss nach festen Regeln ziehen. Das nutzt die Basic Strategy aus.</p>',QZ.bust);
q(8,'Harte 12–17 gemischt','<p>Alles zusammen: 12 nur gegen 4–6 stehen, 13–16 gegen 2–6 stehen, 17 immer stehen.</p>',PL.hs,14,2);
gm(9,'Erste Hände am Tisch','<p>Jetzt am echten Tisch: Setze, teile aus und spiel 5 Hände. Jeder Zug wird bewertet – mindestens 80 % richtig.</p>',5,.8);
q(10,'Prüfung: Hit oder Stand','<p>20 Hände, höchstens 1 Fehler. Alles aus Kapitel 1.</p>',[...PL.low,...PL.hs],20,1,{exam:1});
/* Kapitel 2 */
q(11,'Die 11',k=>`<p>Mit 11 bringt jede Zehn 21. Darum: <b>${rr('hard',11,k)}</b>. Double heißt: doppelter Einsatz, genau eine Karte.</p>`,PL.d11,10,1);
q(12,'Die 10',k=>`<p>Die 10 ist fast so stark: <b>${rr('hard',10,k)}</b>.</p>`,PL.d10,10,1);
q(13,'Die 9',k=>`<p>Die 9 verdoppelst du nur gegen schwache Dealer: <b>${rr('hard',9,k)}</b>.</p>`,PL.d9,10,1);
q(14,'9, 10 und 11 gemischt','<p>11 immer, 10 gegen 2–9, 9 gegen 3–6 – sonst Hit.</p>',PL.dbl,14,1);
z(15,'Wann Verdoppeln sich lohnt','<p>Verdoppeln heißt: mehr Geld genau dann, wenn du im Vorteil bist.</p>',QZ.dbl);
q(16,'Alle harten Hände','<p>Von 5 bis 17 – alles, was du bisher kannst.</p>',PL.hard,16,2);
q(17,'Tempo: harte Hände','<p>Jetzt zählt auch die Zeit: im Schnitt unter 3 Sekunden pro Hand, höchstens 1 Fehler.</p>',PL.hard,15,1,{tm:3});
gm(18,'Am Tisch: harte Hände','<p>8 Hände am Tisch, mindestens 85 % richtig.</p>',8,.85);
q(19,'Knifflige harte Hände','<p>Die Hände, bei denen die meisten Spieler danebenliegen: 12 gegen 2 und 3, 9 gegen 2 und 7, 10 gegen 10 …</p>',PL.hardX,15,1);
q(20,'Prüfung: harte Hände','<p>24 Hände, höchstens 1 Fehler. Danach ist <b>Free Bet Blackjack</b> frei.</p>',PL.hard,24,1,{exam:1});
/* Kapitel 3 */
z(21,'Soft-Hände verstehen','<p>Eine Soft-Hand hat ein Ass, das als 11 zählt. Mit einer Karte kannst du dich nicht überkaufen.</p>',QZ.soft);
q(22,'Soft 13 bis 16',k=>`<p>A,2 bis A,5 sind schwach – gegen schwache Dealer verdoppeln.<br>A,2: <b>${rr('soft',2,k)}</b><br>A,4: <b>${rr('soft',4,k)}</b></p>`,PL.s1,12,2);
q(23,'Soft 17 und 18',k=>`<p>A,6: <b>${rr('soft',6,k)}</b><br>A,7: <b>${rr('soft',7,k)}</b></p>`,PL.s2,12,2);
q(24,'Soft 19 und 20',k=>`<p>A,8: <b>${rr('soft',8,k)}</b><br>A,9: <b>${rr('soft',9,k)}</b></p>`,PL.s3,10,1);
q(25,'Alle Soft-Hände','<p>Von A,2 bis A,9 gemischt.</p>',PL.soft,16,2);
q(26,'Immer und nie',k=>`<p><b>Asse und 8er immer splitten</b>, <b>5er und 10er nie</b> (5,5 spielst du wie eine 10).</p>`,PL.pa,12,1);
q(27,'Paare 2, 3, 6, 7',k=>`<p>2,2 und 3,3: <b>${rr('pair',2,k)}</b><br>6,6: <b>${rr('pair',6,k)}</b><br>7,7: <b>${rr('pair',7,k)}</b></p>`,PL.pb,14,2);
q(28,'Paare 4 und 9',k=>`<p>4,4: <b>${rr('pair',4,k)}</b><br>9,9: <b>${rr('pair',9,k)}</b></p>`,PL.pc,12,2);
q(29,'Alle Paare','<p>Von 2,2 bis A,A gemischt.</p>',PL.pair,16,2);
q(30,'Prüfung: Soft und Paare','<p>24 Hände, höchstens 1 Fehler.</p>',[...PL.soft,...PL.pair],24,1,{exam:1});
/* Kapitel 4 – ab hier mit Aufgeben (Late Surrender) */
q(31,'Aufgeben',k=>`<p>Ab jetzt gilt <b>Late Surrender</b>: Du gibst die Hand auf und bekommst den halben Einsatz zurück.<br>16: <b>${rr('hard',16,k)}</b><br>15: <b>${rr('hard',15,k)}</b><br>17: <b>${rr('hard',17,k)}</b><br>8,8: <b>${rr('pair',8,k)}</b></p>`,PL.sur,12,1);
z(32,'Versicherung und Aufgeben','<p>Zwei Angebote, die meist mehr kosten als bringen – mit einer Ausnahme.</p>',QZ.surins);
q(33,'Hände mit 3 und mehr Karten','<p>Nach einem Hit gibt es kein Double und kein Aufgeben mehr. Achte auf die Summe – und darauf, ob noch ein Ass als 11 zählt.</p>',PL.sit,14,2);
q(34,'Alles gemischt','<p>Hart, soft und Paare durcheinander.</p>',PL.all,20,2);
q(35,'Die schwersten Hände','<p>Die Hände, an denen auch erfahrene Spieler scheitern.</p>',PL.tough,20,2);
q(36,'Tempo: alle Hände','<p>Im Schnitt unter 2,5 Sekunden, höchstens 1 Fehler.</p>',PL.all,20,1,{tm:2.5});
z(37,'Tischregeln lesen','<p>Die Regeln am Tisch entscheiden über den Hausvorteil – manche kosten mehr, als du denkst.</p>',QZ.rules);
gm(38,'Am Tisch: 10 Hände','<p>10 Hände am Tisch, mindestens 90 % richtig.</p>',10,.9);
q(39,'Generalprobe','<p>25 schwere Hände, höchstens 1 Fehler.</p>',PL.tough,25,1);
q(40,'Prüfung: Basic-Strategy-Profi','<p>30 Hände aus allem – inklusive Hände mit mehr Karten. Höchstens 1 Fehler. Danach ist <b>Card Counting</b> frei.</p>',[...PL.all,...PL.sit,...PL.sur],30,1,{exam:1});
/* Kapitel 5 */
z(41,'Hi-Lo: die drei Werte','<p><b>2–6 = +1</b>, <b>7–9 = 0</b>, <b>10, Bild, Ass = −1</b>. Alles zusammen ergibt den Running Count.</p>',QZ.hilo);
dr(42,'Kartenwerte','<p>20 Karten: tippe +1, 0 oder −1. Höchstens 2 Fehler.</p>','vals',{need:18});
dr(43,'Kartenwerte fehlerfrei','<p>20 von 20 richtig, in unter 40 Sekunden.</p>','vals',{need:20,tmax:40});
dr(44,'Hände zählen','<p>Je 2–3 Karten auf einmal, dein Tempo. Paare heben sich auf: K + 5 = 0. Am Ende den Running Count genau eingeben.</p>','hands',{sp:'tap'});
dr(45,'Halbes Deck, langsam','<p>26 Karten laufen automatisch durch. Am Ende den Running Count eingeben.</p>','deck',{sp:'slow',deck:'half'});
dr(46,'Halbes Deck, mittel','<p>Dasselbe, etwas schneller.</p>','deck',{sp:'mid',deck:'half'});
dr(47,'Kartenwerte auf Zeit','<p>20 von 20 in unter 25 Sekunden.</p>','vals',{need:20,tmax:25});
dr(48,'Ganzes Deck, langsam','<p>Ein ganzes Deck, ein paar Karten bleiben verdeckt.</p>','deck',{sp:'slow',deck:'full'});
dr(49,'Hände zählen, mittel','<p>Runden mit 2–3 Karten, automatisch im mittleren Tempo.</p>','hands',{sp:'mid'});
dr(50,'Prüfung: Ganzes Deck','<p>Ein ganzes Deck im mittleren Tempo – der Count muss stimmen.</p>','deck',{sp:'mid',deck:'full',exam:1});
/* Kapitel 6 */
z(51,'Vom Running zum True Count','<p><b>True Count = Running Count ÷ restliche Decks.</b> Erst damit weißt du, wie gut der Schuh wirklich ist.</p>',QZ.tc);
dr(52,'True Count rechnen','<p>10 Aufgaben, mindestens 7 richtig. Abrunden und Runden gelten beide.</p>','tc',{need:7});
z(53,'Decks schätzen','<p>Den Rest schätzt du am Ablagestapel.</p>',QZ.decks);
dr(54,'True Count: 8 von 10','<p>10 Aufgaben, mindestens 8 richtig.</p>','tc',{need:8});
tb(55,'Count am Tisch','<p>Jetzt am Tisch mit durchgehendem Schuh. Der Count wird angezeigt – vergleiche ihn mit deinem. 10 Runden, 85 % richtige Züge.</p>',10,{set:{help:'all',bots:0},goal:{mv:.85}});
z(56,'Was der Count bringt','<p>Warum ein hoher Count gut für dich ist.</p>',QZ.edge);
dr(57,'True Count: 9 von 10','<p>10 Aufgaben, mindestens 9 richtig.</p>','tc',{need:9});
dr(58,'Hände zählen, schnell','<p>Runden mit 2–3 Karten im schnellen Tempo.</p>','hands',{sp:'fast'});
tb(59,'Zählen mit Mitspielern','<p>Zwei Mitspieler sitzen mit am Tisch – ihre Karten zählen mit. 12 Runden, 85 % richtige Züge.</p>',12,{set:{help:'all',bots:2},goal:{mv:.85}});
dr(60,'Prüfung: True Count','<p>10 Aufgaben – alle richtig.</p>','tc',{need:10,exam:1});
/* Kapitel 7 */
z(61,'Die Einsatzstaffel','<p>Der Vorteil kommt vor allem aus dem Einsatz: wenig bei niedrigem, viel bei hohem Count.</p>',QZ.ramp);
tb(62,'Setzen nach dem Count','<p>Setze nach der Staffel (die Empfehlung zeigt dir, was passt). 12 Runden, 80 % passende Einsätze.</p>',12,{set:{help:'all',bots:1},goal:{bet:.8,mv:.8}});
z(63,'Bankroll und Risiko','<p>Auch mit Vorteil kann man verlieren – wie viel Geld du brauchst.</p>',QZ.bank);
tb(64,'Setzen und Spielen','<p>15 Runden: 85 % passende Einsätze und 85 % richtige Züge.</p>',15,{set:{help:'all',bots:1},goal:{bet:.85,mv:.85}});
z(65,'Aussetzen','<p>Bei schlechtem Count musst du nicht mitspielen.</p>',QZ.wong);
tb(66,'Nur der Vorteil sichtbar','<p>Jetzt siehst du nur noch den Vorteil – den Count führst du selbst. Zwischendurch wirst du abgefragt. 12 Runden.</p>',12,{set:{help:'edge',bots:1,chk:'often'},goal:{bet:.8,chk:.5}});
z(67,'Glück und Varianz','<p>Warum kurzfristig nur die Entscheidungen zählen.</p>',QZ.var);
tb(68,'Zählen mit zwei Mitspielern','<p>Nur Vorteil sichtbar, zwei Mitspieler, 15 Runden.</p>',15,{set:{help:'edge',bots:2,chk:'often'},goal:{bet:.85,chk:.6}});
dr(69,'Kartenwerte, Profi-Tempo','<p>20 von 20 in unter 18 Sekunden.</p>','vals',{need:20,tmax:18});
tb(70,'Prüfung: Einsatz','<p>20 Runden mit verborgenem Count: 90 % passende Einsätze, 75 % richtige Abfragen, 90 % richtige Züge.</p>',20,{set:{help:'edge',bots:1,chk:'often'},goal:{bet:.9,chk:.75,mv:.9},exam:1});
/* Kapitel 8 */
z(71,'Abweichungen','<p>Bei manchen Händen hängt der richtige Zug vom True Count ab. Die Zahl heißt <b>Index</b>.</p>',QZ.idx);
q(72,'Stehen statt ziehen','<p>12 gegen 2 bis 6 und 13 gegen 2 und 3: Bei hohem Count bleibst du stehen, bei niedrigem ziehst du. Oben steht der True Count.</p>',ixPool(e=>e.a==='S'),12,2,{qv:'count'});
q(73,'Mehr verdoppeln','<p>Bei hohem Count verdoppelst du öfter: 9 gegen 2 und 7, 10 gegen 10 und Ass, 11 gegen Ass.</p>',ixPool(e=>e.a==='D'),12,2,{qv:'count'});
q(74,'10er splitten und Aufgeben','<p>10,10 gegen 5 und 6 bei sehr hohem Count – und die Fab 4 zum Aufgeben.</p>',ixPool(e=>e.a==='P'||e.a==='R'),12,2,{qv:'count'});
z(75,'Versicherung als Abweichung','<p>Die wichtigste Abweichung überhaupt.</p>',QZ.ins);
q(76,'Alle Abweichungen','<p>Alle Index-Hände gemischt.</p>',ixPool(),16,2,{qv:'count'});
tb(77,'Abweichungen am Tisch','<p>Count sichtbar, 15 Runden, 90 % richtige Züge – mit Abweichungen.</p>',15,{set:{help:'all',bots:1},goal:{mv:.9}});
q(78,'Tempo: Abweichungen','<p>Im Schnitt unter 3 Sekunden, höchstens 1 Fehler.</p>',ixPool(),16,1,{qv:'count',tm:3});
q(79,'Gemischt mit Count','<p>Normale Hände und Index-Hände durcheinander – erkenne, wann der Count zählt.</p>',()=>[...ixPool()(),...PL.tough],20,1,{qv:'count'});
q(80,'Prüfung: Abweichungen','<p>24 Index-Hände, höchstens 1 Fehler.</p>',ixPool(),24,1,{qv:'count',exam:1});
/* Kapitel 9 */
z(81,'Zählen ohne Hilfe','<p>Ab jetzt zeigt dir niemand den Count.</p>',QZ.hidden);
tb(82,'Count im Kopf','<p>Nur der Vorteil ist sichtbar. 12 Runden, 70 % richtige Abfragen.</p>',12,{set:{help:'edge',bots:1,chk:'often'},goal:{chk:.7}});
tb(83,'Ganz ohne Anzeige','<p>Hilfe aus. 12 Runden: 70 % richtige Abfragen, 80 % passende Einsätze.</p>',12,{set:{help:'off',bots:1,chk:'often'},goal:{chk:.7,bet:.8}});
dr(84,'Hände zählen, schnell','<p>Noch einmal schnell – zum Aufwärmen.</p>','hands',{sp:'fast'});
tb(85,'Volle Runde ohne Hilfe','<p>Hilfe aus, zwei Mitspieler, 15 Runden.</p>',15,{set:{help:'off',bots:2,chk:'often'},goal:{chk:.75,bet:.8}});
dr(86,'Ganzes Deck, mittel','<p>Ein ganzes Deck im mittleren Tempo.</p>','deck',{sp:'mid',deck:'full'});
tb(87,'Voller Tisch','<p>Hilfe aus, drei Mitspieler, 18 Runden.</p>',18,{set:{help:'off',bots:3,chk:'often'},goal:{chk:.75,bet:.85,mv:.9}});
dr(88,'True Count: 10 von 10','<p>Alle zehn richtig.</p>','tc',{need:10});
tb(89,'Die lange Session','<p>Hilfe aus, 20 Runden: alles mindestens 85 %.</p>',20,{set:{help:'off',bots:2,chk:'often'},goal:{chk:.85,bet:.85,mv:.9}});
tb(90,'Prüfung: Verborgener Count','<p>25 Runden ohne Hilfe: 80 % Abfragen, 85 % Einsätze, 90 % Züge.</p>',25,{set:{help:'off',bots:2,chk:'often'},goal:{chk:.8,bet:.85,mv:.9},exam:1});
/* Kapitel 10 */
dr(91,'Ganzes Deck, schnell','<p>Ein ganzes Deck im schnellen Tempo.</p>','deck',{sp:'fast',deck:'full'});
q(92,'Abweichungen im Profi-Tempo','<p>Unter 2,5 Sekunden im Schnitt, höchstens 1 Fehler.</p>',ixPool(),20,1,{qv:'count',tm:2.5});
tb(93,'25 Runden ohne Hilfe','<p>Hilfe aus, 25 Runden, 85 % richtige Abfragen.</p>',25,{set:{help:'off',bots:2,chk:'often'},goal:{chk:.85,bet:.85}});
z(94,'Profi-Wissen','<p>Was echte Zähler wissen.</p>',QZ.pro);
q(95,'Fehlerfrei: schwere Hände','<p>25 schwere Hände – kein einziger Fehler.</p>',PL.tough,25,0);
dr(96,'Hände zählen, schnell','<p>Schnelles Tempo, der Count muss stimmen.</p>','hands',{sp:'fast'});
tb(97,'Voller Tisch, 30 Runden','<p>Hilfe aus, drei Mitspieler: alles mindestens 90 %.</p>',30,{set:{help:'off',bots:3,chk:'often'},goal:{chk:.9,bet:.9,mv:.9}});
dr(98,'Kartenwerte unter 15 Sekunden','<p>20 von 20 in unter 15 Sekunden.</p>','vals',{need:20,tmax:15});
q(99,'Fehlerfrei: alles','<p>30 Hände aus allem – kein Fehler.</p>',[...PL.all,...PL.sit,...PL.sur],30,0);
tb(100,'Großmeister-Prüfung','<p>Ein ganzer Schuh bis zur Schnittkarte, Hilfe aus, zwei Mitspieler. Abfragen 85 %, Einsätze 90 %, Züge 95 %.</p>',0,{set:{help:'off',bots:2,chk:'often'},goal:{chk:.85,bet:.9,mv:.95},shoe:1,exam:1});
for(let k=10;k<=100;k+=10)L[k].exam=1;
const chOf=k=>CH.find(c=>k>=c.a&&k<=c.b);
const UNLOCK_TXT=L2=>[L2===MODE_LV.quick&&'Quick Training',L2===MODE_LV.free&&'Free Bet Blackjack',L2===MODE_LV.count&&'Card Counting',...FELTS.filter(f=>f[2]===L2&&L2>1).map(f=>'Filz „'+f[1]+'“'),...BACKS.filter(b=>b[2]===L2&&L2>1).map(b=>'Kartenrücken '+b[1]),...AVS.filter(a=>a.lv===L2&&L2>1).map(a=>'Profilbild '+a.n)].filter(Boolean);

/* ---- Abzeichen ---- */
const totStars=()=>Object.values(lv.done).reduce((a,b)=>a+b,0);
const three=()=>Object.values(lv.done).filter(x=>x===3).length;
/* r = Stufe: b Bronze, s Silber, g Gold, p Legende (sehr schwer), x geheim (Name und Bedingung verborgen, bis man es hat).
   ic = Symbol (ICONS), g = Band mit Zahl (optional). */
const BADGES=[
 {id:'first',t:'Erster Zug',d:'Die erste richtige Entscheidung',r:'b',ic:'card',ok:()=>cnt('ok')>=1},
 {id:'ok100',t:'Hundert',d:'100 richtige Entscheidungen',r:'b',ic:'check',g:'100',p:()=>[cnt('ok'),100]},
 {id:'ok1k',t:'Tausender',d:'1.000 richtige Entscheidungen',r:'s',ic:'checks',g:'1.000',p:()=>[cnt('ok'),1000]},
 {id:'ok10k',t:'Maschine',d:'10.000 richtige Entscheidungen',r:'p',ic:'cog',g:'10k',p:()=>[cnt('ok'),10000]},
 {id:'st25',t:'Serie 25',d:'25 richtige Züge in Folge',r:'b',ic:'flame',g:'25',p:()=>[st.best,25]},
 {id:'st100',t:'Unfehlbar',d:'100 richtige Züge in Folge',r:'g',ic:'bolt',g:'100',p:()=>[st.best,100]},
 {id:'st250',t:'Roboter-Verdacht',d:'250 richtige Züge in Folge',r:'p',ic:'robot',g:'250',p:()=>[st.best,250]},
 {id:'lv10',t:'Stammgast',d:'Level 10 erreicht',r:'b',ic:'chip',g:'L10',p:()=>[lv.lvl,10]},
 {id:'lv25',t:'Aufsteiger',d:'Level 25 erreicht',r:'b',ic:'up',g:'L25',p:()=>[lv.lvl,25]},
 {id:'lv40',t:'Basic-Strategy-Profi',d:'Level 40 – die Basic Strategy sitzt',r:'s',ic:'grid',g:'L40',p:()=>[lv.lvl,40]},
 {id:'lv50',t:'Zähler',d:'Level 50 erreicht',r:'s',ic:'eye',g:'L50',p:()=>[lv.lvl,50]},
 {id:'lv60',t:'True Counter',d:'Level 60 erreicht',r:'s',ic:'div',g:'L60',p:()=>[lv.lvl,60]},
 {id:'lv80',t:'Index-Spieler',d:'Level 80 erreicht',r:'g',ic:'target',g:'L80',p:()=>[lv.lvl,80]},
 {id:'lv100',t:'Großmeister',d:'Level 100 – perfektes Blackjack',r:'p',ic:'crown',g:'L100',p:()=>[lv.lvl,100]},
 {id:'three10',t:'Perfektionist',d:'10 Lektionen mit 3 Sternen',r:'s',ic:'stars3',g:'10',p:()=>[three(),10]},
 {id:'stars100',t:'Sternensammler',d:'100 Sterne gesammelt',r:'g',ic:'star',g:'100',p:()=>[totStars(),100]},
 {id:'goal1',t:'Tagesziel',d:'Zum ersten Mal das Tagesziel geschafft',r:'b',ic:'flag',ok:()=>cnt('goals')>=1},
 {id:'strk7',t:'Eine Woche',d:'7 Tage in Folge das Tagesziel',r:'s',ic:'cal',g:'7',p:()=>[lv.streak.best,7]},
 {id:'strk30',t:'Gewohnheitstier',d:'30 Tage in Folge das Tagesziel',r:'p',ic:'cal',g:'30',p:()=>[lv.streak.best,30]},
 {id:'fast',t:'Blitzmerker',d:'Ø unter 2 Sekunden im Quick Training (ab 50 Antworten)',r:'s',ic:'watch',g:'< 2 s',ok:()=>st.qn>=50&&st.qt/st.qn<2000},
 {id:'vals15',t:'Schnellzähler',d:'Kartenwerte 20/20 in unter 15 Sekunden',r:'s',ic:'bolt',g:'15 s',ok:()=>ccs.dr.vals.best>0&&ccs.dr.vals.best<15000},
 {id:'deck30',t:'Deck-Zähler',d:'Ein Deck richtig gezählt in unter 30 Sekunden',r:'s',ic:'cards',g:'30 s',ok:()=>ccs.dr.deck.best>0&&ccs.dr.deck.best<30000},
 {id:'deck20',t:'Turbo-Deck',d:'Ein Deck richtig gezählt in unter 20 Sekunden',r:'g',ic:'rocket',g:'20 s',ok:()=>ccs.dr.deck.best>0&&ccs.dr.deck.best<20000},
 {id:'tc25',t:'Rechenkünstler',d:'25 True Counts richtig',r:'s',ic:'div',g:'25',p:()=>[ccs.st.tcc.ok+ccs.dr.tc.ok,25]},
 {id:'nopeek',t:'Ohne Spicken',d:'Einen Schuh mit verborgenem Count gespielt, ohne nachzusehen',r:'g',ic:'eyeoff',ok:()=>cnt('nopeek')>=1},
 {id:'ins10',t:'Versicherungsmakler',d:'10 Versicherungs-Entscheidungen richtig',r:'s',ic:'shield',g:'10',p:()=>[cnt('ins'),10]},
 {id:'dev50',t:'Abweichler',d:'50 Abweichungen richtig gespielt',r:'g',ic:'pm',g:'50',p:()=>[cnt('dev'),50]},
 {id:'bj10',t:'Naturtalent',d:'10 Blackjacks bekommen',r:'b',ic:'bj',g:'10',p:()=>[cnt('bj'),10]},
 {id:'dbj10',t:'Pechvogel',d:'10-mal Dealer-Blackjack kassiert',r:'b',ic:'umbrella',g:'10',p:()=>[cnt('dbj'),10]},
 {id:'stoic50',t:'Stoiker',d:'50 Hände richtig gespielt – und trotzdem verloren',r:'s',ic:'mountain',g:'50',p:()=>[cnt('stoic'),50]},
 {id:'split4',t:'Vierling',d:'Eine Hand in 4 Hände gesplittet',r:'s',ic:'split4',ok:()=>cnt('split4')>=1},
 {id:'broke',t:'Pleite',d:'Konto unter 5 $ – passiert den Besten',r:'b',ic:'wallet',ok:()=>cnt('broke')>=1},
 {id:'rich',t:'Highroller',d:'Kontostand von 5.000 $',r:'g',ic:'gem',g:'5.000 $',ok:()=>cnt('rich')>=1},
 {id:'hotd7',t:'Tägliche Dosis',d:'7-mal die Hand des Tages richtig',r:'s',ic:'sun',g:'7',p:()=>[cnt('hotd'),7]},
 {id:'night',t:'Nachteule',d:'Zwischen 0 und 4 Uhr gespielt',r:'b',ic:'moon',ok:()=>cnt('night')>=1},
 {id:'place',t:'Quereinsteiger',d:'Einstufungstest mit Level 40 oder mehr',r:'g',ic:'stairs',ok:()=>lv.placed>=40},
 {id:'fb100',t:'Gratis-Fan',d:'100 Hände Free Bet Blackjack',r:'b',ic:'gift',g:'100',p:()=>[cnt('fb'),100]},
 {id:'bots100',t:'Teamplayer',d:'100 Runden mit Mitspielern',r:'b',ic:'people',g:'100',p:()=>[cnt('bots'),100]},
 /* geheime Abzeichen */
 {id:'x777',t:'Lucky Seven',d:'21 aus genau drei Siebenen',r:'x',ic:'seven',ok:()=>cnt('x777')>=1},
 {id:'xrebel',t:'Rebell',d:'Zehner gesplittet – und beide Hände gewonnen',r:'x',ic:'swords',ok:()=>cnt('xrebel')>=1},
 {id:'xcharlie',t:'Fünf-Karten-Wunder',d:'21 mit fünf oder mehr Karten',r:'x',ic:'fan5',ok:()=>cnt('xcharlie')>=1},
 {id:'xallin',t:'Alles oder nichts',d:'Mit dem Tischlimit von 500 $ eine Hand gewonnen',r:'x',ic:'stack',ok:()=>cnt('xallin')>=1},
 {id:'xbj2',t:'Doppelschlag',d:'Zwei Blackjacks in zwei Runden hintereinander',r:'x',ic:'sparkle',ok:()=>cnt('xbj2')>=1},
 {id:'xf13',t:'Schwarze Katze',d:'An einem Freitag, dem 13., gespielt',r:'x',ic:'cat',ok:()=>cnt('xf13')>=1},
 {id:'xavatar',t:'Identitätskrise',d:'10-mal das Profilbild gewechselt',r:'x',ic:'mask',ok:()=>cnt('avch')>=10},
 {id:'xphoenix',t:'Phönix',d:'Vom Konto unter 100 $ ohne Nachladen zurück auf 2.000 $',r:'x',ic:'phoenix',ok:()=>cnt('xphoenix')>=1},
 {id:'xanchor',t:'Nervenstark',d:'8 Runden in Folge verloren – und weitergespielt',r:'x',ic:'anchor',ok:()=>cnt('xanchor')>=1}
];
const TRANK={x:5,p:4,g:3,s:2,b:1};
const TNAME={b:'Bronze',s:'Silber',g:'Gold',p:'Legende',x:'Geheim'};
/* beste Abzeichen zuerst: Stufe, dann neueste */
const bestBadges=()=>BADGES.filter(b=>lv.badges[b.id]).sort((a,b)=>TRANK[b.r]-TRANK[a.r]||String(lv.badges[b.id]).localeCompare(String(lv.badges[a.id])));
const bName=(b,on)=>b.r==='x'&&!on?'???':b.t;
/* Symbole (24er-Raster, Linien) */
const starP=(x,y,R,r=R*.45)=>{let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r:R;p+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(2)+' '+(y+q*Math.sin(a)).toFixed(2)}return p+'z'};
const ICONS={
 card:'<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M12 8l2.6 4-2.6 4-2.6-4z" fill="currentColor"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="3"/>',
 checks:'<path d="M2.5 12.5l4 4L15 8M10 15.5l1 1L21.5 8" stroke-width="2.6"/>',
 cog:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
 flame:'<path d="M12 21.5c-4 0-6.5-2.6-6.5-6.2 0-3.6 3-5.4 3.6-9.3 2.6 1.6 4 3.7 4.2 6 .9-.9 1.4-2.1 1.5-3.4 2.4 1.9 3.7 4.3 3.7 6.9 0 3.5-2.5 6-6.5 6z" fill="currentColor" fill-opacity=".25"/>',
 bolt:'<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z" fill="currentColor"/>',
 robot:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4.5V8M9 13h.01M15 13h.01M9.5 16.5h5" stroke-width="2.4"/><circle cx="12" cy="3.5" r="1.3" fill="currentColor"/>',
 chip:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
 up:'<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" stroke-width="2.8"/>',
 grid:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
 eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
 eyeoff:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16" stroke-width="2.6"/>',
 div:'<path d="M5 12h14" stroke-width="2.8"/><circle cx="12" cy="6.3" r="1.9" fill="currentColor" stroke="none"/><circle cx="12" cy="17.7" r="1.9" fill="currentColor" stroke="none"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
 crown:'<path d="M3.5 17.5h17l1-11-5.5 4.5L12 4l-4 7-5.5-4.5z" fill="currentColor" fill-opacity=".3"/><path d="M4 21h16"/>',
 stars3:`<path d="${starP(12,7,4.6)}${starP(6,16.5,4.2)}${starP(18,16.5,4.2)}" fill="currentColor" stroke="none"/>`,
 star:`<path d="${starP(12,12.5,9.5)}" fill="currentColor" fill-opacity=".3"/>`,
 flag:'<path d="M6 21V3.5M6 4.5h11.5l-2.5 4 2.5 4H6" fill="currentColor" fill-opacity=".25"/>',
 cal:'<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="M8.5 14.5l2.2 2.2 4.5-4.5"/>',
 watch:'<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M12 13.5l3 2M10 2.5h4M18.5 6.5l1.5-1.5"/>',
 cards:'<rect x="3.5" y="6" width="9" height="13" rx="1.5" transform="rotate(-12 8 12.5)"/><rect x="11.5" y="5" width="9" height="13" rx="1.5" transform="rotate(10 16 11.5)"/>',
 rocket:'<path d="M12 2.5c3.5 2.5 5 6 5 10l-2 3.5H9l-2-3.5c0-4 1.5-7.5 5-10z"/><circle cx="12" cy="9.5" r="1.8"/><path d="M9 17l-2.5 4M15 17l2.5 4M12 18v3.5"/>',
 shield:'<path d="M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
 pm:'<path d="M12 4v9M7.5 8.5h9M7 19h10" stroke-width="2.8"/>',
 bj:'<rect x="3.5" y="4.5" width="10" height="14" rx="1.6" transform="rotate(-9 8.5 11.5)"/><rect x="10.5" y="5.5" width="10" height="14" rx="1.6" transform="rotate(9 15.5 12.5)"/><path d="M15.6 9.2l2.2 3.4-2.2 3.4-2.2-3.4z" fill="currentColor"/>',
 umbrella:'<path d="M3 12a9 9 0 0118 0z" fill="currentColor" fill-opacity=".25"/><path d="M12 12v6.5a2 2 0 01-4 0M12 2.5v1"/>',
 mountain:'<path d="M2.5 19.5L9 8l4 6 2.5-3.5 6 9z" fill="currentColor" fill-opacity=".25"/><path d="M7.3 11l1.7 1.5 1.5-1.2"/>',
 split4:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
 wallet:'<path d="M4 7.5h14.5a1.5 1.5 0 011.5 1.5v9.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5V6a2 2 0 012-2h10"/><path d="M16 14h.01" stroke-width="3"/>',
 gem:'<path d="M7 4h10l4 5-9 11.5L3 9z" fill="currentColor" fill-opacity=".2"/><path d="M3 9h18M9.5 4L8 9l4 11.5L16 9l-1.5-5"/>',
 sun:'<circle cx="12" cy="12" r="4.2" fill="currentColor" fill-opacity=".3"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
 moon:'<path d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z" fill="currentColor" fill-opacity=".25"/><path d="M16 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="currentColor"/>',
 stairs:'<path d="M3 20.5h5v-5h5v-5h5v-5h3"/><path d="M13 4.5l4-1.5 1.5 4"/>',
 gift:'<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8M12 8.5v12M12 8.5c-1-3-5.5-4-5.5-1.5S12 8.5 12 8.5zM12 8.5c1-3 5.5-4 5.5-1.5S12 8.5 12 8.5z"/>',
 people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14c2.5 0 4.2 1.6 4.6 4.5"/>',
 seven:'<text x="12" y="16.5" text-anchor="middle" font-size="11" font-weight="900" fill="currentColor" stroke="none" font-family="Rubik,sans-serif" letter-spacing="-.5">777</text>',
 swords:'<path d="M4 4l11 11M13 17l4-4M16.5 16.5L20 20M20 4L9 15M7 13l4 4M7.5 16.5L4 20" stroke-width="2.4"/>',
 fan5:[-28,-14,0,14,28].map(a=>`<rect x="9" y="3.5" width="6" height="11" rx="1" transform="rotate(${a} 12 19)"/>`).join(''),
 stack:'<ellipse cx="12" cy="6.5" rx="7.5" ry="2.5"/><path d="M4.5 6.5V10c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V6.5M4.5 10v3.5c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5V10M4.5 13.5V17c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-3.5"/>',
 sparkle:'<path d="M10 2.5l1.9 5.6 5.6 1.9-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9z" fill="currentColor"/><path d="M18 14l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="currentColor"/>',
 cat:'<path d="M5 20.5v-9L4 4.5l4.5 3h7l4.5-3-1 7v9z" fill="currentColor" stroke="none"/><path d="M9 12.5h.01M15 12.5h.01" stroke="#ffe066" stroke-width="2.6"/>',
 mask:'<path d="M4 5h16v6c0 5-3.5 8.5-8 8.5S4 16 4 11z"/><path d="M8 10.5h2M14 10.5h2M9 15c1.8 1.4 4.2 1.4 6 0"/>',
 phoenix:'<path d="M12 21c-2.5 0-4-1.7-4-4 0-2.6 2.4-3.6 2.4-6.4 2 1 3.3 2.8 3.3 4.7.6-.6 1-1.4 1-2.3 1.4 1.2 1.3 2.6 1.3 4 0 2.3-1.5 4-4 4z" fill="currentColor" fill-opacity=".3"/><path d="M8.5 15C5 14.5 3 11.5 2.5 7.5c2 1.6 3.6 2 5.2 1.8M15.5 15c3.5-.5 5.5-3.5 6-7.5-2 1.6-3.6 2-5.2 1.8"/>',
 anchor:'<circle cx="12" cy="5" r="2"/><path d="M12 7v13.5M7.5 11h9M4.5 13.5c0 4 3.5 7 7.5 7s7.5-3 7.5-7"/>',
 q:'<path d="M8.8 8.8a3.3 3.3 0 116 1.9c-1.2 1-2.8 1.7-2.8 3.6" stroke-width="3"/><path d="M12 18.6h.01" stroke-width="3.6"/>'
};
/* Farben je Stufe: Licht, Mitte, Dunkel, Band 1/2, Symbol */
const TIER={b:['#ffd1a6','#c27a42','#5e2f10','#b5563a','#7c3320','#4a230b'],
 s:['#ffffff','#bcc6d2','#3f4955','#3f6fc0','#24467f','#25303c'],
 g:['#fff4b0','#efbb2c','#6a4700','#d8342c','#8e1f1a','#5a3a00'],
 p:['#e4fdff','#5fd0ff','#3a1f8f','#8a5cf0','#4a23a8','#170c4a'],
 x:['#ff8ce6','#6c1ab8','#12041f','#2a0d40','#000000','#ffe8fb']};
const GRAY=['#6b7671','#454f4b','#262e2b','#3d4743','#2c3431','#87918c'];
let MID=0;
const ring=(n,R,r,cx=32,cy=35)=>{let p='';for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,q=i%2?r:R;p+=(i?'L':'M')+(cx+q*Math.cos(a)).toFixed(1)+' '+(cy+q*Math.sin(a)).toFixed(1)}return p+'z'};
const SH={ /* Formen (Mitte 32/35) */
 gear:ring(12,21,18.6), burst:ring(16,27,20.5), hex:'M32 12l19.5 11.5v23L32 58 12.5 46.5v-23z', dia:'M32 10.5c1.6 0 2.6.6 3.8 1.8l19 19c2.4 2.4 2.4 5 0 7.4l-19 19c-2.4 2.4-5.2 2.4-7.6 0l-19-19c-2.4-2.4-2.4-5 0-7.4l19-19c1.2-1.2 2.2-1.8 3.8-1.8z'
};
function medal(b,on){
 const id='md'+(++MID),T=b.r,C=on?TIER[T]:GRAY,[a,c,d,r1,r2,ic]=C,sec=T==='x'&&!on;
 const grad=`<defs><radialGradient id="${id}" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></radialGradient></defs>`;
 const rib=`<path d="M19 1h10l4.5 15h-10z" fill="${r1}"/><path d="M45 1H35l-4.5 15h10z" fill="${r2}"/><path d="M19 1h10l1 3.5H20z" fill="#fff" opacity=".18"/>`;
 let body='';
 if(T==='b')body=rib+`<circle cx="32" cy="35" r="19" fill="url(#${id})" stroke="${d}" stroke-width="2.5"/><circle cx="32" cy="35" r="15" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>`;
 else if(T==='s')body=rib+`<path d="${SH.gear}" fill="url(#${id})" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="32" cy="35" r="15" fill="none" stroke="${d}" stroke-opacity=".5" stroke-width="1.4"/><circle cx="32" cy="35" r="13.4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>`;
 else if(T==='g')body=rib+`<path d="${SH.burst}" fill="${on?c:GRAY[1]}" opacity=".75"/>`
  +[-1,1].map(s=>[0,1,2,3,4].map(k=>{const an=(200-k*26)*Math.PI/180,x=32+s*-23*Math.cos(an),y=35+23*Math.sin(an)*-1;return`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.2" ry="4.2" transform="rotate(${(s*(k*26-110)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${on?'#4f9a3c':GRAY[0]}"/>`}).join('')).join('')
  +`<circle cx="32" cy="35" r="17.5" fill="url(#${id})" stroke="${d}" stroke-width="2.6"/><circle cx="32" cy="35" r="14" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><path d="${starP(32,14.5,4.2)}" fill="${on?'#fff6c8':GRAY[0]}" stroke="${d}" stroke-width="1"/>`;
 else if(T==='p')body=`<path d="M13 28C5 27 1.5 21 1 13c4 4 8 5.5 12.5 5.5M13.5 38C6 39 2.5 35 1.5 29c4 2.5 8 3 12 2.5" fill="${on?'#bfeaff':GRAY[0]}" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/><path d="M51 28c8-1 11.5-7 12-15-4 4-8 5.5-12.5 5.5M50.5 38c7.5 1 11-3 12-9-4 2.5-8 3-12 2.5" fill="${on?'#bfeaff':GRAY[0]}" stroke="${d}" stroke-width="1.2" stroke-linejoin="round"/>`
  +(on?`<path d="${SH.hex}" fill="none" stroke="${c}" stroke-opacity=".45" stroke-width="6"/>`:'')
  +`<path d="${SH.hex}" fill="url(#${id})" stroke="${on?'#ffffff':d}" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 17l15.5 9v18L32 53 16.5 44V26z" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1"/>`
  +`<path d="M24 11.5l2.5-6 3 4 2.5-5.5 2.5 5.5 3-4 2.5 6z" fill="${on?'#ffd54a':GRAY[0]}" stroke="${on?'#8a5a00':d}" stroke-width="1" stroke-linejoin="round"/>`
  +(on?`<path d="${starP(53,52,3.2,1.1)}${starP(10,50,2.4,.8)}${starP(56,8,2.2,.8)}" fill="#fff"/>`:'');
 else body=(on?`<path d="${SH.dia}" fill="none" stroke="${a}" stroke-opacity=".35" stroke-width="7"/>`:'')
  +`<path d="${SH.dia}" fill="url(#${id})" stroke="${on?a:d}" stroke-width="2.4"/><path d="M32 17l18 18-18 18-18-18z" fill="none" stroke="${on?'#7dffcf':GRAY[0]}" stroke-opacity="${on?.8:.5}" stroke-width="1.2" stroke-dasharray="2.5 2.5"/>`
  +(on?`<circle cx="32" cy="10.5" r="2" fill="#7dffcf"/><circle cx="56.5" cy="35" r="2" fill="#ff8ce6"/><circle cx="7.5" cy="35" r="2" fill="#ff8ce6"/><path d="${starP(52,13,2.6,.9)}${starP(12,57,2.2,.8)}" fill="#fff"/>`:'');
 const icon=`<g transform="translate(22 25) scale(.8333)" fill="none" stroke="${ic}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" color="${ic}">${ICONS[sec?'q':b.ic]||''}</g>`;
 const band=b.g&&!sec?`<rect x="${32-Math.max(9,b.g.length*2.6)}" y="51" width="${2*Math.max(9,b.g.length*2.6)}" height="10" rx="3" fill="${T==='x'||T==='p'?d:r2}" stroke="${on?a:GRAY[0]}" stroke-opacity=".6" stroke-width=".8"/><text x="32" y="58.6" text-anchor="middle" font-size="7.4" font-weight="800" fill="#fff" font-family="Rubik,sans-serif">${b.g}</text>`:'';
 return`<svg viewBox="0 0 64 64" aria-hidden="true" class="md md-${T}${on?' on':''}">${grad}${body}${icon}${band}</svg>`;
}
function lxBadges(){
 const got=[];
 for(const b of BADGES){if(lv.badges[b.id])continue;const ok=b.ok?b.ok():(x=>x[0]>=x[1])(b.p());if(ok){lv.badges[b.id]=today();got.push(b)}}
 if(!got.length)return;lvSave();
 got.forEach((b,i)=>setTimeout(()=>{toast(`<span class="tm">${medal(b,true)}</span><span><small>${b.r==='x'?'Geheimes Abzeichen entdeckt!':'Abzeichen freigeschaltet · '+TNAME[b.r]}</small><b>${b.t}</b></span>`,'badge t-'+b.r);snd(b.r==='x'||b.r==='p'?'unlock':'badge');if(b.r==='x'||b.r==='p')confetti()},i*900));
 if(sheetOpen&&sheetOpen.id==='sh-prof')profUI();if(app==='learn'&&!LX)learnUI();
}

/* ---- Sound und Effekte ---- */
Object.assign(SND,{
 xp:t=>tone(t,1500,.05,'sine',.035,2000),
 star:t=>{tone(t,988,.12,'triangle',.1);tone(t+.06,1480,.2,'triangle',.08)},
 lvl:t=>{[523,659,784,1047].forEach((f,i)=>tone(t+i*.11,f,.22,'triangle',.11));tone(t+.48,1568,.55,'triangle',.09);tone(t+.48,1047,.55,'sine',.07)},
 badge:t=>{[1318,1568,1976,2637].forEach((f,i)=>tone(t+i*.06,f,.18,'sine',.06));noise(t+.05,.25,6000,.06)},
 unlock:t=>{tone(t,440,.12,'square',.035);tone(t+.1,880,.28,'triangle',.1)},
 fail:t=>{tone(t,392,.2,'triangle',.09,330);tone(t+.18,311,.38,'triangle',.09,233)},
 streak:t=>{noise(t,.35,900,.14);tone(t+.05,660,.15,'triangle',.08);tone(t+.15,990,.3,'triangle',.08)}
});
function toast(html,cls,fn){
 const t=document.createElement('div');t.className='toast'+(cls?' '+cls:'');t.innerHTML=html;$('toasts').appendChild(t);
 if(fn){t.classList.add('tap');t.setAttribute('role','button');t.tabIndex=0;t.onclick=()=>{t.remove();fn()};t.onkeydown=e=>{if(e.key==='Enter'){t.remove();fn()}}}
 while($('toasts').children.length>3)$('toasts').firstChild.remove();
 setTimeout(()=>t.classList.add('out'),3000);setTimeout(()=>t.remove(),3500);
}
function confetti(n=80){
 if(RM())return;const fx=$('fx'),cols=['#ffd34d','#e3c06f','#6ee6a2','#ff6b7d','#9fc3ff','#ffffff'];
 for(let i=0;i<n;i++){const p=document.createElement('i');
  p.style.cssText=`left:${Math.random()*100}%;background:${cols[i%6]};--x:${Math.round((Math.random()-.5)*240)}px;--r:${Math.round(Math.random()*900-450)}deg;--d:${(Math.random()*1.3+1.7).toFixed(2)}s;animation-delay:${(Math.random()*.45).toFixed(2)}s;${i%3?'':'border-radius:50%;'}`;
  fx.appendChild(p);setTimeout(()=>p.remove(),4200)}
}
function xpFloat(n){
 const b=$('lvlBtn');if(!b||RM())return;const f=document.createElement('span');f.className='xpf';f.textContent='+'+n;b.appendChild(f);setTimeout(()=>f.remove(),1100);
 b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');
}
/* Zahl hochzählen (Ergebnis) */
function countUp(el,to){if(!el)return;if(RM()){el.textContent=to;return}const t0=performance.now(),d=900;
 const f=t=>{const p=Math.max(0,Math.min(1,(t-t0)/d));el.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

/* ---- XP, Level, Tagesziel ---- */
let xpSnd=0;
function xpAdd(n,quiet){
 if(!n)return;lv.xp+=n;
 const d=today();if(lv.day.d!==d)lv.day={d,xp:0};
 const before=lv.day.xp;lv.day.xp+=n;
 if(before<lv.goal&&lv.day.xp>=lv.goal)goalHit();
 xpFloat(n);if(performance.now()-xpSnd>400&&!quiet){xpSnd=performance.now();snd('xp',.12)}
 lvSave();lvBtnUI();
 if(!quiet&&!LX)lvCheck();
}
function goalHit(){
 const t=today();if(lv.streak.last===t)return;
 lv.streak.n=lv.streak.last===today(-1)?lv.streak.n+1:1;lv.streak.last=t;lv.streak.best=Math.max(lv.streak.best,lv.streak.n);
 inc('goals');lv.xp+=50;
 setTimeout(()=>{toast(`<span class="tm flame">${FLAME}</span><span><small>Tagesziel geschafft · +50 XP</small><b>${lv.streak.n} ${lv.streak.n===1?'Tag':'Tage'} in Folge</b></span>`,'goal');snd('streak');confetti(40)},300);
}
const streakNow=()=>lv.streak.last===today()||lv.streak.last===today(-1)?lv.streak.n:0;
const FLAME='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2.5 1.2-4 2.5-5.2.3 1.7 1 2.7 2 3.2C11 8 11 5 12 2z" fill="#ff9a3c"/><path d="M12 12c.6 1.8 2.5 2.7 2.5 4.6a2.5 2.5 0 01-5 0c0-1.2.6-2 1.3-2.6.3.8.7 1.2 1.2 1.4-.4-1.2-.4-2.3 0-3.4z" fill="#ffe14d"/></svg>';
function lvCheck(){
 const nl=Math.max(lv.lvl,lvlOf());if(nl<=lv.lvl)return;
 const from=lv.lvl;lv.lvl=nl;lvSave();modeUI();if(app==='learn')learnUI();
 ovQueue(()=>lvUpShow(from,nl));lxBadges();
}
function lvUpHTML(from,to){
 const un=[];for(let k=from+1;k<=to;k++)un.push(...UNLOCK_TXT(k));
 return`<div class="lvup"><div class="lvrays" aria-hidden="true"></div><div class="lvbig"><small>Level</small><b>${to}</b></div><p class="lvrk">${rankOf(to)}</p>${un.length?`<div class="unl"><small>Freigeschaltet</small>${un.map(u=>`<span>${u}</span>`).join('')}</div>`:''}</div>`;
}
function lvUpShow(from,to){
 ovOpen(`<div class="islide">${lvUpHTML(from,to)}</div><div class="ibtns"><button type="button" class="deal" data-ov="x">Weiter</button></div>`,'lvl');
 snd('lvl');confetti();let un=false;for(let k=from+1;k<=to;k++)if(UNLOCK_TXT(k).length)un=true;if(un)snd('unlock',.9);
}

/* ---- Fenster für Lektionen (Start, Quiz, Ergebnis, Level-up) ---- */
let ovRet=null,ovNext=[];
function ovOpen(html,cls){
 const o=$('lx');if(o.hidden)ovRet=document.activeElement;
 $('lxBox').className='ibox lxbox'+(cls?' '+cls:'');$('lxBox').innerHTML=html;o.hidden=false;openMenu(false);closeSheet(true);
 const b=$('lxBox').querySelector('.deal:not([hidden])')||$('lxBox').querySelector('button');if(b)b.focus({preventScroll:true});
}
function ovClose(){
 $('lx').hidden=true;
 if(ovNext.length){const f=ovNext.shift();setTimeout(f,200);return}
 if(ovRet&&ovRet.focus&&document.contains(ovRet))ovRet.focus({preventScroll:true});
}
function ovQueue(f){if($('lx').hidden&&$('intro').hidden)f();else ovNext.push(f)}

/* ---- Lektionen ablaufen lassen ----
   LX = {id (Level-Zahl, 'place' oder 'review'), spec, steps, si, cur = Zustand des aktuellen Schritts, res, saved}.
   Gespeichert wird nichts davon – ein Neuladen bricht die Lektion ab. */
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function lxMk(k){const p=k.split(':');if(p[0]==='hard'){const h=mkHardTotal(+p[1]);h.d=+p[2];return h}return fromKey(k)}
const pct0=x=>Math.round(x*100)+' %';
function goalTxt(s){
 if(s.k==='q')return`${s.n} Hände · ${s.e===0?'kein Fehler erlaubt':s.e>=99?'ohne Fehlergrenze':'höchstens '+s.e+' Fehler'}${s.tm?' · Ø unter '+String(s.tm).replace('.',',')+' s':''}`;
 if(s.k==='z')return`${s.qs.length} Fragen · höchstens ${s.e} Fehler`;
 if(s.k==='g')return`${s.n} Hände am Tisch · mindestens ${pct0(s.acc)} richtige Züge`;
 if(s.k==='t'){const G={mv:'Züge',bet:'Einsätze',chk:'Abfragen'};return`${s.shoe?'Ein ganzer Schuh':s.n+' Runden'} · ${Object.entries(s.goal).map(([k,v])=>G[k]+' '+pct0(v)).join(' · ')} · Hilfe ${{all:'an',edge:'nur Vorteil',off:'aus'}[s.set.help]}${s.set.bots?' · '+s.set.bots+' Mitspieler':''}`}
 if(s.k==='d'){const sp={tap:'eigenes Tempo',slow:'langsam',mid:'mittel',fast:'schnell'}[s.sp||'tap'];
  return s.dk==='vals'?`20 Karten · mindestens ${s.need} richtig${s.tmax?' · unter '+s.tmax+' s':''}`:s.dk==='tc'?`${s.qn||10} Aufgaben · mindestens ${s.need} richtig`:`${s.dk==='deck'?(s.deck==='half'?'Halbes Deck':'Ganzes Deck'):'12 Runden à 2–3 Karten'} · ${sp} · Count genau richtig`}
 return'';
}
const starsHTML=n=>`<span class="sts" aria-label="${n} von 3 Sternen">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}">★</i>`).join('')}</span>`;
function lockTxt(k){const need=XPT(k-1)-lv.xp;return lv.done[k-1]&&need>0?`Noch ${need} XP bis Level ${k-1} – spiel oder trainiere weiter.`:`Erst Level ${k-1} erreichen.`}
function lxOpen(k){
 const l=L[k],c=chOf(k);
 if(k>lv.lvl+1){toast(lockTxt(k),'lock');return}
 const x=typeof l.x==='function'?l.x(k):l.x;
 ovOpen(`<div class="islide"><p class="lxc">Kapitel ${CH.indexOf(c)+1} · ${c.t}</p><h2 id="lxT">${l.exam?'<span class="exb">Prüfung</span>':''}Level ${k}: ${l.t}</h2><div class="lxx">${x}</div><p class="lxgoal"><b>Ziel:</b> ${goalTxt(l)}</p>${lv.done[k]?`<p class="lxbest">Bisher ${starsHTML(lv.done[k])}${lv.done[k]<3?' – mehr Sterne bringen Bonus-XP':''}</p>`:''}</div><div class="ibtns"><button type="button" class="reset" data-ov="x">Später</button><button type="button" class="deal" data-ov="go" data-k="${k}">Los geht’s</button></div>`,'start');
}
let lxWT=0;
function lxStart(id,spec){
 if(app==='game'&&phase!=='bet'&&phase!=='idle'){toast('Spiel erst die laufende Hand zu Ende.');return}
 if(LX)lxRestore();
 clearTimeout(qTimer);clearTimeout(drTimer);
 const saved={vr,qv,pick,rs:{classic:RS.classic,free:RS.free,count:RS.count},set:Object.assign({},ccs.set)};
 LX={id,spec,steps:spec.steps||[spec],si:0,res:[],saved,setSave:saved.set};
 const lr=typeof id==='number'?lrFor(id):lv.lvl>=30||id==='place'?LR1:LR0;
 RS.classic=Object.assign({},lr);RS.count=Object.assign({},LR1);RS.free=Object.assign({},DEF_FB);
 document.body.classList.add('lx');
 lxStep();
}
function lxStep(){
 const sp=LX.steps[LX.si],S=LX.cur={sp,k:sp.k,n:0,err:0,t:0,tn:0,mv:{n:0,ok:0},chk:{n:0,ok:0},bet:{n:0,ok:0},dev:{n:0,ok:0},qi:0};
 ovClose();
 if(sp.k==='q'){S.pool=typeof sp.pool==='function'?sp.pool():sp.pool;S.bag=[];pick='all';setApp('quick',{qv:sp.qv||'classic',lx:1})}
 else if(sp.k==='g'){if(bank.bal<200)refill();setApp('game',{v:'classic',lx:1})}
 else if(sp.k==='t'){if(bank.bal<500)refill();Object.assign(ccs.set,{chk:'normal'},sp.set);setApp('game',{v:'count',lx:1});ccNewShoe();ccHUD();renderTable();dockUI();setNote('Neuer Schuh für die Lektion – der Count beginnt bei 0.','ok')}
 else if(sp.k==='d'){ccs.set.speed=sp.sp||'tap';ccs.set.deck=sp.deck||'full';LX.qn=sp.qn||10;setApp('count',{lx:1});drStart(sp.dk)}
 else if(sp.k==='z'){S.ord=sp.qs.map(q=>shuffle(q[1].map((_,i)=>i)));setApp('learn',{lx:1});lxQuiz()}
 lbarUI();if(sp.k!=='z')toTop();
}
function lxHand(){
 const S=LX&&LX.cur;if(!S||S.k!=='q')return null;
 if(!S.bag.length)S.bag=shuffle(S.pool);
 return lxMk(S.bag.pop());
}
function lxQuickDone(){const S=LX.cur;if(!S||S.k!=='q')return false;if(S.n>=S.sp.n||S.err>S.sp.e){lxStepEnd();return true}return false}
function lbarUI(){
 const b=$('lbar');if(!LX||!LX.cur){b.hidden=true;return}
 const S=LX.cur,sp=S.sp,id=LX.id;b.hidden=sp.k==='z';
 $('lbT').textContent=id==='place'?'Einstufungstest':id==='review'?LX.spec.t:`Level ${id}: ${L[id].t}`;
 $('lbCh').textContent=id==='place'?`Teil ${LX.si+1}`:L[id]&&L[id].exam?'Prüfung':'Lektion';
 let p=0,e='',n='';
 if(sp.k==='q'){p=S.n/sp.n;n=`${S.n}/${sp.n}`;e=sp.e>=99?'':sp.e<=6?`<span class="hearts" aria-label="Fehler ${S.err} von ${sp.e+1}">${Array.from({length:sp.e+1},(_,i)=>`<i class="${i<S.err?'x':''}"></i>`).join('')}</span>`:`Fehler ${S.err}/${sp.e}`}
 else if(sp.k==='g'||sp.k==='t'){p=sp.shoe&&shoeCC?Math.min(1,shoeCC.pos/shoeCC.cut):S.n/sp.n;n=sp.shoe?'Schuh':`${S.n}/${sp.n}`;const m=S.mv;e=m.n?`${pct0(m.ok/m.n)} richtig`:''}
 else{p=.5;n='Übung'}
 $('lbP').style.width=Math.round(p*100)+'%';$('lbE').innerHTML=e;$('lbN').textContent=n;
}
/* Haken aus ui.js / count.js */
function lxMove(ok,g){
 const cat=g.dev?'dev':g.key?(g.key[0]==='x'?'sit':g.key.split(':')[0]):null;
 if(cat)skPush(cat,ok);
 if(ok){inc('ok');if(g.dev)inc('dev');const ev=Object.values(g.r).map(x=>x.ev).sort((x,y)=>y-x),gap=ev.length>1?ev[0]-ev[1]:1;xpAdd(10+(gap<.02?10:gap<.06?5:0))}
 const nw=new Date();if(nw.getHours()<4)inc('night');if(nw.getDay()===5&&nw.getDate()===13)inc('xf13');
 if(LX&&LX.cur){const S=LX.cur;S.mv.n++;if(ok)S.mv.ok++;else S.err++;
  if(round&&round.quick){S.n++;const dt=performance.now()-round.t0;S.t+=Math.min(dt,15000);S.tn++}
  lbarUI()}
 lvSave();lxBadges();
}
function lxRound(){
 const r=round;if(!r)return;
 const hs=r.hands||[];
 if(hs.some(h=>h.res==='bj'))inc('bj');
 if(hs.length&&hs.every(h=>h.res==='dbj'))inc('dbj');
 if(hs.length>=4)inc('split4');
 if(vr==='free'&&app==='game')inc('fb');
 if(r.cc&&r.bots&&r.bots.length)inc('bots');
 if(r.moves.length&&r.moves.every(m=>m.ok)&&hs.reduce((a,h)=>a+(h.net||0),0)<0)inc('stoic');
 if(bank.bal<MIN_BET)inc('broke');if(bank.bal>=5000)inc('rich');
 /* geheime Abzeichen */
 const tot=h=>handVal(vals(h.cs))[0];
 if(hs.some(h=>h.cs.length===3&&h.cs.every(c=>c.v===7)))inc('x777');
 if(hs.length>=2&&hs.every(h=>h.cs[0].v===10&&h.res==='win'))inc('xrebel');
 if(hs.some(h=>h.cs.length>=5&&tot(h)===21))inc('xcharlie');
 if(r.bet>=500&&hs.some(h=>h.base>=500&&h.net>0))inc('xallin');
 const bj=hs.some(h=>h.res==='bj');if(bj&&lv.c.bjPrev)inc('xbj2');lv.c.bjPrev=bj?1:0;
 if(r.bet>0){const lost=hs.reduce((a,h)=>a+(h.net||0),0)<0;lv.c.lrow=lost?cnt('lrow')+1:0;if(cnt('lrow')>=8)inc('xanchor')}
 if(app==='game'&&!r.quick){if(bank.bal<100)lv.c.low=1;else if(bank.bal>=2000&&lv.c.low){inc('xphoenix');lv.c.low=0}}
 lvSave();lxBadges();
 if(LX&&LX.cur&&(LX.cur.k==='g'||LX.cur.k==='t')){const S=LX.cur;S.n++;lbarUI();if(S.sp.n&&S.n>=S.sp.n){S.ending=true;lxWaitEnd()}}
}
function lxTick(k,ok){
 const kk=k==='tcc'?'chk':k;
 if(kk==='chk'){skPush('count',ok);if(ok)xpAdd(25)}
 else if(kk==='bet'){skPush('bet',ok);if(ok)xpAdd(5)}
 else if(kk==='dev'&&phase==='ins'){if(ok){inc('ins');xpAdd(10)}}
 if(LX&&LX.cur&&LX.cur[kk]){LX.cur[kk].n++;if(ok)LX.cur[kk].ok++}
 lvSave();lxBadges();
}
function lxDrill(d){
 if(d.k!=='tc'&&d.time===undefined&&d.k!=='vals')return;
 const x=d.k==='vals'?d.ok*2+(d.ok===20?20:0):d.k==='tc'?d.ok*5:d.ok?50+({mid:15,fast:30}[d.sp]||0):5;
 skPush('count',d.k==='vals'?d.ok===20:d.k==='tc'?d.ok>=d.qn*.8:!!d.ok);xpAdd(x);lxBadges();
 if(LX&&LX.cur&&LX.cur.k==='d'&&LX.cur.sp.dk===d.k){LX.cur.d=d;clearTimeout(lxWT);lxWT=setTimeout(lxStepEnd,RM()?400:1500)}
}
function lxShoe(s){
 if(ccHidden()&&!s.peek&&s.rounds>=10){inc('nopeek');lvSave();lxBadges()}
 if(LX&&LX.cur&&LX.cur.sp.shoe){LX.cur.ending=true;lxWaitEnd()}
}
/* Tisch: Lektion erst beenden, wenn die Runde abgerechnet ist und kein Fenster offen ist */
function lxWaitEnd(){
 clearTimeout(lxWT);const t0=performance.now();
 const f=()=>{if(!LX)return;if(app==='game'&&phase==='bet'&&$('ccdlg').hidden&&performance.now()-t0>(RM()?300:1700))lxStepEnd();else lxWT=setTimeout(f,300)};
 lxWT=setTimeout(f,300);
}
function lxEval(S){
 const sp=S.sp;let pass=false,stars=0,info='';
 if(sp.k==='q'||sp.k==='z'){
  const total=sp.k==='q'?sp.n:sp.qs.length,done=sp.k==='q'?S.n:S.qi,avg=S.tn?S.t/S.tn/1000:0;
  pass=S.err<=sp.e&&done>=total&&(!sp.tm||avg<=sp.tm);
  stars=pass?(S.err===0?3:S.err<=sp.e/2?2:1):0;
  info=`${done-S.err} von ${done} richtig${S.err>sp.e&&sp.e<99?' – zu viele Fehler':''}${sp.tm?` · Ø ${avg.toFixed(1).replace('.',',')} s${avg>sp.tm?' (zu langsam)':''}`:''}`;
 }else if(sp.k==='d'){
  const d=S.d;let err=1,lim=0;
  if(d){if(d.k==='vals'){err=20-d.ok;lim=20-sp.need;pass=d.ok>=sp.need&&(!sp.tmax||d.time<=sp.tmax*1000);info=`${d.ok}/20 richtig · ${secs(d.time)}${sp.tmax&&d.time>sp.tmax*1000?' (zu langsam)':''}`}
   else if(d.k==='tc'){err=d.qn-d.ok;lim=d.qn-sp.need;pass=d.ok>=sp.need;info=`${d.ok}/${d.qn} richtig`}
   else{err=d.ok?0:1;pass=!!d.ok;info=d.ok?'Count genau richtig':`Count falsch: ${tcTxt(d.ans).replace('±','')} statt ${tcTxt(d.rc).replace('±','')}`}}
  stars=pass?(err===0?3:err<=lim/2?2:1):0;
  if(pass&&d&&d.k==='vals'&&err===0&&sp.tmax&&d.time>sp.tmax*800)stars=2;
 }else{
  const goals=sp.k==='g'?{mv:sp.acc}:sp.goal,G={mv:'Züge',bet:'Einsätze',chk:'Abfragen',dev:'Abweichungen'};let all3=true,all2=true;pass=true;const parts=[];
  for(const g in goals){const x=S[g];if(!x.n)continue;const r=x.ok/x.n;parts.push(`${G[g]} ${x.ok}/${x.n}`);if(r<goals[g])pass=false;if(r<1)all3=false;if(r<(goals[g]+1)/2)all2=false}
  stars=pass?(all3?3:all2?2:1):0;info=parts.join(' · ')||'Keine bewerteten Züge';
 }
 return{pass,stars,info};
}
function lxStepEnd(){
 if(!LX)return;clearTimeout(lxWT);
 const X=LX,S=X.cur,res=lxEval(S);X.res.push(res);
 if(X.id==='place'){placeStep(S,res);return}
 lxFinish(res);
}
function lxRestore(){
 const s=LX.saved;RS.classic=s.rs.classic;RS.free=s.rs.free;RS.count=s.rs.count;Object.assign(ccs.set,s.set);
 LX=null;ccSave();vr=s.vr;qv=s.qv;pick=s.pick;clearTimeout(lxWT);clearTimeout(qTimer);clearTimeout(drTimer);drill=null;
 document.body.classList.remove('lx');$('lbar').hidden=true;
}
function lxAbort(){
 if(!LX)return;if(app==='game'&&phase!=='bet'){toast('Spiel erst die laufende Hand zu Ende.');return}
 lxRestore();toast('Lektion abgebrochen');setApp('learn',{lx:1});
}
const LOCK='<svg class="lki" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
function lxAllow(a,o){
 if(LX){lxRestore();toast('Lektion abgebrochen')}
 if(a==='learn')return true;
 const v=a==='game'?(o.v||vr):a==='quick'?(o.qv||qv):'count';
 let need=modeNeed(a,v);
 if(a==='quick'&&!o.qv&&lv.lvl<need&&lv.lvl>=MODE_LV.quick){qv='classic';need=MODE_LV.quick}
 if(lv.lvl<need){const nm=need===MODE_LV.quick?'Quick Training':v==='free'?'Free Bet':'Card Counting';
  toast(`<span class="tm lockic">${LOCK}</span><span><small>Noch gesperrt</small><b>${nm} ab Level ${need}</b></span>`,'lock');snd('no');return false}
 return true;
}
function lxFinish(res){
 const X=LX;lxRestore();
 let gain=0,up=null;const k=X.id,num=typeof k==='number';
 if(num){const prev=lv.done[k]||0;
  if(res.pass){if(!prev)gain=(L[k].exam?500:100)+50*res.stars;else if(res.stars>prev)gain=50*(res.stars-prev);lv.done[k]=Math.max(prev,res.stars)}}
 else if(k==='review'&&res.pass)gain=50;
 if(gain)xpAdd(gain,true);
 const nl=Math.max(lv.lvl,lvlOf());if(nl>lv.lvl){up={from:lv.lvl,to:nl};lv.lvl=nl}
 lvSave();
 setApp('learn',{lx:1});modeUI();
 lxResult(X,res,gain,up);lxBadges();
}
function lxResult(X,res,gain,up){
 const k=X.id,num=typeof k==='number',ex=num&&L[k].exam,nx=num&&res.pass&&k<100?k+1:0,canNx=nx&&nx<=lv.lvl+1;
 const tip=!res.pass?`<p class="tip2">${num&&L[k].k==='q'?'Tipp: Schau dir diese Hände in der Strategietabelle an – Tippen auf ein Feld übt genau diese Hand.':'Kein Problem – Wiederholen ist Teil des Lernens.'}</p>`:'';
 const need=nx&&!canNx&&lv.done[nx-1]&&XPT(nx-1)>lv.xp?`<p class="tip2">Für Level ${nx-1} fehlen dir noch <b>${XPT(nx-1)-lv.xp} XP</b>. XP gibt es für jede richtige Entscheidung – im Quick Training, am Tisch und im Zähl-Training.</p>`:'';
 ovOpen(`<div class="islide lres ${res.pass?'ok':'no'}">
  <div class="bigst" aria-label="${res.stars} von 3 Sternen">${[1,2,3].map(i=>`<i class="${i<=res.stars?'on':''}" style="--d:${(i*.28).toFixed(2)}s">★</i>`).join('')}</div>
  <h2 id="lxT">${res.pass?(ex?'Prüfung bestanden!':k==='review'?'Aufgefrischt!':'Geschafft!'):'Nicht bestanden'}</h2>
  <p>${num?`Level ${k}: ${L[k].t}<br>`:''}${res.info}</p>
  ${gain?`<p class="xpg">+<b id="xpgN">0</b> XP</p>`:''}${up?lvUpHTML(up.from,up.to):''}${tip}${need}</div>
  <div class="ibtns"><button type="button" class="reset" data-ov="x">Lernpfad</button>${res.pass?(canNx?`<button type="button" class="deal" data-ov="open" data-k="${nx}">Nächste Lektion</button>`:`<button type="button" class="deal" data-ov="x">Weiter</button>`):`<button type="button" class="deal" data-ov="${k==='review'?'x':'retry'}" data-k="${k}">Nochmal</button>`}</div>`,'res'+(up?' lvl':''));
 countUp($('xpgN'),gain);
 if(res.pass){for(let i=0;i<res.stars;i++)snd('star',.28*(i+1));if(up){snd('lvl',1.1);setTimeout(()=>confetti(),900)}else if(res.stars===3)setTimeout(()=>confetti(50),900)}else snd('fail');
}

/* ---- Quiz ---- */
function lxQuiz(){
 const S=LX.cur,sp=S.sp,qq=sp.qs[S.qi],ord=S.ord[S.qi],id=LX.id;
 ovOpen(`<div class="islide"><p class="lxc">${typeof id==='number'?'Level '+id+': '+L[id].t+' · ':''}Frage ${S.qi+1} von ${sp.qs.length}</p><h2 id="lxT">${qq[0]}</h2><div class="qopts">${ord.map((i,j)=>`<button type="button" class="qo" data-qa="${i}"><kbd>${j+1}</kbd>${qq[1][i]}</button>`).join('')}</div><p class="qex" id="qex" hidden></p><p class="qerr">Fehler ${S.err} von höchstens ${sp.e}</p></div><div class="ibtns"><button type="button" class="reset" data-ov="quit">Beenden</button><button type="button" class="deal" data-ov="qnext" id="qnext" hidden>Weiter</button></div>`,'quiz');
}
function lxQuizAns(i){
 const S=LX&&LX.cur;if(!S||S.k!=='z'||S.answered===S.qi)return;S.answered=S.qi;
 const qq=S.sp.qs[S.qi],ok=i===qq[2];
 if(ok){xpAdd(10);snd('ok')}else{S.err++;snd('no')}
 $('lxBox').querySelectorAll('.qo').forEach(b=>{const v=+b.dataset.qa;b.disabled=true;if(v===qq[2])b.classList.add('right');else if(v===i)b.classList.add('wrong')});
 const x=$('qex');x.hidden=false;x.innerHTML=`<b>${ok?'✓ Richtig.':'✕ Leider falsch.'}</b> ${qq[3]}`;
 $('lxBox').querySelector('.qerr').textContent=`Fehler ${S.err} von höchstens ${S.sp.e}`;
 const n=$('qnext');n.hidden=false;n.textContent=S.err>S.sp.e||S.qi+1>=S.sp.qs.length?'Auswertung':'Weiter';n.focus({preventScroll:true});
}
function lxQuizNext(){const S=LX.cur;S.qi++;if(S.qi>=S.sp.qs.length||S.err>S.sp.e)lxStepEnd();else lxQuiz()}

/* ---- Einstufungstest ----
   Teil 1: 20 schwere Hände (ab 7 Fehlern ist Schluss) → Level 1–40. Nur mit höchstens 1 Fehler geht es weiter:
   Teil 2: halbes Deck im mittleren Tempo (genau) → 50, Teil 3: 5× True Count (alle richtig) → 60,
   Teil 4: 8 Index-Hände (höchstens 1 Fehler → 70, fehlerfrei → 80). Der Level sinkt nie. */
function placeOpen(){
 ovOpen(`<div class="islide"><p class="lxc">Einstufungstest</p><h2 id="lxT">Wie gut spielst du schon?</h2><div class="lxx"><p><b>20 schwere Hände</b> ohne Zeitlimit – genau die, an denen die meisten scheitern. Bei <b>7 Fehlern</b> ist Schluss.</p><p>Nur wer <b>höchstens einen Fehler</b> macht, kommt in den Card-Counting-Test: Deck zählen, True Count, Abweichungen.</p><p>Je nach Ergebnis startest du auf <b>Level 10 bis 80</b>. Dein Level sinkt dadurch nie.</p></div><p class="lxgoal"><b>Regeln:</b> 6 Decks, Dealer zieht auf Soft 17, Double nach Split, Late Surrender.</p></div><div class="ibtns"><button type="button" class="reset" data-ov="x">Später</button><button type="button" class="deal" data-ov="place">Test starten</button></div>`,'start');
}
function placeStart(){lxStart('place',{steps:[{k:'q',pool:shuffle(PL.tough).slice(0,20),n:20,e:6}]})}
function placeStep(S){
 const X=LX;
 const next=(sp,t,p)=>{X.steps.push(sp);X.si++;
  ovOpen(`<div class="islide"><p class="lxc">Einstufungstest · Teil ${X.si+1} · bisher Level ${X.base}</p><h2 id="lxT">${t}</h2><div class="lxx">${p}</div><p class="lxgoal"><b>Ziel:</b> ${goalTxt(sp)}</p></div><div class="ibtns"><button type="button" class="reset" data-ov="pfin">Hier aufhören</button><button type="button" class="deal" data-ov="pnext">Weiter</button></div>`,'start');snd('unlock')};
 if(X.si===0){const E=S.err;X.base=S.n<20?1:[40,35,30,25,20,15,10][E]||1;
  if(S.n>=20&&E<=1){next({k:'d',dk:'deck',sp:'mid',deck:'half'},E?'Fast fehlerfrei!':'Perfekt – kein Fehler!','<p>Jetzt der Card-Counting-Test. Zuerst ein halbes Deck im mittleren Tempo mit Hi-Lo zählen: 2–6 = +1, 7–9 = 0, 10 bis Ass = −1.</p>');return}}
 else if(X.si===1){if(S.d&&S.d.ok){X.base=50;next({k:'d',dk:'tc',need:5,qn:5},'Der Count stimmt!','<p>Weiter mit dem True Count: Running Count geteilt durch die restlichen Decks (am Ablagestapel schätzen).</p>');return}}
 else if(X.si===2){if(S.d&&S.d.ok>=5){X.base=60;next({k:'q',pool:ixPool()(),n:8,e:1,qv:'count'},'Rechnen sitzt!','<p>Zum Schluss 8 Hände, bei denen der True Count die richtige Entscheidung ändert (Abweichungen). Der True Count steht oben am Tisch.</p>');return}}
 else if(X.si===3){X.base=S.n>=8&&S.err===0?80:S.n>=8&&S.err<=1?70:60}
 placeFinish();
}
function placeFinish(){
 if(!LX)return;const X=LX,P=Math.max(1,X.base||1);lxRestore();
 const from=lv.lvl;
 if(P>lv.lvl){for(let k=2;k<=P;k++)if(!lv.done[k])lv.done[k]=1;lv.xp=Math.max(lv.xp,XPT(P))}
 lv.placed=Math.max(lv.placed||0,P);
 const nl=Math.max(lv.lvl,lvlOf()),up=nl>from?{from,to:nl}:null;lv.lvl=nl;lvSave();
 setApp('learn',{lx:1});modeUI();
 ovOpen(`<div class="islide lres ok"><p class="lxc">Einstufungstest</p><h2 id="lxT">Ergebnis: Level ${P}</h2><p>${P>=70?'Beeindruckend – du spielst und zählst wie ein Profi.':P>=40?'Die Basic Strategy sitzt. Ab jetzt geht es ums Zählen.':P>=20?'Solide Grundlagen – bei den schweren Händen wartet noch Arbeit.':'Ein guter Start – der Lernpfad bringt dich Schritt für Schritt weiter.'}</p>${up?lvUpHTML(up.from,up.to):P<=from?`<p>Du bist schon auf Level ${from} – dein Level bleibt.</p>`:''}</div><div class="ibtns"><button type="button" class="deal" data-ov="x">Zum Lernpfad</button></div>`,'res'+(up?' lvl':''));
 if(up){snd('lvl');confetti()}else snd('ok');
 lxBadges();
}

/* ---- Fähigkeiten (letzte 50 Ergebnisse je Bereich) ---- */
const SKILLS=[['hard','Harte Hände'],['soft','Soft-Hände'],['pair','Paare'],['sit','Folgezüge'],['dev','Abweichungen'],['count','Zählen'],['bet','Einsatz']];
function skPush(c,ok){lv.sk[c]=((lv.sk[c]||'')+(ok?'1':'0')).slice(-50)}
const skOf=c=>{const s=lv.sk[c]||'';return{n:s.length,p:s.length?s.split('').filter(x=>x==='1').length/s.length:0}};
function reviewStart(c){
 const name=SKILLS.find(s=>s[0]===c)[1];
 closeSheet(true);
 if(c==='count'){setApp('count');drStart('hands');return}
 if(c==='bet'){setApp('game',{v:'count'});return}
 const pool=c==='dev'?ixPool():c==='sit'?PL.sit:c==='hard'?PL.hardX.concat(PL.hard):c==='soft'?PL.soft:PL.pair;
 lxStart('review',{t:'Auffrischen: '+name,k:'q',pool,n:12,e:99,qv:c==='dev'?'count':'classic'});
}

/* ---- Hand des Tages ---- */
let hotdC=null;
const withLR=(r,f)=>withRules(r,()=>{const S0=STRAT;STRAT=rulesCalc(r,true).s;try{return f()}finally{STRAT=S0}});
function hotdHand(){
 const d=today(),r=lv.lvl>=30?LR1:LR0;if(hotdC&&hotdC.d===d&&hotdC.r===r)return hotdC;
 let x=7;for(const ch of d)x=(x*31+ch.charCodeAt(0))>>>0;
 const pool=PL.tough.filter(k=>r.sur||!/^(hard:1[5-7]:(9|10|11)|pair:8:11)$/.test(k));
 const h=lxMk(pool[x%pool.length]);
 const ans=withLR(r,()=>h.sit?bestOf(optionsAfter(h.c,h.d,{dbl:false,hit:true,split:0})):stratFor(h));
 const rule=h.sit?'Mit drei oder mehr Karten gibt es nur noch Hit oder Stand.':withLR(r,()=>`${handName(h)}: ${rowRule(h)}.`);
 hotdC={d,r,h,ans,rule,cards:h.c.map(mkCard),up:mkCard(h.d)};return hotdC;
}
function hotdHTML(){
 const H=hotdHand(),h=H.h,done=lv.hotd===H.d,opts=['H','S'].concat(h.sit?[]:['D']).concat(h.t==='pair'?['P']:[]).concat(!h.sit&&H.r.sur?['R']:[]);
 return`<div class="hotd${done?'':' fresh'}"><div class="hh"><b>Hand des Tages${done?'':' <i class="hnew">Neu</i>'}</b><small>${done?'Morgen gibt es eine neue':'+20 XP'}</small></div>
 <div class="hc"><div class="hcs"><small>Dealer</small><div class="mini">${cardHTML(H.up)}</div></div><div class="hcs"><small>Du</small><div class="mini">${H.cards.map(c=>cardHTML(c)).join('')}</div></div></div>
 ${done?`<p class="hres2 ${lv.hotdOk?'ok':'no'}"><b>${lv.hotdOk?'✓ Richtig: '+N[H.ans]:'✕ Richtig wäre '+N[H.ans]}</b> – ${H.rule}</p>`:`<div class="hopts">${opts.map(a=>`<button type="button" class="${a}" data-hotd="${a}">${N[a]}</button>`).join('')}</div>`}</div>`;
}
function hotdAns(a){
 const H=hotdHand();if(lv.hotd===H.d)return;const ok=a===H.ans;
 lv.hotd=H.d;lv.hotdOk=ok;if(ok){inc('hotd');xpAdd(20)}
 snd(ok?'ok':'no');lvSave();learnUI();lxBadges();newUI();metaSet('hotd-done',H.d);
}
/* ---- Erinnerung an die Hand des Tages ----
   In der App: Toast beim Öffnen / nach Mitternacht, goldener Punkt am Menü, „Neu“ auf der Karte.
   Als Mitteilung (freiwillig): Erlaubnis + Periodic Background Sync (installierte App, v. a. Chrome/Android) – sw.js zeigt
   dann einmal am Tag eine Mitteilung, ohne Server. Solange die App offen ist, kommt sie zusätzlich um Mitternacht. */
const hotdOpen=()=>lv.hotd!==today();
function metaSet(k,v){try{if(window.caches)caches.open('bjt-meta').then(c=>c.put('meta/'+k,new Response(String(v)))).catch(()=>{})}catch(e){}}
function hotdRemind(){
 newUI();if(!hotdOpen()||lv.hotdN===today()||LX)return;
 lv.hotdN=today();lvSave();
 setTimeout(()=>toast(`<span class="tm hdi">${ICONS_SUN}</span><span><small>Neue Hand des Tages · +20 XP</small><b>Eine neue Hand wartet auf dich</b></span>`,'goal hd',()=>{if(app!=='learn')setApp('learn');setTimeout(()=>{const h=document.querySelector('.hotd');if(h)h.scrollIntoView({behavior:RM()?'auto':'smooth',block:'center'})},80)}),700);
}
const ICONS_SUN='<svg viewBox="0 0 24 24" fill="none" stroke="#ffd34d" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="#ffd34d" fill-opacity=".35"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>';
let dayNow=today(),midT=null;
function dayCheck(){
 if(today()===dayNow)return;dayNow=today();hotdC=null;
 if(app==='learn'&&!LX)learnUI();
 if(lv.notif&&window.Notification&&Notification.permission==='granted'&&hotdOpen()&&navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification('Neue Hand des Tages',{body:'Eine neue Hand wartet auf dich – richtig gespielt gibt es 20 XP.',icon:'icons/icon-192.png',tag:'hotd'})).catch(()=>{});
 hotdRemind();
}
function midnight(){clearTimeout(midT);const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,5);midT=setTimeout(()=>{dayCheck();midnight()},Math.min(m-n,2147e6))}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dayCheck()});
const NOTIF_OK=()=>'Notification' in window&&'serviceWorker' in navigator&&location.protocol.startsWith('http');
function notifHTML(){
 const on=lv.notif&&NOTIF_OK()&&Notification.permission==='granted',den=NOTIF_OK()&&Notification.permission==='denied';
 return`<div class="notif"><p class="tnote">${!NOTIF_OK()?'Dieses Gerät bzw. dieser Browser kann keine Mitteilungen anzeigen. Eine neue Hand des Tages siehst du beim Öffnen der App.'
  :den?'Mitteilungen sind für diese Seite blockiert. Du kannst sie in den Einstellungen deines Browsers erlauben.'
  :on?`Du bekommst eine Mitteilung, sobald es eine neue Hand des Tages gibt${lv.notifBg?'':' – solange die App geöffnet ist. Als installierte App (Chrome, Android) auch im Hintergrund'}.`
  :'Lass dich erinnern, wenn es eine neue Hand des Tages gibt. Die Mitteilung kommt direkt vom Gerät, ohne Server.'}</p>
  ${NOTIF_OK()&&!den?`<button type="button" class="reset${on?'':' hi'}" data-notif aria-pressed="${on}">${on?'Erinnerung ausschalten':'Erinnerung einschalten'}</button>`:''}</div>`;
}
async function notifToggle(){
 if(!NOTIF_OK())return;
 if(lv.notif&&Notification.permission==='granted'){lv.notif=false;lv.notifBg=false;lvSave();try{const r=await navigator.serviceWorker.ready;if(r.periodicSync)await r.periodicSync.unregister('hotd')}catch(e){}profUI();toast('Erinnerung ausgeschaltet');return}
 let p=Notification.permission;if(p==='default'){try{p=await Notification.requestPermission()}catch(e){}}
 if(p!=='granted'){profUI();toast('Ohne Erlaubnis kann die App nicht erinnern.','lock');return}
 lv.notif=true;lv.notifBg=false;
 try{const r=await navigator.serviceWorker.ready;if(r.periodicSync){await r.periodicSync.register('hotd',{minInterval:6*3600e3});lv.notifBg=true}}catch(e){}
 lvSave();metaSet('hotd-done',lv.hotd||'');profUI();snd('ok');toast(`<span class="tm hdi">${ICONS_SUN}</span><span><small>Erinnerung ist an</small><b>${lv.notifBg?'Auch wenn die App geschlossen ist':'Solange die App geöffnet ist'}</b></span>`,'goal');
}
midnight();

/* ---- Lernpfad-Bildschirm ---- */
function nextNode(){for(let k=2;k<=100;k++)if(!lv.done[k])return k;return 0}
const lvP=()=>lv.lvl>=100?1:Math.min(1,Math.max(0,(lv.xp-XPT(lv.lvl))/XPN(lv.lvl)));
function heroBadges(){
 const top=bestBadges(),n=top.length;
 if(!n)return`<span class="hbdg none">Noch keine Abzeichen – das erste gibt es für den ersten richtigen Zug</span>`;
 return`<span class="hbdg" aria-label="${n} Abzeichen, die besten: ${top.slice(0,6).map(b=>b.t).join(', ')}">${top.slice(0,6).map(b=>`<i class="t-${b.r}">${medal(b,true)}</i>`).join('')}${n>6?`<em>+${n-6}</em>`:''}</span>`;
}
function learnUI(){
 const el=$('learn');if(!el)return;
 const Lv=lv.lvl,p=lvP(),nx=nextNode(),play=nx&&nx<=Lv+1;
 const dx=lv.day.d===today()?lv.day.xp:0,goalP=Math.min(1,dx/lv.goal),sn=streakNow(),C=2*Math.PI*22;
 el.innerHTML=`<button type="button" class="lhero" data-prof aria-label="Profil öffnen"><span class="lav big">${avSVG(lv.av)}</span><span class="lht"><small>${lv.name?esc(lv.name):'Spieler'} · ${rankOf(Lv)}</small><b>Level ${Lv}</b><span class="xpbar"><i style="width:${(p*100).toFixed(1)}%"></i></span><small>${Lv>=100?'Höchstes Level erreicht':`${lv.xp-XPT(Lv)} / ${XPN(Lv)} XP bis Level ${Lv+1}`}</small>${heroBadges()}</span></button>
 <div class="lrow"><div class="lgoal"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22" class="tr"/><circle cx="26" cy="26" r="22" class="fg" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${(C*(1-goalP)).toFixed(1)}"/></svg><span><b>${dx}/${lv.goal} XP</b><small>Tagesziel${goalP>=1?' geschafft':''}</small></span></div>
 <div class="lstreak ${sn?'on':''}"><span class="fl">${FLAME}</span><span><b>${sn} ${sn===1?'Tag':'Tage'}</b><small>in Folge</small></span></div></div>
 ${nx?`<button type="button" class="deal lnext" ${play?`data-node="${nx}"`:'data-free'}><small>${play?(L[nx].exam?'Prüfung · ':'Weiter · ')+'Level '+nx:'Noch '+(XPT(nx-1)-lv.xp)+' XP bis Level '+(nx-1)}</small><span>${play?L[nx].t:'Frei spielen und XP sammeln'}</span></button>`:`<p class="ldone">Alle Lektionen geschafft – du bist Großmeister! Hol dir die restlichen Sterne.</p>`}
 ${!lv.placed&&Lv<40?`<div class="lplace"><div><b>Kannst du schon Blackjack?</b><p>Kurzer, harter Einstufungstest – spring bis Level 80 vor.</p></div><button type="button" class="reset" data-place>Test starten</button></div>`:''}
 ${hotdHTML()}
 <h3 class="rg">Frei spielen</h3><div class="lmodes">${[['game','classic','Klassisch','Am Tisch mit Konto'],['quick','','Quick Training','Nur Entscheidungen'],['game','free','Free Bet','Gratis-Double und -Split'],['count','','Card Counting','Zählen mit Hi-Lo']].map(([a,v,t,s])=>{const need=modeNeed(a,v||undefined),lk=Lv<need;return`<button type="button" class="lmode ${lk?'locked':''}" data-mode="${a}" data-v="${v}"><b>${t}</b><small>${lk?LOCK+' ab Level '+need:s}</small></button>`}).join('')}</div>
 <h3 class="rg">Lernpfad</h3>
 ${CH.map((c,i)=>{const ks=rg(c.a,c.b),dn=ks.filter(k=>lv.done[k]).length,open=c.a<=Lv+1,un=[...new Set(ks.flatMap(UNLOCK_TXT))];
  return`<section class="chap ${open?'':'lk'} ${dn===ks.length?'full':''}"><div class="chh2"><span class="chn">${i+1}</span><div><b>${c.t}</b><small>Level ${c.a}–${c.b} · ${c.d}</small></div><em>${dn}/${ks.length}</em></div>
  <div class="nodes">${ks.map(k=>{const d=lv.done[k]||0,pl=k<=Lv+1,cur=pl&&k===nx;return`<button type="button" class="node${d?' dn':''}${cur?' cur':''}${pl?'':' lk'}${L[k].exam?' ex':''}" data-node="${k}" aria-label="Level ${k}: ${L[k].t}${d?', '+d+' von 3 Sternen':pl?'':', gesperrt'}"><b>${k}</b><span class="ns">${d?'★'.repeat(d)+'☆'.repeat(3-d):L[k].exam?'Prüfung':pl?'':LOCK}</span></button>`}).join('')}</div>
  ${un.length?`<p class="unlk">${un.map(u=>`<span>${u}</span>`).join('')}</p>`:''}</section>`}).join('')}`;
 $('appSub').textContent=lvSub();
}
$('learn').addEventListener('click',e=>{
 const t=e.target.closest('[data-node],[data-prof],[data-place],[data-hotd],[data-mode],[data-free]');if(!t)return;
 if(t.dataset.node){const k=+t.dataset.node;if(k>lv.lvl+1){toast(lockTxt(k),'lock');snd('no')}else lxOpen(k);return}
 if(t.hasAttribute('data-prof')){openSheet('prof');return}
 if(t.hasAttribute('data-place')){placeOpen();return}
 if(t.dataset.hotd){hotdAns(t.dataset.hotd);return}
 if(t.hasAttribute('data-free')){if(lv.lvl>=MODE_LV.quick)setApp('quick',{qv:'classic'});else setApp('game',{v:'classic'});return}
 if(t.dataset.mode){const a=t.dataset.mode,v=t.dataset.v;if(a==='count')setApp(cm==='table'?'game':'count',{v:'count'});else setApp(a,{v:v||undefined})}
});
$('lx').addEventListener('click',e=>{
 const b=e.target.closest('[data-ov],[data-qa]');if(!b)return;
 if(b.dataset.qa!==undefined){lxQuizAns(+b.dataset.qa);return}
 const o=b.dataset.ov,k=b.dataset.k;
 if(o==='x')ovClose();
 else if(o==='go'){lxStart(+k,L[+k])}
 else if(o==='open'){lxOpen(+k)}
 else if(o==='retry'){if(k==='place')placeOpen();else lxStart(+k,L[+k])}
 else if(o==='quit'){ovClose();lxAbort()}
 else if(o==='qnext')lxQuizNext();
 else if(o==='place'){placeStart()}
 else if(o==='pnext')lxStep();
 else if(o==='pfin'){placeFinish()}
});
$('lbX').onclick=()=>lxAbort();
/* Tasten im Lektions-Fenster (vor allen anderen) */
document.addEventListener('keydown',e=>{
 if($('lx').hidden)return;
 if(/^[1-4]$/.test(e.key)){const b=$('lxBox').querySelectorAll('.qo')[+e.key-1];if(b&&!b.disabled)b.click()}
 else if(e.key==='Escape'){const x=$('lxBox').querySelector('[data-ov=x],[data-ov=quit]');if(x)x.click()}
 else if((e.key==='Enter'||e.key===' ')&&!(e.target.closest&&e.target.closest('button,input'))){const b=$('lxBox').querySelector('.deal:not([hidden])');if(b)b.click()}
 else if(e.target.closest&&e.target.closest('button,input'))return;
 else if(!/^[HSDPRJN]$/i.test(e.key))return;
 e.preventDefault();e.stopImmediatePropagation();
},true);

/* ---- Kopf: Level-Knopf ---- */
function lvBtnUI(){
 const b=$('lvlBtn');if(!b)return;const Lv=lv.lvl;
 b.style.setProperty('--p',(lvP()*360).toFixed(1)+'deg');b.querySelector('.lav').innerHTML=avSVG(lv.av);b.querySelector('.lnum').textContent=Lv;
 b.setAttribute('aria-label',`Profil: Level ${Lv}, ${rankOf(Lv)}, ${lv.xp} XP`);
 if(app==='learn')$('appSub').textContent=lvSub();
}
$('lvlBtn').onclick=()=>openSheet('prof');
function lxModeUI(){
 const set=(b,need)=>{const lk=lv.lvl<need;b.classList.toggle('locked',lk);let i=b.querySelector('.lockb');
  if(lk&&!i){i=document.createElement('i');i.className='lockb';(b.querySelector('b')||b).appendChild(i)}if(i){i.hidden=!lk;i.innerHTML=LOCK+' Level '+need}};
 document.querySelectorAll('#menu [data-app]').forEach(b=>set(b,b.dataset.app==='learn'?1:modeNeed(b.dataset.app,b.dataset.v)));
 document.querySelectorAll('#qvar button').forEach(b=>set(b,modeNeed('quick',b.dataset.v)));
 lvBtnUI();newUI();
}

/* ---- Tisch-Design ---- */
function feltApply(){
 let f=FELTS.find(x=>x[0]===lv.felt);if(!f||lv.lvl<f[2])f=FELTS[0];
 const r=document.documentElement.style;r.setProperty('--felt',f[3]);r.setProperty('--felt2',f[4]);r.setProperty('--sheet',f[5]);
 const m=document.querySelector('meta[name=theme-color]');if(m)m.content=f[4];
 const bk=BACKS.find(x=>x[0]===lv.back);document.body.dataset.back=bk&&lv.lvl>=bk[2]?bk[0]:'red';
}

/* ---- Profil ---- */
function profStats(){
 const q=x=>x.n?Math.round(x.ok/x.n*100)+' %':'–',chk={n:ccs.st.chk.n+ccs.st.tcc.n,ok:ccs.st.chk.ok+ccs.st.tcc.ok};
 return[[lv.lvl,'Level'],[st.n?Math.round(st.ok/st.n*100)+' %':'–','Trefferquote'],[num(cnt('ok')),'Richtige Entscheidungen'],[st.best,'Beste Serie'],[st.qn?secs(st.qt/st.qn):'–','Ø Antwortzeit'],[totStars(),'Sterne'],[Object.keys(lv.badges).length+'/'+BADGES.length,'Abzeichen'],[lv.streak.best,'Längste Tage-Serie'],[ccs.dr.deck.best?secs(ccs.dr.deck.best):'–','Bestzeit Deck'],[q(chk),'Count-Abfragen richtig']];
}
let avOpen=false,bdOpen=false;
function badgeOrder(){
 const got=bestBadges(),pr=b=>{if(b.p){const x=b.p();return Math.min(1,x[0]/x[1])}return 0};
 const open=BADGES.filter(b=>!lv.badges[b.id]&&b.r!=='x').sort((a,b)=>pr(b)-pr(a)||TRANK[a.r]-TRANK[b.r]);
 return got.concat(open,BADGES.filter(b=>!lv.badges[b.id]&&b.r==='x'));
}
const lockOv=()=>`<span class="lko" aria-hidden="true">${LOCK}</span>`;
function profUI(){
 const b=$('profBody'),Lv=lv.lvl,p=lvP(),A=AVS[lv.av]||AVS[0],nb=Object.keys(lv.badges).length,rest=Math.max(0,XPT(Lv+1)-lv.xp);
 const bl=badgeOrder(),show=bdOpen?bl:bl.slice(0,8),sec=BADGES.filter(x=>x.r==='x'),secN=sec.filter(x=>lv.badges[x.id]).length;
 b.innerHTML=`<div class="phead"><button type="button" class="pav" data-pav aria-expanded="${avOpen}" aria-label="Profilbild ändern">${avSVG(lv.av)}<span class="pedit" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg></span></button>
 <div class="pinfo"><label class="pname"><span>Dein Name</span><input id="pName" maxlength="20" value="${esc(lv.name)}" placeholder="Spieler" autocomplete="nickname" spellcheck="false"></label>
 <p class="plv"><b>Level ${Lv}</b> · ${rankOf(Lv)}</p><span class="xpbar"><i style="width:${(p*100).toFixed(1)}%"></i></span><small>${num(lv.xp)} XP${Lv<100?` · noch ${num(rest)} bis Level ${Lv+1}`:''}</small></div></div>
 <p class="avq"><b>${A.n}</b> – „${A.q}“ <button type="button" class="lnk" data-pav>${avOpen?'Fertig':'Bild ändern'}</button></p>
 <div class="avgrid" ${avOpen?'':'hidden'}>${AVS.map((a,i)=>{const ok=avOk(i);return`<button type="button" class="avb${i===lv.av?' on':''}${ok?'':' lk'}" data-av="${i}" aria-pressed="${i===lv.av}" aria-label="${a.n}${ok?'':', gesperrt bis Level '+a.lv}"><span class="avi">${avSVG(i)}${ok?'':lockOv()}</span><small>${ok?a.n:'Level '+a.lv}</small></button>`}).join('')}</div>
 <div class="phh"><h3 class="rg">Abzeichen · ${nb}/${BADGES.length}</h3><small>${secN}/${sec.length} geheime</small></div>
 <div class="bgrid${bdOpen?'':' short'}">${show.map(x=>{const on=!!lv.badges[x.id],pr=!on&&x.p?x.p():null,nm=bName(x,on);return`<button type="button" class="bdg t-${x.r}${on?' on':''}" data-bdg="${x.id}" aria-label="${nm}${on?': '+x.d+', freigeschaltet':x.r==='x'?', geheimes Abzeichen':': '+x.d}">${medal(x,on)}<b>${nm}</b>${pr?`<small>${num(Math.min(pr[0],pr[1]))}/${num(pr[1])}</small>`:on?`<small class="tn">${TNAME[x.r]}</small>`:''}</button>`}).join('')}</div>
 <button type="button" class="bmore" data-bmore aria-expanded="${bdOpen}">${bdOpen?'Weniger zeigen':`Alle ${BADGES.length} Abzeichen zeigen`}</button>
 <h3 class="rg">Tisch-Design</h3><p class="tnote">Filz und Kartenrücken – neue Designs gibt es mit steigendem Level.</p>
 <div class="swl">${FELTS.map(f=>{const ok=Lv>=f[2];return`<button type="button" class="sw${lv.felt===f[0]?' on':''}${ok?'':' lk'}" data-felt="${f[0]}" ${ok?'':'aria-disabled="true"'} style="--a:${f[3]};--b:${f[4]}" aria-pressed="${lv.felt===f[0]}" aria-label="Filz ${f[1]}${ok?'':', gesperrt bis Level '+f[2]}"><span class="avi"><i></i>${ok?'':lockOv()}</span><small>${ok?f[1]:'Level '+f[2]}</small></button>`}).join('')}</div>
 <div class="swl">${BACKS.map(f=>{const ok=Lv>=f[2];return`<button type="button" class="sw bk${lv.back===f[0]?' on':''}${ok?'':' lk'}" data-back="${f[0]}" ${ok?'':'aria-disabled="true"'} aria-pressed="${lv.back===f[0]}" aria-label="Kartenrücken ${f[1]}${ok?'':', gesperrt bis Level '+f[2]}"><span class="avi"><span class="kb" data-b="${f[0]}"></span>${ok?'':lockOv()}</span><small>${ok?f[1]:'Level '+f[2]}</small></button>`}).join('')}</div>
 <h3 class="rg">Deine Zahlen</h3><div class="stats pstats">${profStats().map(([v,k])=>`<div class="st"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('')}</div>
 <button type="button" class="deal pshare" data-share>Profil als Bild teilen</button>
 <h3 class="rg">Fähigkeiten</h3><p class="tnote">Deine letzten 50 Antworten je Bereich. Unter 90 % kannst du gezielt üben.</p><div class="skills">${SKILLS.map(([c,t])=>{const s=skOf(c),weak=s.n>=20&&s.p<.9&&(lv.lvl>=MODE_LV.count||!['count','bet','dev'].includes(c));return`<div class="sk"><span>${t}</span><span class="skb"><i class="${s.p>=.95?'hi':s.p<.8?'lo':''}" style="width:${s.n?(s.p*100).toFixed(0):0}%"></i></span><b>${s.n?pct0(s.p):'–'}</b>${weak?`<button type="button" class="skr" data-rev="${c}">Üben</button>`:''}</div>`}).join('')}</div>
 <h3 class="rg">Tagesziel</h3><fieldset class="seg"><legend class="sr">Tagesziel</legend><div>${[50,100,200,300].map(g=>`<button type="button" data-goal="${g}" aria-pressed="${lv.goal===g}">${g} XP<small>${{50:'locker',100:'normal',200:'ehrgeizig',300:'Profi'}[g]}</small></button>`).join('')}</div></fieldset>
 <h3 class="rg">Erinnerung</h3>${notifHTML()}
 <h3 class="rg">Daten</h3><p class="tnote">Alles bleibt nur auf diesem Gerät. Mit einer Sicherung nimmst du deinen Fortschritt auf ein anderes Gerät mit.</p>
 <div class="pdata"><button type="button" class="reset" data-exp>Sicherung speichern</button><button type="button" class="reset" data-imp>Sicherung laden</button><button type="button" class="reset" data-place>Einstufungstest</button></div><input type="file" id="impFile" accept="application/json,.json" hidden>`;
}
$('profBody').addEventListener('click',e=>{
 const t=e.target.closest('[data-pav],[data-av],[data-share],[data-bdg],[data-bmore],[data-rev],[data-felt],[data-back],[data-goal],[data-exp],[data-imp],[data-place],[data-notif]');if(!t)return;
 if(t.hasAttribute('data-bmore')){bdOpen=!bdOpen;profUI();if(!bdOpen)$('profBody').querySelector('.bgrid').scrollIntoView({block:'nearest'});return}
 if(t.hasAttribute('data-notif')){notifToggle();return}
 if(t.hasAttribute('data-pav')){avOpen=!avOpen;profUI();return}
 if(t.dataset.av!==undefined){const i=+t.dataset.av;if(!avOk(i)){toast(`${AVS[i].n} gibt es ab Level ${AVS[i].lv}`,'lock');return}if(lv.av!==i)inc('avch');lv.av=i;avOpen=false;lxBadges();lvSave();profUI();lvBtnUI();if(app==='learn')learnUI();snd('chip');return}
 if(t.hasAttribute('data-share')){shareProfile();return}
 if(t.dataset.bdg){const x=BADGES.find(b=>b.id===t.dataset.bdg),on=lv.badges[x.id];toast(`<span class="tm">${medal(x,!!on)}</span><span><small>${TNAME[x.r]} · ${on?'freigeschaltet am '+on.split('-').reverse().join('.'):'noch nicht freigeschaltet'}</small><b>${!on&&x.r==='x'?'??? – wie man dieses Abzeichen bekommt, bleibt ein Geheimnis.':x.t+': '+x.d}</b></span>`,'badge t-'+x.r);return}
 if(t.dataset.rev){reviewStart(t.dataset.rev);return}
 if(t.dataset.felt){const f=FELTS.find(x=>x[0]===t.dataset.felt);if(lv.lvl<f[2]){toast(`Filz „${f[1]}“ ab Level ${f[2]}`,'lock');return}lv.felt=f[0];lvSave();feltApply();profUI();snd('chip');return}
 if(t.dataset.back){const f=BACKS.find(x=>x[0]===t.dataset.back);if(lv.lvl<f[2]){toast(`Kartenrücken ${f[1]} ab Level ${f[2]}`,'lock');return}lv.back=f[0];lvSave();feltApply();profUI();snd('flip');return}
 if(t.dataset.goal){lv.goal=+t.dataset.goal;lvSave();profUI();if(app==='learn')learnUI();return}
 if(t.hasAttribute('data-exp')){exportData();return}
 if(t.hasAttribute('data-imp')){$('impFile').click();return}
 if(t.hasAttribute('data-place')){closeSheet(true);placeOpen()}
});
$('profBody').addEventListener('input',e=>{if(e.target.id==='pName'){lv.name=e.target.value.replace(/\s+/g,' ').slice(0,20);lvSave();if(app==='learn')learnUI()}});
$('profBody').addEventListener('change',e=>{if(e.target.id==='impFile'&&e.target.files[0])importData(e.target.files[0])});

/* ---- Sicherung (alle Daten der App als JSON-Datei) ---- */
function exportData(){
 const o={app:'blackjack-trainer',v:1,date:today(),data:{}};
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^bj/.test(k))o.data[k]=localStorage.getItem(k)}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=`blackjack-trainer-${today()}.json`;
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Sicherung gespeichert');
}
function importData(f){
 const rd=new FileReader();rd.onload=()=>{try{const o=JSON.parse(rd.result);if(!o||o.app!=='blackjack-trainer'||!o.data||typeof o.data!=='object')throw 0;
  if(!confirm('Sicherung laden? Dein jetziger Fortschritt auf diesem Gerät wird dabei ersetzt.'))return;
  for(const k of Object.keys(localStorage))if(/^bj/.test(k))localStorage.removeItem(k);
  for(const[k,v]of Object.entries(o.data))if(/^bj[a-z0-9]{1,12}$/.test(k)&&typeof v==='string')localStorage.setItem(k,v);
  location.reload()}catch(e){toast('Das ist keine gültige Sicherung.','lock')}};rd.readAsText(f);
}

/* ---- Profil teilen (Bild, wird nur auf dem Gerät erzeugt) ---- */
async function shareProfile(){
 const W=720,H=900,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const f=FELTS.find(v=>v[0]===lv.felt&&lv.lvl>=v[2])||FELTS[0];
 try{await document.fonts.ready}catch(e){}
 const g=x.createRadialGradient(W/2,200,60,W/2,300,800);g.addColorStop(0,f[3]);g.addColorStop(1,f[4]);x.fillStyle=g;x.fillRect(0,0,W,H);
 x.strokeStyle='rgba(227,192,111,.55)';x.lineWidth=3;x.strokeRect(24,24,W-48,H-48);
 const F=(w,s)=>`${w} ${s}px Rubik, system-ui, sans-serif`;x.textAlign='center';
 x.fillStyle='#e3c06f';x.font=F(700,24);x.fillText('BLACKJACK STRATEGIE-TRAINER',W/2,78);
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(avSVG(lv.av).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '));
 await new Promise(r=>{img.onload=r;img.onerror=r});try{x.drawImage(img,W/2-110,110,220,220)}catch(e){}
 x.fillStyle='#fff';x.font=F(800,48);x.fillText(lv.name||'Spieler',W/2,390);
 x.fillStyle='#e3c06f';x.font=F(700,30);x.fillText(`Level ${lv.lvl} · ${rankOf(lv.lvl)}`,W/2,436);
 const s=profStats().slice(1,7);
 s.forEach(([v,k],i)=>{const cx=W/2+(i%3-1)*220,cy=490+Math.floor(i/3)*150;x.fillStyle='rgba(0,0,0,.25)';x.beginPath();if(x.roundRect)x.roundRect(cx-100,cy,200,124,18);else x.rect(cx-100,cy,200,124);x.fill();
  x.fillStyle='#fff';x.font=F(800,36);x.fillText(String(v),cx,cy+58);x.fillStyle='#b5d6c3';x.font=F(500,18);x.fillText(k,cx,cy+94)});
 x.fillStyle='#b5d6c3';x.font=F(500,22);x.fillText('Nur Spielgeld · spitzr2.github.io/blackjack-trainer',W/2,H-60);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)return;
 const file=new File([blob],'blackjack-profil.png',{type:'image/png'});
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Mein Blackjack-Profil',text:`Level ${lv.lvl} im Blackjack Strategie-Trainer – schaffst du mehr?`});return}catch(e){if(e&&e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='blackjack-profil.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Bild gespeichert');
}

/* ---- Hinweis auf das Update und Einführung ---- */
const NEWS3=[{ic:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',t:'Neu: Lernpfad mit Level 1–100',
 p:()=>`<p>Von der ersten Hand bis zum perfekten Card Counting: <b>99 Lektionen</b> mit Prüfungen, XP, Abzeichen, Tagesziel und einem eigenen <b>Profil</b> mit Name und Bild.</p><p>Die Modi werden nach und nach freigeschaltet – Quick Training ab Level 3, Free Bet ab 20, Card Counting ab 40.</p><p>Du kannst schon spielen? Der <b>Einstufungstest</b> bringt dich direkt auf dein Level.</p>`,next:'Einstufungstest',skip:'Später'}];
function lxAfterIntro(first,go){
 if(first){try{localStorage.setItem('bjnews3','1')}catch(e){}setApp('learn');return true}
 if(introSet===NEWS3){setApp('learn');if(go===true)setTimeout(placeOpen,250);return true}
 return false;
}

/* ---- Start ---- */
if(lv.c.ok===undefined)lv.c.ok=st.ok;
lv.lvl=Math.max(lv.lvl,lvlOf());
feltApply();
app='learn';saveMode(); /* die App startet immer im Lernpfad */
modeUI();useVar();stats();bankUI();sndUI();setFb('');
if(app==='quick')quickNew();else if(app==='count'){phase='idle';ccDrillUI()}else if(app==='learn'){phase='idle';learnUI()}
renderTable();dockUI();newUI();lvBtnUI();
if(!localStorage.getItem('bjintro'))showIntro();
else if(!localStorage.getItem('bjnews3'))showIntro(NEWS3,'bjnews3');
else hotdRemind();
