export const ids=['A','B','C','D','E'], roads=['AB','AC','BC','CD','DE'];
export const places={A:'校門',B:'圖書館',C:'中庭',D:'溫室',E:'展館'};
export const layouts={near:[[36,101],[92,35],[138,137],[220,69],[290,127]],cross:[[42,37],[44,146],[263,113],[150,32],[157,162]]};
export function search(closed){if(!['none','AC','CD'].includes(closed))throw Error('invalid condition');
 const edges=roads.filter(e=>e!==closed),fronts=[['A']],seen=new Set(['A']),parent={};let frontier=['A'];
 while(!seen.has('E')){let next=[];for(const u of frontier){for(const v of ids){if(seen.has(v)||!edges.includes([u,v].sort().join('')))continue;seen.add(v);next.push(v);parent[v]=u;}}
 fronts.push(next);if(!next.length)break;frontier=next;}
 const route=[];if(seen.has('E'))for(let u='E';u;u=parent[u])route.unshift(u);
 return {edges,fronts,route,reachable:[...seen].sort()};}
export function svg(layout='near',closed='none',front=[],visited=[]){
 const xy=layouts[layout];if(!xy)throw Error('bad layout');const pos=id=>xy[ids.indexOf(id)],cross=layout==='cross';
 const lines=roads.map(e=>{const [a,b]=[...e].map(pos);const off=e===closed,t=cross&&e==='AC'?.27:.5;return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+(off?'#9a4c35':'#52695e')+'" stroke-width="'+(off?'2.5':'3.2')+'"'+(off?' stroke-dasharray="6 6"':'')+'/>'+(off?'<g transform="translate('+(a[0]+t*(b[0]-a[0]))+' '+(a[1]+t*(b[1]-a[1]))+')"><circle r="9" fill="#fff9f1"/><path d="M-5 -5L5 5M5 -5L-5 5" stroke="#91452e" stroke-width="2.5"/></g>':'');}).join('');
 const nodes=ids.map(id=>{const [x,y]=pos(id),active=front.includes(id),old=visited.includes(id);return '<g transform="translate('+x+' '+y+')">'+(active?'<circle r="19" fill="none" stroke="#8c581b" stroke-width="2.25"/>':'')+'<circle r="14" fill="'+(active?'#f8df9e':old?'#d7e9db':'#fff')+'" stroke="'+(old||active?'#2b6451':'#5e7067')+'" stroke-width="'+(old||active?'2.6':'1.7')+'"/><text text-anchor="middle" y="5.5" fill="#183e30" font-family="system-ui,sans-serif" font-weight="700" font-size="16">'+id+'</text></g>';}).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 326 195" role="img" aria-label="'+(cross?'交叉排法':'展開排法')+'；'+(closed==='none'?'全開':'封閉 '+closed)+'；可用邊 '+roads.filter(x=>x!==closed).join('、')+(front.length?'；本圈 '+front.join('、'):'')+'"><rect width="326" height="195" rx="12" fill="#f4f7f0"/>'+lines+nodes+'</svg>';}
