import {diagram,schedulingTrace} from '../u2-resource-scheduling/model.mjs';
import {colors,label,svg,wire} from './svg.mjs';

const vectors={x:15,y:15,z:15,w:15};
const destinations=['RA','RB','RC'];
const data=colors[0],control=colors[1],quiet='#8b9e94';
const mid=(x,y,t,size=14)=>label(x,y,t,`text-anchor="middle" font-size="${size}"`);
const box=(x,y,w,h,t,active=false)=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${active?'#d9eee5':'#faf7f0'}" stroke="${data}"/>`+mid(x+w/2,y+h/2+4,t);
const controlWire=(d,on=true)=>wire(d,on?control:quiet,'stroke-dasharray="4 3"');
const heading=t=>label(12,22,t,'font-size="18" font-weight="bold"');
const dot=(x,y,color)=>`<circle cx="${x}" cy="${y}" r="2.6" fill="${color}"/>`;

export function controlTrace(units,{cycles,jobs}=schedulingTrace(units)) {
  const muxJobs=[...jobs.values()].filter(job=>job.unit===1);
  let registers={RA:null,RB:null,RC:null};
  const steps=cycles.map(({beat,started})=>{
    const before={...registers};
    const select=muxJobs.indexOf(started.find(job=>job.unit===1));
    const reads={...vectors,...before};
    const write=Object.fromEntries(started.map(job=>['R'+job.id,job.inputs.reduce((n,input)=>n+reads[input],0)]));
    registers={...before,...write};
    return {beat,select,ops:started.map(job=>job.id),ports:muxJobs[select].inputs,write,before,after:{...registers}};
  });
  return {units,vectors,muxInputs:muxJobs.map(job=>job.inputs),steps};
}
export function initial(params) {
  const units=params.get('units')==='2'?2:1;
  const beat=Number(params.get('beat'));
  return {units,beat:controlTrace(units).steps[beat-1]?beat:1};
}
export const parameters=state=>state;
export function update(state,key,value){
  const n=Number(value);
  if(key==='units'&&[1,2].includes(n))return {units:n,beat:Math.min(state.beat,controlTrace(n).steps.length)};
  const beat=state.beat+n;
  return key==='step'&&[-1,1].includes(n)&&controlTrace(state.units).steps[beat-1]?{...state,beat}:state;
}
function wiring(plan,step){
  const {units,muxInputs}=plan;
  const {beat,select,ports,write}=step;
  const rows=[96,136], destinationsY=[83,132,181];
  const bits=muxInputs.length===3?2:1;
  const bus='M234 116H252V181';
  let body=box(106,35,133,33,'FSM · Cycle '+beat,true)+
    controlWire('M122 68V154M122 106H132M122 146H132')+dot(122,106,control)+
    label(14,62,'SEL = '+select.toString(2).padStart(bits,'0'), 'font-weight="bold"')+
    controlWire('M239 53H380V188')+mid(309,46,'WE decode')+
    box(180,96,54,40,'ADD 1',true)+wire(bus,data);
  for(const [i,y] of rows.entries()){
    const names=muxInputs.map(input=>input[i]);
    body+=label(13,y+5,names.join(' / '),'font-size="14"')+
      wire(`M93 ${y}H132M168 ${y}H175V${109+14*i}H180`,data)+
      box(132,y-11,36,22,'MUX',true)+mid(156,y-17,ports[i],13);
  }
  if(units===2) body+=label(13,189,'z, w')+wire('M48 185H168M222 185H235V132H247Q252 123 257 132H275',data)+
    box(168,168,54,34,'ADD 2',Object.hasOwn(write,'RB'));
  for(const [i,name] of destinations.entries()){
    const y=destinationsY[i],on=Object.hasOwn(write,name);
    if(units===1||name!=='RB') body+=wire(i===0?`M252 116V${y}H275`:`M252 ${y}H275`,data)+(i===1?dot(252,y,data):'');
    body+=box(275,y-13,49,26,name,on)+controlWire(`M380 ${y}H324`,on)+
      mid(352,y-6,`WE_${name.slice(1)}`,12)+dot(380,y,control);
  }
  body+=wire('M14 221H35',data)+label(42,225,'Data')+
    controlWire('M130 221H153')+label(160,225,'Control')+label(249,225,'Active write: '+Object.keys(write).join(', '));
  return svg(398,237,'Bound datapath and control',heading('Bound datapath and control')+body);
}
function timing(plan,selected){
  const {units,steps}=plan;
  const left=80,right=374,w=(right-left)/steps.length;
  const x=i=>left+w*i;
  const yOf=[102,133,164];
  let body=`<rect x="${x(selected-1)}" y="29" width="${w}" height="168" fill="#e6eee3"/>`;
  steps.forEach(({beat,select,ops},i)=>{
    body+=mid(x(i+.5),47,`Cycle ${beat} · ${ops.join('+')}`,14)+
      wire(`M${x(i+1)} 53V195`,quiet,'stroke-dasharray="3 4"')+
      mid(x(i+.5),72,select.toString(2).padStart(units===1?2:1,'0'));
  });
  body+=label(15,73,'SEL','font-weight="bold"');
  destinations.forEach((name,j)=>{
    const y=yOf[j];
    const levels=steps.map(s=>Object.hasOwn(s.write,name)?y-13:y);
    const d=levels.reduce((path,v,i)=>path+(i?'V'+v:'M'+left+' '+v)+'H'+x(i+1),'');
    body+=label(13,y+1,'WE_'+name.slice(1))+wire(d,control)+
      levels.map((v,i)=>v===y-13?dot(x(i+1)-1,v,control):'').join('');
  });
  const clock='M'+left+' 190'+steps.map((_,i)=>'H'+x(i+1)+'v-12h8v12').join('')+'H388';
  body+=label(13,191,'CK')+wire(clock,colors[2])+label(14,218,'Dots: write at the rising CK edge','font-size="15"');
  return svg(398,230,'SEL and write enable by cycle',heading('SEL and write enable by cycle')+body);
}
export function frame({units,beat},trace=schedulingTrace(units)){
  const plan=controlTrace(units,trace),step=plan.steps[beat-1];
  const showWiring=()=>wiring(plan,step),showTiming=()=>timing(plan,beat),showFull=()=>diagram(units,step.ops[0],{beat,prefix:'binding-u'+units,trace});
  const written=Object.entries(step.write).map(([dst,v])=>dst+'='+v).join('、');
  const sel=step.select.toString(2).padStart(units===1?2:1,'0');
  return {
    controls:[
      {key:'units',label:'加法器',value:units,options:[{value:1,label:'1 顆加法器'},{value:2,label:'2 顆加法器'}]},
      {key:'step',label:'控制週期',indicator:`${beat}／${plan.steps.length}`,options:[{value:-1,label:'←',name:'上一拍',disabled:beat===1},{value:1,label:'→',name:'下一拍',disabled:beat===plan.steps.length}]}
    ],
    views:[{id:'wiring',label:'控制接線',graphic:showWiring()},{id:'timing',label:'SEL／WE 逐拍',graphic:showTiming()},{id:'schedule',label:'完整排程',graphic:showFull()}],
    note:`SEL=${sel}，ADD 1 讀 ${step.ports.join('、')}。拍末寫 ${written}。`,
    exports:[
      {label:'接線 SVG',name:`binding-${units}-wiring.svg`,content:showWiring},
      {label:'時序 SVG',name:`binding-${units}-timing.svg`,content:showTiming},
      {label:'完整排程 SVG',name:`binding-${units}-schedule.svg`,content:showFull},
      {label:'重跑 JSON',name:`binding-${units}-trace.json`,type:'application/json',content:()=>JSON.stringify({units,beat,...plan},null,2)}
    ]
  };
}
