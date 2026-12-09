export const sites=['A','B','C','D','E'], base=['AB','AC','BC','CD','DE'];
export const positions={A:[28,106],B:[82,35],C:[143,106],D:[225,35],E:[302,106]};
export const key=(a,b)=>[a,b].sort().join('');
export function route(vertices,edges,start,end){
 const seen=new Set([start]),q=[[start]];for(let i=0;i<q.length;i++){const path=q[i],u=path.at(-1);if(u===end)return path;for(const v of vertices)if(!seen.has(v)&&edges.includes(key(u,v))){seen.add(v);q.push([...path,v]);}}
 return [];
}
export function components(vertices,edges){const left=new Set(vertices),sets=[];for(const v of vertices)if(left.has(v)){const component=vertices.filter(u=>route(vertices,edges,v,u).length);component.forEach(u=>left.delete(u));sets.push(component);}return sets;}
export function trial(extra,closed){
 if(!['original','added'].includes(extra)||!['AC','CD','DE'].includes(closed))throw Error('unknown trial');
 const edges=extra==='added'?[...base,'CE']:base,open=edges.filter(e=>e!==closed),[u,v]=closed,detour=route(sites,open,u,v),parts=components(sites,open);
 return {edges,open,closed,detour,parts,bridge:!detour.length};
}
const coord=(x,y)=>'x1="'+x[0]+'" y1="'+x[1]+'" x2="'+y[0]+'" y2="'+y[1]+'"';
export function drawing(extra='original',closed='CD',phase='before',work={}){
 const {edges,detour,parts,bridge}=trial(extra,closed),cut=phase!=='before',show=phase==='evidence';const actual=work.walk?.length?work.walk:show?detour:[],witness=actual.slice(1).map((v,i)=>key(v,actual[i]));const checked=work.reach||[];
 const label=(extra==='added'?'增建 CE':'原校園')+'；'+(cut?'已封 '+closed:'所有步道開放')+(show?(bridge?'；分量 '+parts.map(p=>p.join('、')).join(' 與 '):'；替代走法 '+actual.join('、')):actual.length?'；你的走法 '+actual.join('、'):checked.length?'；你所圈的點 '+checked.join('、'):'');
 let contents='<rect width="330" height="141" rx="10" fill="#f4f7ef"/>';
 for(const edge of edges){const [p,q]=[...edge].map(v=>positions[v]),off=cut&&closed===edge,w=witness.includes(edge);contents+='<line '+coord(p,q)+' stroke="'+(off?'#97503b':w?'#215d48':'#77867c')+'" stroke-width="'+(w?8:3.2)+'"'+(off?' stroke-dasharray="6 5"':'')+'/>';if(w)contents+='<line '+coord(p,q)+' stroke="#f7efc9" stroke-width="1.6"/>';if(off){const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;contents+='<g transform="translate('+x+' '+y+')"><circle r="9" fill="#fff9f0"/><path d="M-4 -4L4 4M4 -4L-4 4" fill="none" stroke="#925036" stroke-width="2.5"/></g>';}}
 for(const id of sites){const [x,y]=positions[id],square=show&&bridge&&parts[1].includes(id);contents+='<g transform="translate('+x+' '+y+')"'+(work.interactive?' data-place="'+id+'" style="cursor:pointer"':'')+'>'+(!show&&!actual.length&&checked.includes(id)?'<circle r="17" fill="none" stroke="#945c24" stroke-width="2"/>':'')+(square?'<rect x="-13" y="-13" width="26" height="26" rx="3" fill="#fae6bd" stroke="#845922" stroke-width="2"/>':'<circle r="13" fill="#fff" stroke="#3c6554" stroke-width="2"/>')+'<text text-anchor="middle" y="5" font-family="system-ui,sans-serif" font-size="15" font-weight="700" fill="#193e31">'+id+'</text>'+(work.interactive?'<circle r="25" fill="transparent" pointer-events="all"/>':'')+'</g>';}
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 141" role="img" aria-label="'+label+'">'+contents+'</svg>';
}
