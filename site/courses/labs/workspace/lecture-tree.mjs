import {ink,label,svg,wire} from './svg.mjs';

const inputs=[[2,3,4,5],[7,-2,3,4]];
const trees=[
  {name:'Original',ids:['mul','inner','out'],leafOrder:['a','b','c','d'],coords:{out:[111,65],inner:[71,107],mul:[100,150]},
    deps:{mul:['b','c'],inner:['a','mul'],out:['inner','d']}},
  {name:'Reassociated',ids:['sum','mul','out'],leafOrder:['a','d','b','c'],coords:{out:[298,65],sum:[257,130],mul:[339,130]},
    deps:{sum:['a','d'],mul:['b','c'],out:['sum','mul']}}
];
const xLeaves=[[24,69,114,159],[226,271,316,361]];
const samples=inputs.map((value,i)=>({value:i+1,label:'輸入 '+value.join('、')}));
const legal=(value,min,max,fallback)=>{
  const v=Number(value);
  return Number.isInteger(v)&&v>=min&&v<=max?v:fallback;
};

export function initial(params){
  return {sample:legal(params.get('sample'),1,2,1),beat:legal(params.get('beat'),1,3,1),
    example:params.get('example')==='mux'?'mux':'tree',select:params.get('select')==='1'?1:0};
}
export const parameters=({example,select,sample,beat})=>example==='mux'?{example,select}:{sample,beat};
export function update(state,key,value){
  if(key==='example') return {...state,example:value==='mux'?'mux':'tree'};
  if(key==='select') return {...state,select:legal(value,0,1,state.select)};
  if(key==='sample') return {...state,sample:legal(value,1,2,state.sample)};
  if(key==='step') return {...state,beat:legal(state.beat+Number(value),1,3,state.beat)};
  return state;
}

export function evaluate(index,sample){
  const tree=trees[index];
  const values=new Map(['a','b','c','d'].map((id,i)=>[id,inputs[sample-1][i]]));
  const beats=new Map(['a','b','c','d'].map(id=>[id,0]));
  for(const id of tree.ids){
    const [a,b]=tree.deps[id];
    values.set(id,id==='mul'?values.get(a)*values.get(b):values.get(a)+values.get(b));
    beats.set(id,1+Math.max(beats.get(a),beats.get(b)));
  }
  return {beats,values};
}

const center=(x,y,text,extra='')=>label(x,y,text,'text-anchor="middle" '+extra);
function graphic({beat,sample}){
  const overall=trees.map((tree,index)=>{
    const {coords,leafOrder,ids,deps}=tree,{beats,values}=evaluate(index,sample);
    const leaves=Object.fromEntries(leafOrder.map((id,i)=>[id,[xLeaves[index][i],184]]));
    const position={...coords,...leaves};
    const lines=ids.flatMap(id=>deps[id].map(input=>{
      const [x,y]=coords[id],[sx,sy]=position[input];
      const length=Math.hypot(sx-x,sy-y),xr=(sx-x)/length,yr=(sy-y)/length;
      return wire('M'+(x+xr*13)+' '+(y+yr*13)+'L'+(sx-xr*(deps[input]?13:0))+' '+(sy-yr*(deps[input]?13:0)),
        beats.get(id)===beat?'#116655':'#667a73');
    })).join('');
    const nodes=ids.map(id=>{
      const [x,y]=coords[id],at=beats.get(id),active=at===beat;
      const symbol=id==='mul'?'×':'+';
      return '<circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(active?'#b9e9dc':'#f2f0e9')+'" stroke="'+(active?'#126453':ink)+'" stroke-width="'+(active?2.5:1.1)+'"/>'+
        center(x,y+5,symbol,'font-size="18" font-weight="bold"')+
        label(x+16,y+4,at<=beat?'='+values.get(id):'','font-size="13" font-weight="bold"');
    }).join('');
    return center(index===0?98:298,34,tree.name+' · '+beats.get('out')+' steps','font-size="16" font-weight="bold"')+
      lines+nodes+leafOrder.map(id=>center(leaves[id][0],203,id+'='+values.get(id),'font-size="13"')).join('');
  }).join('');
  return svg(396,215,'Original and reassociated computation trees at step '+beat,
    wire('M197 32V205','#aebbb3')+center(198,16,'x = a + b × c + d','font-size="16" font-weight="bold"')+overall);
}

