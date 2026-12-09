const u7=Object.freeze([
 ['u7-editable-addsub4','四位元加減器'],
 ['u7-editable-addsub','二位元加減器'],
 ['u7-editable-csa4','四欄進位儲存'],
 ['u7-editable-csa4-cpa','四欄壓縮與最終加法器'],
 ['u7-editable-csa','雙欄進位儲存'],
 ['u7-editable-csa-tree','六列壓縮樹（階層電路）'],
]);
export const templateAction=(key,templates)=>{
 if(!key)return null;
 if(key.startsWith('basic:')){
  const id=key.slice(6);
  return Object.hasOwn(templates,id)?{kind:'basic',id}:null;
 }
 if(key.startsWith('course:')){
  const id=key.slice(7);
  if(u7.some(([k])=>k===id))
   return {kind:'course',url:'?'+new URLSearchParams({lesson:id}),hierarchy:id==='u7-editable-csa-tree'};
 }
 return null;
};
export function mountTemplatePicker({select,button,hint,templates,loadBasic,openCourse}){
 const doc=select.ownerDocument;
 const option=(value,text)=>{const opt=doc.createElement('option');opt.value=value;opt.textContent=text;return opt;};
 const group=(label,rows)=>{const opt=doc.createElement('optgroup');opt.label=label;opt.append(...rows);return opt;};
 const initial=option('','選擇範本');initial.disabled=true;
 select.replaceChildren(initial,
  group('基本電路',Object.entries(templates).map(([key,[name]])=>option('basic:'+key,name))),
  group('U7 課程範例',u7.map(([key,name])=>option('course:'+key,name))));
 select.value='';
 function refresh(){
  const action=templateAction(select.value,templates);
  button.disabled=action===null;
  button.textContent=action?.kind==='course'?'開啟課程範例':'載入範本';
  hint.textContent=action?.kind==='basic'?'載入會換掉目前工作電路，可用「復原」返回。':
   action?.hierarchy?'另開階層電路範例，不影響目前專案。':'另開獨立課程副本，不影響目前專案。';
  hint.hidden=action===null;
 }
 select.onchange=refresh;
 button.onclick=()=>{
  const action=templateAction(select.value,templates);
  if(action?.kind==='basic')loadBasic(action.id);
  else if(action?.kind==='course')openCourse(action.url);
 };
 refresh();
}
