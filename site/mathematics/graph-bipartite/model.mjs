export const IDs=['A','B','C','D','E'];
export const events={A:'攝影',B:'編曲',C:'戲劇',D:'剪輯',E:'燈光'};
export const scenarios={one:['AB','BC','CD','AD','DE'],two:['AB','BC','CD','DE','AE'],three:['AB','CD','CE','DE']};
export const key=(u,v)=>[u,v].sort().join('');
const names={one:'清單一',two:'清單二',three:'清單三'},xy={A:[35,78],B:[104,30],C:[218,30],D:[290,100],E:[149,156]};
export function solve(vs,edges){
 const color={},parent={};for(const root of vs){if(color[root])continue;color[root]='am';parent[root]=null;const q=[root];
 for(let i=0;i<q.length;i++){const u=q[i];for(const v of vs){if(!edges.includes(key(u,v)))continue;
 if(!color[v]){color[v]=color[u]==='am'?'pm':'am';parent[v]=u;q.push(v);}else if(color[v]===color[u]){
 const up=x=>{let s=[];for(let k=x;k!==null;k=parent[k])s.push(k);return s;},a=up(u),b=up(v),z=a.find(k=>b.includes(k));
 return {possible:false,cycle:[...a.slice(0,a.indexOf(z)+1),...b.slice(0,b.indexOf(z)).reverse(),u]};}}}}
 return {possible:true,color};}
export function conflicts(edges,plan){return edges.filter(([u,v])=>plan[u]&&plan[u]===plan[v]);}
export function diagram(id,plan={},marked=[]){
 const es=scenarios[id];if(!es)throw Error('unknown case');let s='<rect width="330" height="184" rx="10" fill="#f4f7ef"/>';
 for(const e of es){const [a,b]=[...e].map(v=>xy[v]),attrs='x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"',bold=marked.includes(e);s+='<line '+attrs+' stroke="'+(bold?'#8b4127':'#67796f')+'" stroke-width="'+(bold?7:3.2)+'"/>';if(bold)s+='<line '+attrs+' stroke="#fff4d6" stroke-width="1.6"/>';}
 const groups=[];for(const v of IDs){const [x,y]=xy[v],c=plan[v],am=c==='am',pm=c==='pm',tag=am?'上':pm?'下':'';if(tag)groups.push(v+tag);
 s+='<g transform="translate('+x+' '+y+')">'+(pm?'<rect x="-17" y="-17" width="34" height="34" rx="4" fill="#f8e0ae" stroke="#805a2b" stroke-width="2"/>':'<circle r="17" fill="'+(am?'#d9e9df':'#fff')+'" stroke="'+(am?'#265844':'#657a6b')+'" stroke-width="2"/>')+'<text text-anchor="middle" y="'+(tag?0:5)+'" font-family="system-ui,sans-serif" font-size="16" font-weight="700" fill="#183e30">'+v+'</text>'+(tag?'<text text-anchor="middle" y="12" font-family="system-ui,sans-serif" font-size="11" fill="#183e30">'+tag+'</text>':'')+'</g>';}
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 184" role="img" aria-label="'+names[id]+'；衝突邊 '+es.join('、')+(groups.length?'；時段 '+groups.join('、'):'；尚未填時段')+(marked.length?'；雙線 '+marked.join('、'):'')+'">'+s+'</svg>';}
export const cycleEdges=cycle=>cycle.slice(1).map((v,i)=>key(cycle[i],v));
