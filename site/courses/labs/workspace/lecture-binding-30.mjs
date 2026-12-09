import {ink,label,svg,wire} from './svg.mjs';
export const ops30=[[1,1,'×'],[2,1,'×'],[10,1,'+'],[3,2,'×'],[6,2,'×'],[11,2,'<'],[4,3,'−'],[7,3,'×'],[8,3,'×'],[5,4,'−'],[9,4,'+']];
export const dfg30=[['z1',1,3],['z2',2,3],['z3',3,4],['z4',6,7],['z5',4,5],['z6',7,5],['z7',8,9]];
export const loop30=[['u',5,[2,4,8]],['y',9,[6,9]],['x',10,[1,10]]];
// 1–4 name the four circular boundaries. 4→1 is a real arc.
export const spans30={x:[1,2,3,4],y:[1,2,3,4],u:[4,1,2],z1:[1],z2:[1],z3:[2],z4:[2],z5:[3],z6:[3],z7:[3]};
export const ids30=Object.keys(spans30);
export const edges30=ids30.flatMap((a,i)=>ids30.slice(i+1).filter(b=>spans30[a].some(t=>spans30[b].includes(t))).map(b=>[a,b]));
export const registers30=[['x'],['y'],['u','z5'],['z1','z3','z6'],['z2','z4','z7']];
const c=(x,y,t,a='')=>label(x,y,t,'text-anchor="middle" '+a);
const hot='#963e23', muted='#94a69d';
const title=t=>label(13,24,t,'font-size="18" font-weight="700"');
const action=(key,selected,on)=>on?'role="button" tabindex="0" aria-label="選取 '+key+'" aria-pressed="'+(key===selected)+'" data-view-action="id" data-view-value="'+key+'"':'';
const wrap=(w,h,t,body,on)=>svg(w,h,t,(on?'<style>[data-view-action]:focus-visible rect,[data-view-action]:focus-visible circle{stroke:#943e23;stroke-width:3}</style>':'')+body).replace('role="img"',on?'role="group"':'role="img"');
const box=(x,y,w,h,active=false)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+(active?'#f4dabc':'#edf2ea')+'" stroke="'+ink+'"/>';
const token=(k,x,y,id,on)=>'<g '+action(k,id,on)+'>'+box(x-17,y-12,34,24,k===id)+c(x,y+5,k)+'</g>';
const arrowDefs='<defs><marker id="l12-loop-arr" orient="auto" markerWidth="6" markerHeight="6" refX="5.5" refY="3"><path d="M0 0L6 3L0 6Z" fill="'+ink+'"/></marker></defs>';
function source({id},on){
 const name='L12 p.30｜一輪運算與跨輪資料流';
 const pos={1:[110,86],2:[201,86],10:[535,86],3:[156,150],6:[348,150],11:[535,150],4:[182,214],7:[316,214],8:[426,214],5:[237,278],9:[426,278]};
 let body=title(name)+arrowDefs;
 for(let t=1;t<=4;t++){const y=86+(t-1)*64;body+=label(10,y+4,'T'+t)+wire('M38 '+y+'H565',muted,'opacity=".4"');}
 const marker=' marker-end="url(#l12-loop-arr)"';
 for(const [k,a,b] of dfg30){
  const [x,y]=pos[a],[u,v]=pos[b];
  body+=wire('M'+x+' '+(y+15)+'L'+u+' '+(v-15),k===id?hot:ink,'data-dfg-value="'+k+'" data-source="'+a+'" data-target="'+b+'"'+marker)+token(k,(x+u)/2,(y+v)/2,id,on);
 }
 body+=wire('M535 101V134',ink,'data-branch="v10-v11"'+marker)+
  wire('M555 92L569 101',ink,'data-return="v10-x"'+marker)+label(571,110,'x','font-size="12"')+
  wire('M535 165V188',ink,'data-output="v11-c"'+marker)+c(535,203,'c');
 for(const [input,n,side] of [['3',1,-1],['dx',2,1],['3',6,-1],['dx',7,1],['dx',8,1],['dx',10,1],['a',11,1]]){
  const [x,y]=pos[n],startX=x+side*(n===7?63:n===11?38:39),startY=n===7?y-3:y-(n===11?22:29),endX=x+side*(n===7?24:15),endY=n===7?y-3:y-14;
  body+=c(startX,startY-4,input,'font-size="12"')+wire('M'+startX+' '+startY+'L'+endX+' '+endY,ink,'data-external-input="'+input+'-v'+n+'"'+marker);
 }
 for(const [n,output] of [[5,'u'],[9,'y']]){
  const [x,y]=pos[n]; body+=wire('M'+x+' '+(y+15)+'v12',ink,'data-return="v'+n+'-'+output+'"'+marker)+label(x+5,y+24,output,'font-size="12"');
 }
 for(const [n,,operator] of ops30){const [x,y]=pos[n];body+=box(x-23,y-14,46,28)+c(x,y+5,'v'+n+' '+operator);}
 body+=label(12,331,'跨輪回送（虛線）：左側本輪，右側下一輪','font-weight="700"');
 loop30.forEach(([k,a,bs],i)=>{
  const y=360+i*58,color=k===id?hot:ink;
  body+=box(12,y-12,50,24)+c(37,y+5,'v'+a)+wire('M62 '+y+'H239',color,'stroke-dasharray="5 4"')+token(k,116,y,id,on);
  bs.forEach((b,j)=>{
   const offset=(j-(bs.length-1)/2)*17, yy=y+offset;
   body+=wire('M239 '+y+'V'+yy+'H404',color,'data-loop-value="'+k+'" data-source="'+a+'" data-target="'+b+'" stroke-dasharray="5 4"'+marker)+box(408,yy-8,51,16)+c(433,yy+4,'v'+b,'font-size="11"');
  });
 });
 return wrap(582,506,name,body,on);
}
const get=(x,y,r,i)=>{const a=(i-1)*Math.PI/2-Math.PI/2;return [x+Math.cos(a)*r,y+Math.sin(a)*r];};
const path=(r,n)=>{const [x,y]=get(224,188,r,n),[a,b]=get(224,188,r,n+1);return 'M'+x+' '+y+' A'+r+' '+r+' 0 0 1 '+a+' '+b;};
function circular({id},on){
 const name='L12 p.31｜循環存活區間';
 let body=title(name);
 for(let t=1;t<=4;t++){
  const [x,y]=get(224,188,127,t),[u,v]=get(224,188,144,t);
  body+=wire('M224 188L'+x+' '+y,muted,'stroke-dasharray="3 4"')+c(u,v+5,'T'+t);
 }
 ids30.forEach((k,i)=>{
  const selected=id===k, radius=29+9*i;
  for(const n of spans30[k])body+=wire(path(radius,n),selected?hot:i%2===0?'#256458':'#586774','data-value="'+k+'" data-arc="'+n+'" style="stroke-width:'+(selected?6:3.5)+'"');
  const lx=404+(i>4?79:0),ly=107+(i%5)*33;
  body+=token(k,lx,ly,id,on);
 });
 body+=label(12,359,'x／y 為整圈；u 從 T4 跨過 T1，至 T3 停止。')+
 label(12,384,'同時存活的值才衝突；弧的終點不屬於該值。');
 return wrap(582,408,name,body,on);
}
function conflict({id},on){
 const name='L12 p.31｜循環存活的衝突圖（26 條）';
 const phase=n=>get(218,189,121,1+n*.4);
 const xy=Object.fromEntries(ids30.map((k,i)=>[k,phase(i)]));
 let body=title(name);
 for(const [a,b] of edges30){
  const [x,y]=xy[a],[u,v]=xy[b],active=id===a||id===b;
  body+=wire('M'+x+' '+y+'L'+u+' '+v,active?hot:muted,'data-conflict-edge="'+a+'-'+b+'"'+(active?' style="stroke-width:2.4"':' opacity=".55"'));
 }
 for(const [k,[x,y]] of Object.entries(xy))body+=token(k,x,y,id,on);
 body+=label(387,77,'五顆的可行分組','font-weight="700"');
 registers30.forEach((row,i)=>{body+=label(387,107+i*32,'R'+(i+1)+'：'+row.join('、'));});
 return wrap(582,371,name,body+label(13,352,'選取某個值：粗線標示和它不能共用的值。'),on);
}
export function binding30(state,controls){
 const {id}=state;
 const neighbors=edges30.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]);
 const parts=[['source','資料流','l12-30-register-loop-source.svg',source],['circle','循環存活','l12-31-register-circle.svg',circular],['conflict','衝突圖','l12-31-register-conflicts.svg',conflict]];
 return {controls,note:id+' 與 '+neighbors.join('、')+' 同時存活，不能共用暫存器。',
 views:parts.map(([n,label,,draw])=>({id:'binding-loop-'+n,label,graphic:draw(state,true)})),
 exports:parts.map(([,label,name,draw])=>({label:'匯出'+label,name,content:()=>draw(state,false)}))};
}
