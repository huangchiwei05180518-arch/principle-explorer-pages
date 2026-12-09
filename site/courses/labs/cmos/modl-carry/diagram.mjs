import {graph} from './model.mjs';
const c={ink:'#1c2636',wire:'#586b82',ground:'#ad292e',charge:'#245ac2',paper:'#fffdf9'};
const line=(d,color=c.wire,w=2)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round"/>';
const label=(x,y,s,color=c.ink,size=16)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="system-ui,sans-serif" font-size="'+size+'">'+s+'</text>';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+c.ink+'"/>';
const bubble=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="white" stroke="'+c.ink+'" stroke-width="1.5"/>';
export function diagram(s,mode='shared'){
 const {edges,result}=graph(s,mode),byId=new Map(edges.map(e=>[e.id,e]));const conducting=new Set(result.flatMap(r=>r.path));
 const X=i=>74+140*i, xend=X(s.n), W=xend+109;
 const paint=id=>conducting.has(id)?c.ground:id.startsWith('q')&&byId.get(id).on?c.charge:c.wire;
 const vertical=(id,x,y,gate,pmos=false)=>{
  const color=paint(id),on=byId.get(id).on;
  return line('M'+x+' '+(y-30)+'v18m0 24v18',color)+
   line('M'+x+' '+(y-12)+(on?'v24':'l10 22'),color,3)+
   line('M'+(x-16)+' '+(y-10)+'v20m-8 -10h8',c.ink)+
   (pmos?bubble(x-16,y):'')+label(x-48,y+5,gate,c.ink,14);
 };
 const horizontal=(id,x,y,gate)=>{
  const color=paint(id),on=byId.get(id).on;
  return line('M'+(x-70)+' '+y+'h57m26 0h57',color)+line('M'+(x-13)+' '+y+(on?'h26':'l24 -10'),color,3)+
   line('M'+(x-11)+' '+(y+15)+'h22m-11 0v9',c.ink)+label(x-8,y+43,gate,c.ink,14);
 };
 let q='';
 q+=line('M'+X(1)+' 37H'+xend);q+=label(Math.max(16,X(1)-52),42,'VDD',c.charge);
 for(let i=0;i<=s.n;i++){
  const x=X(i),r=result.find(y=>y.i===i);
  if(i)q+=horizontal('p'+i,x-70,178,'p'+i);
  const id=i?'g'+i:'c0';
  q+=line('M'+x+' 178V218m0 60v24',paint(id))+vertical(id,x,248,i?'g'+i:'c₀')+dot(x,178)+dot(x,302);
  q+=label(x+10,199,'n'+i,c.ink,14);
  if(r){
   const col=s.clock?c.wire:c.charge;
   q+=line('M'+x+' 37V63m0 60v55',col)+vertical('q'+i,x,93,'φ',true)+dot(x,37);
   q+=line('M'+x+' 146h27')+dot(x,146);
   q+='<path d="M'+(x+51)+' 134v24l-24 -12Z" fill="white" stroke="'+c.ink+'" stroke-width="1.6" transform="translate('+(2*x+78)+' 0) scale(-1 1)"/>';
   q+=bubble(x+55,146)+line('M'+(x+59)+' 146h15')+label(x+77,151,'C'+i+'='+r.carry,r.carry?c.ground:c.ink,14);
  }
 }
 const maxG=Math.max(0,...[...conducting].filter(id=>/^g\d$/.test(id)).map(id=>+id.slice(1)));
 q+=line('M'+X(0)+' 302H'+xend)+(maxG?line('M'+X(0)+' 302H'+X(maxG),c.ground,3):'')+line('M'+X(0)+' 302v12',paint('footer'))+vertical('footer',X(0),344,'φ')+line('M'+X(0)+' 374v9m-11 0h22m-17 5h12m-9 5h6',paint('footer'));
 q+=label(108,349, mode==='shared'?'共用一顆評估 NMOS':'獨立前綴的一顆評估 NMOS',c.ink,15);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' 406" role="img" aria-label="'+(mode==='shared'?'共用進位網路':'獨立進位前綴')+'"><title>Fig. 8.44 ・ '+(mode==='shared'?'共用進位網路':'獨立進位前綴')+'</title><rect width="100%" height="100%" rx="12" fill="'+c.paper+'"/>'+q+'</svg>';
}
