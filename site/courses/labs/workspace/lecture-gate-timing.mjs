import {ink,label,svg,wire} from './svg.mjs';

const nodes=[
  ['PI1',0,[]],['PI2',0,[]],['PI3',0,[]],
  ['A',1,['PI1']],['B',3,['PI2']],['C',1,['PI3']],
  ['D',4,['A','B']],['E',6,['B']],['F1',4,['B','C']],['F2',4,['B','C']],
  ['G',6,['D']],['H',6,['D','E']],['I',5,['E','F2']],
  ['K',5,['G','E']],['L',7,['G','H','F1']],['M',4,['I']],
  ['PO1',0,['K']],['PO2',0,['L']],['PO3',0,['M']]
].map(([id,delay,input])=>({id,delay,input}));
const byId=new Map(nodes.map(node=>[node.id,node]));
const next=new Map(nodes.map(({id})=>[id,nodes.filter(node=>node.input.includes(id))]));

const modes=[
  {value:'arrival',label:'到達時間'},{value:'required',label:'需求時間'},{value:'slack',label:'餘裕'}
];
const periods=[18,22,24];
const defaultMode=value=>modes.some(item=>item.value===value)?value:'arrival';

export function analyze(period){
  const arrival=new Map(),required=new Map();
  for(const {id,delay,input} of nodes){
    arrival.set(id,delay+Math.max(0,...input.map(pin=>arrival.get(pin))));
  }
  for(const {id} of [...nodes].reverse()){
    const child=next.get(id);
    required.set(id,child.length?Math.min(...child.map(node=>required.get(node.id)-node.delay)):period);
  }
  let last=nodes.filter(node=>node.id.startsWith('PO'))
    .reduce((a,b)=>arrival.get(a.id)>=arrival.get(b.id)?a:b);
  const length=arrival.get(last.id),longest=[last.id];
  while(last.input.length){
    const input=last.input.reduce((a,b)=>arrival.get(a)>=arrival.get(b)?a:b);
    longest.unshift(input);
    last=byId.get(input);
  }
  return {arrival,required,length,longest,slack:new Map(nodes.map(({id})=>[id,required.get(id)-arrival.get(id)]))};
}

export function initial(params){
  const period=Number(params.get('period'));
  const pin=params.get('pin');
  return {mode:defaultMode(params.get('timing')),period:periods.includes(period)?period:22,pin:byId.has(pin)?pin:'PO2'};
}
export const parameters=({mode,period,pin})=>({timing:mode,period,pin});
export function update(state,key,value){
  if(key==='mode') return {...state,mode:defaultMode(value)};
  if(key==='period'&&periods.includes(Number(value))) return {...state,period:Number(value)};
  if(key==='pin'&&byId.has(value)) return {...state,pin:value};
  return state;
}

const blocks=[
  ['A',68,53],['B',68,110],['C',68,171],
  ['D',143,53],['E',143,110],['F1',143,171],
  ['G',218,53],['H',218,110],['I',218,171],
  ['K',293,53],['L',293,110],['M',293,171]
];
const nets=[
  ['PI1','A','M29 53H57'],['PI2','B','M29 110H57'],['PI3','C','M29 171H57'],
  ['A','D','M79 46H132'],
  ['B','D','M79 110H105V60H132'],['B','E','M79 110H132'],['B','F1','M79 110H105V163H132'],
  ['C','F2','M79 173H132'],
  ['D','G','M154 53H207'],['D','H','M154 53H182V102H207'],
  ['E','H','M154 110H207'],['E','I','M154 110H169V163H207'],
  ['E','K','M154 110H169V78H279V60H282'],
  ['F1','L','M154 169H195V139H259V119H282'],['F2','I','M154 181H207'],
  ['G','K','M229 46H282'],['G','L','M229 46H260V102H282'],
  ['H','L','M229 110H282'],['I','M','M229 171H282'],
  ['K','PO1','M304 53H357'],['L','PO2','M304 110H357'],['M','PO3','M304 171H357']
];
const labels=[
  ['PI1',13,40],['PI2',13,97],['PI3',13,158],
  ['A',87,40],['B',114,102],['C',88,188],['D',160,46],['E',179,126],
  ['F1',160,160],['F2',160,198],['G',238,38],['H',236,104],['I',236,165],
  ['K',319,46],['L',319,102],['M',319,166],['PO1',375,39],['PO2',375,96],['PO3',375,158]
];
const choose=(pin,interactive)=>interactive?' class="l11-pin" role="button" tabindex="0" data-view-action="pin" data-view-value="'+pin+'" aria-label="'+pin+'"':'';
const midpoint=(x,y,value,other='')=>label(x,y,value,'text-anchor="middle" '+other);
const baseColor='#365152',critical='#a63727',selected='#17665b';
const marker=name=>'<marker id="l11-timing-'+name+'" markerWidth="6" markerHeight="6" refX="5.2" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="'+({regular:baseColor,critical,selected}[name])+'"/></marker>';

