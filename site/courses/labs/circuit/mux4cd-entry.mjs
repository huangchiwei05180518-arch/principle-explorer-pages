import {mountMux4cd} from './mux4cd-panel.mjs';
const host=document.getElementById('mux4cd-example');
if(host)mountMux4cd(host,{params:new URLSearchParams(location.search),download(name,contents,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([contents],{type}));
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}});
