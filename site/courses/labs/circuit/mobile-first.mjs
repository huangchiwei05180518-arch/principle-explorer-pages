const groups={
 'course-mos-group':['mux4ab-example','mux4cd-example','editable-mos-compare','fig950-layout'],
 'course-sram-group':['sram-read-compare','sram-sense-compare'],
};
const panelIds=Object.values(groups).flat();
const deepPanels={
 'mux4-ab':'mux4ab-example','mux4-cd':'mux4cd-example',footed:'editable-mos-compare','mos-graph':'editable-mos-compare','a5-fig847':'editable-mos-compare',
 'sram-read':'sram-read-compare','sram-sense':'sram-sense-compare','mux-layout950':'fig950-layout'
};
export function mountMobileFirst(doc,media,query,hash=''){
 const root=doc.documentElement,get=id=>doc.getElementById(id);
 const more=get('mobile-bench-more'),active=get('mobile-bench-active'),diagram=get('diagram'),controls=get('canvas-tools');
 const project=get('project-tools'),drawer=get('course-experiments'),jump=get('mobile-bench-jump');
 if(!more||!active||!diagram||!controls||!drawer||!project)return;
 const requestedHash=String(hash).replace(/^#/,'');
 const requestedExample=query.get('example');
 const id=Object.hasOwn(deepPanels,requestedExample)?deepPanels[requestedExample]:panelIds.includes(requestedHash)?requestedHash:null;
 const selected=get(id);
 const dedicated=['lesson','analysis','tool'].some(k=>query.has(k));
 for(const [group,ids] of Object.entries(groups)){
  for(const key of ids){const el=get(key);if(el&&el!==selected)get(group)?.append(el);}
 }
 if(requestedHash==='legacy-tools'){drawer.open=true;get('legacy-tools').open=true;}
 if(dedicated)return;
 const anchors=new Map([project,diagram,selected].filter(Boolean).map(n=>{
  const anchor=doc.createComment('mobile-workbench-location');
  n.before(anchor);return [n,anchor];
 }));
 let on;
 if(jump)jump.addEventListener('click',()=>{if(media.matches)project.open=true;});
 function change(){
  if(on===media.matches)return;
  on=media.matches;
  if(on){
   root.dataset.mainMobile='';
   more.hidden=['mos-graph','a5-fig847'].includes(requestedExample);
   more.append(project);
   if(selected){active.append(selected);selected.open=true;}
   active.hidden=!selected;controls.before(diagram);
  }else{
   for(const [el,anchor] of anchors)anchor.after(el);
   more.hidden=true;active.hidden=true;delete root.dataset.mainMobile;
  }
 }
 change();media.addEventListener?.('change',change);
}
if(typeof document!=='undefined'&&globalThis.matchMedia)
 mountMobileFirst(document,matchMedia('(max-width: 740px)'),new URLSearchParams(location.search),location.hash);
