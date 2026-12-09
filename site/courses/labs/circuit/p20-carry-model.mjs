import {measureFig3b} from './fig3b-model.mjs';

const rows=[
 [['l0','b','ab'],['l0','bb','cb'],['l1','bb','c'],['l1','b','a']],
 [['r0','bb','ab'],['r0','b','cb'],['r1','b','c'],['r1','bb','a']],
 [['cl','a','l0'],['cl','ab','r0'],['cr','a','l1'],['cr','ab','r1']]
];
const pins=rows.flat().map(([d,g,s],i)=>({id:'mcarry'+(i+1),kind:'mos',d,g,s,b:'0',model:'NDEV',w:1,l:.18}));
const pair=[['co','cl'],['cob','cr']];
const inv=pair.flatMap(([d,g])=>[
 {id:'mn'+d,kind:'mos',d,g,s:'0',b:'0',model:'NDEV',w:1,l:.18},
 {id:'mp'+d,kind:'mos',d,g,s:'vdd',b:'vdd',model:'PDEV',w:2,l:.18}]);
export function p20CarryProject(a=1,b=0,c=1){
 if (![a,b,c].every(x=>x===0||x===1)) throw Error('Expected A/B/C bits');
 const voltage={a,ab:1-a,b,bb:1-b,c,cb:1-c,vdd:1};
 const parts=[
  ...Object.entries(voltage).map(([p,n])=>({id:'v'+p,kind:'dc',p,n:'0',v:n*1.8})),...pins.map(x=>({...x})),...inv.map(x=>({...x})),
  ...pair.map(([p])=>({id:'c'+p,kind:'cap',p,n:'0',ff:20}))];
 const node=['l0','l1','r0','r1','cl','cr','co','cob'];
 return {version:1,title:'A5 p5-20 Fig4 CPL carry only',parts,nets:['0',...Object.keys(voltage),...node],probes:node.map(net=>({kind:'voltage',net})),tran:{step:'10p',stop:'1n',max:'10p'}};
}
export const measureP20Carry=measureFig3b;
export function traceP20Carry(p){
 const dev=p.parts.filter(q=>q.kind==='mos'), want=[...pins,...inv];
 if(dev.length!==want.length||dev.some((q,i)=>['id','s','d','g','b','model'].some(k=>q[k]!==want[i][k])))throw Error('Unexpected Fig.4 CPL carry pole or inverter pin');
 const ctrl=Object.fromEntries(p.parts.filter(q=>q.kind==='dc').map(q=>[q.p,q.v]));
 return {dev,ctrl,source:n=>dev.slice(0,12).find(q=>q.d===n&&ctrl[q.g]===1.8)?.s};
}
const bg='#f7faf8',ink='#255144',hot='#a14b1f',labels={a:'A',ab:'A′',b:'B',bb:'B′',c:'C',cb:'C′',l0:'L0',l1:'L1',r0:'R0',r1:'R1'};
const wire=(d,color=ink,w=2)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.4" fill="${ink}"/>`;
const tx=(x,y,t,extra='')=>`<text x="${x}" y="${y}" ${extra}>${t}</text>`;
export function p20CarrySvg(p){
 const {dev,ctrl}=traceP20Carry(p), hold='text-anchor="middle"';
 const pass=(m,x,y,writetop=true)=>{
  const active=ctrl[m.g]===1.8,c=active?hot:ink,w=active?3:2;
  return (writetop?tx(x,y-46,labels[m.s],hold):'')+
   wire(`M${x} ${y-36}v20 m0 0v7h8v18h-8v7 M${x-6} ${y-9}v18 M${x-18} ${y}h12 M${x} ${y+16}v26`,c,w)+
   tx(x-22,y+5,labels[m.g],'text-anchor="end" font-size="16" fill="'+c+'"')+dot(x,y+42);
 };
 const module=(index,start)=>dev.slice(index,index+4).map((m,j)=>pass(m,start+76*j,116)).join('')+
  wire(`M${start} 158h76 M${start+152} 158h76 M${start+38} 158v35 M${start+190} 158v35`)+
  dot(start+38,158)+dot(start+190,158)+tx(start+43,179,dev[index].d.toUpperCase(),'font-size="15"')+tx(start+195,179,dev[index+2].d.toUpperCase(),'font-size="15"');
 const xs=[165,245,435,515], y=332;
 const bottom=dev.slice(8,12).map((m,i)=>pass(m,xs[i],y,false)).join('');
 const inverter=(x,t)=>wire(`M${x} 374v29 m-17 0h34l-17 26z M${x} 436v14`)+dot(x,374)+
  `<circle cx="${x}" cy="432.5" r="3.5" stroke="${ink}" stroke-width="2" fill="${bg}"/>`+tx(x,470,t,hold+' font-weight="700"');
 const crossing='M418 193V223L245 263V296';
 return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="509" viewBox="0 0 680 509" role="img" aria-label="圖四進位電路，兩個 B 控制的上層網路，交叉後交給 A 控制的下層網路，兩側分別經反相器輸出" fill="${ink}" font-family="system-ui,sans-serif" font-size="19"><rect width="680" height="509" rx="8" fill="${bg}"/>`+
 tx(18,28,'CPL 全加器｜進位支路','font-weight="700"')+
 module(0,67)+module(4,380)+
 wire('M105 193V223L165 263V296 M257 193V223L435 263V296 M570 193V223L515 263V296')+
 wire(crossing,bg,8)+wire(crossing)+tx(338,216,'交叉不相接',hold+' font-size="14"')+bottom+
 wire('M165 374h80 M435 374h80')+inverter(205,'Cₒ')+inverter(475,'Cₒ′')+
 tx(18,495,'棕色：這組輸入下閘極為高。交叉線無接點；實心點才相接。','font-size="14"')+'</svg>';
}
