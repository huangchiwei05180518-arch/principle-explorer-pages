export function plot({time,values,observed}){
 const x=t=>65+t*1e9/12*574,y=(v,i)=>69+32*i-10*v;
 const line=(d,s,w=1)=>'<path d="'+d+'" stroke="'+s+'" stroke-width="'+w+'" fill="none"/>';
 const txt=(x,y,s)=>'<text x="'+x+'" y="'+y+'">'+s+'</text>';
 const end=time.findIndex(t=>t>12.e-9);
 const names=['φ','A','B','C','D','左 N_L','右 N_R','左 Q̅','右 Q'];
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 670 354" role="img" aria-label="前兩輪：時脈、輸入、動態節點及雙軌輸出" font-size="13" font-family="system-ui,sans-serif"><rect width="670" height="354" fill="#fffdf7"/>'+txt(8,20,'每列 0–1.8 V；前兩組 0000、0001。直線為取樣。')+
 observed.slice(0,6).map(r=>line('M'+x(r.ns*1e-9)+' 37V330','#c5b896')).join('')+
 values.map((v,i)=>line('M65 '+y(0,i)+'H639','#c6d1c9')+txt(5,y(.9,i)+5,names[i])+line(Array.from(time.slice(0,end),(t,j)=>(j?'L':'M')+x(t).toFixed(2)+' '+y(v[j],i).toFixed(2)).join(''),i===0?'#853b5a':i>=5?'#224f44':'#416587',1.75)).join('')+
 [0,2,4,6,8,10,12].map(n=>txt(x(n*1e-9)-3,348,n)).join('')+txt(645,348,'ns')+'</svg>';
}
