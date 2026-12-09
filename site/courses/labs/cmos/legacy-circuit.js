(() => {
'use strict';
const preset=document.documentElement.dataset.circuit;
const target=new URL('./',document.currentScript.src);
if(preset==='nand')target.searchParams.set('preset','nand');
target.hash=location.hash;
location.replace(target);
})();

