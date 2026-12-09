import {drawWaterfall,drawSpiral} from './draw.mjs';
const q=id=>document.getElementById(id);let url;
function render(k){
 const w=k==='waterfall';
 if(url)URL.revokeObjectURL(url);
 url=URL.createObjectURL(new Blob([w?drawWaterfall():drawSpiral()],{type:'image/svg+xml'}));
 const i=document.createElement('img'), a=document.createElement('a');i.src=url;i.alt=w?'八階段單向交接，沒有畫出回程。':'四組向下推進，指定階段橫向交換，最後一起收斂。';i.width=w?350:750;i.height=w?479:592;
 a.href=url;a.download=w?'waterfall-flow.svg':'spiral-soc-flow.svg';a.textContent='匯出'+(w?'瀑布式':'螺旋式')+'流程 SVG';
 q('figure').replaceChildren(i,a);q('waterfall').setAttribute('aria-pressed',String(w));q('spiral').setAttribute('aria-pressed',String(!w));q('feedback').textContent=w?'沿箭頭從規格走到系統整合。':'區分往下推進和跨組交換，最後匯入投片。';
}
q('waterfall').onclick=()=>render('waterfall');q('spiral').onclick=()=>render('spiral');render('waterfall');
