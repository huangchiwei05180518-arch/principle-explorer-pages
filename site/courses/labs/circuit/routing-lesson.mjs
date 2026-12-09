import {example,key,legalSteps,routeSteps} from '../../../vlsi-design/placement-editor/model.mjs';
import {placementFigure,placementComparison} from '../../../vlsi-design/placement-editor/placement-svg.mjs';

const {cells:original,blocked:originalBlocked}=example();
const cells=legalSteps(original,originalBlocked).at(-1).cells;
const capacities=[1,2,3];
const defaultRoute={cells,routes:[],overflow:[],unrouted:[],totalOverflow:0};
const accepted=(value,last)=>Number.isInteger(value)&&value>=0&&value<=last;
const traces=new Map();
function trace(capacity,closed){
  const id=capacity+':'+closed;
  if(!traces.has(id)){
    const blocked=new Set(originalBlocked);
    if(closed) blocked.add(key(5,3));
    const steps=[defaultRoute,...routeSteps(cells,blocked,capacity).map(step=>({...step,cells}))];
    traces.set(id,{blocked,steps});
  }
  return traces.get(id);
}
export function initial(params){
  const capacity=Number(params.get('capacity')),step=Number(params.get('step'));
  return {capacity:capacities.includes(capacity)?capacity:1,closed:params.get('gate')==='closed',step:accepted(step,4)?step:0};
}
export const parameters=({capacity,closed,step})=>({capacity,gate:closed?'closed':'open',step});
export function update(state,key,value){
  const n=Number(value);
  if(key==='capacity'&&capacities.includes(n)) return {...state,capacity:n};
  if(key==='gate'&&['open','closed'].includes(value)) return {...state,closed:value==='closed'};
  if(key==='step'&&[-1,1].includes(n)&&accepted(state.step+n,4)) return {...state,step:state.step+n};
  return state;
}
export function frame({capacity,closed,step}){
  const {blocked,steps}=trace(capacity,closed), current=steps[step];
  const options={blocked,capacity,routeActive:true,showRoutingStats:step>0};
  const graphic=()=>placementFigure(current,options);
  const tested=current.routes.length, connected=current.routes.filter(path=>path.length).length;
  const note=!step?'沿用合法化後的板。依序替四條網路找路。':
    current.routed?`${current.a}–${current.b} 走 ${current.length} 邊。`+
      (current.unrouted.length?`仍有 ${current.unrouted.length} 條未連通。`:''):
      `${current.a}–${current.b} 無路。未連通的網路不計入已走路段的溢出。`;
  return {
    controls:[
      {kind:'select',key:'capacity',label:'每邊容量',value:capacity,options:capacities.map(value=>({value,label:'每邊容量 '+value}))},
      {key:'gate',label:'通道開口',value:closed?'closed':'open',options:[{value:'open',label:'開口保留'},{value:'closed',label:'封住開口'}]},
      {key:'step',label:'繞線順序',indicator:`${step}／4`,options:[{value:-1,label:'←',name:'上一條',disabled:!step},{value:1,label:'→',name:'下一條',disabled:step===4}]}
    ],
    views:[{id:'routing-board',label:'固定資源圖',graphic:graphic()}],
    readings:[{label:'連通／已嘗試',value:`${connected}／${tested}`},{label:'已走路段溢出',value:tested?current.totalOverflow:'—'}],
    note,
    exports:[
      {label:'當步 SVG',name:`routing-cap${capacity}-step-${step}.svg`,content:graphic},
      {label:'前後對照 SVG',name:`routing-cap${capacity}-compare-${step}.svg`,content:()=>placementComparison(steps[0],current,{...options,step,legal:false})}
    ]
  };
}
