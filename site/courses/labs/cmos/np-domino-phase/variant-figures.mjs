import {pGateRows,branchedRows} from "./exact-variants.mjs";
const ink="#244d45", paper="#fbfdf9", mid='text-anchor="middle"';
const c=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.4" fill="'+ink+'"/>';
const t=(x,y,s,a='')=>'<text x="'+x+'" y="'+y+'" '+a+'>'+s+'</text>';
const l=(d,net,attrs='')=>'<path d="'+d+'" data-net="'+net+'" fill="none" '+attrs+'/>';
const box=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="7" fill="#edf7f0" stroke="'+ink+'" stroke-width="2"/>';
const svg=(w,h,l,b)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+l+'" font-family="system-ui,sans-serif" font-size="16" fill="'+ink+'"><rect width="'+w+'" height="'+h+'" fill="'+paper+'"/><style>.w,.device path,.gate-bubble{stroke:'+ink+';stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.device path{fill:none}.gate-bubble{fill:'+paper+'}</style>'+b+'</svg>';
const w=(d,net)=>l(d,net,'class="w"');
export function exampleB(symbols){
 const tr=(id,x,y)=>{
  const r=pGateRows.find(d=>d[0]===id);
  return '<g class="device" data-d="'+r[1]+'" data-g="'+r[2]+'" data-s="'+r[3]+'">'+symbols.transistor({id,type:r[5].toLowerCase(),x,y})+'</g>';
 };
 return svg(624,407,'圖 8.46(b)：A 與 B 的 PMOS 並聯，共用評估開關及預放電。',t(23,31,'(b) 具體 P 級：兩支並聯 PMOS','font-size="20" font-weight="700"')+
 t(314,63,'VDD',mid)+w('M314 70V90','vdd')+tr('MClockP',314,106)+w('M314 122V151H430M314 151H205','s')+
 c(314,151)+w('M205 151V185','s')+w('M430 151V185','s')+tr('MPA',205,201)+tr('MPB',430,201)+
 w('M116 201H153','a')+t(106,207,'A','text-anchor="end"')+w('M341 201H378','b')+t(331,207,'B','text-anchor="end"')+
 w('M205 217V254H536M430 217V254M314 254V292','y')+c(314,254)+c(430,254)+t(547,260,'Y')+
 tr('MClockN',314,308)+w('M314 324V350m-10 0h20m-16 5h12m-9 5h6','0')+
 w('M70 106H262M78 106V308H276','phib')+t(56,112,'φ̅',mid)+c(78,106)+
 t(24,390,'φ＝0 時預先放電；φ＝1 時，A、B 只要一路為低，Y 就可充高。','font-size="15"'));
}
export function branchesC(){
 const inv=(x,input,out,n)=>{
  const devs=branchedRows.filter(d=>d[1]===out);
  return '<g data-branch-in="'+input+'" data-branch-out="'+out+'" data-transistors="'+devs.map(d=>d[0]).join(',')+'">'+
   w('M'+x+' 184V104',input)+w('M'+(x-13)+' 104H'+(x+13)+'L'+x+' 82Z',input)+
   '<circle cx="'+x+'" cy="77" r="4" class="gate-bubble"/>'+w('M'+x+' 73V64',out)+
   t(x,53,'反相後 → 其他 '+(n?'N':'P')+' 級',mid)+'</g>';
 };
 return svg(784,330,'圖 8.46(c)：X1 與 X2 的直接支路不變，只在送往同型級的分支加反相器。',t(23,30,'(c) 只在送往同型級的分支加反相器','font-size="20" font-weight="700"')+
  box(45,152,138,66)+box(322,152,138,66)+box(598,152,138,66)+
  t(114,191,'N 級',mid+' font-weight="700"')+t(391,191,'P 級',mid+' font-weight="700"')+t(667,191,'N 級',mid+' font-weight="700"')+
  w('M183 184H320','x1')+w('M460 184H596','x2')+w('M736 184H762','x3')+
  t(212,171,'X1')+t(488,171,'X2')+
  inv(253,'x1','xn1',true)+inv(529,'x2','xn2',false)+
  c(253,184)+c(529,184)+w('M253 184V249','x1')+w('M529 184V249','x2')+
  t(253,274,'原訊號 → 其他 P 級',mid)+t(529,274,'原訊號 → 其他 N 級',mid)+
  t(392,312,'正中間的 N → P → N 直接級聯不經過這兩顆反相器。',mid+' font-size="15"'));
}
