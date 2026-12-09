(()=>{
 'use strict';
 const parts=new Set(["#sampling-bridge","#observe","#transfer","#interpret"]);
 // A direct link already has its hash when the common reader initializes.
 // Observe only the cold entry, not a Back/Forward cache restore.
 window.addEventListener('pageshow',event=>{
  if(!event.persisted&&parts.has(location.hash))window.dispatchEvent(new Event('hashchange'));
 },{once:true});
})();
