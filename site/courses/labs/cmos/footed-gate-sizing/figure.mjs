import {gates,valid,effort} from './model.mjs';
const tx=(x,y,s,props='')=>'<text x="'+x+'" y="'+y+'" '+props+'>'+s+'</text>';
const line=(d,net)=>'<path d="'+d+'" data-net="'+net+'"/>';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#274e43"/>';
const center='text-anchor="middle"';
function panel(id,symbols){
 const m=gates[id],nor=id==='nor',x=nor?170:148;
 const pos={MP:[x,75],MA:[nor?124:x,157],MB:[nor?216:x,nor?157:209],MF:[x,265]};
 const device=r=>{
 const [key,d,g,s,type,w]=r,[xx,yy]=pos[key],mirror=nor&&key==='MB';
 const end=xx+(mirror?1:-1)*symbols.gateOffset(type),clk=g==='phi';
 return '<g data-mos="'+key+'" data-d="'+d+'" data-g="'+g+'" data-s="'+s+'" data-w="'+w+'">'+
  symbols.transistor({x:xx,y:yy,type,id:id+'-'+key,mirror})+
  tx(xx+(mirror?-8:8),yy+5,w,mirror?'text-anchor="end"':'')+
  (clk?line('M38 '+yy+'H'+end,'phi'):line('M'+end+' '+yy+'h'+(mirror?13:-13),g)+tx(end+(mirror?20:-20),yy+5,g.toUpperCase(),mirror?'':'text-anchor="end"'))+'</g>';
 };
 let wire=line('M38 75V265','phi')+dot(38,75)+line('M24 75H38','phi')+tx(13,80,'φ')+
  line('M'+x+' 45V59','vdd')+tx(x,41,'VDD',center)+
  line('M'+x+' 281V301','0')+line('M'+(x-12)+' 301h24m-20 5h16m-12 5h8','0');
 if(nor){
 wire+=line('M170 91V116M124 141V116H216V141M170 116H264','y')+dot(170,116)+dot(216,116)+
  line('M124 173V218H216V173M170 218V249','tail')+dot(170,218);
 }else{
 wire+=line('M148 91V141M148 116H242','y')+dot(148,116)+
  (id==='nand'?line('M148 173V193','mid')+line('M148 225V249','tail'):line('M148 173V249','tail'));
 }
 const q=effort(id);
 return '<g data-gate="'+id+'">'+tx(153,23,m.label,center+' font-weight="700" font-size="21"')+
 wire+tx(nor?271:250,121,'Y')+m.rows.map(device).join('')+
 '<text x="153" y="340" text-anchor="middle">g<tspan baseline-shift="sub" font-size="12">d</tspan> = '+q.g+'/3　p<tspan baseline-shift="sub" font-size="12">d</tspan> = '+q.p+'/3</text>'+' </g>';
}
export function diagram(symbols,one){
 const ids=one?[valid(one)]:Object.keys(gates),w=ids.length*309;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' 359" role="img" aria-label="動態 INV、NAND2、NOR2 的接線與正規化寬度">'+
 '<style>path,.gate-bubble{stroke:#274e43;stroke-width:2.25;fill:none;stroke-linecap:round;stroke-linejoin:round}.gate-bubble{fill:#fffdf7}text{font:17px system-ui,sans-serif;fill:#263d38}</style>'+
 '<rect width="'+w+'" height="359" fill="#fffdf7"/>'+
 ids.map((id,i)=>'<g transform="translate('+(i*309)+' 0)">'+(i?'<path d="M0 19V341" style="stroke:#ccd8d0;stroke-width:1"/>':'')+panel(id,symbols)+'</g>').join('')+'</svg>';
}

