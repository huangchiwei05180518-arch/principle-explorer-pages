export const nodes=Object.freeze({
  green:Object.freeze({label:"綠燈", original:"Green", x:260, y:64, fill:"#d4efe0"}),
  yellow:Object.freeze({label:"黃燈", original:"Yellow", x:435, y:245, fill:"#f8e9b2"}),
  red:Object.freeze({label:"紅燈", original:"Red", x:85, y:245, fill:"#f6dbdb"})
});
export const edges=Object.freeze([
  Object.freeze({from:"green",to:"yellow",seconds:50,x:391,y:145}),
  Object.freeze({from:"yellow",to:"red",seconds:10,x:260,y:278}),
  Object.freeze({from:"red",to:"green",seconds:30,x:128,y:145})
]);
export function atTime(start,second){
  if(!Object.hasOwn(nodes,start)||!Number.isSafeInteger(second)||second<0) throw new RangeError("Invalid start or elapsed time");
  let remaining=second%edges.reduce((sum,e)=>sum+e.seconds,0);
  let state=start;
  for(let step=0;step<edges.length;step++){
    const edge=edges.find(e=>e.from===state);
    if(remaining<edge.seconds)return {state,elapsed:remaining,next:edge.to,until:edge.seconds-remaining};
    remaining-=edge.seconds; state=edge.to;
  }
  throw new Error("Invalid source cycle");
}
export function graphic(highlight=null){
  const r=42, id="arrow-state";
  const paths=edges.map(e=>{
    const a=nodes[e.from],b=nodes[e.to],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    const p=t=>[(a.x+dx*t).toFixed(2),(a.y+dy*t).toFixed(2)].join(" ");
    return `<g data-from="${e.from}" data-to="${e.to}" data-seconds="${e.seconds}"><path d="M ${p(r/length)} L ${p(1-(r+5)/length)}" fill="none" stroke="#345267" stroke-width="3" marker-end="url(#${id})"/><text x="${e.x}" y="${e.y}" text-anchor="middle" font-size="20" font-weight="700">${e.seconds} 秒</text></g>`;
  }).join("");
  const circles=Object.entries(nodes).map(([key,n])=>`<g data-state="${key}"><circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${n.fill}" stroke="#244354" stroke-width="${highlight===key?6:2}"/><text x="${n.x}" y="${n.y-2}" text-anchor="middle" font-weight="700" font-size="22">${n.label}</text><text x="${n.x}" y="${n.y+19}" text-anchor="middle" font-size="14">${n.original}</text></g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 306" role="img" aria-labelledby="fsm-title fsm-desc" font-family="system-ui,sans-serif" fill="#173246"><title id="fsm-title">紅綠燈狀態圖</title><desc id="fsm-desc">綠燈停留 50 秒後轉黃燈，黃燈停留 10 秒後轉紅燈，紅燈停留 30 秒後回綠燈。原圖未指定起始狀態。</desc><defs><marker id="${id}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#345267"/></marker></defs><rect x="0" y="0" width="520" height="306" fill="#fbfdfc" rx="12"/>${paths}${circles}</svg>`;
}
