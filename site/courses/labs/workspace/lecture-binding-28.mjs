import {ink,label,svg,wire} from './svg.mjs';
export const values28=[
 ['z1','v1','v3',1,2,'R1'],['z2','v2','v3',1,2,'R2'],
 ['z3','v3','v4',2,3,'R1'],['z4','v6','v7',2,3,'R2'],
 ['z5','v4','v5',3,4,'R1'],['z6','v7','v5',3,4,'R2']
];
export const ids28=values28.map(([id])=>id);
export const edges28=values28.flatMap(([a,,,s,e],i)=>values28.slice(i+1).filter(([, , ,t,f])=>Math.max(s,t)<Math.min(e,f)).map(([b])=>[a,b]));
const center=(x,y,v,attrs='')=>label(x,y,v,'text-anchor="middle" '+attrs);
const title=(v)=>label(14,25,v,'font-size="19" font-weight="700"');
const hot='#8f3f22',guide='#a3b6ac', pale='#f0e2cf';
const attr=(id,picked,on)=>on?'role="button" tabindex="0" aria-label="值 '+id+'" aria-pressed="'+(id===picked)+'" data-view-action="id" data-view-value="'+id+'"':'';
const box=(x,y,w,h,fill='#e5efe8')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+fill+'" stroke="'+ink+'"/>';
const wrap=(w,h,t,body,on)=>svg(w,h,t,(on?'<style>[data-view-action]:focus-visible rect,[data-view-action]:focus-visible circle{stroke:#8f3f22;stroke-width:3}</style>':'')+body).replace('role="img"',on?'role="group"':'role="img"');
function dfg({id,example},on){
 const name=example===37?'資料相依圖：箭頭標示要傳送的資料':'資料相依圖：箭頭標示要保留的值';
 const xs={v1:[180,70],v2:[320,70],v3:[250,137],v6:[461,137],v4:[250,204],v7:[461,204],v5:[358,271]};
 let body=title(name)+'<defs><marker id="l12-p28-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="'+ink+'"/></marker></defs>';
 for(let t=1;t<=4;t++){const y=70+(t-1)*67;body+=label(14,y+5,'T'+t)+wire('M48 '+y+'H560',guide,'opacity=".55"');}
 for(const [k,a,b] of values28){
  const [x,y]=xs[a],[u,v]=xs[b],color=k===id?hot:ink;
  const xx=(x+u)/2,yy=(y+v)/2;
  body+=wire('M'+x+' '+(y+16)+'L'+u+' '+(v-17),color,'data-dfg-value="'+k+'" data-source="'+a+'" data-target="'+b+'" marker-end="url(#l12-p28-arrow)"'+(k===id?' style="stroke-width:3"':''));
  body+='<g '+attr(k,id,on)+'>'+box(xx-17,yy-12,34,24,k===id?pale:'#fffdf7')+center(xx,yy+5,k)+'</g>';
 }
 for(const [k,[x,y]] of Object.entries(xs))body+=box(x-29,y-15,58,30)+center(x,y+5,k+(['v4','v5'].includes(k)?' −':' ×'));
 return wrap(578,322,name,body+label(14,311,example===37?'同一拍只標運算位置；z₁–z₆ 是跨拍傳輸。':'同一拍只標運算位置；z₁–z₆ 是跨拍保留的值。'),on);
}
function lifetime({id},on){
 const name='存活區間與暫存器共用',left=170,step=121;
 let body=title(name)+label(14,49,'先讀舊值，再寫新值；區間右端不算重疊。');
 for(let t=1;t<=4;t++){
  const x=left+step*(t-1); body+=center(x,72,'T'+t)+wire('M'+x+' 77V251',guide,'opacity=".75"');
 }
 for(const [k,,,a,b,r] of values28){
  const y=r==='R1'?103:167, x=left+(a-1)*step;
  body+='<g '+attr(k,id,on)+' data-start="'+a+'" data-end="'+b+'" data-register="'+r+'">'+box(x+1,y,step-2,37,k===id?pale:'#e5efe8')+center(x+step/2,y+24,k+' ['+a+', '+b+')')+'</g>';
 }
 body+=label(14,128,'R1：z1、z3、z5')+label(14,192,'R2：z2、z4、z6')+
 label(14,271,'每段最多同時保留兩個值，所以至少兩顆；上圖兩顆已足夠。');
 return wrap(578,292,name,body,on);
}
function conflict({id,example},on){
 const name=example===37?'匯流排衝突圖：同時段傳輸才連線':'值的衝突圖：有重疊才連線';
 const xy=Object.fromEntries(values28.map(([k],i)=>[k,[105+177*Math.floor(i/2),i%2===0?90:181]]));
 let body=title(name);
 for(const [a,b] of edges28){
  const [x,y]=xy[a],[u,v]=xy[b],color=id===a||id===b?hot:ink;
  body+=wire('M'+x+' '+(y+18)+'L'+u+' '+(v-18),color,'data-conflict-edge="'+a+'-'+b+'"'+(color===hot?' style="stroke-width:3"':''));
 }
 for(const [n,[x,y]] of Object.entries(xy))body+='<g '+attr(n,id,on)+'><circle cx="'+x+'" cy="'+y+'" r="18" fill="'+(n===id?pale:'#e5efe8')+'" stroke="'+ink+'"/>'+center(x,y+5,n)+'</g>';
 return wrap(578,228,name,body+label(14,219,'無向線表示不能共用，不是運算之間的資料流。'),on);
}
export function binding28(state,controls){
 const {id}=state;
 const [k,a,b,t,u,r]=values28.find(([z])=>z===id)??values28[0];
 const figs=[['source-dfg','資料相依',dfg],['lifetime','存活區間',lifetime],['conflict','暫存器衝突',conflict]];
 return {controls,note:k+'：'+a+' 產生，'+b+' 讀取，存活 ['+t+', '+u+')，放在 '+r+'。',
 views:figs.map(([n,label,draw])=>({id:'binding-'+n,label,graphic:draw(state,true)})),
 exports:figs.map(([n,label,draw])=>({label:'匯出'+label,name:'l12-28-binding-'+n+'.svg',content:()=>draw(state,false)}))};
}

