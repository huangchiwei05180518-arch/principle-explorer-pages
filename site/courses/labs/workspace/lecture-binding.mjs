import {ink,label,svg,wire} from './svg.mjs';
import {dependency} from './lecture-methods.mjs';
import {ops} from './lecture-method-model.mjs';

const source={
  8:{
    beats:[1,1,2,3,4,1,2,1,2,1,2], groups:[[1,3],[2],[6,7],[8],[4,5,9],[10,11]],
    hulls:['M55 78L83 120','M118 78h.01','M194 78V120','M264 78h.01','M83 162Q103 205 135 204Q187 204 264 120','M339 78V120']
  },
  12:{
    beats:[1,1,2,3,4,2,3,3,4,1,2], groups:[[1,3,7],[2,6,8],[4,5],[10,11,9]],
    hulls:['M55 78L83 120L194 162','M118 78L194 120L264 162','M83 162L135 204','M339 78V120Q339 171 264 204']
  }
};
const hues=['#b5e3d4','#dcd4f6','#baddec','#f0d3af','#e8bcca','#cddca6'];
const dark='#174439';
const numberOp=value=>ops.some(op=>op.id===Number(value))?Number(value):3;
export function initial(params){
  return {page:params.get('slide')==='8'?8:12,op:numberOp(params.get('op'))};
}
export const parameters=({page,op})=>({slide:page,op});
export function update(state,key,value){
  if(key==='page'&&[8,12].includes(Number(value))) return {...state,page:Number(value)};
  if(key==='op') return {...state,op:numberOp(value)};
  return state;
}

export function binding(page){
  const {beats,groups,hulls}=source[page];
  const assigned=new Map(ops.map(({id})=>[id,beats[id-1]]));
  let mul=0,alu=0;
  const units=groups.map((members,index)=>{
    const kind=ops.find(op=>op.id===members[0]).kind;
    return {name:kind==='mul'?'MUL '+(++mul):'ALU '+(++alu),members,hull:hulls[index],shade:hues[index]};
  });
  const resource=new Map(units.flatMap(unit=>unit.members.map(id=>[id,unit])));
  const crossing=ops.flatMap(op=>op.deps.map(id=>[id,op.id])).filter(([a,b])=>resource.get(a)!==resource.get(b));
  return {assigned,units,resource,crossing,mul,alu};
}

const center=(x,y,text,extra='')=>label(x,y,text,'text-anchor="middle" '+extra);
function lanes(model,chosen){
  const {assigned,units,resource}=model;
  const rows=units.map((unit,i)=>{
    const mid=59+i*29;
    const highlight=resource.get(chosen)===unit;
    return label(9,mid+5,unit.name,'font-size="14"'+(highlight?' font-weight="bold"':''))+
      unit.members.map(id=>{
        const x=82+(assigned.get(id)-1)*76;
        return '<rect x="'+x+'" y="'+(mid-11)+'" width="65" height="22" fill="'+unit.shade+'" stroke="'+(id===chosen?dark:ink)+'" stroke-width="'+(id===chosen?2.8:1)+'"/>'+
          center(x+32.5,mid+5,'v'+id,'font-size="15"');
      }).join('')+wire('M7 '+(mid+14)+'H387','#aabcb4');
  }).join('');
  return svg(396,53+units.length*29,'Bound operations by cycle and physical unit',
    label(8,18,'Binding by cycle','font-size="17" font-weight="bold"')+
    [1,2,3,4].map(beat=>center(114.5+(beat-1)*76,35,beat,'font-size="14" font-weight="bold"')).join('')+rows);
}

export function frame(state){
  const {page,op}=state, model=binding(page);
  const {assigned,resource,units,mul,alu,crossing}=model;
  const selected=resource.get(op);
  const reads=ops.find(item=>item.id===op).deps.map(id=>'v'+id+'（'+resource.get(id).name+'）');
  const contours=units.map(({hull,shade,name})=>
    '<g><title>'+name+'</title><path d="'+hull+'" fill="none" stroke="'+shade+'" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" opacity=".68"/>'+
    (name===selected.name?'<path d="'+hull+'" fill="none" stroke="'+dark+'" stroke-width="1.4" stroke-dasharray="4 3"/>':'')+'</g>').join('');
  const draw=interactive=>dependency('Resource binding · L11 p. '+page,state,assigned,{
    interactive,overlay:contours,terminals:page===8,legend:'Shaded groups share one physical unit'
  });
  const ledger=()=>lanes(model,op);
  return {
    controls:[{key:'page',label:'講義綁定例',value:page,options:[8,12].map(value=>({value,label:'第 '+value+' 頁'}))}],
    views:[
      {id:'bound-graph',label:'綁定分組',graphic:draw(true)},
      {id:'bound-cycles',label:'運算器週期表',graphic:ledger()}
    ],
    readings:[{label:'硬體資源',value:mul+' 顆 MUL、'+alu+' 顆 ALU · '+crossing.length+' 條跨運算器依賴'}],
    note:'v'+op+' 由 '+selected.name+' 在第 '+assigned.get(op)+' 拍執行。此運算器同組為 '+selected.members.map(id=>'v'+id).join('、')+'。'+
      (reads.length?'前驅結果來自 '+reads.join('、')+'。':'此運算沒有圖上前驅。'),
    exports:[
      {label:'匯出綁定圖',name:'l11-binding-p'+page+'-v'+op+'.svg',content:()=>draw(false)},
      {label:'匯出週期表',name:'l11-binding-p'+page+'-cycles.svg',content:ledger}
    ]
  };
}
