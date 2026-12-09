import {ink,label,svg,wire} from './svg.mjs';

const vertices=[1,2,3,4,5,6];
const edges=[[1,2],[2,3],[2,4],[4,5],[4,6],[5,6]];
const seed=[[2,3,4],[1,5,6]];
const cut=([left])=>edges.filter(([a,b])=>left.includes(a)!==left.includes(b)).length;
const distance=([left],id)=>edges.reduce((n,[a,b])=>{
  const other=a===id?b:b===id?a:null;
  return n+(other?(left.includes(id)!==left.includes(other)?1:-1):0);
},0);
function exchange([left,right],a,b){
  return [left.map(id=>id===a?b:id),right.map(id=>id===b?a:id)];
}

export function runPass(){
  const locked=new Set();
  let groups=seed;
  const frames=[{groups,gain:0,locked:[]}];
  for(let i=0;i<3;i++){
    const [left,right]=groups.map(side=>side.filter(id=>!locked.has(id)));
    const pairs=left.flatMap(a=>right.map(b=>({a,b,
      gain:distance(groups,a)+distance(groups,b)-2*Number(edges.some(([x,y])=>x===a&&y===b||x===b&&y===a))
    }))).sort((a,b)=>b.gain-a.gain||a.a-b.a||a.b-b.b);
    const {a,b,gain}=pairs[0];
    groups=exchange(groups,a,b);
    locked.add(a);locked.add(b);
    frames.push({groups,gain,locked:[...locked],a,b});
  }
  let best=0,bestGain=0,sum=0;
  for(let i=1;i<frames.length;i++){
    sum+=frames[i].gain;
    if(sum>bestGain){best=i;bestGain=sum;}
  }
  return {frames,best,bestGain};
}

const stops=['0','1','2','3','keep'];
export function initial(params){
  const current=params.get('kl');
  return {current:stops.includes(current)?current:'0'};
}
export const parameters=({current})=>({kl:current});
export function update(state,key,value){
  const next=stops[stops.indexOf(state.current)+Number(value)];
  return key==='step'&&next?{current:next}:state;
}
const center=(x,y,value,extra='')=>label(x,y,value,'text-anchor="middle" '+extra);
function graphic(state){
  const {frames,best}=runPass();
  const keep=state.current==='keep';
  const i=keep?best:Number(state.current);
  const {groups,a,b}=frames[i];
  const held=keep?[]:frames[i].locked;
  const points=new Map(groups.flatMap((side,col)=>side.map((id,row)=>[id,[col?302:94,61+row*41]])));
  const lines=edges.map(([l,r])=>{
    const [x,y]=points.get(l),[u,v]=points.get(r);
    const color=groups[0].includes(l)!==groups[0].includes(r)?'#b14b22':ink;
    const bend=x===u&&Math.abs(v-y)>45?(x<200?-58:58):0;
    const d=bend?'M'+x+' '+y+'Q'+(x+bend)+' '+((y+v)/2)+' '+u+' '+v:'M'+x+' '+y+'L'+u+' '+v;
    return wire(d,color,color===ink?'':'stroke-dasharray="5 3"');
  }).join('');
  const nodes=vertices.map(id=>{
    const [x,y]=points.get(id),focus=id===a||id===b;
    return '<circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(held.includes(id)?'#ded2f5':'#f2f2e7')+
      '" stroke="'+(focus?'#8c411e':ink)+'" stroke-width="'+(focus?2.5:1.2)+'"/>'+
      center(x,y+5,id,'font-size="16" font-weight="bold"');
  }).join('');
  const steps=frames.slice(1).map(({gain},j)=>{
    const x=31+j*114,active=keep?j+1<=best:j+1<=i;
    return '<rect x="'+x+'" y="184" width="100" height="30" fill="'+(active?'#c9ecde':'#f0eee6')+'" stroke="#749488"/>'+
      center(x+50,204,'g'+(j+1)+': '+(active?(gain>0?'+':'')+gain:'—'),'font-size="15" font-weight="bold"');
  }).join('');
  return svg(396,244,'Original KL partitioning example and best prefix, L10 pp.20–24',
    label(8,17,'KL partitioning · L10 pp. 20–24','font-size="16" font-weight="bold"')+
    wire('M198 29V165','#aeb8b3','stroke-dasharray="4 3"')+
    center(94,39,'Group 1','font-size="13"')+center(302,39,'Group 2','font-size="13"')+lines+nodes+steps+
    label(9,234,'Dashed: cut edge · Purple: locked vertex','font-size="13"'));
}

export function frame(state){
  const {frames,best,bestGain}=runPass();
  const i=state.current==='keep'?best:Number(state.current),here=frames[i];
  const note=state.current==='keep'?'只保留第 '+best+' 步的前綴。割邊 '+cut(seed)+' → '+cut(here.groups)+'，累積增益 '+bestGain+'。其餘試交換回復。':
    i?'試換 '+here.a+' ↔ '+here.b+'，單步增益 '+here.gain+'。鎖住兩點，本步割邊為 '+cut(here.groups)+'。':
    '從講義的兩個三元件分組開始，割到 '+cut(seed)+' 條邊。每拍挑未鎖定、增益最高的一對。';
  const draw=()=>graphic(state);
  return {
    controls:[{key:'step',label:'KL 步數',indicator:state.current==='keep'?'保留最佳前綴':state.current+'／3',options:[
      {value:-1,label:'←',name:'上一步',disabled:state.current==='0'},
      {value:1,label:'→',name:'下一步',disabled:state.current==='keep'}
    ]}],
    views:[{id:'kl-pass',label:'講義成對交換',graphic:draw()}],note,
    exports:[{label:'匯出 KL 交換圖',name:'l10-kl-'+state.current+'.svg',content:draw}]
  };
}
