// Redrawn instructional diagrams from CS5140 L02 pp.31–32.
const P={ink:'#233e45',line:'#3c716c',rise:'#207360',fall:'#88512b',gray:'#5f7281',light:'#edf6f1',rtl:'#f1d89e'};
const t=(x,y,msg,opts={})=>'<text x="'+x+'" y="'+y+'" text-anchor="'+(opts.anchor??'middle')+'" font-size="'+(opts.size??15)+'" fill="'+(opts.color??P.ink)+'">'+msg+'</text>';
const r=(x,y,w,h,fill,stroke)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" fill="'+fill+'" stroke="'+stroke+'"/>';
const p=(path,color,arrow=false)=>'<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linejoin="round"'+(arrow?' marker-end="url(#arrow)"':'')+'/>';
const svg=(title,w,h,s)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" font-family="system-ui,sans-serif"><title>'+title+'</title>'+r(1,1,w-2,h-2,'#f9fcfa','#d1ded8')+s+'</svg>';
export const levels=['電晶體','邏輯閘','RTL','行為描述'];
export const sharedClock=['暫存器 1','暫存器 2','暫存器 3'];
export function abstraction(){
 let s=t(26,33,'抽象層提高時，兩種取捨',{anchor:'start',size:18});
 s+=r(367,55,82,190,'#fff1cd','#e8cf91');
 s+=p('M66 211H644',P.gray)+p('M67 209V70',P.gray);
 s+=p('M109 171 C237 164 340 137 418 109 S557 73 610 69',P.rise)+p('M109 79 C225 86 322 102 411 134 S556 169 610 177',P.fall);
 s+=t(614,58,'描述效率提高',{anchor:'end',color:P.rise})+t(615,196,'具體實作的可預測性下降',{anchor:'end',color:P.fall});
 for(const [i,l] of levels.entries())s+=t([129,264,408,556][i],237,l);
 return svg('不同硬體抽象層的定性取捨，未用數值校準',675,266,s);
}
export function rtl(){
 const x=[82,316,550], yc=104;
 let s='<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5 0 10Z" fill="'+P.line+'"/></marker></defs>';
 s+=t(26,32,'同一個 clk 驅動三個暫存器',{anchor:'start',size:18});
 for(const c of [199,433]){
  s+=r(c-42,yc-18,84,36,'#fff4d9','#bb9454')+t(c,yc+5,'組合邏輯');
 }
 for(const [i,c] of x.entries()){
  s+=r(c-47,yc-25,94,50,P.light,'#7aa699')+t(c,yc+5,sharedClock[i]);
  if(i<2){s+=p('M'+(c+47)+' '+yc+'H'+(c+75),P.line,true);
   s+=p('M'+(c+159)+' '+yc+'H'+(x[i+1]-47),P.line,true)}
 }
 s+=p('M53 193H550',P.gray)+t(26,198,'clk',{anchor:'start',color:P.gray});
 for(const c of x){
  s+=p('M'+c+' 193V129',P.gray);
  s+='<circle cx="'+c+'" cy="193" r="3.7" fill="'+P.gray+'"/>';
 }
 s+=t(26,231,'箭頭：資料路徑；下方連線：同一條時鐘。',{anchor:'start',color:P.gray,size:13});
 return svg('一個共用時鐘與三個暫存器之間兩段組合邏輯',675,247,s);
}
