(() => {
'use strict';
const root=document.querySelector('main');
window.CmosProcess.addLegends(root);
const builder=window.CmosBuilder.mount(root);
window.CmosLab.mount(root,builder.read);

const grid=root.querySelector('.comparison-grid');
const picker=root.querySelector('.comparison-picker');
const panels=Array.from(picker.querySelectorAll('button'));
const options=new URLSearchParams(location.search);
const circuitFocus=matchMedia("(max-width: 950px)").matches&&location.hash==='#circuitView'&&
 ['aoi','oai'].includes(options.get('preset'))&&/^[01]{3}$/.test(options.get('bits')??'')&&!options.has('experiment');
if(circuitFocus){
 root.dataset.circuitFocus="";
 panels.forEach(button=>button.setAttribute('aria-pressed',String(button.getAttribute('aria-controls')==='circuitView')));
}
let previousMode="builder";
let savedSelection;
function updatePanels(){
 const advanced=root.dataset.labMode && root.dataset.labMode!=="builder";
 const geometry=["a8","b2","mos-transition","latch-up","device-tests"].includes(root.dataset.labMode);
 const usable=panels.filter(button=>geometry?button.getAttribute("aria-controls")==="waveView":!advanced||button.getAttribute("aria-controls")!=="process-workspace");
 picker.hidden=geometry;
 if(geometry)usable[0].setAttribute("aria-pressed","true");
 const active=usable.filter(button=>button.getAttribute('aria-pressed')==='true');
 for(const button of panels){
  const included=active.includes(button);
  document.getElementById(button.getAttribute('aria-controls')).classList.toggle('is-excluded',!included);
  button.hidden=!usable.includes(button);
  button.setAttribute('aria-disabled',String(included&&active.length===1));
 }
 grid.dataset.visible=String(active.length);
}
picker.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button||button.getAttribute('aria-disabled')==='true')return;
 button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
 updatePanels();
});
updatePanels();
root.addEventListener("lab-layout",()=>{
 const mode=root.dataset.labMode;
 if(previousMode==="builder"&&mode!=="builder"){
  savedSelection=panels.map(button=>button.getAttribute("aria-pressed"));
  panels.forEach(button=>button.setAttribute("aria-pressed",String(button.getAttribute("aria-controls")!=="process-workspace")));
 }else if(previousMode!=="builder"&&mode==="builder"&&savedSelection){
  panels.forEach((button,index)=>button.setAttribute("aria-pressed",savedSelection[index]));
 }
 previousMode=mode;
 updatePanels();
});

for(const button of root.querySelectorAll('.wave-more, .process-picture')){
 const attribute=button.matches('.wave-more')?'aria-expanded':'aria-pressed';
 button.addEventListener('click',()=>{
  const open=button.getAttribute(attribute)!=='true';
  button.setAttribute(attribute,String(open));
  if(attribute==='aria-pressed')button.textContent=open?'看剖面':'看版圖';
 });
}

const oldViews=new Map([
 ['wave','wave-top'],['section','process-workspace'],['circuit','circuitView']
]);
const url=new URL(location.href);
const oldView=url.searchParams.get('view');
const oldAnchor=url.hash==='#see-title';
if(oldAnchor)url.hash='process-workspace';
if(oldViews.has(oldView)){
 url.searchParams.delete('view');
 if(!url.hash)url.hash=oldViews.get(oldView);
}
if(url.href!==location.href)history.replaceState(history.state,'',url);
if(url.hash)requestAnimationFrame(()=>{
 if(circuitFocus)window.scrollTo(0,0);
 else document.getElementById(url.hash.slice(1))?.scrollIntoView();
});
})();

