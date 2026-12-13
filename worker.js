/* Blackjack Strategie-Trainer – Rechen-Worker: Strategietabellen und Hausvorteil im Hintergrund,
   damit die Oberfläche nicht ruckelt (nutzt engine.js; ohne localStorage – die Regeln kommen mit jeder Nachricht).
   Jobs: 'rules' {rules} → {s: Strategietabelle, he: Hausvorteil}
         'edge'  {rules, strat, comp, tc} → Spielervorteil für den Restschuh: basic (nur Basic Strategy),
                 idx (mit Abweichungen und Versicherung ab TC +3), best (bestmöglich für genau diese Karten) */
importScripts('engine.js');
onmessage=e=>{
 const{id,job,rules,strat,comp,tc}=e.data;let res;
 try{
  R=rules;
  if(job==='rules'){buildStrat();res={s:STRAT,he:houseEdge()}}
  else if(job==='edge'){STRAT=strat;res=withComp(comp,()=>({basic:-houseEdge(),idx:-houseEdge({tc}),best:-houseEdge({best:true})}))}
  else res={err:'unbekannter Job'};
 }catch(err){res={err:String(err)}}
 postMessage({id,res});
};
