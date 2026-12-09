import {ink,label,svg,wire} from './svg.mjs';
import {bdd,evaluateBdd,cubeContains,cubePoints,twoLevelOn,twoLevelPrimes,espressoOn,espressoStages} from './logic-example.mjs';

const options=[{value:'reduce',label:'ROBDD 化簡 · L13'},{value:'order',label:'ROBDD 換序 · L13'},
  {value:'cover',label:'質涵項覆蓋 · L14'},{value:'espresso',label:'MINI／Espresso · L15'}];
const modes=options.map(({value})=>value);
const sourceOrder={reduce:'xyz',order:'abcd'};
const tracks={mini:[0,1,2,3,4],espresso:[0,1,5]};
const labels=['α','β','γ','δ'];
const covers=[[0,1,3],[0,2,3]];
const read=(value,min,max,fallback)=>Number.isInteger(Number(value))&&Number(value)>=min&&Number(value)<=max?Number(value):fallback;
export function initial(params){
  const mode=modes.includes(params.get('logic'))?params.get('logic'):'reduce';
  const track=params.get('track')==='espresso'?'espresso':'mini';
  const max=mode==='reduce'?3:tracks[track].length-1;
  return {mode,track,stage:read(params.get('stage'),0,max,0),alt:mode==='order'&&params.get('alt')==='1'?1:0,
    bits:read(params.get('bits'),0,mode==='order'?15:7,0),cover:params.get('cover')==='1'?1:0,term:read(params.get('term'),0,10,0)};
}
export function parameters(state){
  const {mode,stage,alt,bits,cover,track,term}=state;
  return {logic:mode,...(mode==='reduce'||mode==='order'?{stage,alt,bits}:mode==='cover'?{cover,term}:{track,stage,term})};
}
export function update(state,key,value){
  switch(key){
    case 'mode':return modes.includes(value)?initial(new URLSearchParams({logic:value})):state;
    case 'track':return {...state,track:value==='espresso'?'espresso':'mini',stage:0,term:0};
    case 'step':{
      const limit=state.mode==='reduce'?3:tracks[state.track].length-1;
      return {...state,stage:read(state.stage+Number(value),0,limit,state.stage),term:0};
    }
    case 'alt':case 'cover':return {...state,[key]:read(value,0,1,state[key])};
    case 'bits':return {...state,bits:read(value,0,state.mode==='order'?15:7,state.bits)};
    case 'term':return {...state,term:read(value,0,10,state.term)};
    default:return state;
  }
}

