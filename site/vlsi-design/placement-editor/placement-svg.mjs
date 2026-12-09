import {cols,rows,nets,key,point,measure} from './model.mjs';

export const pitch=49,left=38,top=32,width=566,height=338;
const shades=['#2b6596','#087451','#995a26','#6e5590'];
export const center=(x,y)=>[left+(x+.5)*pitch,top+(y+.5)*pitch];
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function svgBody(state,{blocked,capacity,selected,mode,routeActive},editable) {
  let tiles='';
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    const i=key(x,y);
    tiles+=`<rect x="${left+x*pitch}" y="${top+y*pitch}" width="${pitch}" height="${pitch}" fill="${blocked.has(i)?'#e1e6e2':'transparent'}" stroke="#bccbc4"${editable?' data-tile="'+i+'"':''}/>`;
    if(blocked.has(i)) {
      const [cx,cy]=center(x,y);
      tiles+=`<path d="M${cx-10} ${cy-10}l20 20m0 -20l-20 20" stroke="#60736c" fill="none" pointer-events="none"/>`;
    }
  }
  const coords=i=>{const p=point(i);return center(p.x,p.y).join(',');};
  const routes=state.routes.map((path,i)=>path.length
    ?`<polyline points="${path.map(coords).join(' ')}" stroke="${shades[i]}" stroke-width="${i===state.routes.length-1?4:3}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    :'').join('');
  const legend=state.routes.map((path,i)=>
    `<text x="${left+i*123}" y="21" font-size="17" font-weight="bold" fill="${path.length?shades[i]:'#a53522'}">${nets[i].join('–')}${path.length?'':' ×'}</text>`).join('');
  const overflow=state.overflow.map(([edge,n])=>{
    const [a,b]=edge.split('-').map(Number), p=point(a), q=point(b),[x,y]=center((p.x+q.x)/2,(p.y+q.y)/2);
    return `<line x1="${coords(a).split(',')[0]}" y1="${coords(a).split(',')[1]}" x2="${coords(b).split(',')[0]}" y2="${coords(b).split(',')[1]}" stroke="#a53522" stroke-width="5" stroke-dasharray="5 4"/><text x="${x}" y="${y-7}" fill="#a53522" stroke="#fff" stroke-width="3" paint-order="stroke" text-anchor="middle" font-weight="bold">${n}/${capacity}</text>`;
  }).join('');
  const guide=state.routes.length||routeActive?'':nets.map(([a,b])=>{
    const p=state.cells.find(n=>n.id===a),q=state.cells.find(n=>n.id===b);
    const [x,y]=center(p.x,p.y), [nx,ny]=center(q.x,q.y);
    return `<line x1="${x}" y1="${y}" x2="${nx}" y2="${ny}" stroke="#587d75" opacity=".65" stroke-dasharray="5 5"/>`;
  }).join('');
  let markers='';
  const groups=new Map();
  for(const n of state.cells) {
    const i=key(n.x,n.y);
    if(!groups.has(i)) groups.set(i,[]);
    groups.get(i).push(n);
  }
  for(const occupied of groups.values()) {
    for(const [i,n] of occupied.entries()) {
      const [x,y]=center(n.x,n.y);
      const renderX=occupied.length>1?x+(i-(occupied.length-1)/2)*13:x;
      const renderY=occupied.length>1?y+(i-(occupied.length-1)/2)*11:y;
      const active=selected===n.id&&editable&&mode==='move';
      const fill=n.fixed?'#334a50':occupied.length>1?'#b34a31':active?'#0e6458':'#1c746a';
      // Every later rectangle is shifted down and right. The 11-unit top strip stays exposed.
      const behind=i<occupied.length-1;
      markers+=`<g${editable&&!n.fixed?' data-cell="'+n.id+'"':''} aria-label="${n.id}${n.fixed?' fixed':''}"><rect x="${renderX-19}" y="${renderY-13}" width="38" height="26" rx="3" fill="${fill}" stroke="${active?'#f3aa62':'#fff'}" stroke-width="${active?3:1}"/><text x="${renderX}" y="${renderY+(behind?-3:5)}" text-anchor="middle" fill="white" font-size="${behind||n.fixed?12:16}" font-weight="bold" pointer-events="none">${n.id}</text></g>`;
    }
  }
  if(state.move && state.move.dist) {
    const [x,y]=center(state.move.old.x,state.move.old.y);
    markers+=`<rect x="${x-21}" y="${y-15}" width="42" height="30" rx="3" fill="none" stroke="#b35c30" stroke-dasharray="4 3" stroke-width="2" pointer-events="none"/>`;
  }
  return `<g font-family="Arial,sans-serif"><g>${tiles}</g><g pointer-events="none">${legend}${guide}${routes}${overflow}</g>${markers}</g>`;
}

export function placementFigure(state,options,editable=false) {
  const {blocked,capacity,showRoutingStats=true}=options;
  const m=measure(state.cells,blocked);
  const routing=showRoutingStats?` · Overflow ${state.totalOverflow} (capacity ${capacity})`:'';
  const footer=editable?'':`<text x="38" y="353" fill="#253e45" font-size="15" font-family="Arial,sans-serif">HPWL ${m.hpwl} · Overlap pairs ${m.overlap} · Blocked cells ${m.forbidden}${routing}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${editable?height:368}" role="${editable?'group':'img'}" aria-label="Placement and routing grid"><title>Placement and routing grid</title>${svgBody(state,options,editable)}${footer}</svg>`;
}
function movementArrows(before,after) {
  const destinations=new Map(after.cells.map(n=>[n.id,n]));
  const lanes=new Map();
  return before.cells.filter(n=>!n.fixed).map(n=>{
    const target=destinations.get(n.id);
    if(n.x===target.x&&n.y===target.y) return '';
    const origin=key(n.x,n.y),lane=lanes.get(origin)||0;
    lanes.set(origin,lane+1);
    const [x,y]=center(n.x,n.y),[tx,ty]=center(target.x,target.y);
    const dx=tx-x,dy=ty-y,length=Math.hypot(dx,dy);
    const ux=dx/length,uy=dy/length,nx=-uy,ny=ux;
    const offset=41.5+lane*15;
    const fits=(vx,vy)=>[x+vx,tx+vx].every(v=>v>=left+4&&v<=left+cols*pitch-4)&&
      [y+vy,ty+vy].every(v=>v>=top+4&&v<=top+rows*pitch-4);
    const side=fits(nx*offset,ny*offset)?1:-1;
    const ox=nx*offset*side,oy=ny*offset*side;
    const x0=x+ox,y0=y+oy,x1=tx+ox,y1=ty+oy;
    const backX=x1-8*ux,backY=y1-8*uy;
    const lx=x0+dx/2+10*nx*side,ly=y0+dy/2+10*ny*side;
    return `<g aria-label="${n.id}: [${n.x},${n.y}] to [${target.x},${target.y}]" font-family="Arial,sans-serif" fill="#9d3324"><path d="M${x0} ${y0}L${x1} ${y1}M${backX+5*nx} ${backY+5*ny}L${x1} ${y1}L${backX-5*nx} ${backY-5*ny}" fill="none" stroke="#9d3324" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><text x="${lx}" y="${ly+5}" font-size="15" font-weight="bold" text-anchor="middle" stroke="#fff" stroke-width="3" paint-order="stroke">${n.id}</text></g>`;
  }).join('');
}
export function placementComparison(before,after,{legal,step,finished,...options}) {
  const {blocked}=options;
  const title=legal?'Before legalization':'Before routing';
  const afterTitle=legal&&finished?'After legalization':'Step '+step;
  const panel=(state,x,heading,arrows='')=>{
    const m=measure(state.cells,blocked);
    const overflow=legal?'':' · Overflow '+state.totalOverflow;
    return `<g transform="translate(${x} 31)"><text x="38" y="-4" font-size="16" font-family="Arial,sans-serif" fill="#253e45">${escape(heading)}</text>${svgBody(state,options,false)}${arrows}<text x="38" y="352" font-size="15" font-family="Arial,sans-serif" fill="#253e45">HPWL ${m.hpwl} · Overlap pairs ${m.overlap}${overflow}</text></g>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${2*width} 392" role="img"><title>Before and current step</title>${panel(before,0,title,legal?movementArrows(before,after):'')}${panel(after,width,afterTitle)}</svg>`;
}
