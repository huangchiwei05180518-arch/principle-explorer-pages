// Each itinerary follows the same face on the left, screen y increasing downward.
export const cases = {
  plain: {name:'三角形', edges:['AB','BC','CA'],outer:'ABCA',inner:'ACBA'},
  tail: {name:'三角形加一條岔路', edges:['AB','BC','CA','CD'],outer:'ABCDCA',inner:'ACBA'}
};
export const coords={A:[42,145],B:[133,46],C:[224,145],D:[311,145]};
export const faceName=f=>f==='outer'?'外側':'內側';
export function begin(which='plain'){return {which,guess:null,face:'outer',pos:0,seen:{inner:false,outer:false}};}
export function predict(s,n){return [3,4,5,6].includes(n)?{...begin(s.which),guess:n}:s;}
export function changeFace(s,f){
  return ['inner','outer'].includes(f)&&s.guess!==null?{...s,face:f,pos:0,seen:{...s.seen,[f]:false}}:s;
}
export function trail(s){return cases[s.which][s.face].slice(0,s.pos+1);}
export function done(s){return s.pos===cases[s.which][s.face].length-1;}
export function move(s,v){
  if(s.guess===null||done(s))return {s,ok:false,msg:''};
  const c=cases[s.which],seq=c[s.face],from=seq[s.pos];
  if(v===seq[s.pos+1]){const pos=s.pos+1;return {s:{...s,pos,seen:{...s.seen,[s.face]:pos===seq.length-1}},ok:true,msg:''};}
  const msg=from===v?'尚未移動。請選沿邊能到的下一個點。'
    :!c.edges.some(e=>e===from+v||e===v+from)?from+' 和 '+v+' 之間沒有步道。'
    :s.which==='tail'&&s.face==='outer'&&s.pos===2&&v==='A'?'如果現在轉向 A，就跳過了 CD 面向外側的牆邊。先看看 C 還接著哪裡。'
    :s.pos===0?'先依指定方向起步，才會把要巡的面留在左手。'
    :'這是一條路，但不是沿同一面接著走的那一側。到岔口沿你左手的空白轉彎；只有死巷才原路折返。';
  return {s,ok:false,msg};
}
export function back(s){return {...s,pos:Math.max(0,s.pos-1),seen:{...s.seen,[s.face]:false}};}
export function ledger(s){const c=cases[s.which],outer=c.outer.length-1,inner=c.inner.length-1;return {outer,inner,total:outer+inner,E:c.edges.length};}
const seg=(a,b)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#345b51" stroke-width="3" stroke-linecap="round"/>`;
export function arrowGeometry(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),u=[dx/d,dy/d],k=[dy/d,-dx/d];const pt=(t,off)=>[a[0]+t*dx+off*k[0],a[1]+t*dy+off*k[1]];return {start:pt(.19,9),end:pt(.78,9),left:pt(.78-8/d,13),right:pt(.78-8/d,5),u,k};}
const fmt=a=>a.map(n=>n.toFixed(2)).join(',');
function arrow(a,b,active){
  const g=arrowGeometry(a,b),color=active?'#9b390e':'#906744';return `<path d="M${fmt(g.start)} L${fmt(g.end)} M${fmt(g.left)} L${fmt(g.end)} L${fmt(g.right)}" fill="none" stroke="${color}" stroke-width="${active?3.5:2.3}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function node(v,p,active=false,shape='circle'){return `<g transform="translate(${p.join(' ')})">${shape==='box'?'<rect x="-12" y="-12" width="24" height="24" rx="3" fill="#f6dda9" stroke="#6e5325" stroke-width="2"/>':`<circle r="12" fill="${active?'#ffdf9c':'#fbffff'}" stroke="#294e45" stroke-width="2"/>`}${active?'<circle r="16" fill="none" stroke="#9b390e" stroke-width="2"/>':''}<text y="5" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="700" fill="#153c32">${v}</text></g>`;}
function svg(w,h,title,body){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}"><rect width="${w}" height="${h}" rx="11" fill="#faf8ef"/>${body}</svg>`;}
export function picture(s){
  const c=cases[s.which],seq=trail(s),vs=s.which==='tail'?'ABCD':'ABC',active=s.guess!==null;
  let body='<polygon points="42,145 133,46 224,145" fill="#d9eee5"/>';
  body+='<g font-family="system-ui,sans-serif" font-size="15" font-weight="650" fill="#426256"><text x="24" y="33">外側</text><text x="118" y="116">內側</text></g>';
  body+=c.edges.map(([v,w])=>seg(coords[v],coords[w])).join('');
  for(let i=1;i<seq.length;i++)body+=arrow(coords[seq[i-1]],coords[seq[i]],i===seq.length-1);
  body+=Array.from(vs,v=>node(v,coords[v],active&&v===seq.at(-1))).join('');
  return svg(s.which==='tail'?346:268,182,`${c.name}。邊 ${c.edges.join('、')}。${active?faceName(s.face)+'面已走 '+Array.from(seq).join('、'):'尚未描邊'}。`,body);
}
export const networks = {
  k5:{vertices:'ABCDE', coords:{A:[120,27],B:[211,84],C:[178,185],D:[64,185],E:[30,84]}, edges:['AB','AC','AD','AE','BC','BD','BE','CD','CE','DE'],name:'五座展館兩兩直接相連'},
  k33:{vertices:'ABCXYZ',coords:{A:[32,34],B:[32,100],C:[32,172],X:[212,28],Y:[212,113],Z:[212,180]},edges:['AX','AY','AZ','BX','BY','BZ','CX','CY','CZ'],name:'三個補給站各接三座展館'}
};
export function netPicture(key){const g=networks[key];return svg(244,211,g.name+'。圖上的邊為 '+g.edges.join('、')+'，線條相交不是新頂點。',g.edges.map(([a,b])=>seg(g.coords[a],g.coords[b])).join('')+Array.from(g.vertices,v=>node(v,g.coords[v],false,key==='k33'&&'XYZ'.includes(v)?'box':'circle')).join(''));}
