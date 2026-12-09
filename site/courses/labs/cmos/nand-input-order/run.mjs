import { runDeck } from '../spice-session.mjs';
import {renderNandPlot} from './plot.mjs';
import {renderNandTimingTopology} from './topology.mjs';
const out=document.querySelector('#out');
function edge(t,x,v,up,after){
 for(let i=1;i<t.length;i++){
  const a=x[i-1],b=x[i];
  if(up?a<v&&b>=v:a>v&&b<=v){
   const d=t[i-1]+(t[i]-t[i-1])*(v-a)/(b-a);
   if(d>=after)return d;
  }
 }
 throw Error('missing crossing');
}
document.querySelector('#run').onclick=async()=>{
 out.textContent='模擬中…'; document.querySelector('#results').replaceChildren(); document.querySelector('#topology').replaceChildren(); document.querySelector('#run').disabled=true;
 try{
 const results=[];
 for(const cx of [0,20/3])for(const drive of ['A','B']){
  const s=await fetch('./drive-'+drive+'.cir');
  if(!s.ok)throw Error('fixture missing');
  const deck=(await s.text()).replace(/^\.save .+$/m,m=>m+' v(Nint1)').replace(/^Cload Y 0 20f$/m,m=>cx?m+'\nCinternal Nint1 0 '+cx+'f':m);
  if(cx && drive==='A'){
   const svgUrl=URL.createObjectURL(new Blob([renderNandTimingTopology(deck)],{type:'image/svg+xml'}));
   const img=document.createElement('img');img.src=svgUrl;img.width=360;img.height=245;
   img.alt='NAND 下拉路徑與兩個接地負載電容';
   const dl=document.createElement('a');dl.id='topology-svg';dl.href=svgUrl;dl.download='nand-cap-topology.svg';dl.textContent='匯出接線圖 SVG';
   document.querySelector('#topology').replaceChildren(img,dl);
  }
  const d=await runDeck(deck), get=k=>d.data.find(o=>o.name.toLowerCase()===k)?.values;
  const t=get('time'),y=get('v(y)'),x=get('v(nint1)'),a=get('v('+drive.toLowerCase()+')');
  if(![t,y,x,a].every(v=>v?.length>1000))throw Error('missing data');
  const ar=edge(t,a,.9,true,1e-9),yf=edge(t,y,.9,false,1e-9),x0=x[t.findIndex(v=>v>=.99e-9)];
  const result={drive,cx_fF:cx,points:t.length,x_before_input_V:x0,tPHL_ps:1e12*(yf-ar)};
  const link=document.createElement('a');link.textContent='CSV '+drive+' Cx '+cx;link.download='nand-'+drive+'-'+cx+'.csv';link.href=URL.createObjectURL(new Blob([[['time_s',drive+'_V','Y_V','X_V'],...Array.from(t,(s,i)=>[s,a[i],y[i],x[i]])].join('\n')],{type:'text/csv'}));
  const name=drive+'-'+(cx?'cap':'control');
  const resultBox=document.createElement('section');resultBox.className='result';
  const svgData=renderNandPlot({t,input:a,y,x,drive,cx,ar,yf});
  const svgUrl=URL.createObjectURL(new Blob([svgData],{type:'image/svg+xml'}));
  const img=document.createElement('img');img.src=svgUrl;img.width=360;img.height=225;
  img.alt=drive+' 最後上升，'+(cx?'有':'無')+'額外 Cx 的 X 與 Y 電壓波形';
  const dl=document.createElement('a');dl.id='svg-'+name;dl.textContent='匯出 SVG';dl.href=svgUrl;dl.download='nand-'+name+'.svg';
  const note=document.createElement('p');note.textContent='傳播延遲 '+result.tPHL_ps.toFixed(3)+' ps；X 起始 '+((Math.abs(x0)<0.0005)?0:x0).toFixed(3)+' V';
  link.textContent='匯出原始 CSV';
  resultBox.append(img,note,dl,document.createTextNode('　'),link);document.querySelector('#results').append(resultBox);results.push(result);
 }
 out.textContent='完成四組；波形是模型模擬，不是實測。';
 }catch(e){out.textContent=String(e);}finally{document.querySelector('#run').disabled=false;}
};
