export const defaults=Object.freeze({first:4,last:6,duration:3,sample:6});
export function occupancy(s){
 const {first,last,duration,sample}=s;
 if(![first,last,duration,sample].every(Number.isInteger)||first<1||last<first||duration<1||sample<1||Math.max(last+duration-1,sample)>256)throw Error('請輸入有效拍次（1 至 256）');
 return Array.from({length:last-first+1},(_,i)=>{const start=first+i,end=start+duration-1;return {start,end,occupied:start<=sample&&sample<=end};});
}
export function occupancySvg(s){
 const rows=occupancy(s),lo=Math.min(s.first,s.sample),hi=Math.max(s.sample,s.last+s.duration-1),x=100,dy=hi-lo>18?24:36,dx=rows.length>8?98:142,w=x+dx*rows.length+35,h=148+(hi-lo)*dy;
 const y=t=>85+(t-lo)*dy,ticks=Array.from({length:hi-lo+1},(_,i)=>lo+i);
 const text=(x,y,v,attrs='')=>`<text x="${x}" y="${y}" ${attrs}>${v}</text>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="不同開始拍的運算占用比較" data-sample="${s.sample}"><rect width="100%" height="100%" rx="14" fill="#fffdf8"/><g font-family="system-ui,sans-serif" fill="#203940" font-size="16">`+
 text(15,26,'每一欄是一種排法，不是同時執行','font-weight="700"')+
 `<rect x="8" width="${w-16}" y="${y(s.sample)-dy/2}" height="${dy}" fill="#f3dfa4"/>`+
 ticks.map(t=>`<path d="M92 ${y(t)}H${w-22}" stroke="${t===s.sample?'#8b6021':'#b7c4bc'}"${t===s.sample?'':' stroke-dasharray="3 4"'}/>`+text(17,y(t)+5,'第 '+t+' 拍','font-size="14"')).join('')+
 rows.map((r,i)=>{const c=x+dx*(i+.5);return `<g data-start="${r.start}" data-end="${r.end}" data-occupied="${Number(r.occupied)}">`+
 text(c,55,'從第 '+r.start+' 拍開始','text-anchor="middle" font-size="14"')+
 `<rect x="${c-23}" y="${y(r.start)-dy*.34}" width="46" height="${y(r.end)-y(r.start)+dy*.68}" rx="14" fill="#88d6b6" fill-opacity=".86" stroke="#176951"/><circle cx="${c}" cy="${y(r.start)}" r="4" fill="#176951"/>`+
 text(c,h-13,r.occupied?'占用':'未占用','text-anchor="middle" font-weight="650"')+'</g>';}).join('')+'</g></svg>';
}
