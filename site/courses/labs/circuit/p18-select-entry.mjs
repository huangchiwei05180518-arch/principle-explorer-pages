import {project,compile,stimulus,gateSvg,hierarchySvg} from './p18-select.mjs';
export function mount(host,params){
 const mode=params.get('mode')==='four'?'four':'eight', count=mode==='four'?4:8;
 const p=project(mode),run=compile(p);
 let s=Number(params.get('select')??(count===4?2:5)),mask=Number(params.get('mask')??(1<<s)),outer=params.get('view')==='ports';
 if(!Number.isInteger(s)||s<0||s>=count)s=0;
 if(!Number.isInteger(mask)||mask<0||mask>=1<<count)mask=1<<s;
 host.innerHTML='<summary>傳輸電晶體之前：4:1 與 8:1 多工器</summary><div data-controls></div><p data-result aria-live="polite"></p><div data-figure></div><p>選中的資料路徑以較粗的線標出；示範是理想二進位運算，沒有電晶體延遲模型。</p>';
 const controls=host.querySelector('[data-controls]'),result=host.querySelector('[data-result]'),fig=host.querySelector('[data-figure]');
 function draw(){
  const bits=stimulus(mode,s,mask),out=run.evaluate(bits),sel=mode==='four'?''+bits.a+bits.b:''+bits.a+bits.b+bits.c;
  const pair=mode==='eight'?'；第二層選第 '+(s>>1)+' 組，該組由 C 選輸入 '+(s&1):'';
  result.textContent='選擇位 '+sel+'：I'+s+' = '+bits['i'+s]+'，Z = '+out.outputs.z+pair+'。';
  fig.innerHTML=mode==='four'?gateSvg(p,s):hierarchySvg(p,s,outer);
 }
 const selector=document.createElement('select'); selector.setAttribute('aria-label',count===4?'選擇位 A、B':'選擇位 A、B、C');
 selector.innerHTML=Array.from({length:count},(_,i)=>'<option value="'+i+'">'+i.toString(2).padStart(count===4?2:3,'0')+'</option>').join('');
 selector.value=String(s);selector.onchange=()=>{s=Number(selector.value);draw();};controls.append(selector);
 for(let i=0;i<count;i++){
  const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=Boolean(mask>>i&1);
  input.onchange=()=>{mask=input.checked?mask|1<<i:mask&~(1<<i);draw();};label.append(input,' I'+i+' ');controls.append(label);
 }
 if(count===8){const button=document.createElement('button');button.type='button';button.textContent=outer?'展開內部接線':'只看外部接腳';
 button.onclick=()=>{outer=!outer;button.textContent=outer?'展開內部接線':'只看外部接腳';draw();};controls.append(button);}
 draw();
}
const params=new URLSearchParams(location.search);
if(params.get('example')==='p18-select'){
 const host=document.getElementById('p18-select-example');
 if(host){host.open=true;mount(host,params);}
}
