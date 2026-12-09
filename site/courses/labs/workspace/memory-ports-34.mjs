import {ink,label,svg,wire} from './svg.mjs';
export const sourceRows34=Object.freeze([[1,2,3,12],[3,4,5,6,7,13],[1,3,5,7,8,9,10,11],[8,9,11,12,14,15],[1,2,14,15]].map(Object.freeze));
export const ids34=Array.from({length:15},(_,i)=>i+1);
const maskOf=ids=>ids.reduce((m,x)=>m|(1<<(x-1)),0);
const idsOf=m=>ids34.filter(x=>m&(1<<(x-1)));
const count=new Uint8Array(32768);
for(let i=1;i<count.length;i++)count[i]=count[i>>1]+(i&1);
export function memoryPorts(rows,ports,chosen=ids34){
 if(!Array.isArray(rows)||rows.length!==5||rows.some(r=>!Array.isArray(r)||r.some(v=>!ids34.includes(v))||new Set(r).size!==r.length)||!Array.isArray(chosen)||chosen.some(v=>!ids34.includes(v))||new Set(chosen).size!==chosen.length||!Number.isInteger(ports)||ports<1||ports>8)throw Error('需要五拍、變數 1–15、埠數 1–8。同拍勿重複同一變數。');
 const masks=rows.map(maskOf), active=masks.reduce((a,b)=>a|b,0), current=active&maskOf(chosen);
 let best=0;
 for(let candidate=active;candidate>0;candidate=(candidate-1)&active){
  if(count[candidate]<count[best]||count[candidate]===count[best]&&candidate>=best)continue;
  if(masks.every(row=>count[row&candidate]<=ports))best=candidate;
 }
 const assignment=masks.map(row=>idsOf(row&current)), loads=assignment.map(r=>r.length);
 const overdemand=loads.flatMap((d,i)=>d>ports?[{beat:i+1,demand:d,short:d-ports}]:[]);
 return {peak:Math.max(...loads),overdemand,loads,assignment,chosen:idsOf(current),best:idsOf(best)};
}
const bounded=(value,a,b,fallback)=>/^\d+$/.test(value??'')&&Number(value)>=a&&Number(value)<=b?Number(value):fallback;
const clone=rows=>rows.map(r=>[...r]);
const decode=tag=>{
 if(!/^[0-9a-f]{20}$/i.test(tag??''))return clone(sourceRows34);
 const chunks=tag.match(/.{4}/g).map(x=>parseInt(x,16));
 return chunks.some(mask=>mask>=32768)?clone(sourceRows34):chunks.map(mask=>ids34.filter(v=>mask&(1<<(v-1))));
};
const encode=rows=>rows.map(r=>r.reduce((sum,x)=>sum|(1<<(x-1)),0).toString(16).padStart(4,'0')).join('');
export function initial34(params){
 return {example:34,id:bounded(params.get('id'),1,15,3),ports:bounded(params.get('ports'),1,8,8),edit:params.get('edit')==='1',rows:decode(params.get('matrix')),chosen:/^[0-7][0-9a-f]{3}$/i.test(params.get('selected')??'')?idsOf(parseInt(params.get('selected'),16)):ids34};
}
export function share34(s){
 const matrix=encode(s.rows);
 return {example:34,id:s.id,ports:s.ports,...(s.edit?{edit:1}:{}),...(matrix!==encode(sourceRows34)?{matrix}:{}),...(maskOf(s.chosen)!==32767?{selected:maskOf(s.chosen).toString(16).padStart(4,'0')}:{})};
}
export function update34(s,key,value){
 if(key==='id')return {...s,id:bounded(String(value),1,15,s.id)};
 if(key==='ports')return {...s,ports:bounded(String(value),1,8,s.ports)};
 if(key==='edit'&&(String(value)==='0'||String(value)==='1'))return {...s,edit:String(value)==='1'};
 if(key==='reset'&&String(value)==='1')return {...s,rows:clone(sourceRows34),chosen:ids34,edit:false};
 if(key==='chosen'){
  const id=bounded(String(value),1,15,0);
  if(id)return {...s,id,chosen:s.chosen.includes(id)?s.chosen.filter(x=>x!==id):[...s.chosen,id].sort((a,b)=>a-b)};
 }
 if(key==='scope'&&value==='best')return {...s,chosen:memoryPorts(s.rows,s.ports,s.chosen).best};
 if(key==='scope'&&value==='all')return {...s,chosen:ids34};
 if(key==='scope'&&String(value)==='p35'&&s.ports<=3&&encode(s.rows)===encode(sourceRows34))return {...s,chosen:[[2,4,8],[2,4,5,10,12,14],[1,2,4,6,8,10,12,13,14]][s.ports-1]};
 if(key==='cell'&&s.edit){
  const m=/^([1-5])-([1-9]|1[0-5])$/.exec(value);
  if(m){const i=Number(m[1])-1,v=Number(m[2]),rows=clone(s.rows),r=rows[i];
   rows[i]=r.includes(v)?r.filter(x=>x!==v):[...r,v].sort((a,b)=>a-b);
   return {...s,rows,id:v};
  }
 }
 return s;
}
const center=(x,y,s,a='')=>label(x,y,s,'text-anchor="middle" '+a);
const box=(x,y,w,h,fill,stroke=ink)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'"/>';
function action(key,value,label,active,on){return on?'role="button" tabindex="0" aria-label="'+label+'" aria-pressed="'+active+'" data-view-action="'+key+'" data-view-value="'+value+'"':'';}
function matrix(s,r,on){
 const name='第 34 頁｜五拍記憶體存取矩陣',left=60,w=33;
 let body=label(14,22,name,'font-size="17" font-weight="700"')+label(14,42,(s.edit&&on?'點格修改矩陣；':'點欄切換是否保留變數；')+'● 已納入、○ 未納入、· 無存取。');
 ids34.forEach(v=>{
  const x=left+(v-1)*w,selected=v===s.id;
  body+='<g '+action('chosen',v,'變數 '+v+(s.chosen.includes(v)?' 已保留':' 未保留'),s.chosen.includes(v),on)+'>'+box(x,51,w-1,25,selected?'#f3d7ae':'#eef2e8','#a6b7af')+center(x+w/2,69,v)+'</g>';
 });
 s.rows.forEach((row,i)=>{
  const y=80+i*33, load=r.loads[i],over=load>s.ports;
  body+=label(12,y+21,'T'+(i+1))+
   label(565,y+21,over?load+'／'+s.ports+' 超額':load+'／'+s.ports,over?'fill="#95361c" font-weight="700"':'');
  for(const v of ids34){
   const x=left+(v-1)*w,hit=row.includes(v),selected=v===s.id;
   const draw=box(x,y,w-1,30,selected?'#f3d7ae':over?'#ffeddf':'#fafbf5','#b5c3b8')+center(x+w/2,y+21,hit?(s.chosen.includes(v)?'●':'○'):'·',hit?'font-weight="700"':'fill="#8da399"');
   body+=s.edit&&on?'<g '+action('cell',(i+1)+'-'+v,'T'+(i+1)+' 變數 '+v+' '+(hit?'已存取':'未存取'),hit,true)+'>'+draw+'</g>':draw;
  }
 });
 body+=label(14,265,'最大同拍需求：'+r.peak+'。 '+(r.overdemand.length?'超額列：'+r.overdemand.map(o=>'T'+o.beat+' 缺 '+o.short).join('、'):'沒有超額列。'));
 return svg(663,278,name,(on?'<style>[data-view-action]:focus-visible rect{stroke:#963f24;stroke-width:3}</style>':'')+body).replace('role="img"',on?'role="group"':'role="img"');
}
function assignment(s,r){
 const name='動態分配：每拍各自使用空閒埠';
 let body=label(14,23,name,'font-size="17" font-weight="700"')+
 label(14,44,'同一變數可在不同拍換埠。教材矩陣允許逐拍重分。');
 if(r.overdemand.length){
  body+=label(14,71,'目前子集超額，請減少變數、增加埠，或套用最大集合。');
 }else{
  for(let p=1;p<=s.ports;p++)body+=center(114+(p-1)*65,72,'埠 '+p);
  r.assignment.forEach((row,i)=>{
   const y=83+i*31;body+=label(14,y+18,'T'+(i+1))+wire('M13 '+(y+25)+'H648','#cbd7cd');
   for(const [j,v] of row.entries()){const x=91+j*65;body+=box(x,y,46,23,s.id===v?'#f3d7ae':'#edf1e7','#a6b7af')+center(x+23,y+16,v);}
  });
 }
 body+=label(14,258,'目前保留 '+r.chosen.length+' 個；此埠數的最大集合共有 '+r.best.length+' 個。')+
 label(14,280,'一組最大解：'+(r.best.join('、')||'空集合'));
 return svg(663,294,name,body);
}
export function binding34(s,controls){
 const r=memoryPorts(s.rows,s.ports,s.chosen),beats=s.rows.flatMap((row,i)=>row.includes(s.id)?[i+1]:[]);
 controls.push({key:'ports',kind:'select',label:'可用埠',value:s.ports,options:Array.from({length:8},(_,i)=>({value:i+1,label:String(i+1)}))},
 {key:'edit',kind:'select',label:'矩陣操作',value:String(+s.edit),options:[{value:'0',label:'看變數'},{value:'1',label:'調整存取'}]});
 const original=encode(s.rows)===encode(sourceRows34);
 controls.push({key:'scope',label:'保留變數',options:[{value:'all',label:'全部'},{value:'best',label:'套用最大集合'},...(original&&s.ports<=3?[{value:'p35',label:'教材 p35 解'}]:[])]});
 if(!original||s.chosen.length!==15)controls.push({key:'reset',label:'還原',options:[{value:'1',label:'還原教材矩陣'}]});
 const msg=r.overdemand.length?'有超額拍。':'逐拍皆有可用埠。';
 const views=[{id:'memory-matrix',label:'存取矩陣',graphic:matrix(s,r,true)},{id:'memory-assignment',label:'動態分配',graphic:assignment(s,r,true)}];
 return {layout:'wide-tabs',controls,note:'變數 '+s.id+'：'+(beats.length?beats.map(x=>'T'+x).join('、'):'未存取')+'。 '+msg,views,exports:[
  {label:'存取矩陣 SVG',name:'l12-34-memory-access.svg',content:()=>matrix(s,r,false)},
  {label:'動態分配 SVG',name:'l12-34-memory-assignment.svg',content:()=>assignment(s,r,false)}
 ]};
}
