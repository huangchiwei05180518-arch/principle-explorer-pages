import {ink,label,svg} from './svg.mjs';

export const cases=[
  {title:'Incidence matrix · L16 p. 49',label:'49 矩形與 co-kernel',rows:['ace','bce','de','g'],
    bits:['ace','bce','de','g'].map(word=>[...word]),cols:[...'abcdeg'],chosenRows:[0,1],chosenCols:['c','e']},
  {title:'Tagged cube extraction · L16 p. 52',label:'52 跨輸出抽取',rows:['xace','xbce','xde','xg','scde','sb'],
    bits:['xace','xbce','xde','xg','scde','sb'].map(word=>[...word]),cols:[...'abcdegxs'],chosenRows:[0,1,4],chosenCols:['c','e']},
  {title:'Relabeled kernel matrix · L16 p. 54',label:'54 共同核心',rows:['K(f)','K₁(g)','K₂(g)'],
    bits:[['yf','xa','xb'],['yg','xa','xb'],['yg','xae','xbe','xd']],cols:['xa','xb','xae','xbe','xd','yf','yg'],
    chosenRows:[0,1],chosenCols:['xa','xb']}
];
export function evaluate(index,chosenRows,chosenCols){
  const {bits,cols}=cases[index];
  const full=chosenRows.length>0&&chosenCols.length>0&&chosenRows.every(i=>chosenCols.every(col=>bits[i].includes(col)));
  if(!full) return {full,maximal:false,rows:[],cols:[]};
  const rows=bits.flatMap((row,i)=>!chosenRows.includes(i)&&chosenCols.every(col=>row.includes(col))?[i]:[]);
  const columns=cols.filter(col=>!chosenCols.includes(col)&&chosenRows.every(i=>bits[i].includes(col)));
  return {full,maximal:rows.length===0&&columns.length===0,rows,cols:columns};
}
function defaults(index){
  const item=cases[index];
  return {index,rows:item.chosenRows,cols:item.chosenCols};
}
function validList(value,available){
  return [...new Set(value?.split(',').filter(Boolean).filter(item=>available.includes(item))??[])];
}
export function initial(params){
  const i=Number(params.get('matrix'));
  const state=defaults(cases[i]?i:0);
  const item=cases[state.index];
  return {...state,
    rows:params.has('rows')?validList(params.get('rows'),item.rows.map((_,j)=>String(j))).map(Number):state.rows,
    cols:params.has('cols')?validList(params.get('cols'),item.cols):state.cols};
}
export const parameters=({index,rows,cols})=>({matrix:index,rows:rows.join(','),cols:cols.join(',')});
const toggle=(list,item)=>list.includes(item)?list.filter(each=>each!==item):[...list,item];
export function update(state,key,value){
  if(key==='index'&&cases[Number(value)]) return defaults(Number(value));
  if(key==='reset') return defaults(state.index);
  const item=cases[state.index];
  if(key==='row'&&item.rows[Number(value)]!==undefined) return {...state,rows:toggle(state.rows,Number(value))};
  if(key==='col'&&item.cols.includes(value)) return {...state,cols:toggle(state.cols,value)};
  return state;
}
const center=(x,y,text,other='')=>label(x,y,text,'text-anchor="middle" '+other);
const highlight='#75bba9',quiet='#eee8d9';
const box=(x,y,w,h,fill,other='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+
  '" fill="'+fill+'" stroke="#9cafa6" '+other+'/>';
function choose(interactive,key,value,name,active){
  return interactive?' role="button" tabindex="0" aria-label="'+name+'" aria-pressed="'+active+'" data-view-action="'+key+'" data-view-value="'+value+'"':'';
}
function matrix(state,interactive){
  const {rows:chosenRows,cols:chosenCols,index}=state;
  const {rows,cols,title,bits}=cases[index];
  const left=73,width=314/cols.length,top=65,pitch=27;
  const heading=cols.map((col,j)=>{
    const x=left+j*width,active=chosenCols.includes(col);
    return '<g'+choose(interactive,'col',col,'選取欄 '+col,active)+'>'+
      box(x+1,35,width-2,27,active?highlight:quiet)+center(x+width/2,53,col,'font-size="15" font-weight="bold"')+'</g>';
  }).join('');
  const body=rows.map((row,i)=>{
    const y=top+i*pitch,active=chosenRows.includes(i);
    return '<g'+choose(interactive,'row',i,'選取列 '+row,active)+'>'+
      box(8,y,62,pitch-2,active?highlight:quiet)+label(15,y+17,row,'font-size="14" font-weight="bold"')+'</g>'+
      cols.map((col,j)=>{
        const selected=active&&chosenCols.includes(col),hit=bits[i].includes(col),x=left+j*width;
        return box(x+1,y,width-2,pitch-2,selected?(hit?'#bceadb':'#f1c4b6'):'#f8f5eb')+
          center(x+width/2,y+17,hit?'1':'0','font-size="15"'+(selected?' font-weight="bold"':''));
      }).join('');
  }).join('');
  const end=top+rows.length*pitch+18;
  const svgText=svg(396,end,title,(interactive?'<style>[data-view-action]:focus-visible rect{stroke:#ad512f;stroke-width:2.5}</style>':'')+
    label(8,19,title,'font-size="16" font-weight="bold"')+heading+body);
  return interactive?svgText.replace('role="img"','role="group"'):svgText;
}

export function frame(state){
  const item=cases[state.index],r=evaluate(state.index,state.rows,state.cols);
  const selectedDefault=state.rows.length===item.chosenRows.length&&state.cols.length===item.chosenCols.length&&
    item.chosenRows.every(i=>state.rows.includes(i))&&item.chosenCols.every(col=>state.cols.includes(col));
  const alt=state.index===0&&state.rows.length===3&&[0,1,2].every(i=>state.rows.includes(i))&&
    state.cols.length===1&&state.cols.includes('e');
  const sourceNotes=[
    'ce 對應 ace、bce，除去後是 a+b。也可試三列與欄 e。',
    '選中至少一列 x 與一列 s，抽 ce 為 z，可得 fₓ=z(a+b)+de+g，fₛ=zd+b。',
    'xa、xb 共同出現在 f 與 g 的核心，還原後是 a+b。'
  ];
  const note=!r.full?'點選列與欄。交集出現 0，或尚未選齊兩個方向。':
    r.maximal?'交集全為 1，且無法再加入列或欄。'+(selectedDefault?sourceNotes[state.index]:
      alt?'e 也是講義的 co-kernel，商為 ac+bc+d。':state.index===0&&state.rows.length<2?'至少要有兩列才對應講義的 co-kernel。':'') :
      '交集全為 1。還可加 '+r.rows.map(i=>item.rows[i]).concat(r.cols).join('、')+'，所以這個矩形仍能擴張。';
  return {
    controls:[
      {key:'index',kind:'select',label:'矩陣原例',value:state.index,options:cases.map(({label},value)=>({value,label}))},
      {key:'reset',label:'還原講義選取',options:[{value:'reset',label:'還原選取'}]}
    ],
    views:[{id:'kernel-matrix',label:'教材矩陣與選取',graphic:matrix(state,true)}],
    note,exports:[{label:'匯出矩陣',name:'l16-matrix-'+[49,52,54][state.index]+'.svg',content:()=>matrix(state,false)}]
  };
}