export function binding37(state,controls){
 const selected=state.id, route=state.buses===1?1:2;
 const groups=Array.from({length:3},(_,i)=>values28.filter(([,,,a,b])=>a===i+1&&b===i+2));
 const current=values28.find(([id])=>id===selected)||values28[0];
 const draw=(state,on)=>{
 const name='各時段要傳的資料與匯流排', start=174,w=120;
 let body=title(name);
 for(const [i,pair] of groups.entries()){
  for(const [j,[k,,,a,b]] of pair.entries()){
   const x=start+i*w,y=92+60*j, excluded=route===1&&j===1;
   body+='<g '+attr(k,selected,on)+' data-transfer="'+k+'" data-window="'+a+'-'+b+'" data-bus="'+(excluded?'none':j+1)+'">'+box(x+1,y,w-2,37,k===selected?pale:excluded?'#f5f3ef':'#e5efe8')+center(x+w/2,y+24,k+'｜T'+a+'→T'+b)+'</g>';
  }
 }
 body+=label(14,117,'匯流排 1')+label(14,177,route===1?'這三筆未傳送':'匯流排 2')+label(14,224,route===1?'每段只送一筆，最多送三筆。':'每段送兩筆，六筆都能送出。');
 return wrap(578,248,name,body,on);
 };
 const figs=[['source-dfg','資料相依',dfg],['transfer','傳輸時段',draw],['conflict','匯流排衝突',conflict]];
 const [k,a,b,t,u]=current;
 return {controls:[...controls,{key:'buses',label:'匯流排數',kind:'select',value:route,options:[{value:1,label:'1 條'},{value:2,label:'2 條'}]}],note:k+'：'+a+'→'+b+'，T'+t+'→'+u+'。',
 views:figs.map(([n,label,render])=>({id:'binding-'+n,label,graphic:render(state,true)})),
 exports:figs.map(([n,label,render])=>({label:'匯出'+label,name:'l12-37-bus-'+n+'.svg',content:()=>render(state,false)}))};
}
