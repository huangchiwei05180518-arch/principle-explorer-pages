import {ink,label,svg,wire} from './svg.mjs';
import {sourceInitial,sourceFrame,sourcePoints} from './lecture-pareto-source.mjs';
import {ops,solveSchedule} from './lecture-method-model.mjs';

const capacities=[1,2,3,4];
export const designs=capacities.flatMap(mul=>capacities.map(alu=>{
  let latency=4;
  while(latency<ops.length&&!solveSchedule(mul,alu,latency)) latency++;
  return {id:mul+'-'+alu,mul,alu,area:2*mul+alu,latency};
}));
const byId=new Map(designs.map(point=>[point.id,point]));
const dominates=(a,b)=>a.area<=b.area&&a.latency<=b.latency&&(a.area<b.area||a.latency<b.latency);
export const frontier=designs.filter(point=>!designs.some(other=>dominates(other,point)));
const pointGroups=Array.from(new Set(designs.map(({area,latency})=>area+','+latency)))
  .map(key=>designs.filter(({area,latency})=>area+','+latency===key));
const maxima={area:Math.max(...designs.map(d=>d.area)),latency:Math.max(...designs.map(d=>d.latency))};
const listed=point=>point.mul+' MUL／'+point.alu+' ALU';
const get=id=>byId.get(id)??designs[0];

export function initial(params){return params.get('preset')==='source'?sourceInitial(params):{design:get(params.get('design')).id};}
export const parameters=state=>state;
export function update(state,key,value){
  if(key==='preset'&&value==='source')return {preset:'source',point:'A'};
  if(state.preset==='source'){
    if(key==='preset'&&value==='fixed')return {design:get().id};
    if(key==='point'&&sourcePoints.some(p=>p.id===value))return {preset:'source',point:value};
    return state;
  }
  return key==='design'?{design:get(value).id}:state;
}

const x=area=>61+(area-3)*32;
const y=latency=>197-(latency-4)*42;
const center=(x,y,text,attrs='')=>label(x,y,text,'text-anchor="middle" '+attrs);
function diagram(active,interactive){
  const grid=Array.from({length:maxima.latency-3},(_,i)=>{
    const latency=i+4, yy=y(latency);
    return wire('M52 '+yy+'H379','#b8c6bc')+label(27,yy+4,latency,'font-size="14"');
  }).join('')+Array.from({length:maxima.area-2},(_,i)=>center(x(i+3),216,i+3,'font-size="13"')).join('');
  const border=frontier.map(point=>x(point.area)+' '+y(point.latency));
  const nodes=pointGroups.map(group=>{
    const point=group.includes(active)?active:group[0];
    const isFront=frontier.includes(point),chosen=point===active;
    const args=interactive?
      ' class="l11-design" tabindex="0" role="button" aria-label="面積 '+point.area+'，延遲 '+point.latency+
      '" aria-pressed="'+chosen+'" data-view-action="design" data-view-value="'+point.id+'"':'';
    return '<g'+args+'><title>'+group.map(listed).join(' · ')+'</title>'+
      '<circle cx="'+x(point.area)+'" cy="'+y(point.latency)+'" r="'+(chosen?8:5)+'" fill="'+(isFront?'#288a72':'#e9e1ef')+
      '" stroke="'+(chosen?'#8c3819':ink)+'" stroke-width="'+(chosen?2.8:1.1)+'"/>'+
      (group.length>1?center(x(point.area),y(point.latency)-10,'×'+group.length,'font-size="12"'):'')+'</g>';
  }).join('');
  const svgText=svg(396,270,'Area and latency objective space. Lower values are preferred.',
    (interactive?'<style>.l11-design:focus-visible circle{stroke:#8c3819;stroke-width:3.6}</style>':'')+
    label(8,18,'Pareto frontier · L11 p. 10','font-size="17" font-weight="bold"')+
    label(8,39,'Latency (cycles)','font-size="13"')+grid+
    wire('M52 56V203H380',ink)+
    wire('M'+border.join('L'),'#288a72','stroke-dasharray="5 3"')+nodes+
    label(277,239,'Area cost (units)','font-size="14"')+
    label(8,260,'Fixed clock · 1 cycle per operation · Cost = 2×MUL + ALU','font-size="13"'));
  return interactive?svgText.replace('role="img"','role="group"'):svgText;
}

export function frame(state){
  if(state.preset==='source')return sourceFrame(state);
  const active=get(state.design);
  const better=designs.find(point=>dominates(point,active));
  const ties=pointGroups.find(group=>group.includes(active)).filter(point=>point!==active);
  const draw=interactive=>diagram(active,interactive);
  return {
    controls:[{key:'design',kind:'select',label:'資源配置',value:active.id,options:designs.map(point=>({value:point.id,label:listed(point)}))}],
    views:[{id:'pareto',label:'面積與最短排程',graphic:draw(true)}],
    readings:[{label:'面積／延遲',value:active.area+' 單位／'+active.latency+' 拍'}],
    note:(better?'被 '+listed(better)+' 支配（'+better.area+' 單位／'+better.latency+' 拍）。':'位於前緣，無配置能在兩項都不變差時改進其中一項。')+
      (ties.length?'同一點另有 '+ties.map(listed).join('、')+'。':'')+'各運算耗時 1 拍，面積以 2×MUL＋ALU 估算。',
    exports:[{label:'匯出 Pareto 圖',name:'l11-pareto-'+active.id+'.svg',content:()=>draw(false)}]
  };
}