function pipeline(){
  const groups=[
    ['Compilation front end','Lex → Parse'],
    ['Intermediate form','Behavioral optimization'],
    ['HLS back end','Architecture synthesis → Logic synthesis → Library binding']
  ];
  const content=groups.map(([heading,text],i)=>{
    const y=14+i*53;
    return '<rect x="8" y="'+y+'" width="379" height="42" fill="'+(i===1?'#c5eadd':'#f3f0ea')+'" stroke="#62796e"/>'+
      label(16,y+15,heading,'font-size="13" font-weight="bold"')+
      label(16,y+33,text,'font-size="12"')+
      (i<2?center(199,y+52,'↓','font-size="14" font-weight="bold"'):'');
  }).join('');
  return svg(396,170,'HLS compilation flow from L11 page 3',content);
}

function conditional(c){
  const chosen=c?'A':'B',color='#146455';
  const branch=(id,y)=>label(20,y+5,id,'font-size="20" font-weight="bold"')+
    '<path d="M46 '+y+'H152" stroke="'+(id===chosen?color:'#81968e')+'" stroke-width="'+(id===chosen?3:1.5)+'"/>';
  return svg(396,179,'L11 p. 4 conditional MUX. C = '+c+'; X = '+chosen,
    label(9,20,'Conditional expansion · L11 p. 4','font-size="16" font-weight="bold"')+
    branch('A',97)+branch('B',128)+wire('M180 62V89',ink)+
    center(180,55,'C = '+c,'font-size="16" font-weight="bold"')+
    '<path d="M152 77L211 103V123L152 150Z" fill="#b9e9dc" stroke="'+ink+'" stroke-width="2"/>'+
    center(176,115,'MUX','font-size="14" font-weight="bold"')+
    '<path d="M211 112H280" stroke="'+color+'" stroke-width="3"/>'+
    label(291,118,'X = '+chosen,'font-size="23" font-weight="bold"'));
}

export function frame(state){
  const picker={key:'example',kind:'select',label:'HLS 講義圖',value:state.example,options:[
    {value:'tree',label:'運算樹重排'},{value:'mux',label:'條件式 MUX'}
  ]};
  if(state.example==='mux'){
    const draw=()=>conditional(state.select);
    return {
      controls:[picker,{key:'select',label:'選擇線 C',value:state.select,options:[0,1].map(value=>({value,label:'C = '+value}))}],
      views:[{id:'conditional-mux',label:'條件式 MUX',graphic:draw()}],
      note:'A 和 B 可平行算出，C = '+state.select+' 時，輸出 X 接到 '+(state.select?'A':'B')+'。',
      exports:[{label:'匯出條件式 MUX',name:'l11-conditional-c'+state.select+'.svg',content:draw}]
    };
  }

  const {sample,beat}=state;
  const result=evaluate(0,sample).values.get('out');
  const description=[
    '原樹先做 b×c；重排後，a+d 和 b×c 可以同拍做。',
    '原樹才算出 a+(b×c)；重排後已經把兩邊加完，x = '+result+'。',
    '原樹這拍才加上 d。兩棵樹的 x 都是 '+result+'。'
  ];
  const draw=()=>graphic(state);
  return {
    controls:[picker,
      {key:'sample',kind:'select',label:'a、b、c、d',value:sample,options:samples},
      {key:'step',label:'運算步數',indicator:beat+'／3',options:[
        {value:-1,label:'←',name:'上一拍',disabled:beat===1},{value:1,label:'→',name:'下一拍',disabled:beat===3}
      ]}
    ],
    views:[{id:'tree-depth',label:'原樹與重排樹',graphic:draw()},{id:'hls-flow',label:'HLS 流程',graphic:pipeline()}],
    readings:[{label:'L11 第 3 頁',value:'每次加法、乘法各 1 拍，各有可用硬體'}],
    note:description[beat-1],
    exports:[{label:'匯出運算樹',name:'l11-tree-sample-'+sample+'-step-'+beat+'.svg',content:draw},{label:'匯出 HLS 流程',name:'l11-hls-flow.svg',content:pipeline}]
  };
}
