export const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[char]));
export const ink='#203940';
export const colors=['#065e54','#a24928','#4b6576'];
export const label=(x,y,value,extra='')=>`<text x="${x}" y="${y}" ${extra}>${escape(value)}</text>`;
export const wire=(d,stroke=ink,extra='')=>`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="1.65" ${extra}/>`;
export function svg(width,height,title,body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(title)}"><title>${escape(title)}</title><g fill="${ink}" font-family="Arial,sans-serif" font-size="14">${body}</g></svg>`;
}
export function pair(title,panels,width,height) {
  const gutter=24;
  const stride=width+gutter;
  const body=panels.map(({name,figure},i)=>{
    const x=10+i*stride;
    return label(x+6,53,name,'font-size="18" font-weight="bold"')+
      figure.replace('<svg ',`<svg x="${x}" y="64" width="${width}" height="${height}" `);
  }).join('');
  return svg(2*width+44,height+75,title,label(16,26,title,'font-size="22" font-weight="bold"')+
    wire(`M${stride-2} 36V${height+65}`,'#b8c9c1')+body);
}
