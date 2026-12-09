export const routes={
 A:{verdict:'oblique',evidence:'A 連接 m=1 和 m=2。尺沿 X；法向在 X、Y 都有分量，因此這是斜量的 0.200 nm。'},
 B:{verdict:'spacing',evidence:'B 連接 m=1 和 m=2，也沿著 (2,1,0) 的法向；這才是單層間距，約 0.179 nm。'},
 C:{verdict:'skip',evidence:'C 雖沿法向，終點卻在 m=3。它經過 m=2，跨兩個間距，約 0.358 nm。'}
};
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id),section=$('spacing'),form=$('sp-form'),paths=[...form.elements['sp-path']],preds=[...form.elements['sp-predict']],text=$('sp-status'),out=$('sp-measure');
 function clear(){text.textContent='';out.hidden=true;out.textContent=''}function route(){return paths.find(r=>r.checked)?.value}
 for(const p of paths)p.addEventListener('change',()=>{section.dataset.path=route();preds.forEach(r=>r.checked=false);clear()});
 for(const p of preds)p.addEventListener('change',clear);
 form.addEventListener('submit',ev=>{ev.preventDefault();clear();const key=route(),guess=preds.find(p=>p.checked)?.value;if(!key){text.textContent='先選一條量線，再判讀方向與層數。';paths[0].focus();return}if(!guess){text.textContent='已選 '+key+'。再選擇它是否垂直、是否只跨一層。';preds[0].focus();return}
 const match=guess===routes[key].verdict;text.textContent=(match?'判讀正確。':'再對照兩個端點所在的面與尺的方向。');out.textContent=routes[key].evidence;out.hidden=false;});
 $('sp-reset').addEventListener('click',()=>{form.reset();delete section.dataset.path;clear();paths[0].focus()});$('sp-bench').hidden=false;
}