function graphic(state,values,interactive){
  const {mode,period,pin}=state;
  const highlights=new Set([pin,...byId.get(pin).input,...next.get(pin).map(item=>item.id)]);
  const plot=values[mode],{longest}=values;
  const edges=nets.map(([from,to,path])=>{
    const isCritical=mode==='slack'&&longest.indexOf(from)>=0&&longest[longest.indexOf(from)+1]===to;
    const active=from===pin||to===pin;
    const status=isCritical?'critical':active?'selected':'regular';
    const color=isCritical?critical:active?selected:baseColor;
    return '<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="'+(isCritical?2.8:active?2:1.25)+'" marker-end="url(#l11-timing-'+status+')"/>';
  }).join('');
  const junctions=[[105,110],[182,53],[169,110],[260,46]]
    .map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.7" fill="'+baseColor+'"/>').join('');
  const gates=blocks.map(([id,x,y])=>{
    const dual=id==='F1';
    const lit=highlights.has(id)||(dual&&highlights.has('F2'));
    const target=dual&&pin==='F2'?'F2':id;
    const h=dual?37:28;
    return '<g'+choose(target,interactive)+'>'+
      '<rect x="'+(x-10)+'" y="'+(y-h/2)+'" width="20" height="'+h+'" fill="'+(lit?'#d9eee4':'#f9f7ed')+'" stroke="'+(lit?selected:baseColor)+'"/>'+
      midpoint(x,y+(dual?-4:5),byId.get(id).delay,'font-size="15"')+(dual?midpoint(x,y+13,4,'font-size="15"'):'')+'</g>';
  }).join('');
  const terminals=nodes.filter(node=>node.id.startsWith('P')).map(({id},i)=>{
    const out=id.startsWith('PO'),y=[53,110,171][i%3]+4,x=out?375:13;
    return '<g'+choose(id,interactive)+'>'+midpoint(x,y,id,'font-size="13" font-weight="bold"')+'</g>';
  }).join('');
  const readings=labels.map(([id,x,y])=>{
    const dark=id===pin,bold=dark||(mode==='slack'&&longest.includes(id));
    const shade=dark?selected:bold?critical:ink;
    return '<g'+choose(id,interactive)+'>'+
      (interactive?'<rect x="'+(x-10)+'" y="'+(y-13)+'" width="20" height="16" fill="transparent"/>':'')+
      midpoint(x,y,plot.get(id),'fill="'+shade+'" font-size="'+(bold?16:14)+'"'+(bold?' font-weight="bold"':''))+'</g>';
  }).join('');
  const title={arrival:'Arrival time',required:'Required time',slack:'Slack'}[mode]+' · Clock '+period;
  const caption=label(6,222,mode==='slack'?'Red: longest path · Slack = required − arrival':'Gate boxes show delay · Wire labels show '+mode+' time','font-size="13"');
  const body='<defs>'+['regular','critical','selected'].map(marker).join('')+'</defs>'+
    (interactive?'<style>.l11-pin:focus-visible text{fill:#a63727;font-weight:bold;text-decoration:underline}</style>':'')+
    label(6,18,title,'font-size="17" font-weight="bold"')+edges+junctions+gates+terminals+readings+caption;
  const result=svg(396,230,title,body);
  return interactive?result.replace('role="img"','role="group"'):result;
}

export function frame(state){
  const values=analyze(state.period);
  const {pin,mode,period}=state;
  const node=byId.get(pin);
  const {arrival,required,slack}=values;
  const arriving=node.input.map(id=>arrival.get(id));
  const demanded=next.get(pin).map(({id,delay})=>required.get(id)+' − '+delay);
  const note=mode==='arrival'?
    (arriving.length?'取前驅最大值 '+Math.max(...arriving)+'，加延遲 '+node.delay+' 得 '+arrival.get(pin)+'。':'輸入到達時間設為 0。'):
    mode==='required'?
    (demanded.length?'後繼回推 '+demanded.join('、')+'，取最小值得 '+required.get(pin)+'。':'輸出最晚須在時脈 '+period+' 內抵達。'):
    '餘裕 '+required.get(pin)+' − '+arrival.get(pin)+' = '+slack.get(pin)+'。'+(period<values.length?'最長路徑仍需 '+values.length+'，這個時脈無法滿足。':'紅線是 '+values.length+' 單位的最長路徑。');
  return {
    controls:[
      {key:'mode',label:'時序標註',value:mode,options:modes},
      {key:'period',kind:'select',label:'時脈週期',value:period,options:periods.map(value=>({value,label:'週期 '+value}))}
    ],
    views:[{id:'gate-timing',label:'L11 第 18–20 頁閘級接線',graphic:graphic(state,values,true)}],
    readings:[{label:pin,value:'到達 '+arrival.get(pin)+' · 需求 '+required.get(pin)+' · 餘裕 '+slack.get(pin)}],
    note,
    exports:[{label:'匯出當前時序圖',name:'l11-'+mode+'-clock-'+period+'.svg',content:()=>graphic(state,values,false)}]
  };
}
