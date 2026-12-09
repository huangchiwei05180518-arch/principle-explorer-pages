import {mountFig950} from './fig950-panel.mjs';
const host=document.getElementById('fig950-layout');
if(host)mountFig950(host,{params:new URLSearchParams(location.search),download(name,contents,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([contents],{type}));
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}});