const center=(x,y,value,attr='')=>label(x,y,value,'text-anchor="middle" '+attr);
const heading=value=>label(8,18,value,'font-size="17" font-weight="bold"');
const cutColor='#91451e',color0='#506c83',color1='#19725d';
const box=(x,y,w,h,color,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'" stroke="'+ink+'" '+extra+'/>';
const colors=['#b9e7db','#f1d9ae','#e2d2ee','#c6dbed','#eacbd7'];
const nice=name=>name==='x'?'x₁':name==='y'?'x₂':name==='z'?'x₃':name;
const bitsOf=(number,n)=>number.toString(2).padStart(n,'0');

const stages=['Full tree','Share terminals','Merge x₃ subgraphs','Remove redundant tests'];
function bddGraphic(model,chosen,title){
  const depth=model.order.length;
  const levelRange=Array.from({length:depth+1},(_,i)=>model.nodes.filter(node=>node.level===i));
  const positions=new Map();
  const classic=depth===3&&model.nodes.filter(item=>item.name).length===3;
  for(const [i,nodes] of levelRange.entries()) for(const [j,node] of nodes.entries()){
    const lectureX=classic?{x:198,y:266,z:131}[node.name]:null;
    positions.set(node.id,[lectureX??34+(328*(j+.5)/nodes.length),56+i*43]);
  }
  const lines=model.nodes.flatMap(node=>node.name?[node.low,node.high].map((target,bit)=>{
    const [x,y]=positions.get(node.id),[u,v]=positions.get(target.id);
    const xx=x+(bit?6:-6),yy=y+9,ey=v-11;
    const jumps=model.nodes.some(other=>{
      if(!other.name||other.level<=node.level||other.level>=target.level) return false;
      const [ox,oy]=positions.get(other.id);
      return Math.abs(ox-(xx+(u-xx)*(oy-yy)/(ey-yy)))<15;
    });
    const side=bit?383:13;
    const startX=jumps?side:xx,startY=jumps?ey-17:yy;
    const dx=u-startX,dy=ey-startY,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,bx=u-ux*6,by=ey-uy*6;
    const route=jumps?'M'+xx+' '+yy+' Q'+xx+' '+(yy+10)+' '+side+' '+(yy+13)+' V'+startY+' L'+bx+' '+by:
      'M'+xx+' '+yy+' L'+bx+' '+by;
    const hot=chosen.path.some(([id,b])=>id===node.id&&b===bit);
    const color=hot?cutColor:bit?color1:color0;
    return '<path d="'+route+'" fill="none" stroke="'+color+'" stroke-width="'+(hot?2.9:1.35)+'"'+(bit?'':' stroke-dasharray="4 2"')+'/>'+
      '<path d="M'+u+' '+ey+'L'+(bx-uy*2.4)+' '+(by+ux*2.4)+'L'+(bx+uy*2.4)+' '+(by-ux*2.4)+'Z" fill="'+color+'"/>';
  }):[]).join('');
  const nodes=model.nodes.map(node=>{
    const [x,y]=positions.get(node.id),on=node.id===chosen.end||chosen.path.some(([id])=>id===node.id);
    const body=node.name?'<circle cx="'+x+'" cy="'+y+'" r="11.8" fill="'+(on?'#f1d8b3':'#e8efed')+'" stroke="'+ink+'"/>':
      box(x-11,y-11,22,22,on?'#c5eadf':'#f5f1e9');
    return body+center(x,y+4,node.name?nice(node.name):node.terminal,'font-size="15" font-weight="bold"');
  }).join('');
  return svg(396,depth*43+88,title,heading(title)+lines+nodes+
    label(8,depth*43+82,'Dashed: 0 edge · Solid: 1 edge · Bold: input path','font-size="13"'));
}

const iso=[[18,69],[53,69],[18,110],[53,110],[47,52],[82,52],[47,93],[82,93]];
function cubePlane(groups,selected,n){
  const items=Array.from({length:2**n},(_,i)=>bitsOf(i,n));
  const panels=n===3?[items]:[items.filter(v=>v[3]==='0'),items.filter(v=>v[3]==='1')];
  const colorsOn=new Set(groups.flatMap(cube=>cubePoints(cube,n)));
  const picked=new Set(cubePoints(selected,n));
  const drawing=panels.map((panel,k)=>{
    const x0=n===3?81:20+k*194,factor=n===3?2.5:1.62;
    const point=i=>[x0+iso[i][0]*factor,48+(iso[i][1]-52)*factor];
    const wires=panel.flatMap((a,i)=>panel.flatMap((b,j)=>{
      if(j<=i||[...a].filter((bit,index)=>b[index]!==bit).length!==1) return [];
      const [x,y]=point(i),[u,v]=point(j);
      return [wire('M'+x+' '+y+'L'+u+' '+v,picked.has(a)&&picked.has(b)?cutColor:'#83948c')];
    })).join('');
    return (n===4?label(x0+56,36,'d = '+k,'font-size="14" font-weight="bold"'):'')+wires+
      panel.map((bit,i)=>{
        const [x,y]=point(i),focus=picked.has(bit);
        return '<circle cx="'+x+'" cy="'+y+'" r="'+(focus?5.6:4.2)+'" fill="'+(focus?'#e5b87c':colorsOn.has(bit)?'#68b49e':'#f4f1e9')+
          '" stroke="'+ink+'" stroke-width="1.1"/>'+label(x+8,y+3,bit,'font-size="12" stroke="#fbf7ef" stroke-width="2.3" paint-order="stroke"'+(focus?' font-weight="bold"':''));
      }).join('');
  }).join('');
  return svg(396,n===3?232:195,n===3?'L14 p. 25 Boolean cube':'L15 pp. 40–47 four-dimensional cube, split by d',
    heading(n===3?'Prime implicants · L14 p. 25':'Cover by d slice · L15 pp. 40–47')+drawing+
    label(8,n===3?219:163,'Orange: selected cube · Green: ON · White: OFF','font-size="13"')+
    (n===4?label(8,183,'Equal abc across slices differ only in d.','font-size="13"'):''));
}
function matrix(selection,focus){
  const cells=twoLevelOn.map((bits,i)=>label(13,66+i*26,bits,'font-size="15" font-weight="bold"')+
    twoLevelPrimes.map((term,j)=>center(122+j*76,66+i*26,cubeContains(term,bits)?1:'—','font-size="15"')).join('')).join('');
  const chosen=selection.map(j=>box(90+j*76,32,64,157,focus===j?'#eadbc5':'#d9eee2','stroke-opacity=".35"')).join('');
  return svg(396,228,'Prime implicant table and Petrick choices',
    heading('Prime implicant chart · L14 pp. 25–27')+chosen+
    labels.map((name,j)=>center(122+j*76,48,name+' '+twoLevelPrimes[j],'font-size="15" font-weight="bold"')).join('')+cells+
    label(9,212,'Petrick: αβδ  or  αγδ','font-size="17" font-weight="bold"'));
}

export function frame(state){
  const {mode,stage,alt,bits,cover,track,term}=state;
  const pick=(key,title,value,options,kind)=>({key,label:title,value,options,...(kind?{kind}:{})});
  const pair=(a,b)=>[{value:0,label:a},{value:1,label:b}];
  const controls=[pick('mode','邏輯講義圖',mode,options,'select')],views=[],exports=[];
  const add=(id,label,draw)=>{
    views.push({id,label,graphic:draw()});
    exports.push({label:'匯出'+label,name:'cad-'+id+'.svg',content:draw});
  };
  const steppers=(current,last)=>({key:'step',label:'步數',indicator:(current+1)+'／'+(last+1),options:[
    {value:-1,label:'←',name:'上一步',disabled:current===0},{value:1,label:'→',name:'下一步',disabled:current===last}
  ]});
  let note;
  if(mode==='reduce'||mode==='order'){
    const symbols=[...sourceOrder[mode]],sequence=bitsOf(bits,symbols.length);
    const input=Object.fromEntries(symbols.map((name,i)=>[name,Number(sequence[i])]));
    const model=bdd(mode,alt,mode==='order'?3:stage),active=evaluateBdd(model,input);
    controls.push(pick('bits',symbols.map(nice).join(''),bits,Array.from({length:2**symbols.length},(_,value)=>({value,label:'輸入 '+bitsOf(value,symbols.length)})),'select'));
    if(mode==='order') controls.push(pick('alt','變數順序',alt,pair('a b c d','a d b c')));
    else controls.push(steppers(stage,3));
    add('bdd','決策圖',()=>bddGraphic(model,active,mode==='order'?'F = (a ⊕ d)(b ⊕ c)':stages[stage]+' · x₁x₂ + x₃'));
    const count=model.nodes.filter(node=>node.name).length;
    const path=active.path.map(([id,bit])=>nice(model.nodes.find(node=>node.id===id).name)+'='+bit).join(' → ');
    note='輸入 '+sequence+' 依 '+path+' 到終端 '+active.result+'。此圖有 '+count+' 個決策節點。';
  }else if(mode==='cover'){
    const selected=covers[cover],focus=read(term,0,3,0);
    controls.push(pick('cover','最小覆蓋',cover,pair('αβδ','αγδ')));
    controls.push(pick('term','檢視質涵項',focus,twoLevelPrimes.map((cube,value)=>({value,label:labels[value]+' '+cube})),'select'));
    add('boolean-cube','布林立方體',()=>cubePlane(selected.map(i=>twoLevelPrimes[i]),twoLevelPrimes[focus],3));
    add('prime-chart','質涵項表',()=>matrix(selected,focus));
    note=labels[focus]+' 覆蓋 '+cubePoints(twoLevelPrimes[focus],3).join('、')+'。所選 '+selected.map(i=>labels[i]).join('')+
      ' 覆蓋全部 '+twoLevelOn.length+' 個 ON 點，共 3 項。α 和 δ 必選；β 或 γ 都可補 101。';
  }else{
    const path=tracks[track],now=espressoStages[path[stage]],focus=read(term,0,now.cubes.length-1,0);
    controls.push(pick('track','縮減演算法',track,[{value:'mini',label:'MINI'},{value:'espresso',label:'Espresso'}]));
    controls.push(steppers(stage,path.length-1));
    controls.push(pick('term','檢視目前項',focus,now.cubes.map((cube,value)=>({value,label:now.labels[value]+(cube===now.labels[value]?'':' '+cube)})),'select'));
    add('logic-cover','覆蓋圖',()=>cubePlane(now.cubes,now.cubes[focus],4));
    note=now.title+'。'+now.note+' 選中 '+now.cubes[focus]+'，整組涵蓋 '+espressoOn.length+' 個 ON 點。';
  }
  return {controls,views,note,exports};
}
