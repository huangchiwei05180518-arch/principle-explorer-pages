import {placementMetrics} from './cad.mjs?v=u7-4bit-1';
export function replayPlacement({initial,moves,blocked,routes}) {
 const wall=new Set(blocked),cells=structuredClone(initial);
 const byId=new Map(cells.map(c=>[c.id,c]));
 let displacement=0;
 const snapshot=move=>({cells:structuredClone(cells),move,...placementMetrics(cells,routes,wall),displacement});
 const trace=[snapshot(null)];
 for(const move of moves){
  const c=byId.get(move.id);
  if(!c||c.fixed||c.x!==move.from.x||c.y!==move.from.y)throw Error('合法化步驟與目前格點不合。');
  c.x=move.to.x;c.y=move.to.y;displacement+=move.distance;
  trace.push(snapshot(move));
 }
 return trace;
}
