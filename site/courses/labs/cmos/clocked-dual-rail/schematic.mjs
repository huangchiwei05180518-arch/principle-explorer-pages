import {devices,makeDeck,rows} from './model.mjs';
export function diagram(mos,net=makeDeck()){
 const lines=net.split(/\r?\n/);
 for(const [id,d,g,s,b,p] of devices)if(!lines.some(l=>l.startsWith([id,d,g,s,b,p==='p'?'PDEV':'NDEV'].join(' ')+' ')))throw Error('圖形端點與網表不符：'+id);
 const T=(x,y,t,a='')=>'<text x="'+x+'" y="'+y+'" '+a+'>'+t+'</text>';
 const L=d=>'<path class="wire" d="'+d+'"/>';
 const gap=d=>'<path d="'+d+'" stroke="#fffdf7" stroke-width="7" fill="none"/>';
 const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#365e55"/>';
 const gnd=(x,y)=>L('M'+(x-13)+' '+y+'h26m-21 6h16m-12 6h8');
 const gate=g=>g==='phi'?'φ':g.toUpperCase().replace(/^([A-D])B$/,'$1̅');
 const mosGate=([id,d,g,s,b,p],x,y,mirror=false)=>{
  const sign=mirror?1:-1,l=mos.gateOffset(p);
  return mos.transistor({type:p,id,x,y,mirror})+L('M'+(x+sign*l)+' '+y+'h'+(sign*14))+T(x+sign*(l+19),y+5,gate(g),mirror?'text-anchor="start"':'text-anchor="end"');
 };
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 739" role="img" aria-label="有時脈的雙軌 XOR：左 Q̅ 右 Q；上方兩顆預充 PMOS 和下方共用評估 NMOS 都受 φ 控制"><rect width="640" height="739" fill="#fffdf7"/><style>.wire,.channel,.gate-plate,.gate-bubble{stroke:#365e55;stroke-width:2.5;fill:none;stroke-linecap:round;stroke-linejoin:round}text{font:17px system-ui,sans-serif;fill:#253e42}.sub{font-size:14px;fill:#627277}</style>';
 const inv=(x,y,dir)=>'<path class="wire" d="M'+x+' '+(y-12)+'v24l'+(dir*25)+' -12z"/><circle cx="'+(x+dir*30)+'" cy="'+y+'" r="4" class="wire"/>';
 out+=T(320,27,'VDD','text-anchor="middle"')+L('M152 39H488M152 39v30M488 39v30M152 101v64M488 101v64M152 143H103M488 143H537');
 out+=mosGate(devices[0],152,85,true)+mosGate(devices[1],488,85);
 out+=dot(152,143)+dot(488,143)+inv(103,143,-1)+inv(537,143,1)+L('M69 143H38M571 143h31');
 out+=T(152,134,'N_L','text-anchor="middle"')+T(488,134,'N_R','text-anchor="middle"')+T(22,128,'Q̅')+T(614,128,'Q');
 for(const [i,rs] of rows.entries()){
  const y=206+i*125,top=y-40,bottom=top+125;
  out+=L('M152 '+top+'H263v24M488 '+top+'H377v24M152 '+top+'v24M488 '+top+'v24');
  out+=L('M152 '+(y+16)+'V'+bottom+'M488 '+(y+16)+'V'+bottom);
  const p='M263 '+(y+16)+'v11L450 '+(bottom-17)+'V'+bottom+'H488',
        q='M377 '+(y+16)+'v11L190 '+(bottom-17)+'V'+bottom+'H152';
  out+=L(p)+gap(q)+L(q);
  out+=dot(152,top)+dot(488,top)+dot(152,bottom)+dot(488,bottom);
  out+=mosGate(rs[0],152,y)+mosGate(rs[3],488,y,true);
  out+=mos.transistor({type:'n',id:rs[1][0],x:263,y,mirror:true})+mos.transistor({type:'n',id:rs[2][0],x:377,y});
  out+=L('M301 '+y+'h38')+dot(320,y)+T(320,y-14,gate(rs[1][2]),'text-anchor="middle"');
 }
 const y=590;
 out+=L('M152 541v33M488 541v33M152 606v15M488 606v15');
 out+=mosGate(devices[14],152,y)+mosGate(devices[15],488,y,true)+L('M152 621H488M320 621v25M320 678v24')+dot(320,621)+mosGate(devices[16],320,662,true)+gnd(320,702);
 return out+'</svg>';
}
