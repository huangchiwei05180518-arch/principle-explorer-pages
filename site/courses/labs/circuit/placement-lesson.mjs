import {example,legalSteps,measure} from '../../../vlsi-design/placement-editor/model.mjs';
import {placementFigure,placementComparison} from '../../../vlsi-design/placement-editor/placement-svg.mjs';

const {cells,blocked}=example();
const moves=legalSteps(cells,blocked);
const empty={routes:[],overflow:[],totalOverflow:0};
const states=[{...empty,cells},...moves.map(move=>({...empty,cells:move.cells,move}))];
const options={blocked,capacity:1,mode:'move',showRoutingStats:false};
const valid=value=>Number.isInteger(value)&&value>=0&&value<states.length;
export function initial(params) {
  const step=Number(params.get('step'));
  return {step:valid(step)?step:0};
}
export const parameters=state=>state;
export function update(state,key,value) {
  if(!['step','jump'].includes(key)) return state;
  const step=key==='step'?state.step+Number(value):Number(value);
  return valid(step)?{step}:state;
}
export const compare=step=>placementComparison(states[0],states[step],{
  ...options,legal:true,step,finished:step===moves.length
});
export function frame({step}) {
  const state=states[step],current=measure(state.cells,blocked),move=state.move;
  return {
    controls:[
      {key:'step',label:'合法化步進',indicator:`${step}／${moves.length}`,options:[
        {value:-1,label:'←',name:'上一步',disabled:step===0},
        {value:1,label:'→',name:'下一步',disabled:step===moves.length}
      ]},
      {key:'jump',label:'合法化端點',value:step,options:[{value:0,label:'重疊原圖'},{value:moves.length,label:'合法化完成'}]}
    ],
    views:[{id:'board',label:'固定格線上的擺放',graphic:placementFigure(state,options)}],
    readings:[
      {label:'HPWL',value:current.hpwl},
      {label:'重疊對數',value:current.overlap},
      {label:'累積位移',value:moves.slice(0,step).reduce((sum,event)=>sum+event.dist,0)+' 格'}
    ],
    note:move?(move.dist?`${move.id} 由 (${move.old.x},${move.old.y}) 移到 (${move.cells.find(n=>n.id===move.id).x},${move.cells.find(n=>n.id===move.id).y})，離開原格 ${move.dist} 格。`:`${move.id} 的原位置可用，留在原地。`):'A、B 同在 (2,2)。固定 I/O 與阻擋格保持原位。',
    exports:[
      {label:'當步 SVG',name:`placement-step-${step}.svg`,content:()=>placementFigure(state,options)},
      {label:'前後對照 SVG',name:`placement-compare-${step}.svg`,content:()=>compare(step)}
    ]
  };
}
