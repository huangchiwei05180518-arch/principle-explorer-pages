import {svg,label,wire} from '../../workspace/svg.mjs';
export function renderNandPlot({t,input,y,x,drive,cx,ar,yf}){
 const left=46,right=344,top=33,bottom=153;
 const lo=-45,hi=180;
 const xx=dt=>left+(dt-lo)/(hi-lo)*(right-left),px=t0=>xx((t0-ar)*1e12);
 const yy=v=>bottom-v/1.8*(bottom-top);
 const f=a=>a.toFixed(2);
 const c={input:'#596169',y:'#09645a',x:'#963c1a'};
 const path=a=>Array.from(t,(v,i)=>[(v-ar)*1e12,a[i]]).filter(([dt])=>dt>=lo-3&&dt<=hi+3).map(([dt,v],i)=>(i?'L':'M')+f(xx(dt))+' '+f(yy(v))).join('');
 const grid=[0,.9,1.8].map(v=>wire('M'+left+' '+f(yy(v))+'H'+right,'#c0c9c6',v===.9?'stroke-dasharray="3 4"':'')+label(left-7,yy(v)+5,v.toFixed(1),'text-anchor="end"')).join('');
 const ticks=[0,50,100,150].map(dt=>wire('M'+f(xx(dt))+' '+bottom+'v4','#203940')+label(xx(dt),bottom+19,dt,'text-anchor="middle"')).join('');
 const key=(x0,name,color)=>label(x0,211,name,'fill="'+color+'" font-weight="bold"');
 return svg(360,225,drive+' 最後上升，'+(cx?'有':'無')+'額外 X 電容',label(left,19,drive+' 最後上升｜'+(cx?'Cₓ = 6.67 fF':'未加 Cₓ'),'font-weight="bold" font-size="16"')+label(9,45,'V')+grid+ticks+
  '<defs><clipPath id="axis-clip"><rect x="'+left+'" y="'+(top-2)+'" width="'+(right-left)+'" height="'+(bottom-top+4)+'"/></clipPath></defs><g clip-path="url(#axis-clip)">'+
  wire(path(input),c.input,'stroke-dasharray="5 4"')+wire(path(x),c.x,'stroke-dasharray="2 3"')+wire(path(y),c.y,'style="stroke-width:2.2"')+'</g>'+
  '<circle cx="'+f(xx(0))+'" cy="'+f(yy(.9))+'" r="3" fill="'+c.input+'"/><circle cx="'+f(px(yf))+'" cy="'+f(yy(.9))+'" r="4" fill="'+c.y+'"/>'+
  label((left+right)/2,191,'相對輸入穿越 0.9 V 的時間 (ps)','text-anchor="middle"')+
  key(left,'-- 輸入',c.input)+key(left+96,'— 輸出 Y',c.y)+key(left+210,'·· 節點 X',c.x));
}
