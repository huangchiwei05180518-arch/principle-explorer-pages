const urls=new WeakMap();

export function fileLink(link,name,contents,type="text/plain"){
  if(urls.has(link))URL.revokeObjectURL(urls.get(link));
  const url=URL.createObjectURL(new Blob([contents],{type}));
  urls.set(link,url);
  link.href=url;
  link.download=name;
  link.hidden=false;
}

export function waveCsv(time,signals){
  return "time_ps,"+signals.map(([name])=>name+"_v").join(",")+"\n"+
    Array.from(time,(t,i)=>[t,...signals.map(([,values])=>values[i])].join(",")).join("\n")+"\n";
}

export function waveSvg(chart){
  const copy=chart.cloneNode(true);
  copy.removeAttribute("aria-busy");
  const labels=chart.querySelectorAll("text");
  copy.querySelectorAll("text").forEach((node,i)=>{
    const source=getComputedStyle(labels[i]);
    node.setAttribute("font-family",source.fontFamily);
    node.setAttribute("font-size",source.fontSize);
    node.setAttribute("fill",source.fill);
  });
  return new XMLSerializer().serializeToString(copy);
}
