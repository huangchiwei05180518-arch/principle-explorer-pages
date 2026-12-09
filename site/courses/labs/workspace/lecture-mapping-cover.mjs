import {ink,label,svg,wire} from './svg.mjs';

const patterns=[
  {name:'m1',nodes:[1],cell:'OR2',cost:4,path:'M117 105'},
  {name:'m2',nodes:[2],cell:'AND2',cost:4,path:'M246 59'},
  {name:'m3',nodes:[3],cell:'AND2',cost:4,path:'M246 151'},
  {name:'m4',nodes:[1,2],cell:'OA21',cost:5,path:'M115 105Q165 58 246 59'},
  {name:'m5',nodes:[1,3],cell:'OA21',cost:5,path:'M115 105Q165 152 246 151'}
];
const palette=['#c4b6ea','#b0dfde','#edc7bd','#b5c9f0','#aedcba'];
const on=(mask,i)=>Boolean(mask&(1<<i));
export function cover(mask){
  const picked=patterns.filter((_,i)=>on(mask,i));
  const missing=[1,2,3].filter(v=>!picked.some(item=>item.nodes.includes(v)));
  const needsX=[1,2].filter(i=>on(mask,i)&&!on(mask,0)).map(i=>patterns[i].name);
  return {picked,missing,needsX,valid:missing.length===0&&needsX.length===0,cost:picked.reduce((sum,item)=>sum+item.cost,0)};
}
const best=Math.min(...Array.from({length:32},(_,mask)=>cover(mask)).filter(r=>r.valid).map(r=>r.cost));
export function initial(params){
  const raw=params.get('mask'),mask=Number(raw);
  return {mask:raw!==null&&Number.isInteger(mask)&&mask>=0&&mask<32?mask:7};
}
export const parameters=state=>state;
export function update(state,key,value){
  const i=Number(value);
  return key==='pattern'&&patterns[i]?{mask:state.mask^(1<<i)}:state;
}
const center=(x,y,text,attrs='')=>label(x,y,text,'text-anchor="middle" '+attrs);
const bubble=(x,y,i,sign)=>'<circle cx="'+x+'" cy="'+y+'" r="16" fill="#f7f5eb" stroke="'+ink+'" stroke-width="1.5"/>'+
  center(x,y+5,sign,'font-size="13" font-weight="bold"')+label(x-10,y+32,'v'+i,'font-size="13"');
function drawing(mask){
  const bands=patterns.map((item,i)=>{
    if(!on(mask,i)) return '';
    return item.nodes.length===1?'<circle cx="'+(i?246:117)+'" cy="'+[105,59,151][i]+
      '" r="24" fill="'+palette[i]+'" stroke="'+palette[i]+'"/>' :
      '<path d="'+item.path+'" fill="none" stroke="'+palette[i]+'" stroke-width="49" stroke-linecap="round" opacity=".72"/>';
  }).join('');
  const routes=['M42 60H230','M42 91H84L102 101','M42 119H84L102 110','M42 151H230',
    'M133 105H157V78H202L231 67','M157 105V131H202L231 143','M262 59H348','M262 151H348'].map(path=>wire(path,ink)).join('');
  const chips=patterns.map(({name,cell,cost},i)=>{
    const x=9+i*77;
    const color=on(mask,i)?palette[i]:'#f6f3ec';
    return '<rect x="'+x+'" y="197" width="72" height="30" fill="'+color+'" stroke="#a4b3ac"/>'+
      center(x+36,216,name+' '+cell,'font-size="13" font-weight="bold"')+center(x+36,247,cost,'font-size="15"');
  }).join('');
  return svg(396,268,'L17 pp. 9–10 network, candidate cell covers and costs',
    label(8,17,'Cell matching · L17 pp. 9–10','font-size="17" font-weight="bold"')+bands+routes+
    bubble(117,105,1,'OR')+bubble(246,59,2,'AND')+bubble(246,151,3,'AND')+
    '<circle cx="157" cy="105" r="3.2" fill="'+ink+'"/>'+label(164,112,'x','font-size="14"')+
    [60,91,119,151].map((y,i)=>label(20,y+4,'abcd'[i],'font-size="15"')).join('')+
    label(357,64,'y','font-size="15"')+label(357,156,'z','font-size="15"')+chips);
}

export function frame({mask}){
  const result=cover(mask);
  const note=result.valid?'覆蓋、輸入相容皆成立。成本 '+result.cost+'。'+(result.cost===best?'已達最小成本。':'可比較 m4 和 m5，兩個 OA21 各吸收一次 OR。'):
    (result.missing.length?'缺 v'+result.missing.join('、v')+'。':'')+
    (result.needsX.length?result.needsX.join('、')+' 仍須由獨立的 m1 提供 x。'+
      '即使 v1 已被其他格覆蓋，該 OA21 也只輸出 y 或 z。':'');
  return {
    controls:patterns.map(({name},i)=>({key:'pattern',label:'匹配 '+name,value:on(mask,i)?i:-1,options:[{value:i,label:name}]})),
    views:[{id:'library-cover',label:'原網路與匹配',graphic:drawing(mask)}],
    readings:[{label:'五個匹配的最小可行成本',value:String(best)}],note,
    exports:[{label:'匯出匹配圖',name:'l17-library-cover-'+mask+'.svg',content:()=>drawing(mask)}]
  };
}
