import {colors,label,svg,wire} from './svg.mjs';
const ids=['subject','u','v','mux'];
const info=[
 ['原始樹','Subject tree · OR2',7,80,'U、V 送到 OR2。'],
 ['AO21 接 U','AO21 covers U + Q',6,85,'N、C 接 x1、x2，V 接 x3。'],
 ['AO21 接 V','AO21 covers V + Q',6,105,'A、B 接 x1、x2，U 接 x3。'],
 ['MUX2','MUX2 covers Q',7,45,'A 接 S，C 接 D0，B 接 D1。']
];
const path=d=>wire(d,colors[0]);
const text=(x,y,t)=>label(x,y,t,'text-anchor="middle" font-size="15"');
const box=(x,y,w,h,t)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#e0eee7" stroke="#065e54"/>`+text(x+w/2,y+h/2+5,t);
function tree(id){
 const bounds={u:'M149 44H344V147H253V103H149Z',v:'M253 74H344V178H149V117H253Z'};
 return path('M25 50H56M115 50H141V62H160M25 84H160M25 130H160M25 164H160')+
   box(56,36,59,28,'N: INV')+text(17,55,'A')+text(17,89,'C')+text(17,135,'A')+text(17,169,'B')+
   path('M224 73H239V90H267M224 147H239V130H267M332 110H370')+
   box(160,51,64,44,'U: AND2')+box(160,125,64,44,'V: AND2')+box(267,76,65,68,'Q: OR2')+text(380,115,'Q')+
   (bounds[id]?wire(bounds[id],colors[1],'stroke-dasharray="5 4"'):'');
}
export function mappingFigure(id,cover=false){
 const [,title,area,time]=info[ids.indexOf(id)];
 const pins={u:[['N','C','V'],['x1','x2','x3']],v:[['A','B','U'],['x1','x2','x3']],mux:[['A','C','B'],['S','D0','D1']]};
 const body=id==='subject'||cover?tree(id):
   box(132,53,146,111,id==='mux'?'MUX2':'AO21')+
   pins[id][0].map((name,i)=>{const y=73+i*35;return text(25,y+5,name)+path(`M39 ${y}H132`)+text(153,y+5,pins[id][1][i]);}).join('')+
   path('M278 109H368')+text(380,114,'Q');
 return svg(396,209,title,label(12,23,cover?'Subject tree · selected cover':title,'font-size="18" font-weight="bold"')+
   body+label(14,198,`Total area ${area} · Q arrival ${time} ps`,'font-size="16" font-weight="bold"'));
}
export function initial(params){const m=params.get('mapping');return {mapping:ids.includes(m)?m:'subject'};}
export const parameters=s=>s;
export function update(s,key,value){return key==='mapping'&&ids.includes(value)?{mapping:value}:s;}
export function frame({mapping}){
 const [,title,,,note]=info[ids.indexOf(mapping)];
 const draw=()=>mappingFigure(mapping),boundary=['u','v'].includes(mapping);
 return {controls:[{key:'mapping',label:'技術映射候選',value:mapping,options:ids.map((value,i)=>({value,label:info[i][0]}))}],
 views:[{id:'mapping',label:'候選接腳',graphic:draw()},...(boundary?[{id:'cover',label:'原樹覆蓋邊界',graphic:mappingFigure(mapping,true)}]:[])],
 note,exports:[{label:'接腳 SVG',name:'mapping-'+mapping+'.svg',content:draw},...(boundary?[{label:'邊界 SVG',name:'cover-'+mapping+'.svg',content:()=>mappingFigure(mapping,true)}]:[])]};
}
