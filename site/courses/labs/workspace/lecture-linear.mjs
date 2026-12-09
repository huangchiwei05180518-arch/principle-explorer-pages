import {ink,label,svg,wire} from './svg.mjs';

export const constraints=[
  {id:'L1',a:2,b:1,limit:1000,color:'#176458'},
  {id:'L2',a:3,b:4,limit:2400,color:'#4e4a9b'},
  {id:'L3',a:1,b:-1,limit:350,color:'#98521b'}
];
export const points=[
  {id:'origin',x:0,y:0},{id:'x-axis',x:350,y:0},{id:'right',x:450,y:100},
  {id:'vertex',x:320,y:360},{id:'y-axis',x:0,y:600},
  {id:'inside',x:200,y:250},{id:'outside',x:500,y:300}
];
const byId=new Map(points.map(point=>[point.id,point]));
export function evaluate(x,y){
  const values=constraints.map(({a,b,limit})=>({left:a*x+b*y,limit}));
  return {values,feasible:x>=0&&y>=0&&values.every(({left,limit})=>left<=limit),score:8*x+5*y};
}
const vertices=points.slice(0,5);
const best=vertices.reduce((a,b)=>evaluate(a.x,a.y).score>evaluate(b.x,b.y).score?a:b);
export function initial(params){
  const point=params.get('point');
  return {point:byId.has(point)?point:'inside'};
}
export const parameters=state=>state;
export function update(state,key,value){
  return key==='point'&&byId.has(value)?{point:value}:state;
}

const coord=(x,y)=>[43+x*.373,237-y*.174];
const xy=(x,y)=>coord(x,y).join(' ');
const center=(x,y,text,extra='')=>label(x,y,text,'text-anchor="middle" '+extra);
function segment(a,b,v){
  const ends=[[0,v/b],[900,(v-a*900)/b],[v/a,0],[(v-b*1030)/a,1030]]
    .filter(([x,y])=>x>=0&&x<=900&&y>=0&&y<=1030)
    .filter(([x,y],i,all)=>all.findIndex(([u,w])=>Math.abs(u-x)<1e-8&&Math.abs(w-y)<1e-8)===i);
  return ends.length===2?'M'+xy(...ends[0])+'L'+xy(...ends[1]):'';
}
function graphic(point,interactive){
  const {x,y,id}=point;
  const result=evaluate(x,y);
  const axes=wire('M43 55V237H381',ink);
  const area='<path d="M'+vertices.map(({x,y})=>xy(x,y)).join('L')+'Z" fill="#c9ebdb"/>';
  const boundaries=constraints.map(({a,b,limit,color})=>wire(segment(a,b,limit),color)).join('');
  const ticks=[350,500,800].map(tick=>{
    const [x]=coord(tick,0);
    return center(x,252,tick,'font-size="13"');
  }).join('')+[600,1000].map(tick=>{
    const [,y]=coord(0,tick);
    return label(7,y+4,tick,'font-size="13"');
  }).join('');
  const markers=points.map(candidate=>{
    const [cx,cy]=coord(candidate.x,candidate.y),active=candidate.id===id;
    const fill=active?(result.feasible?'#0e6757':'#b04426'):'#fffdf4';
    const attrs=interactive?' tabindex="0" role="button" aria-label="點 '+candidate.x+'，'+candidate.y+'" aria-pressed="'+active+
      '" data-view-action="point" data-view-value="'+candidate.id+'" class="l11-lp-point"':'';
    return '<circle'+attrs+' cx="'+cx+'" cy="'+cy+'" r="'+(active?6.6:4.6)+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="1.4"/>';
  }).join('');
  const [cx,cy]=coord(x,y);
  return svg(396,325,'L11 p.43 feasibility and objective line at ('+x+', '+y+')',
    (interactive?'<style>.l11-lp-point:focus-visible{stroke:#a44224;stroke-width:3}</style>':'')+
    label(9,19,'Feasible region · L11 p. 43','font-size="17" font-weight="bold"')+
    area+boundaries+axes+ticks+
    wire(segment(8,5,result.score),'#ad4b22','stroke-dasharray="5 3"')+
    label(26,49,'X2','font-size="15" font-weight="bold"')+label(361,252,'X1','font-size="15" font-weight="bold"')+
    label(112,124,'L1','fill="#176458" font-size="13"')+
    label(282,210,'L2','fill="#4e4a9b" font-size="13"')+
    label(330,154,'L3','fill="#98521b" font-size="13"')+
    markers+label(cx+(x>400?-10:10),cy-9,'('+x+', '+y+')','text-anchor="'+(x>400?'end':'start')+'" font-size="13" font-weight="bold"')+
    label(9,278,'Dashed: 8X1 + 5X2 = '+result.score,'font-size="15"')+
    label(9,300,'L1: 2X1 + X2 ≤ 1000 · L2: 3X1 + 4X2 ≤ 2400','font-size="13"')+
    label(9,317,'L3: X1 − X2 ≤ 350 · X1, X2 ≥ 0','font-size="13"'));
}
export function frame(state){
  const point=byId.get(state.point);
  const {feasible,score,values}=evaluate(point.x,point.y);
  const pass=values.map(({left,limit},i)=>'L'+(i+1)+'：'+left+(left<=limit?' ≤ ':' ＞ ')+limit).join('，');
  const optimal=point===best;
  return {
    controls:[{key:'point',label:'候選點',kind:'select',value:state.point,options:points.map(({id,x,y})=>({value:id,label:'('+x+', '+y+')'}))}],
    views:[{id:'lp-region',label:'限制式與目標線',graphic:graphic(point,true).replace('role="img"','role="group"')}],
    readings:[{label:'目標值',value:''+score+(optimal?' · 最大':'')}],
    note:pass+'。'+(feasible?'這點在可行域。':'至少一項超出限制。')+
      (optimal?'目標線最後碰到這個頂點。':''),
    exports:[{label:'匯出可行域',name:'l11-linear-'+point.x+'-'+point.y+'.svg',content:()=>graphic(point,false)}]
  };
}
