const r=(x,y,w,h)=>({x,y,w,h});
export const layouts={
 a:{name:'(a) 兩側各兩個接點',active:[[44,84],[308,84],[308,180],[44,180]],gate:r(166,49,18,166),ports:[r(66,91,40,82),r(246,91,40,82)],contacts:[[86,109],[86,153],[266,109],[266,153]]},
 b:{name:'(b) 斜對角各一個接點',active:[[44,74],[308,74],[308,184],[44,184]],gate:r(166,49,18,166),ports:[r(66,140,40,28),r(246,94,40,28)],contacts:[[86,153],[266,109]]}
};
const palette={active:'#afdbc8',activeStroke:'#3b866f',gate:'#edb998',gateStroke:'#9b5b44',port:'#759ac5',portStroke:'#305577',contact:'#122936',ink:'#1b3438'};
const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const contains=(b,[x,y])=>b.x<=x&&x<=b.x+b.w&&b.y<=y&&y<=b.y+b.h;
function pointIn(poly,[x,y]) {
 let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }return inside;
}
const contactRect=([x,y])=>r(x-5,y-5,10,10);
function corners({x,y,w,h}){return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}
export function inspect(k) {
 const m=layouts[k];if(!m)throw Error('未知的接點配置');
 const hasOneGate=[125,135].every(y=>pointIn(m.active,[m.gate.x+m.gate.w/2,y]));
 const separates=m.ports[0].x+m.ports[0].w<m.gate.x&&m.ports[1].x>m.gate.x+m.gate.w&&!intersects(...m.ports);
 const left=m.contacts.filter(([x])=>x<m.gate.x).length,right=m.contacts.filter(([x])=>x>m.gate.x+m.gate.w).length;
 const joined=m.contacts.every((c)=>{const a=contactRect(c); return !intersects(a,m.gate)&&m.ports.filter(port=>corners(a).every(q=>contains(port,q))).length===1&&corners(a).every(q=>pointIn(m.active,q))});
 if(!hasOneGate||!separates||!joined||left+right!==m.contacts.length)throw Error('版圖區域或接線不完整');
 return {left,right,hasOneGate,separates,joined};
}
const rect=(a,fill,stroke)=>'<rect x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" rx="1.5" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.6"/>';
const t=(x,y,s,p={})=>'<text x="'+x+'" y="'+y+'" fill="'+palette.ink+'" font-size="'+(p.sz??14)+'" text-anchor="'+(p.anchor??'start')+'">'+s+'</text>';
export function render(k,visible={active:true,gate:true,port:true,contact:true}){
 const m=layouts[k];const c=inspect(k);
 let s='<rect x="1" y="1" width="350" height="265" rx="10" fill="#f7fbfa" stroke="#ccddda"/>';
 s+=t(14,25,m.name,{sz:16});
 if(visible.active)s+='<polygon points="'+m.active.map(q=>q.join(',')).join(' ')+'" fill="'+palette.active+'" stroke="'+palette.activeStroke+'" stroke-width="2"/>';
 if(visible.gate)s+=rect(m.gate,palette.gate,palette.gateStroke)+t(175,43,'閘極',{anchor:'middle',sz:12});
 if(visible.port)s+=m.ports.map(q=>rect(q,palette.port,palette.portStroke)).join('');
 if(visible.contact)s+=m.contacts.map(q=>rect(contactRect(q),palette.contact,'#fff')).join('');
 if(k==='b'&&visible.active&&visible.contact){
  s+='<path d="M145 78v65m-3-61l3-4 3 4m-6 57l3 4 3-4" fill="none" stroke="#365655" stroke-width="1.4"/>'+t(134,114,'U',{anchor:'middle',sz:11});
 }
 s+=t(86,201,'左端',{anchor:'middle'})+t(266,201,'右端',{anchor:'middle'});
 s+=t(14,235,'左 '+c.left+' 個接點，右 '+c.right+' 個；兩端金屬未相連。',{sz:12});
 s+=t(14,252,k==='a'?'上視示意；不含比例、電阻值或電流分布。':'U 是原圖記號，未標量值；未量測電阻。',{sz:12});
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 352 267" width="352" height="267" font-family="system-ui,sans-serif" role="img"><title>'+m.name+'的 CMOS 接點版圖</title>'+s+'</svg>';
}
