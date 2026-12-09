import {muxBranchExample} from '../../../vlsi-test/circuit-editor/engine.mjs';
import {searchTest} from '../../../vlsi-test/circuit-editor/atpg.mjs';
import {schematic} from '../../../vlsi-test/circuit-editor/schematic.mjs';

const project=muxBranchExample();
const {nodes,fault}=project;
const frames=searchTest(nodes,fault);
const backtrack=frames.findIndex(stage=>stage.kind==='backtrack');
const valid=step=>Number.isInteger(step)&&step>=0&&step<frames.length;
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
const graphic=step=>schematic({nodes,fault,result:frames[step].run,showInternalValues:false});
export const backtrackPanels=()=>[graphic(backtrack-1),graphic(backtrack)];
export function backtrackComparison() {
  const panels=backtrackPanels().map((figure,i)=>{
    const title=i?'After backtrack · A = X':'Rejected branch · A = 0';
    const x=i*610;
    const [left,top,width,height]=figure.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const scale=Math.min(600/width,302/height);
    const offsetX=x+(600-width*scale)/2,offsetY=40+(302-height*scale)/2;
    const elements=figure.slice(figure.indexOf('>')+1,-6).replace(/<title>[^<]*<\/title>/,'');
    return `<text x="${x+22}" y="30" font-size="22" font-family="Arial" fill="#203940">${title}</text>`+
      `<g transform="translate(${offsetX} ${offsetY}) scale(${scale}) translate(${-left} ${-top})">${elements}</g>`;
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1220 345" role="img" aria-label="First backtrack before and after"><title>First backtrack before and after</title>'+panels+'</svg>';
}
export function frame({step}) {
  const {run,kind,detail}=frames[step];
  return {
    controls:[
      {key:'step',label:'ATPG 步進',indicator:`${step+1}／${frames.length}`,options:[
        {value:-1,label:'←',name:'上一步',disabled:step===0},
        {value:1,label:'→',name:'下一步',disabled:step===frames.length-1}
      ]},
      {key:'jump',label:'ATPG 重點',value:step,options:[
        {value:0,label:'起點'},{value:backtrack,label:'第一次回溯'},{value:frames.length-1,label:'重驗向量'}
      ]}
    ],
    views:[{id:'trace',label:'正常與故障輸出的比較',graphic:graphic(step)}],
    readings:[
      {label:'ABC',value:run.vector.join('')},
      {label:'正常 Y／故障 Y',value:`${run.good.get('n8')}／${run.faulty.get('n8')}`}
    ],
    note:kind==='start'?'示範以固定輸入順序試 0、1。PODEM 的目標回推見課文。':detail,
    exports:[
      {label:'當步 SVG',name:`mux-atpg-${step+1}.svg`,content:()=>graphic(step)},
      {label:'回溯前後 SVG',name:'mux-atpg-first-backtrack.svg',content:backtrackComparison},
      {label:'範例 JSON',name:'test-mux-branch-sa0.json',type:'application/json',
        content:()=>JSON.stringify(project,null,2)+'\n'}
    ]
  };
}
