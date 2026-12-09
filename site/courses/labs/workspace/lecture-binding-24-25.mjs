import {ink,label,svg,wire} from './svg.mjs';
export const conflicts={24:[['a','2'],['2','3'],['3','4'],['4','a']],25:[['a','c'],['c','b'],['b','d'],['d','a']]};
export const branchEdges=[['BR','c-top',true],['BR','d-top',true],['c-top','c',false],['d-top','d',false],['c','c-end',false],['d','d-end',false],['c-end','join',true],['d-end','join',true]];
export const ids=example=>example===24?['a','2','3','4']:['a','b','c','d'];
const center=(x,y,v)=>label(x,y,v,'text-anchor="middle"');
const title=(x,y,v)=>label(x,y,v,'font-size="17" font-weight="bold"');
const attr=(key,selected,on)=>on?'role="button" tabindex="0" aria-label="運算 '+key+'" aria-pressed="'+(key===selected)+'" data-view-action="id" data-view-value="'+key+'"':'';
const hot='#a25324',quiet='#adbbb2';
function edge(a,b,xy,extra,color=ink){return wire('M'+xy[a][0]+' '+xy[a][1]+'L'+xy[b][0]+' '+xy[b][1],color,extra);}
function node(id,[x,y],selected,on){
 return '<g '+attr(id,selected,on)+'><circle cx="'+x+'" cy="'+y+'" r="15" fill="'+(id===selected?'#f5d8b4':'#ecf1e9')+'" stroke="'+ink+'"/>'+center(x,y+5,id)+'</g>';
}
function graph(example,selected,on){
 const p=example===24?{a:[450,117],2:[553,117],3:[553,220],4:[450,220]}:{a:[500,93],c:[440,166],d:[560,166],b:[500,239]};
 return title(408,34,'不能共用：無向衝突圖')+
 conflicts[example].map(([a,b])=>edge(a,b,p,'data-conflict-edge="'+a+'-'+b+'"',selected===a||selected===b?hot:ink)).join('')+
 ids(example).map(n=>node(n,p[n],selected,on)).join('')+
 label(410,example===24?274:289,example===24?'沒有 a–3，也沒有 2–4。':'沒有 a–b，也沒有 c–d。');
}
const box=(x,y,w,h,fill='#fffaf2')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+fill+'" stroke="'+ink+'"/>';
function calls(selected,on){
 let out=title(14,34,'兩次呼叫 a：各自展開 +、×');
 const times=[64,110,156,202,248,294,340];
 for(const [i,y] of times.entries())out+=wire('M48 '+y+'H380',quiet,'stroke-dasharray="2 4"')+label(12,y+5,'T'+(i+1));
 for(const [i,y] of [72,255].entries()){
  out+='<g '+attr('a',selected,on)+' data-call="'+(i+1)+'">'+box(63,y,105,75,selected==='a'?'#f5d8b4':'#e4eee6')+
   label(70,y+16,'a（'+(i+1)+'）')+label(111,y+38,'a +')+label(111,y+62,'a ×')+
   wire('M137 '+(y+39)+'v12',ink,'data-call-order="plus-times" marker-end="url(#l12-call-arrow)"')+'</g>';
 }
 for(const [n,x,y,h] of [['2',185,128,49],['3',255,161,54],['4',185,200,50]])
  out+='<g '+attr(n,selected,on)+'>'+box(x,y,49,h,n===selected?'#f5d8b4':'#f9eedf')+center(x+24,y+22,n+' ×')+'</g>';
 return out+label(13,366,'時間線只示先後；右圖的邊按講義保留。');
}
const markers=id=>'<defs><marker id="'+id+'" markerWidth="7" markerHeight="7" refX="5.8" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="'+ink+'"/></marker></defs>';
function branch(selected,on){
 const p={a:[85,108],b:[85,241],BR:[170,91],'c-top':[257,91],'d-top':[335,91],c:[257,150],d:[335,150],'c-end':[257,209],'d-end':[335,209],join:[170,242]};
 let out=title(14,34,'分支控制：c 或 d')+markers('l12-branch-arrow');
 for(const [i,y] of [85,140,195,250].entries())out+=wire('M47 '+y+'H380',quiet,'stroke-dasharray="2 4"')+label(12,y+5,'T'+(i+1));
 for(const [a,b,dashed] of branchEdges){
  const [x,y]=p[a],[u,v]=p[b],len=Math.hypot(u-x,v-y),dx=(u-x)/len,dy=(v-y)/len;
  let path='M'+(x+18*dx)+' '+(y+18*dy)+'L'+(u-20*dx)+' '+(v-20*dy);
  if(a==='BR'&&b==='d-top')path='M170 73Q250 48 335 73';
  if(a==='d-end'&&b==='join')path='M335 223Q335 281 188 249';
  out+=wire(path,ink,'data-control-edge="'+a+'-'+b+'" marker-end="url(#l12-branch-arrow)"'+(dashed?' stroke-dasharray="5 4"':''));
 }
 for(const [n,[x,y]] of Object.entries(p)){
  if(n==="a"||n==="b")out+='<g '+attr(n,selected,on)+' data-range="'+(n==="a"?"T1-T2":"T3-T4")+'">'+box(x-16,n==="a"?79:185,32,61,n===selected?"#f5d8b4":"#ecf1e9")+center(x,n==="a"?114:220,n)+'</g>';
  else if(ids(25).includes(n))out+=node(n,[x,y],selected,on);
  else out+=box(x-17,y-12,34,24,'#faf7ef')+center(x,y+5,n==='BR'?'BR':'NOP');
 }
 return out+label(14,288,'虛線：分支控制；實線：各分支內的先後。');
}
export function binding24to25(state,controls){
 const {example,id}=state;
 const isCalls=example===24, key=isCalls?'multiple-calls':'branch';
 const name=isCalls?'多次呼叫的衝突':'條件分支的衝突';
 const draw=on=>svg(610,isCalls?379:304,name,(isCalls?markers('l12-call-arrow')+calls(id,on):branch(id,on))+
  wire('M394 44V275',quiet)+graph(example,id,on)).replace('role="img"',on?'role="group"':'role="img"');
 const others=conflicts[example].flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]);
 return {controls,note:'選取 '+id+'；按原講義，與 '+others.join('、')+' 不能共用。'+(isCalls?'a 的兩次呼叫仍是同一個衝突圖節點。':'c、d 在互斥分支，不畫衝突邊。'),views:[{id:'binding-'+key,label:name,graphic:draw(true)}],exports:[{label:'匯出 SVG',name:'l12-'+example+'-binding-'+key+'.svg',content:()=>draw(false)}]};
}
