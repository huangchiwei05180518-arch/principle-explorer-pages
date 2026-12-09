import {colors,label,svg,wire} from './svg.mjs';

const ink=colors[0], select=colors[1], clock=colors[2];
const centered=(x,y,t,size=15)=>label(x,y,t,`text-anchor="middle" font-size="${size}"`);
const node=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="2.7" fill="${c}"/>`;
const box=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e0eee7" stroke="${ink}"/>`;

export function scanCircuit(en) {
  const legs=[52,209].map((x,i)=>{
    const k=i+1;
    return wire(`M${x-13} 77H${x}M${x+39} 100H${x+59}M${x+107} 100H${x+125}`,ink)+
      `<path d="M${x} 66v68l39-18V84Z" fill="#e0eee7" stroke="${ink}"/>`+
      box(x+59,76,48,51)+centered(x+83,107,'DFF '+k,14)+
      label(x+4,83,'0')+label(x+4,124,'1')+label(x+44,95,'D')+
      wire(`M${x+61} 117l6 4-6 4`,clock)+
      wire(`M${x+21} 124V164`,select)+wire(`M${x+59} 121H${x+53}V190`,clock)+
      centered(x+11,54,'PPO'+k+': D'+k,14)+centered(x+114,70,'PPI'+k+': Q'+k,14);
  }).join('');
  return svg(396,225,'Two scan flip-flops with MUX, SE and CK',
    label(12,23,'MUXed-D scan chain','font-size="19" font-weight="bold"')+legs+
    wire('M177 100H186V119H209M21 119H52M334 100H376',ink)+label(15,109,'SI')+label(349,91,'SO')+
    wire('M37 164H230',select)+node(73,164,select)+label(12,169,'SE',`fill="${select}"`)+
    wire('M37 190H262',clock)+node(105,190,clock)+label(12,195,'CK',`fill="${clock}"`)+
    label(15,217,`SE = ${en}: ${en?'shift input (1)':'functional input (0)'}`,'font-size="15"'));
}

export function scanWaveform(trace,focus=-1) {
  const left=79, dx=60;
  const edges=trace.map((_,i)=>left+25+dx*i);
  const before=trace.map((row,i)=>({se:row.en,si:row.si??'–',good:row.out?.[0]??'–',faulty:row.out?.[1]??'–'}));
  const tracks=[
    ['SE',before.map(x=>x.se),false],['SI',before.map(x=>x.si),false],
    ['Q1 good',trace.map(x=>x.good[0]),true],['Q2 good',trace.map(x=>x.good[1]),true],
    ['SO good',trace.map(x=>x.good[1]),true],['SO faulty',trace.map(x=>x.faulty[1]),true]
  ];
  const waveform=(values,y,after)=>{
    const points=[left,...(after?edges:edges.map(x=>x-20)),378];
    const data=after?['X',...values]:[values[0],...values];
    const coords=v=>v===1?y-12:v===0?y+1:y-5;
    return data.map((v,i)=>{
      const end=points[i+1], known=typeof v==='number';
      const path='M'+points[i]+' '+coords(v)+'H'+end;
      return wire(path,known?ink:'#789089',known?'':'stroke-dasharray="3 3"')+
        (i&&known&&typeof data[i-1]==='number'?wire('M'+points[i]+' '+coords(data[i-1])+'V'+coords(v),ink):'');
    }).join('');
  };
  const body=(focus>=0?`<rect x="${edges[focus]-10}" y="29" width="20" height="207" fill="#f0dfbe"/>`:'')+
    edges.map((x,i)=>wire(`M${x} 33V235`,'#aabcb2','stroke-dasharray="3 4"')+
      centered(x,31,i+1,14)).join('')+
    label(12,63,'CK')+wire('M79 63'+edges.map(x=>`H${x}v-15h12v15`).join('')+'H378',clock)+
    tracks.map(([name,values,after],i)=>{
      const y=91+i*27;
      return label(12,y,name)+waveform(values,y,after)+
        (i>=4?edges.map((x,j)=>{const bit=before[j][i===4?'good':'faulty']; return typeof bit==='number'?node(x-5,y+(bit===1?-12:1),select):'';}).join(''):'');
    }).join('')+
    label(12,258,'SO samples: before edge · Q changes: after edge','font-size="14"');
  return svg(396,268,'Five clock edges — ideal timing',label(12,16,'Five clock edges · ideal timing','font-size="16" font-weight="bold"')+body);
}

export function boundaryCircuit(step){
  const title='TAP and boundary-scan data paths';
  const route=(d)=>wire(d,ink);
  const control=d=>wire(d,select,'stroke-dasharray="4 3"');
  const center=(x,y,t)=>centered(x,y,t,13);
  const rect=(x,y,w,h,t)=>box(x,y,w,h)+center(x+w/2,y+h/2+4,t);
  const body=label(10,22,title,'font-size="17" font-weight="bold"')+
    label(10,57,'TMS')+route('M40 53H54')+rect(54,39,61,29,'TAP')+
    rect(142,39,61,29,'IR')+control('M115 53H142')+
    rect(260,39,114,29,'Instruction decode')+route('M203 53H260')+
    label(10,105,'TDI')+route('M41 101H55V78H134V65H142M55 101V144H76')+node(55,101,ink)+
    rect(76,127,73,33,'Output shift')+route('M149 144H173')+
    rect(173,127,92,33,'Input shift')+route('M265 144H302M218 53V82H292V132H302M350 138H375')+node(218,53,ink)+rect(302,121,48,33,'IR/DR')+label(358,127,'TDO','font-size="12"')+
    rect(76,183,73,31,'Update')+route('M112 160V183M218 198H254V160')+node(112,160,ink)+
    wire('M149 198H191',step?ink:'#a7b5ae',step?'':'stroke-dasharray="3 3"')+
    wire('M178 221H185V209H191',step?'#a7b5ae':ink,step?'stroke-dasharray="3 3"':'')+
    label(149,225,'Func.', 'font-size="12"')+rect(191,185,27,31,'SEL')+
    label(261,196,'Board net', 'font-size="13"')+label(167,179,'EXTEST','font-size="12"')+control('M316 68V95H112V127M220 95V127M84 39V31H389V116H326V121')+node(220,95,select)+
    label(83,120,'BSR (selected DR)')+label(274,172,'Other DRs omitted','font-size="11"')+
    label(12,238,['PRELOAD: update latch only','EXTEST: update drives pin','CAPTURE: input pin to shift stage'][step],'font-size="16"');
  return svg(396,250,title,body);
}
