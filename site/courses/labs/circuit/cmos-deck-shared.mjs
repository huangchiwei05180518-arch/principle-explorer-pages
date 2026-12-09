// Internal backend: call only with normalized checked inputs.
export function emitCmos(p,{sorted,ins,outs},{allSignals=false}={}){
  const lines=['Circuit Workbench - instructional CMOS','VDD VDD 0 1.8'];
  let index=0,owner=null;
  const devices=[];
  const pulse=p.pulse==='pulse', net=id=>'z'+id, internal=()=> 'w'+(++index), mos=(type,d,g,s)=>{
    const b=type==='N'?'0':'VDD';
    const id='M'+(++index);
    devices.push({id,owner,polarity:type,d,g,s,b});
    lines.push(id+' '+[d,g,s,b,type+'DEV','W='+(type==='N'?'1u':'2u'),'L=.18u'].join(' '));
  };
  const inv=(a,y)=>{mos('N',y,a,'0');mos('P',y,a,'VDD');};
  const nand=(a,b,y)=>{const mid=internal();mos('N',y,a,mid);mos('N',mid,b,'0');mos('P',y,a,'VDD');mos('P',y,b,'VDD');};
  const nor=(a,b,y)=>{const mid=internal();mos('N',y,a,'0');mos('N',y,b,'0');mos('P',y,a,mid);mos('P',mid,b,'VDD');};
  const mux=(a,b,s,y)=>{
    const not=internal();inv(s,not);mos('N',y,not,a);mos('P',y,s,a);mos('N',y,s,b);mos('P',y,not,b);
  };
  for(const n of sorted){
    owner=n.id;
    const [a,b,c]=n.pins.map(net), y=net(n.id);
    switch(n.type){
      case 'INPUT': {
        const initial=p.bits[n.id]?1.8:0;
        lines.push('Vin_'+n.id+' '+y+' 0 '+(n.id===p.stimulus?'PULSE('+initial+' '+(initial===0?1.8:0)+' 3n 80p 80p '+(pulse?'2n':'5n')+' 15n)':initial));
        break;
      }
      case 'NOT': inv(a,y);break;
      case 'BUF': {const w=internal();inv(a,w);inv(w,y);break;}
      case 'NAND': nand(a,b,y);break;
      case 'NOR': nor(a,b,y);break;
      case 'AND': {const w=internal();nand(a,b,w);inv(w,y);break;}
      case 'OR': {const w=internal();nor(a,b,w);inv(w,y);break;}
      case 'XOR': {const w=internal(),v=internal(),u=internal();nand(a,b,w);nand(a,w,v);nand(b,w,u);nand(u,v,y);break;}
      case 'MUX': mux(a,b,c,y);break;
      case 'OUTPUT': lines.push('Cload_'+n.id+' '+a+' 0 '+p.load+'f');break;
    }
    if(n.type!=='OUTPUT'&&n.type!=='INPUT')lines.push('Cpar_'+(++index)+' '+y+' 0 1f');
  }
  const internalIds=allSignals?sorted.filter(n=>!['INPUT','OUTPUT'].includes(n.type)).map(n=>n.id):p.probes??[];
  const signals=[...ins.map(n=>({id:n.id,name:n.name,net:net(n.id)})),
    ...outs.map(n=>({id:n.id,name:n.name,net:net(n.pins[0])})),
    ...internalIds.map(id=>({id,name:sorted.find(n=>n.id===id).name,net:net(id)}))];
  lines.push('.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)','.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)',
    '.temp 25','.tran 5p 7n 0 5p','.save '+[...new Set(signals.map(s=>'v('+s.net+')'))].join(' '),'.end','');
  return {deck:lines.join('\n'),signals,devices};
}
