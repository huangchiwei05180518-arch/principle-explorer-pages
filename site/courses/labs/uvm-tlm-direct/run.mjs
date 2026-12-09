import {initial,parameters,definition,trace} from './model.mjs';
import {diagram} from './figure.mjs';
const q=id=>document.getElementById(id);
let opt=initial(new URLSearchParams(location.search)), i=0, blob;
const phases={call:'提出呼叫',implement:'執行提供端方法',wait:'停在等待點',return:'方法返回',next:'執行下一行'};
function reset(){
 i=0;q('steps').replaceChildren();q('step').disabled=false;
 const svg=diagram(opt),d=definition(opt);
 q('graph').innerHTML=svg;
 q('endpoints').textContent='呼叫端：'+d.port+'；實作端：'+d.imp+'。看見名為 export 的變數，不代表它的宣告型別是 export。';
 if(blob)URL.revokeObjectURL(blob);blob=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 q('export').href=blob;
 q('export').download='uvm-fig'+(opt.mode==='put'?'4-direct-put':'5-direct-get')+(opt.delay?'-delay':'')+'.svg';
 q('mode').value=opt.mode;q('delay').checked=opt.delay;
}
function change(){
 opt={mode:q('mode').value,delay:q('delay').checked};
 const url=new URL(location.href);
 url.search=parameters(opt).toString();history.replaceState(null,'',url);reset();
}
q('step').onclick=()=>{
 const steps=trace(opt),step=steps[i++];
 const li=document.createElement('li');
 li.textContent='流程 '+step.proc+' · '+phases[step.kind]+' · '+step.actor+'：'+step.where+(step.item?' · '+step.item.id+'（'+step.item.value+'）':'');
 q('steps').append(li);q('step').disabled=i>=steps.length;
};
q('mode').onchange=q('delay').onchange=change;q('reset').onclick=reset;reset();
