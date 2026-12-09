import {mountMux4ab} from './mux4ab-panel.mjs';
const host=document.getElementById('mux4ab-example');
if(host)mountMux4ab(host,{params:new URLSearchParams(location.search),download(name,contents,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([contents],{type}));
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}});
