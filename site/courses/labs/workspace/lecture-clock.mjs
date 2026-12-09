import {ink,label,svg,wire} from './svg.mjs';

const rawSkew=[
  [
    [10,[[17,115],[105,115],[105,99],[88,99],[88,54]]],
    [9,[[17,115],[123,115],[123,170]]],
    [15,[[17,115],[198,115],[198,45]]],
    [12,[[17,115],[238,115]]],
    [15,[[17,115],[207,115],[207,192]]],
    [20,[[17,115],[214,115],[214,77],[294,77],[294,38]]]
  ],
  [
    [20,[[17,112],[226,112],[226,68],[99,68]]],
    [20,[[17,112],[226,112],[226,68],[275,68],[275,45],[226,45]]],
    [20,[[17,112],[226,112],[226,68],[275,68],[275,45],[310,45],[310,34]]],
    [20,[[17,112],[226,112],[226,123],[244,123],[244,170],[270,170],[270,126]]],
    [20,[[17,112],[226,112],[226,123],[244,123],[244,170],[138,170]]],
    [20,[[17,112],[226,112],[226,123],[244,123],[244,170],[270,170],[270,195],[234,195]]]
  ]
];
export function clockSkew(mode){
  const values=rawSkew[mode].map(([arrive])=>arrive);
  return Math.max(...values)-Math.min(...values);
}
export function hTree(depth){
  if(depth===1) return [1,5].flatMap(x=>[1,5].map(y=>[[3,6],[3,3],[x,3],[x,y]]));
  return [3,11].flatMap(x=>[3,11].flatMap(y=>[x-1,x+1].flatMap(a=>[y-2,y+2].map(b=>
    [[7,14],[7,7],[x,7],[x,y],[a,y],[a,b]]
  ))));
}
const length=path=>path.slice(1).reduce((sum,[x,y],i)=>sum+Math.abs(x-path[i][0])+Math.abs(y-path[i][1]),0);
const read=(value,max,fallback=0)=>Number.isInteger(Number(value))&&Number(value)>=0&&Number(value)<=max?Number(value):fallback;
export function initial(params){
  const mode=params.get('clock')==='h'?'h':'skew',variant=params.get('variant')==='1'?1:0;
  return {mode,variant,sink:read(params.get('sink'),mode==='h'?(variant?15:3):5)};
}
export const parameters=({mode,variant,sink})=>({clock:mode,variant,sink});
export function update(state,key,value){
  if(key==='mode') return initial(new URLSearchParams({clock:value}));
  if(key==='variant') return {...state,variant:read(value,1),sink:0};
  if(key==='sink') return {...state,sink:read(value,state.mode==='h'?(state.variant?15:3):5)};
  return state;
}

const center=(x,y,text,attrs='')=>label(x,y,text,'text-anchor="middle" '+attrs);
const pathData=points=>points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join('');
const emph='#9d4e26';
function draw(state,interactive){
  const {mode,variant,sink}=state,tree=mode==='h',size=variant?14:6;
  const scale=tree?220/size:1;
  const height=tree?283:243;
  const coordinates=point=>tree?[198+(point[0]-size/2)*scale,38+point[1]*scale]:point;
  const paths=tree?hTree(variant+1).map(path=>[length(path),path]):rawSkew[variant];
  const bounds=tree?'<rect x="'+(198-size*scale/2)+'" y="38" width="'+size*scale+'" height="'+size*scale+'" fill="none" stroke="#8ca198"/>':'';
  const grid=tree?Array.from({length:size-1},(_,i)=>{
    const z=i+1,[a,b]=coordinates([z,0]),[d,e]=coordinates([0,z]),[h]=coordinates([size,z]);
    return wire('M'+a+' '+b+'V'+(38+size*scale)+'M'+d+' '+e+'H'+h,'#b0bbb4','stroke-dasharray="2 3"');
  }).join(''):'';
  const trunk=paths.map(([,points])=>wire(pathData(points.map(coordinates)),ink)).join('');
  const route='<path d="'+pathData(paths[sink][1].map(coordinates))+'" fill="none" stroke="'+emph+'" stroke-width="3.2"/>';
  const points=paths.map(([value,path],i)=>{
    const [x,y]=coordinates(path.at(-1)),focus=i===sink;
    const attrs=interactive?' role="button" tabindex="0" aria-label="時脈端點 '+(i+1)+'" aria-pressed="'+focus+
      '" data-view-action="sink" data-view-value="'+i+'"':'';
    return '<g'+attrs+'><circle cx="'+x+'" cy="'+y+'" r="'+(focus?6.3:4.2)+'" fill="'+(focus?emph:'#165b50')+
      '" stroke="'+ink+'"/>'+(tree?'':label(x+8,y+2,value,'font-size="16" font-weight="bold"'))+'</g>';
  }).join('');
  const [px,py]=coordinates(paths[0][1][0]);
  const title=tree?'H-tree · '+paths.length+' sinks · L03 p. 10':'Clock arrival · L03 p. 4';
  const tap=tree?paths.at(-1)[1][2]:null;
  const [tx,ty]=tap?coordinates(tap):[0,0];
  const touch=tree?'<circle cx="'+tx+'" cy="'+ty+'" r="3.1" fill="'+ink+'"/>'+
    label(tx-9,ty+18,'Tap','text-anchor="end" font-size="12"'):'';
  const plot=svg(396,height,title,(interactive?'<style>[data-view-action]:focus-visible circle{stroke:#e08b5e;stroke-width:3}</style>':'')+
    label(9,18,title,'font-size="17" font-weight="bold"')+bounds+grid+trunk+route+points+touch+
    (tree?center(px,height-8,'Clock entry','font-size="13"'):label(15,138,'Clock entry','font-size="13"')));
  return interactive?plot.replace('role="img"','role="group"'):plot;
}
export function frame(state){
  const {mode,variant,sink}=state;
  const tree=mode==='h',paths=tree?hTree(variant+1):rawSkew[variant],values=tree?paths.map(length):paths.map(([v])=>v);
  const note=tree?'共 '+paths.length+' 個端點。點選可追一條路，所選沿格線長 '+values[sink]+
    ' 格，所有路徑等長。這裡比較線長。':
    '端點 '+(sink+1)+' 到達值 '+values[sink]+'。最大 − 最小 = '+Math.max(...values)+' − '+Math.min(...values)+
    ' = '+clockSkew(variant)+'，這就是全樹 skew。';
  return {
    controls:[
      {key:'mode',kind:'select',label:'講義圖',value:mode,options:[{value:'skew',label:'到達差 · p.4'},{value:'h',label:'H-tree · p.10'}]},
      {key:'variant',label:'講義比較',value:variant,options:(tree?['4 端點','16 端點']:['不等到達','等到達']).map((label,value)=>({label,value}))}
    ],
    views:[{id:'clock-reference',label:'講義分岔與端點',graphic:draw(state,true)}],note,
    exports:[{label:'匯出時脈圖',name:'l03-clock-'+mode+'-'+variant+'.svg',content:()=>draw(state,false)}]
  };
}
