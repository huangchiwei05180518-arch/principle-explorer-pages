export const id='pseudo-effort';
export const model=Object.freeze({p:2/3,n:4/3,pUnit:1/2,refC:3});
export function evaluate({p,n,refC,pUnit}=model){
 const up=p*pUnit,down=n-up;
 if(!(up>0&&down>0&&refC>0))throw new RangeError('Expected positive reference and net edge drive');
 return {up,down,cin:n,gd:(n/refC)/down,gu:(n/refC)/up};
}
export function ratio(x){
 for(let d=1;d<=120;d++){const n=Math.round(x*d);if(Math.abs(x*d-n)<1e-8)return d===1?String(n):n+'/'+d;}
 return String(Number(x.toPrecision(4)));
}
export function schematic(mos){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 242" data-a5-effort="" role="img" aria-label="偽 NMOS 反相器：PMOS 閘極接地，NMOS 閘極接 A，兩管汲極接到 Y"><title>偽 NMOS 反相器：相對閘寬</title><style>svg[data-a5-effort] :is(.wire,.channel,.gate-plate,.gate-bubble){stroke:#37564e;stroke-width:2.5;fill:none;stroke-linejoin:round}svg[data-a5-effort] text{font:15px system-ui,sans-serif;fill:#203940;text-anchor:middle}</style><text x="176" y="20">VDD</text><path class="wire" d="M176 29v28 M158 29h36 M176 89v64 M176 185V209 M163 209H189 M167 216H185 M172 222H180 M176 121H263 M124 73H89V92 M76 92H102 M80 99H98 M85 105H93 M138 169H77"/>'+
 mos.transistor({type:'p',id:'Mload',x:176,y:73})+mos.transistor({type:'n',id:'Mdrive',x:176,y:169})+
 '<text x="247" y="79">P：'+ratio(model.p)+'</text><text x="247" y="175">N：'+ratio(model.n)+'</text><text x="65" y="175">A</text><text x="280" y="127">Y</text><circle cx="176" cy="121" r="4" fill="#37564e"/></svg>';
}
