import {ink,label,svg,wire} from './svg.mjs';
export const jobs17=[[1,1,'mul'],[2,1,'mul'],[10,1,'alu'],[3,2,'mul'],[6,2,'mul'],[11,2,'alu'],[4,3,'alu'],[7,3,'mul'],[8,3,'mul'],[5,4,'alu'],[9,4,'alu']];
export const dfg17=[[1,3],[2,3],[3,4],[4,5],[6,7],[7,5],[8,9],[10,11]];
export const virtual17=[[0,1],[0,2],[0,6],[0,8],[0,10],[5,'n'],[9,'n'],[11,'n']];
export const compat17=jobs17.flatMap(([a,x,k])=>jobs17.filter(([,y,l])=>k===l&&x<y).map(([b])=>[a,b]));
export const conflicts17=jobs17.flatMap(([a,x,k],i)=>jobs17.slice(i+1).filter(([,y,l])=>k===l&&x===y).map(([b])=>[a,b]));
const pos={0:[310,39],1:[90,85],2:[160,85],10:[545,85],3:[125,132],6:[270,132],11:[545,132],4:[155,179],7:[240,179],8:[420,179],5:[205,226],9:[420,226],n:[310,270]};
const center=(x,y,v)=>label(x,y,v,'text-anchor="middle"');
const title=t=>label(10,19,t,'font-size="17" font-weight="bold"');
const interactiveAttr=(n,id,on)=>on?'role="button" tabindex="0" aria-label="運算 '+n+'" aria-pressed="'+(n===id)+'" data-view-action="id" data-view-value="'+n+'"':'';
function arrow(a,b,positions,{virtual=false,id,marker}){
 const [x,y]=positions[a],[u,v]=positions[b],d=Math.hypot(u-x,v-y),dx=(u-x)/d,dy=(v-y)/d;
 const selected=id===a||id===b;
 return wire('M'+(x+17*dx)+' '+(y+17*dy)+'L'+(u-19*dx)+' '+(v-19*dy),selected?'#85401c':ink,
  'data-'+(virtual?'virtual':'edge')+'="'+a+'-'+b+'" marker-end="url(#'+marker+')"'+(virtual?' stroke-dasharray="4 4" opacity=".55"':selected?' style="stroke-width:2.5"':' opacity=".6"'));
}
const marker=id=>'<defs><marker id="'+id+'" orient="auto" markerWidth="7" markerHeight="7" refX="6" refY="3.5"><path d="M0 0L7 3.5L0 7z" fill="context-stroke"/></marker></defs>';
function node(n,[x,y],id,on,group){
 const pseudo=n===0||n==='n';
 return '<g '+interactiveAttr(n,id,on&&!pseudo)+'><circle cx="'+x+'" cy="'+y+'" r="'+(pseudo?17:15)+'" fill="'+(n===id?'#f6d6ac':group==='mul'?'#dbede9':group==='alu'?'#efe6d5':'#fff')+'" stroke="'+ink+'"'+(pseudo?' stroke-dasharray="3 2"':'')+'/>'+
 label(x,y+4,pseudo?'NOP'+n:'v'+n,'text-anchor="middle"'+(pseudo?' font-size="10"':''))+'</g>';
}
function wrap(w,h,name,content,on){
 return svg(w,h,name,content).replace('role="img"',on?'role="group"':'role="img"');
}
function source({id},on){
 const name='第 17 頁｜資料相依圖（DFG）',m='l12-dfg-arrow';
 let out=title(name)+marker(m);
 for(let beat=1;beat<=4;beat++){const y=85+(beat-1)*47;out+=label(10,y+4,'第 '+beat+' 拍')+wire('M63 '+y+'H590','#b7c7c0','opacity=".45"');}
 out+=virtual17.map(([a,b])=>arrow(a,b,pos,{virtual:true,id,marker:m})).join('')+dfg17.map(([a,b])=>arrow(a,b,pos,{id,marker:m})).join('');
 out+=jobs17.map(([n,,k])=>node(n,pos[n],id,on,k)).join('')+node(0,pos[0],id,on)+node('n',pos.n,id,on);
 return wrap(610,310,name,out+label(10,302,'實線：資料依賴　虛線：虛擬 NOP，不占資源'),on);
}
function compatibility({id},on){
 const name='第 17 頁｜資源相容（早拍 → 晚拍）',m='l12-compat-arrow';
 const xy={1:[98,94],2:[150,94],3:[98,166],6:[150,166],7:[98,238],8:[150,238],10:[440,94],11:[440,166],4:[440,238],5:[400,310],9:[480,310]};
 let out=title(name)+marker(m)+center(124,48,'乘法器 MUL')+center(440,48,'加減／比較 ALU');
 for(let beat=1;beat<=4;beat++){const y=94+(beat-1)*72;out+=label(12,y+4,'第 '+beat+' 拍')+wire('M63 '+y+'H580','#b7c7c0','opacity=".45"');}
 out+=compat17.map(([a,b])=>{
  if(xy[a][0]===xy[b][0]&&xy[b][1]-xy[a][1]>72){
   const [x,y]=xy[a],v=xy[b][1],side=x<130?-1:1,hot=a===id||b===id;
   return wire('M'+(x+side*11)+' '+(y+12)+'Q'+(x+side*57)+' '+((y+v)/2)+' '+(x+side*12)+' '+(v-15),hot?'#85401c':ink,'data-edge="'+a+'-'+b+'" marker-end="url(#'+m+')" opacity="'+(hot?'1':'.6')+'"');
  }
  return arrow(a,b,xy,{id,marker:m});
 }).join('')+jobs17.map(([n,,k])=>node(n,xy[n],id,on,k)).join('');
 return wrap(610,352,name,out+label(10,345,'每條邊皆為同型、不同拍；它不是一條資料線。'),on);
}
function intervals({id},on){
 const name='第 18 頁｜資源占用區間',left=90,pitch=95;
 let out=title(name)+label(10,39,'區間 [開始, 結束)；端點相接不算重疊。');
 for(let b=1;b<=5;b++){const x=left+(b-1)*pitch;out+=center(x,61,b)+wire('M'+x+' 66V350','#b7c7c0','opacity=".65"');}
 jobs17.forEach(([n,b,k],i)=>{
  const x=left+(b-1)*pitch,y=72+i*25;
  out+=label(12,y+14,k.toUpperCase()+' v'+n)+'<g '+interactiveAttr(n,id,on)+'><rect x="'+(x+1)+'" y="'+y+'" width="'+(pitch-2)+'" height="19" fill="'+(n===id?'#f6d6ac':k==='mul'?'#dbede9':'#efe6d5')+'" stroke="'+ink+'"/>'+center(x+pitch/2,y+14,'['+b+', '+(b+1)+')')+'</g>';
 });
 return wrap(610,384,name,out+label(10,375,'同型重疊：'+conflicts17.map(([a,b])=>'v'+a+'–v'+b).join('、')),on);
}
export function binding17(state,controls){
 const figs=[['binding-source-dfg','資料相依圖',17,source],['binding-orientation','資源相容圖',17,compatibility],['binding-intervals','占用區間',18,intervals]];
 const item=jobs17.find(([id])=>id===state.id);
 return {controls,note:'v'+item[0]+' 是 '+item[2].toUpperCase()+'，占 ['+item[1]+', '+(item[1]+1)+')。資料依賴與能否共用是不同關係。',views:figs.map(([id,label,,draw])=>({id,label,graphic:draw(state,true)})),exports:figs.map(([id,label,page,draw])=>({label:'匯出'+label,name:'l12-'+page+'-'+id+'.svg',content:()=>draw(state,false)}))};
}
