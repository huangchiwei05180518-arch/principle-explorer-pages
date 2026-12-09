import {compileModules} from './hierarchy-core.mjs?v=p18-select-1';
const data=n=>Array.from({length:n},(_,i)=>'i'+i);
const gate=(id,op,...pins)=>({id,op,pins});
export function project(mode='eight'){
 const mux4={inputs:[...data(4),'a','b'],nodes:[gate('ab','NOT','a'),gate('bb','NOT','b'),
  ...data(4).map((id,n)=>gate('t'+n,'AND3',id,n&2?'a':'ab',n&1?'b':'bb')),
  gate('join','OR4','t0','t1','t2','t3')],outputs:{z:'join'}};
 const mux2={inputs:['i0','i1','s'],nodes:[gate('zgate','MUX','i0','i1','s')],outputs:{z:'zgate'}};
 const mux8={inputs:[...data(8),'a','b','c'],nodes:[...data(4).map((_,j)=>({id:'p'+j,module:'mux2',bind:{i0:'i'+(2*j),i1:'i'+(2*j+1),s:'c'}})),
  {id:'last',module:'mux4',bind:{i0:'p0.z',i1:'p1.z',i2:'p2.z',i3:'p3.z',a:'a',b:'b'}}],outputs:{z:'last.z'}};
 if(!['four','eight'].includes(mode))throw Error('Unknown mode');
 return {root:mode==='four'?'mux4':'mux8',modules:{mux4,mux2,mux8}};
}
export const compile=p=>compileModules(p.modules,p.root,{teachingMultiplexer:true});
export function stimulus(mode,select,mask){
 const n=mode==='four'?4:8;
 return Object.fromEntries([...data(n).map((k,i)=>[k,(mask>>i)&1]),['a',select>>(n===4?1:2)&1],['b',select>>(n===4?0:1)&1],...(n===8?[['c',select&1]]:[])]);
}
const line=(d,s=false)=>`<path d="${d}" stroke="${s?'#9e492d':'#345750'}" stroke-width="${s?3:1.8}" fill="none"/>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.1" fill="#345750"/>`;
const text=(x,y,s,ex='')=>`<text x="${x}" y="${y}" ${ex}>${s}</text>`;
const title=(s,h,b)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 ${h}" width="620" height="${h}" role="img" aria-label="${s}" font-family="system-ui,sans-serif" font-size="18" fill="#183f36"><title>${s}</title><rect width="620" height="${h}" fill="#f6faf8" rx="8"/>${text(20,30,s,'font-weight="700"')}${b}</svg>`;
const block=(x,y,h,w,label)=>line(`M${x} ${y}l${w} 15v${h-30}l-${w} 15z`)+text(x+(label==='4:1 MUX'?36:9),y+h/2+6,label);
export function gateSvg(p,select=2){
 const d=p.modules.mux4,{nodes}=d;
 const joins=nodes.find(n=>n.op==='OR4').pins;
 const hx={a:115,ab:152,b:189,bb:226};
 const railStarts={a:78,ab:96,b:118,bb:136}, railEnds={a:343,ab:229,b:365,bb:308};
 const rails=Object.entries(hx).map(([name,x])=>line(`M${x} ${railStarts[name]}V${railEnds[name]}`)+text(x+4,64,name.length===1?name.toUpperCase():name[0].toUpperCase()+'′','font-size="15"')).join('');
 const src=['a','b'].map((n,i)=>{
  const y=78+40*i,x=hx[n],invert=y+18,target=hx[n+'b'];
  return text(42,y+5,n.toUpperCase())+
   line(`M62 ${y}H${x} M${x} ${invert}H${x+13} M${x+13} ${invert-9}v18l14 -9z M${x+33} ${invert}H${target}`)+
   dot(x,y)+dot(x,invert)+dot(target,invert)+
   `<circle cx="${x+30}" cy="${invert}" r="3" stroke="#345750" stroke-width="1.8" fill="#f6faf8"/>`;
 }).join('');
 const ys=[183,240,297,354];
 const body=joins.map((id,i)=>{
  const n=nodes.find(t=>t.id===id),[data,a,b]=n.pins,y=ys[i],s=i===select,yo=[225,253,278,294][i],xo=[436,466,466,489][i],pinX=[520.55,522.90,522.35,520.69][i];
  return text(253,y+6,'I'+data.slice(1))+line(`M280 ${y}h45`,s)+
  [a,b].map((v,j)=>{const yy=y-11+22*j;return line(`M${hx[v]} ${yy}H325`,s)+dot(hx[v],yy);}).join('')+
  line(`M325 ${y-19}h43a19 19 0 0 1 0 38h-43z M387 ${y}H${xo}V${yo}H${pinX}`,s);
 }).join('');
 return title('4:1 多工器｜AND-OR 閘級圖',400,rails+src+body+line('M518 210 Q560 210 581 260 Q560 310 518 310 Q528 260 518 210 Z M581 260h14')+text(601,266,'Z'));
}
export function hierarchySvg(p,sel=5,outer=false){
 const d=p.modules.mux8;
 if(outer){
  const y=81;return title('8:1 多工器｜外部接腳',353,block(250,y,210,135,'8:1 MUX')+
  d.inputs.filter(k=>k.startsWith('i')).map((n,j)=>text(156,y+27+j*22,'I'+n.slice(1))+line(`M180 ${y+22+j*22}H250`,j===sel)).join('')+
  ['a','b','c'].map((k,j)=>line(`M${276+j*36} 310v-${22+j*4}`)+text(271+j*36,331,k.toUpperCase())).join('')+line('M385 186h70',true)+text(462,192,'Z'));
 }
 const last=d.nodes.find(x=>x.id==='last'), pairs=d.nodes.filter(x=>x.module==='mux2');
 const info=pairs.map((n,i)=>{
  const y=61+90*i,x=145,g=i===sel>>1,port=Object.entries(last.bind).find(([k,v])=>v===n.id+'.z')[0];
  const py=190+Number(port.slice(1))*21, turn=[300,275,325,350][i];
  return block(x,y,60,99,'2:1 MUX')+['i0','i1'].map((k,j)=>text(31,y+21+j*21,'I'+n.bind[k].slice(1))+line(`M55 ${y+16+j*21}H145`,g&&j===(sel&1))+text(152,y+17+j*27,String(j),'font-size="11"')).join('')+
  line(`M110 ${y+70}H187V${y+54}`)+dot(110,y+70)+text(192,y+70,'S','font-size="13"')+
  line(`M244 ${y+30}H${turn}V${py}H422`,g);
 }).join('');
 return title('8:1 多工器｜四個 2:1 接到一個 4:1',440,info+block(422,161,120,118,'4:1 MUX')+
 Object.keys(last.bind).filter(k=>k.startsWith('i')).map((k,j)=>text(430,196+j*21,String(j),'font-size="12"')).join('')+
 line('M110 131V416H78')+text(57,422,'C')+line('M452 277v40 M499 271v46')+
 text(425,338,'A=S₁')+text(481,338,'B=S₀')+line('M540 221h37',true)+text(584,227,'Z'));
}
