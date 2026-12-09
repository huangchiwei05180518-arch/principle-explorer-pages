import {colors,ink,label,svg,wire} from './svg.mjs';

const modules=['M1','M2','M3'];
const nets={N1:['M1','M2'],N2:modules,N3:['M1','M3']};
const ids=Object.keys(nets);
const views=['matrix','edge','bipartite'];
const viewLabels=['矩陣','超邊','二分圖'];
const captions=['Incidence matrix','Hypergraph','Bipartite graph'];
const center=(x,y,text,extra='')=>label(x,y,text,'text-anchor="middle" font-size="17" '+extra);
const color=id=>colors[ids.indexOf(id)];
const belongs=(net,id)=>nets[net].includes(id);
const node=(x,y,text,active)=>`<circle cx="${x}" cy="${y}" r="21" fill="${active?'#dcefe6':'#fcf9f0'}" stroke="${active?ink:'#859891'}"/>`+center(x,y+6,text,'font-weight="bold"');
const toggle=(key,label,value,options)=>({key,label,value,options});

export function initial(params) {
  return {net:ids.includes(params.get('net'))?params.get('net'):'N2',sheet:views.includes(params.get('sheet'))?params.get('sheet'):'matrix'};
}
export const parameters=state=>state;
export function update(state,key,value) {
  if(key==='net'&&ids.includes(value)) return {...state,net:value};
  if(key==='sheet'&&views.includes(value)) return {...state,sheet:value};
  return state;
}

function graphic(net,sheet) {
  let body;
  if(sheet==='matrix'){
    body=ids.map((id,i)=>{
      const x=138+i*83;
      return (id===net?`<rect x="${x-30}" y="36" width="60" height="150" rx="3" fill="#e0efe8"/>`:'')+
        center(x,62,id,'font-weight="bold"')+
        modules.map((module,j)=>center(x,101+35*j,Number(belongs(id,module)))).join('');
    }).join('')+modules.map((name,i)=>center(50,101+35*i,name,'font-weight="bold"')).join('')+
      wire('M89 72H367M89 110H367M89 145H367M89 180H367','#b8c9c1');
  }else if(sheet==='edge'){
    const outlines={N1:'M194 45Q119 67 86 139Q72 180 115 177Q177 171 221 90Q236 50 194 45Z',
      N2:'M194 38Q138 42 74 141Q44 196 129 193H265Q345 193 312 141Q242 34 194 38Z',
      N3:'M202 45Q256 57 293 136Q318 177 278 178Q212 172 171 92Q149 57 202 45Z'};
    body=[...ids.filter(id=>id!==net),net].map(id=>wire(outlines[id],color(id),id===net?'style="stroke-width:3"':'stroke-dasharray="4 4" opacity=".45"')).join('')+
      [[194,74],[109,154],[278,154]].map(([x,y],i)=>node(x,y,modules[i],belongs(net,modules[i]))).join('')+
      center(30,68,'N1',`fill="${colors[0]}"`)+center(30,106,'N2',`fill="${colors[1]}"`)+center(30,144,'N3',`fill="${colors[2]}"`);
  }else{
    const ys=[62,116,170];
    body=ids.flatMap((id,i)=>modules.map((module,j)=>belongs(id,module)?
      wire(`M106 ${ys[j]}L286 ${ys[i]}`,color(id),id===net?'style="stroke-width:3"':'opacity=".35"'):'')).join('')+
      modules.map((id,i)=>node(85,ys[i],id,belongs(net,id))).join('')+
      ids.map((id,i)=>node(307,ys[i],id,id===net)).join('');
  }
  return svg(396,204,`${captions[views.indexOf(sheet)]}: ${net} joins ${nets[net].join(', ')}`,
    label(17,24,captions[views.indexOf(sheet)],'font-size="17" font-weight="bold"')+body);
}
export function frame({net,sheet}) {
  const current=()=>graphic(net,sheet);
  return {
    controls:[
      toggle('net','教材網路',net,ids.map(value=>({value,label:value}))),
      toggle('sheet','教材表示法',sheet,views.map((value,i)=>({value,label:viewLabels[i]})))
    ],
    views:[{id:'lecture-net',label:'教材網路表示',graphic:current()}],
    note:`L02 第 24 頁。 ${net} 連到 ${nets[net].join('、')}，三種表示法的端點一致。`,
    exports:[{label:'匯出教材 SVG',name:`l02-${net}-${sheet}.svg`,content:current}]
  };
}
