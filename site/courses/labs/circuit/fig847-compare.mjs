import {types,projectFig847,svgFig847,measureFig847} from './fig847-model.mjs';
const names={static:'靜態 CMOS',pseudo:'偽 NMOS',tg:'CMOS 傳輸閘'};
const getBit=(p,k,d)=>p.get(k)==='1'?1:p.get(k)==='0'?0:d;
export function fig847Fixtures(params){
 return Object.fromEntries(types.map(k=>['fig847-'+k,{
  label:'圖 8.47：'+names[k],project:()=>projectFig847(k,getBit(params,'a',1),getBit(params,'b',0),getBit(params,'s',1)),
 }]));
}
export function mountFig847(host,params,{download,measure=measureFig847}){
 let selected=types.includes(params.get('view'))?params.get('view'):'static',rev=0;
 const bits={a:getBit(params,'a',1),b:getBit(params,'b',0),s:getBit(params,'s',1)};
 host.innerHTML=`<summary>圖 8.47｜三種多工器</summary><div class="fig847-body">
 <div class="fig847-ops" role="group" aria-label="三種電路共用的輸入">
 <label><input type="checkbox" data-f847="a"> A</label><label><input type="checkbox" data-f847="b"> B</label><label><input type="checkbox" data-f847="s"> S</label>
 <span data-f847="source"></span><a data-f847="phase">比較 Domino 的預充與評估</a></div>
 <div class="fig847-grid"><figure><label>查看接線 <select data-f847="view">${types.map(k=>`<option value="${k}">${names[k]}</option>`).join('')}</select></label>
 <div data-f847="image"></div>
 <button type="button" data-f847="save">下載目前電路 SVG</button> <a data-f847="edit">在編輯器改接這張圖</a></figure>
 <div><p data-f847="status" role="status"></p>
 <table><caption>0.8 ns｜同一組穩定輸入</caption>
 <thead><tr><th scope="col">電路</th><th scope="col">Ȳ（V）</th><th scope="col">I(VDD)（µA）</th></tr></thead>
 <tbody>${types.map(k=>`<tr><th scope="row">${names[k]}</th><td data-f847="${k}-out"></td><td data-f847="${k}-current"></td></tr>`).join('')}</tbody>
 </table><p data-f847="x"></p><p>電源 1.8 V；輸出負載 20 fF。正電流表示由電路的 VDD 供電；不含輸入訊號源。這是教學模擬，不是製程量測。</p></div></div></div>`;
 const $=k=>host.querySelector('[data-f847="'+k+'"]');
 const p=k=>projectFig847(k,bits.a,bits.b,bits.s);
 const fmtCurrent=v=>Math.abs(v)<.001?'<0.001':v.toFixed(3);
 function draw(){
  $('image').innerHTML=svgFig847(p(selected));
  $('phase').href='?'+new URLSearchParams({example:'a5-fig847',mode:'phase',...bits});
  $('edit').href='?'+new URLSearchParams({example:'mos-graph',source:'fig847-'+selected,...bits});
 }
 async function run(){
  const token=++rev;
  const cases=types.map(k=>[k,p(k)]);
  draw();
  $('source').textContent=bits.s?'S＝1，選 A':'S＝0，選 B';
  $('status').textContent='正在模擬三種接線…';$('x').textContent='';
  for(const k of types)for(const col of ['out','current'])$(k+'-'+col).textContent='…';
  try{
   const results=[];
   for(const [k,g] of cases){
    if(token!==rev)return;
    results.push([k,(await measure(g)).sample]);
   }
   if(token!==rev)return;
   for(const [k,r] of results){
    $(k+'-out').textContent=r['v(yb)'].toFixed(3);
    $(k+'-current').textContent=fmtCurrent(r['i(vdd)']);
    if(k==='tg')$('x').textContent='傳輸閘｜反相器之前的 X＝'+r['v(x)'].toFixed(3)+' V。';
   }
   $('status').textContent='已更新三種輸出與供電電流。';
  }catch(e){if(token===rev)$('status').textContent='模擬未完成：'+(e.message||e);}
 }
 for(const k of ['a','b','s']){
  $(k).checked=Boolean(bits[k]);
  $(k).onchange=()=>{bits[k]=Number($(k).checked);return run();};
 }
 $('view').value=selected;
 $('view').onchange=()=>{if(types.includes($('view').value)){selected=$('view').value;draw();}};
 $('save').onclick=()=>download('fig847-'+selected+'.svg',svgFig847(p(selected)),'image/svg+xml');
 host.open=true;
 return run();
}
