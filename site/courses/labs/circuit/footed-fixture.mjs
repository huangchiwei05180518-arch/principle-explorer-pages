import {compileMos} from './mos-transient.mjs';
const supply=(id,p)=>({id,p,n:'0',kind:'dc',v:1.8});
const mos=(id,d,g,s,b,model,w)=>({id,d,g,s,b,kind:'mos',model,w,l:.18});
const cap=(id,p)=>({id,p,n:'0',kind:'cap',ff:12});
const pulse=(id,p,points)=>({id,p,n:'0',kind:'pwl',points});
const v=net=>({kind:'voltage',net});
export const footedGraph=()=>({
 version:1,title:'A5 p5-7 Figure 9.24 footed and unfooted PDN; representative one input',
 nets:['0','vf','vu','clk','a','yf','yu','nf'],
 parts:[
  supply('Vf','vf'),supply('Vu','vu'),
  pulse('Vc','clk',[['0',0],['4.5n',0],['4.55n',1.8],['6.5n',1.8],['6.55n',0]]),
  pulse('Va','a',[['0',0],['1.4n',0],['1.45n',1.8],['2.3n',1.8],['2.35n',0],['4.8n',0],['4.85n',1.8],['6.4n',1.8],['6.45n',0]]),
  mos('MPfoot','yf','clk','vf','vf','PDEV',.65),
  mos('MNfoot','yf','a','nf','0','NDEV',1.6),
  mos('MFfoot','nf','clk','0','0','NDEV',1.6),
  cap('Cfoot','yf'),
  mos('MPopen','yu','clk','vu','vu','PDEV',.65),
  mos('MNopen','yu','a','0','0','NDEV',1.6),
  cap('Copen','yu'),
 ],
 probes:[...['clk','a','yf','yu'].map(v),{kind:'sourceCurrent',source:'vf'},{kind:'sourceCurrent',source:'vu'}],
 tran:{step:'5p',stop:'8n',max:'5p'},
});
export function addRightFooter(input=footedGraph()){
 const project=structuredClone(input);
 project.nets.push('nr');
 const pull=project.parts.find(x=>x.id==='MNopen');
 pull.s='nr';
 project.parts.splice(project.parts.indexOf(pull)+1,0,mos('MFopen','nr','clk','0','0','NDEV',1.6));
 compileMos(project);
 return project;
}
export function removeLeftFooter(input=footedGraph()){
 const project=structuredClone(input), pull=project.parts.find(x=>x.id==='MNfoot');
 pull.s='0';
 project.parts=project.parts.filter(x=>x.id!=='MFfoot');
 project.nets=project.nets.filter(n=>n!=='nf');
 compileMos(project);
 return project;
}
