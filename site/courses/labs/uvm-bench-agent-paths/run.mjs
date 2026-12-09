import {diagram} from './figure.mjs';
import {state,views} from './model.mjs';
let objectURL;
function draw(key){
 const {view}=state(key), raw=diagram(view);
 document.querySelector('#graph').innerHTML=raw;
 for(const id of views)document.getElementById(id).setAttribute('aria-pressed',String(view===id));
 if(objectURL)URL.revokeObjectURL(objectURL);
 objectURL=URL.createObjectURL(new Blob([raw],{type:'image/svg+xml'}));
 const link=document.getElementById('download');
 link.href=objectURL;link.download=`uvm-fig${view==='bench'?10:11}-paths.native.svg`;
 document.getElementById('status').textContent=view==='bench'?'分開看 Driver 與 Monitor 的兩條 vi 路徑。':'三個元件包進 Agent；Config 與分析分支在內，另有分析路徑往外。';
}
function read(){return new URL(location.href).searchParams.get('view');}
for(const id of views)document.getElementById(id).addEventListener('click',()=>{
 const url=new URL(location.href);url.searchParams.set('view',id);history.replaceState(null,'',url);draw(id);
});
draw(read());
