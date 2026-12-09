import {ink,label,svg,wire} from './svg.mjs';
import {shapeA,shapeB,combine,sequence,slicing,expression} from './floorplan-source.mjs';

const cases=[{value:'slice',label:'切割樹 · L08'},{value:'shape',label:'形狀曲線 · L08'},{value:'pair',label:'序列對 · L09'}];
const tree=slicing();
const tokens=[...expression].flatMap((token,id)=>'HV'.includes(token)?[id]:[]);
const integer=(value,items,fallback)=>items.includes(Number(value))?Number(value):fallback;
const modes=cases.map(c=>c.value);
export function initial(params){
  const mode=modes.includes(params.get('floor'))?params.get('floor'):'slice';
  const variant=params.get('variant')==='move'?'move':'original';
  return {mode,variant,direction:params.get('cut')==='H'?'H':'V',
    node:integer(params.get('node'),tokens,12),cell:integer(params.get('cell'),[0,1,2,3,4,5,6,7,8],0),
    block:integer(params.get('block'),[1,2,3,4,5],3)};
}
export function parameters(state){
  const {mode,variant,direction,node,cell,block}=state;
  return {floor:mode,...(mode==='pair'?{variant,block}:mode==='shape'?{cut:direction,cell}:{node})};
}
export function update(state,key,value){
  switch(key){
    case 'case': return modes.includes(value)?{...state,mode:value}:state;
    case 'node': return {...state,node:integer(value,tokens,state.node)};
    case 'cell': return {...state,cell:integer(value,[0,1,2,3,4,5,6,7,8],state.cell)};
    case 'block': return {...state,block:integer(value,[1,2,3,4,5],state.block)};
    case 'direction': return {...state,direction:value==='H'?'H':'V'};
    case 'variant': return {...state,variant:value==='move'?'move':'original'};
    default:return state;
  }
}
const palette=['#d0aeee','#aadde3','#dad8a1','#a9dcc2','#f2c999','#c7c8f0','#e9b8cb'];
const active='#984419';
const center=(x,y,value,extra='')=>label(x,y,value,'text-anchor="middle" '+extra);
const heading=(value)=>label(9,19,value,'font-size="17" font-weight="bold"');
const rect=(x,y,w,h,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+ink+'" '+extra+'/>';
const action=(interactive,key,value,name,current)=>interactive?' role="button" tabindex="0" aria-label="'+name+
  '" aria-pressed="'+current+'" data-view-action="'+key+'" data-view-value="'+value+'"':'';
const graphic=(title,height,body,interactive)=>svg(396,height,title,(interactive?
  '<style>[data-view-action]:focus-visible rect,[data-view-action]:focus-visible circle{stroke:#9d401d;stroke-width:3}</style>':'')+body)
  .replace('role="img"',interactive?'role="group"':'role="img"');

function sliceTree(selected,interactive){
  const at=id=>{
    const {column,depth}=tree.positions.get(id);
    return [36+column*54,43+depth*34];
  };
  const outline=tree.postorder.flatMap(node=>node.left?[node.left,node.right].map(child=>{
    const [x,y]=at(node.id),[a,b]=at(child.id);
    return wire('M'+x+' '+(y+10)+'L'+a+' '+(b-10),node.id===selected?active:ink);
  }):[]).join('');
  const nodes=tree.postorder.map(node=>{
    const {id,token}=node,[x,y]=at(id),hit=id===selected;
    return '<g'+(node.left?action(interactive,'node',id,'選取切割 '+token+'，位置 '+(id+1),hit):'')+'>'+
      '<circle cx="'+x+'" cy="'+y+'" r="11.5" fill="'+(node.left?'#f1e8d7':palette[+token-1])+
      '" stroke="'+(hit?active:ink)+'" stroke-width="'+(hit?2.6:1.2)+'"/>'+
      center(x,y+4,token,'font-size="15" font-weight="bold"')+'</g>';
  }).join('');
  return graphic('Slicing tree · L08 p.17',222,heading('Slicing tree · L08 p. 17')+
    outline+nodes+label(10,211,expression,'font-size="18" font-weight="bold"'),interactive);
}
function slicingPlan(selected){
  const pos=tree.regions.get(selected),op=tree.postorder[selected];
  const x=n=>93+n*2,y=n=>231-n*2;
  const boxes=tree.leaves.map(({token,x:a,y:b,w,h})=>
    rect(x(a),y(b+h),w*2,h*2,palette[+token-1])+center(x(a+w/2),y(b+h/2)+5,token,'font-size="18" font-weight="bold"')).join('');
  const segment=op.token==='V'?'M'+x(pos.x+op.left.w)+' '+y(pos.y)+'V'+y(pos.y+pos.h):
    'M'+x(pos.x)+' '+y(pos.y+op.left.h)+'H'+x(pos.x+pos.w);
  return graphic('Slicing floorplan · L08 p.17',247,heading('Slicing floorplan · L08 p. 17')+boxes+
    '<path d="'+segment+'" fill="none" stroke="'+active+'" stroke-width="3" stroke-dasharray="5 3"/>',false);
}

function shapePlot(direction,selected,interactive){
  const points=combine(direction);
  const boxes=points.map((point,i)=>{
    const {row,column,w,h,dominated}=point,[aw,ah]=shapeA[column],[bw,bh]=shapeB[row];
    const a=49+column*114, b=52+row*76;
    const size=direction==='V'?6:4,px=a+43-w*size/2,base=b+50;
    const peerX=direction==='V'?px+aw*size:px;
    const peerY=direction==='V'?base-bh*size:base-(ah+bh)*size;
    const focus=i===selected;
    return '<g'+action(interactive,'cell',i,'A'+(column+1)+' 和 B'+(row+1)+'，'+w+' 乘 '+h,focus)+'>'+
      rect(a,b-3,84,72,focus?'#ede4f6':'#f8f4ea',focus?'stroke-width="2"':'stroke-opacity=".32"')+
      rect(px,base-ah*size,aw*size,ah*size,'#addcd9')+
      rect(peerX,peerY,bw*size,bh*size,'#c2b0ed')+
      (dominated?'<path d="M'+(a+15)+' '+(b+8)+'L'+(a+69)+' '+(b+54)+'M'+(a+69)+' '+(b+8)+
       'L'+(a+15)+' '+(b+54)+'" stroke="#8d412b" stroke-width="1.5" opacity=".77"/>':'')+
      center(a+42,b+64,w+' × '+h,'font-size="13" font-weight="bold"')+'</g>';
  }).join('');
  const columns=shapeA.map(([w,h],i)=>center(92+i*114,38,'A'+(i+1)+'  '+w+'×'+h,'font-size="14" font-weight="bold"')).join('');
  const rows=shapeB.map(([w,h],i)=>label(8,75+i*76,'B'+(i+1),'font-size="14" font-weight="bold"')+
    label(8,91+i*76,w+'×'+h,'font-size="13"')).join('');
  const title=direction==='V'?'Shape combinations · L08 p. 27':'Horizontal cut · L08 pp. 26–27';
  return graphic(title,286,heading(title)+columns+rows+boxes,interactive);
}

const dec=value=>''+(value/10);
function packing(model,selected,interactive){
  const factor=Math.min(288/model.w,166/model.h),x=value=>53+value*factor,y=value=>199-value*factor;
  const board=rect(53,y(model.h),model.w*factor,model.h*factor,'none','stroke-dasharray="4 2"');
  const blocks=model.blocks.map(({id,w,h,x:a,y:b})=>{
    const hit=+id===selected;
    return '<g'+action(interactive,'block',id,'選取元件 '+id,hit)+'>'+
      rect(x(a),y(b+h),w*factor,h*factor,palette[+id-1],hit?'stroke-width="2.8"':'')+
      center(x(a+w/2),y(b+h/2)+5,id,'font-size="17" font-weight="bold"')+'</g>';
  }).join('');
  return graphic('Sequence pair realization',228,heading('Sequence-pair realization · L09 p. 14')+board+blocks+
    label(53,217,dec(model.w)+' × '+dec(model.h)+'  ·  ('+model.positive+', '+model.negative+')','font-size="14"'),interactive);
}

const layouts={
  H:{1:[65,73],3:[151,39],2:[262,50],4:[152,146],5:[332,113]},
  V:{1:[59,78],3:[150,49],2:[273,52],4:[170,147],5:[323,127]}
};
function constraints(model,axis,selected,interactive){
  const edges=axis==='H'?model.horizontal:model.vertical,layout=layouts[axis];
  const used=new Set(edges.map(([,b])=>b)),source=axis==='H'?[39,152]:[263,174];
  const map={s:source,...layout};
  const withSource=[...edges,...model.blocks.filter(({id})=>!used.has(id)).map(({id})=>['s',id,0])];
  const horizontalWeights={'12':[182,68],'35':[242,87]};
  const links=withSource.map(([a,b,c])=>{
    const [x,y]=map[a],[u,v]=map[b],len=Math.hypot(u-x,v-y);
    const dx=(u-x)/len,dy=(v-y)/len;
    const tx=u-dx*14,ty=v-dy*14,bx=tx-dx*6,by=ty-dy*6;
    const bold=+a===selected||+b===selected,color=bold?active:ink;
    const ratio=axis==='H'&&a==='4'&&b==='2'?.32:.5;
    const fixed=axis==='H'?horizontalWeights[a+b]:null;
    const [lx,ly]=fixed??[x+(u-x)*ratio+dy*12,y+(v-y)*ratio-dx*12];
    return wire('M'+(x+dx*14)+' '+(y+dy*14)+'L'+bx+' '+by,color)+
      '<path d="M'+tx+' '+ty+'L'+(bx-dy*3.2)+' '+(by+dx*3.2)+'L'+(bx+dy*3.2)+' '+(by-dx*3.2)+'Z" fill="'+color+'"/>'+
      center(lx,ly,dec(c),'font-size="13"'+(bold?' font-weight="bold"':''));
  }).join('');
  const marks=Object.entries(map).map(([id,[x,y]])=>{
    const hit=+id===selected;
    return '<g'+(id==='s'?'':action(interactive,'block',id,'選取元件 '+id,hit))+'><circle cx="'+x+'" cy="'+y+
      '" r="14" fill="'+(id==='s'?'#f3eadc':palette[+id-1])+'" stroke="'+(hit?active:ink)+'"'+(hit?' stroke-width="2.7"':'')+'/>'+
      center(x,y+5,id,'font-size="16" font-weight="bold"')+'</g>';
  }).join('');
  return graphic('Constraint graph '+axis,200,heading(axis==='H'?'Horizontal graph · Gh':'Vertical graph · Gv')+links+marks,interactive);
}

export function frame(state){
  const {mode,node,direction,cell,variant,block}=state;
  const choice=(key,title,value,options,kind)=>({key,label:title,value,options,...(kind?{kind}:{})});
  const controls=[choice('case','樓層規劃講義圖',mode,cases,'select')],views=[],exports=[];
  const view=(id,title,draw)=>{
    views.push({id,label:title,graphic:draw(true)});
    exports.push({label:'匯出'+title,name:'floorplan-'+id+'.svg',content:()=>draw(false)});
  };
  let note;
  if(mode==='slice'){
    view('slice-tree','切割樹',interactive=>sliceTree(node,interactive));
    view('slice-plan','切割布局',()=>slicingPlan(node));
    const op=tree.postorder[node];
    note='後序式 '+expression+'。所選 '+op.token+' 把兩個子區'+(op.token==='H'?'由下往上疊合。':'由左往右拼接。')+
      '布局長寬按原圖比例重建。';
  }else if(mode==='shape'){
    controls.push(choice('direction','切法',direction,[{value:'V',label:'左右 V'},{value:'H',label:'上下 H'}]));
    view('shape-curve','形狀組合',interactive=>shapePlot(direction,cell,interactive));
    const points=combine(direction),{w,h,row,column,dominated}=points[cell],minimum=Math.min(...points.map(point=>point.area));
    const witness=points.find(other=>other.w<=w&&other.h<=h&&(other.w<w||other.h<h));
    note='A'+(column+1)+' 和 B'+(row+1)+' 得 '+w+'×'+h+'。'+(dominated?'由 '+witness.w+'×'+witness.h+' 支配，可刪除。':'尺寸未被其他組合支配。')+
      '最小外框面積 '+minimum+'。V 為講義原例。';
  }else{
    controls.push(choice('variant','序列對',variant,[{value:'original',label:'講義原例'},{value:'move',label:'交換 2、5'}]));
    const model=sequence(variant),here=model.blocks.find(({id})=>+id===block);
    view('pair-plan','序列對布局',interactive=>packing(model,block,interactive));
    view('pair-horizontal','水平限制圖',interactive=>constraints(model,'H',block,interactive));
    view('pair-vertical','垂直限制圖',interactive=>constraints(model,'V',block,interactive));
    note='元件 '+block+' 座標 ('+dec(here.x)+', '+dec(here.y)+') 由兩張限制圖的最長路徑算出。'+
      '依矩形標示，元件 3 的寬為 1.3；圖上 3→5 印為 1.1。元件 3 的高 2.2 依原布局比例估讀。';
  }
  return {controls,views,note,exports};
}
