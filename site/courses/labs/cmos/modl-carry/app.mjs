import {inputs,graph,reference} from './model.mjs';
import {diagram} from './diagram.mjs';
const $=id=>document.getElementById(id);
const p=new URLSearchParams(location.search);
for(const [id,def,valid] of [['a','11',/^(?:[0-9]|1[0-5])$/],['b','1',/^(?:[0-9]|1[0-5])$/],['c','0',/^[01]$/],['phase','0',/^[01]$/],['branch','shared',/^(?:shared|[1-4])$/]]){$(id).value=valid.test(p.get(id)??'')?p.get(id):def;}
$('force').checked=p.get('force')==='1';
let savedSvg='';
function render(){
 const a=+$('a').value,b=+$('b').value,c=+$('c').value,clock=+$('phase').value,branch=$('branch').value,force=$('force').checked;
 const s=inputs(a,b,c,clock,force,branch==='shared'?4:+branch),mode=branch==='shared'?'shared':'separate';
 savedSvg=diagram(s,mode);$('circuit').innerHTML=savedSvg;
 const r=graph(s,mode).result, expected=reference(a,b,c);
 $('status').textContent=clock?'評估：有導通路徑接地，動態節點才會放電。':'預充：各輸出節點充為 1，反相後 C 為 0；此時不是算完的進位。';
 $('flags').textContent=force?'非正常刺激：強制 p₂=g₂=1；觀察共用梯形網路的逆向放電。':'合法輸入：p 和 g 由 A、B 算出，同一級不會同為 1。';
 $('results').textContent=r.map(x=>'n'+x.i+'='+x.node+' → C'+x.i+'='+x.carry+(x.path.length?'（'+x.path.join(' → ')+' → GND）':'')).join('　｜　');
 $('expected').textContent=clock?'算術參考 C₁～C₄：'+expected.join('、'):'';
 $('controls').querySelectorAll('select,input').forEach(x=>x.removeAttribute('aria-invalid'));
 history.replaceState(null,'','?'+new URLSearchParams({a,b,c,phase:clock,branch,force:force?1:0}));
}
for(const id of ['a','b']){$(id).innerHTML=Array.from({length:16},(_,i)=>'<option value="'+i+'">'+i+'（'+i.toString(2).padStart(4,'0')+'）</option>').join('');const value=p.get(id);$(id).value=value!==null&&/^(?:[0-9]|1[0-5])$/.test(value)?value:id==='a'?'11':'1';}
$('controls').addEventListener('change',render);
$('download').onclick=()=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([savedSvg],{type:'image/svg+xml'}));a.href=u;a.download='modl-figure-8-44.svg';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);};
render();
