import {ink,label,svg,wire} from './svg.mjs';

const starts=[3,4,5,6,7];
const samples=[5,6,7];
export const duration=3;
const read=(value,valid,fallback)=>valid.includes(Number(value))?Number(value):fallback;

export function initial(params){
  return {start:read(params.get('start'),starts,4),sample:read(params.get('sample'),samples,6)};
}
export const parameters=state=>state;
export function update(state,key,value){
  if(key==='start') return {...state,start:read(value,starts,state.start)};
  if(key==='sample') return {...state,sample:read(value,samples,state.sample)};
  return state;
}

export function terms(start,sample){
  return Array.from({length:duration},(_,i)=>({step:sample-i,value:Number(start===sample-i)}));
}

const center=(x,y,text,extra='')=>label(x,y,text,'text-anchor="middle" '+extra);
function diagram(state){
  const {start,sample}=state;
  const x=step=>70+(step-3)*44;
  const columns=Array.from({length:7},(_,i)=>i+3);
  const marks=columns.map(step=>center(x(step)+20,62,step,step===sample?'font-size="16" font-weight="bold"':'font-size="14"')+
    wire('M'+x(step)+' 69V111','#afbbb8')).join('');
  const formula=terms(start,sample).map(({step,value},i)=>{
    const left=11+i*116;
    return '<rect x="'+left+'" y="130" width="91" height="33" fill="'+(value?'#b9e9db':'#f1eee3')+'" stroke="'+ink+'"/>'+
      center(left+45.5,151,'x9,'+step+' = '+value,'font-size="15" font-weight="bold"')+
      (i<duration-1?center(left+103,151,'+','font-size="15"'):'');
  }).join('');
  const active=terms(start,sample).some(item=>item.value===1);
  return svg(396,203,'L11 p. 48: operation v9 starts at '+start+' and is '+(active?'running':'idle')+' at step '+sample,
    label(10,20,'v9 · Three-cycle operation','font-size="17" font-weight="bold"')+
    '<rect x="'+x(sample)+'" y="34" width="44" height="81" fill="#ede3f9"/>'+
    center(x(sample)+20,46,'Probe','font-size="11" fill="#49346f"')+
    marks+label(10,94,'v9','font-size="15" font-weight="bold"')+
    '<rect x="'+(x(start)+2)+'" y="73" width="'+(duration*44-5)+'" height="32" rx="3" fill="#b9e9db" stroke="#305b50" stroke-width="1.5"/>'+
    wire('M'+(x(sample)+22)+' 68V111','#6f499c','stroke-dasharray="3 2"')+
    center(x(start)+23,95,'Start','font-size="12"')+formula+
    label(11,190,'Sum = '+Number(active)+' · '+(active?'Running':'Idle')+' at step '+sample,'font-size="16" font-weight="bold"'));
}

export function frame(state){
  const {start,sample}=state;
  const occupied=terms(start,sample).some(item=>item.value===1);
  const choices=(key,title,value,valid)=>({key,label:title,kind:'select',value,options:valid.map(n=>({value:n,label:title+' '+n}))});
  const svg=()=>diagram(state);
  return {
    controls:[choices('start','開始拍',start,starts),choices('sample','觀察拍',sample,samples)],
    views:[{id:'multi-cycle',label:'觀察拍與開始變數',graphic:svg()}],
    note:'v9 占用第 '+start+'–'+(start+duration-1)+' 拍。第 '+sample+' 拍向前查 '+(sample-duration+1)+'–'+sample+' 這三個開始位置，二元變數相加為 '+Number(occupied)+'，所以該拍'+(occupied?'仍在執行。':'沒有執行。'),
    exports:[{name:'l11-v9-start-'+start+'-probe-'+sample+'.svg',label:'匯出占用圖',content:svg}]
  };
}
