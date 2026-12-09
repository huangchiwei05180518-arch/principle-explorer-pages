import {ink,label,svg,wire} from './svg.mjs';

// Positions transcribing the printed diagram, not measured objective values.
// Coordinates are solely for drawing/rank; f1 increases opposite to screen y.
const origin=[173,453];
const frontRows=[[216,71],[251,158],[259,223,'A'],[319,274,'B'],[385,288],[422,325],[475,338],[546,378],[578,423]];
const otherRows=[[257,100],[309,133],[344,85],[372,121],[455,109],[519,138],[342,208,'C'],[456,194],[555,199],[429,255],[492,251],[514,324],[573,309]];
export const sourcePoints=Object.freeze([...frontRows.map((row,i)=>[...row.slice(0,2),row[2]??'F'+(i+1)]),...otherRows.map((row,i)=>[...row.slice(0,2),row[2]??'D'+(i+1)])].map(([x,y,id])=>Object.freeze({x,y,id})));
export const sourceDominates=(a,b)=>a.x<=b.x&&a.y>=b.y&&(a.x<b.x||a.y>b.y);
export const sourceFrontier=Object.freeze(sourcePoints.filter(p=>!sourcePoints.some(q=>sourceDominates(q,p))).sort((a,b)=>a.x-b.x));
const byId=new Map(sourcePoints.map(p=>[p.id,p]));
const point=id=>byId.get(id)??byId.get('A');
const center=(x,y,text,props='')=>label(x,y,text,'text-anchor="middle" '+props);
const px=x=>x-120;
const py=y=>y-28;
const pxy=p=>px(p.x)+' '+py(p.y);
const [ox,oy]=[px(origin[0]),py(origin[1])];

function sourceDiagram(active,interactive){
  const guides=['A','B'].map(id=>{
    const p=point(id),x=px(p.x),y=py(p.y);
    return '<g data-objective-guide="'+id+'">'+wire('M'+ox+' '+y+'H'+x+'V'+oy,'#546e71','stroke-dasharray="5 4"')+
      label(ox-8,y+4,'f₁('+id+')','text-anchor="end" font-size="12"')+
      center(x,oy+17,'f₂('+id+')','font-size="12"')+'</g>';
  }).join('');
  const nodes=sourcePoints.map(p=>{
    const x=px(p.x),y=py(p.y),chosen=p===active,onFront=sourceFrontier.includes(p);
    const args=interactive?' tabindex="0" role="button" aria-label="'+p.id+'，'+(onFront?'在前緣':'被支配')+'" aria-pressed="'+chosen+'" data-view-action="point" data-view-value="'+p.id+'"':'';
    const size=onFront?10:8;
    return '<g class="p10-point" data-source-point="'+p.id+'" data-frontier="'+onFront+'" data-selected="'+chosen+'"'+args+'>'+
      '<title>'+p.id+'：'+(onFront?'在前緣':'被支配')+'</title>'+
      (chosen?'<rect x="'+(x-9)+'" y="'+(y-9)+'" width="18" height="18" rx="3" fill="none" stroke="#254f62" stroke-width="2.5"/>':'')+
      (interactive?'<rect x="'+(x-12)+'" y="'+(y-12)+'" width="24" height="24" fill="transparent" class="p10-hit"/>':'')+
      '<rect class="p10-square" x="'+(x-size/2)+'" y="'+(y-size/2)+'" width="'+size+'" height="'+size+'" fill="'+(onFront?'#b83026':'#fffefa')+'" stroke="'+(onFront?'#91221a':ink)+'" stroke-width="1.5"/>'+
      (['A','B','C'].includes(p.id)?label(x+12,y-9,p.id,'font-weight="bold" font-size="17"'):'')+'</g>';
  }).join('');
  const line=sourceFrontier.map(pxy).join('L');
  const body=(interactive?'<style>.p10-point{cursor:pointer}.p10-point:focus-visible{outline:none}.p10-point:focus-visible .p10-square{stroke:#254f62;stroke-width:4}</style>':'')+
    '<rect width="100%" height="100%" fill="#fffefa"/>'+
    label(10,21,'講義圖重建 · Pareto 前緣','font-size="18" font-weight="bold"')+
    label(ox-8,37,'f₁','font-size="18" font-weight="bold"')+
    wire('M'+ox+' 43V'+oy+'H483',ink)+
    '<path d="M'+(ox-4)+' 49L'+ox+' 42L'+(ox+4)+' 49Z M477 '+(oy-4)+'L484 '+oy+'L477 '+(oy+4)+'Z" fill="'+ink+'"/>'+
    label(493,oy+5,'f₂','font-size="18" font-weight="bold"')+
    guides+wire('M'+line,'#b83026','data-frontier-order="qualitative" stroke-linecap="round" stroke-linejoin="round"')+
    nodes+
    label(12,463,'兩項都越小越好 · 紅線只連出前緣順序，線上的空白處不是設計','font-size="12"');
  const output=svg(528,477,'L11 p.10：f₁ 垂直，f₂ 水平；兩項越小越好；A 與 B 互不支配，C 被兩者支配。',body);
  return interactive?output.replace('role="img"','role="group"'):output;
}

export const sourceInitial=params=>({preset:'source',point:point(params.get('point')).id});
export function sourceFrame(state){
  const active=point(state.point);
  const dominators=sourcePoints.filter(p=>sourceDominates(p,active));
  const examples=dominators.some(p=>p.id==='A')&&dominators.some(p=>p.id==='B')?['A','B']:dominators.slice(0,3).map(p=>p.id);
  const draw=interactive=>sourceDiagram(active,interactive);
  return {
    controls:[
      {key:'preset',kind:'select',label:'比較圖',value:'source',options:[{value:'source',label:'講義圖重建（只比相對位置）'},{value:'fixed',label:'固定時脈（16 組算例）'}]},
      {key:'point',kind:'select',label:'檢視設計',value:active.id,options:['A','B','C',...sourcePoints.map(p=>p.id).filter(id=>!['A','B','C'].includes(id))].map(id=>({value:id,label:id}))},
    ],
    views:[{id:'pareto',label:'f₁ 與 f₂ 的相對位置',graphic:draw(true)}],
    readings:[{label:'設計 '+active.id,value:dominators.length?'被支配':'位於前緣'}],
    note:(dominators.length?'例如 '+examples.join('、')+' 的兩項都不更差，且至少一項更好。':'沒有別的點能在兩項都不更差時改進至少一項。')+
      ' A 的 f₂ 比 B 小、f₁ 比 B 大，因此兩者互不支配。講義未指定數值或物理單位。',
    exports:[{label:'匯出講義圖重建 SVG',name:'l11-p10-pareto-source-'+active.id+'.svg',content:()=>draw(false)}]
  };
}
