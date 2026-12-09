(()=>{
  'use strict';
  const plots=document.getElementById('plots');
  const reflect=()=>plots.querySelectorAll('svg[data-cv-measure]').forEach(diagram=>diagram.toggleAttribute('data-cv-measure-solved',plots.classList.contains('draw')));
  new MutationObserver(reflect).observe(plots,{attributes:true,attributeFilter:['class']});
  reflect();
  // The shared reader observes only later hash changes; cold inbound/resume
  // already has its hash by then. Tell it once after its deferred setup.
  const sections=new Set(['#boards','#compare-measures','#measure-report']);
  window.addEventListener('pageshow',()=>{
    if(sections.has(location.hash))window.dispatchEvent(new Event('hashchange'));
  });
})();
