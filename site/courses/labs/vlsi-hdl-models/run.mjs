import {abstraction,rtl} from './diagrams.mjs';
const q=id=>document.getElementById(id);
let url;
function draw(mode){
 const isRtl=mode==='rtl';
 if(url)URL.revokeObjectURL(url);
 url=URL.createObjectURL(new Blob([isRtl?rtl():abstraction()],{type:'image/svg+xml'}));
 const a=document.createElement('a'),i=document.createElement('img');
 i.src=url;i.width=675;i.height=isRtl?247:266;
 i.alt=isRtl?'共用時鐘接到三個暫存器，中間有兩段組合邏輯。':'抽象層越高，描述效率趨勢上升，具體實作的可預測性趨勢下降。';
 a.href=url;a.download=isRtl?'rtl-register-chain.svg':'hdl-abstraction.svg';a.textContent='匯出'+(isRtl?'RTL 圖':'抽象層圖')+' SVG';
 q('screen').replaceChildren(i,a);q('abstract').setAttribute('aria-pressed',String(!isRtl));q('rtl').setAttribute('aria-pressed',String(isRtl));
 q('context').textContent=isRtl?'四段資料箭頭走過三個暫存器與兩段組合邏輯。下方的 clk 有三個分支。':'最左是電晶體，往右到邏輯閘、RTL、行為描述。兩條線只表示趨勢。';
}
for(const m of ['abstract','rtl'])q(m).addEventListener('click',()=>draw(m));draw('abstract');
