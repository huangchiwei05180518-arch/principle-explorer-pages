const series=[
    {color:"#087869",dash:"none"},
    {color:"#8f4c25",dash:"6 3"},
    {color:"#5d548f",dash:"2 3"},
];
const label=(x,y,value,align="start")=>
    `<text x="${x}" y="${y}" text-anchor="${align}">${value}</text>`;

export function drawSizing(plot,waves,widths,op,duration){
    const writing=op==="write";
    const start=970, end=writing?2000:1410;
    const left=42, right=394, top=23, bottom=130;
    const max=writing?1.8:.4;
    const x=t=>left+(t-start)/(end-start)*(right-left);
    const y=v=>bottom-(bottom-top)*v/max;
    const markup=[label(48,21,"Q (V)"),label(right,21,"Time (ps)","end")];
    for(const v of writing?[0,.6,1.2,1.8]:[0,.1,.2,.3,.4]){
        markup.push(`<path d="M${left} ${y(v)}H${right}" stroke="#d4ddda"/>`,
            label(6,y(v)+5,v.toFixed(1)));
    }
    const ticks=writing?[1000,1250,1500,1750,2000]:[1000,1100,1200,1300,1400];
    for(const t of ticks)markup.push(label(x(t),150,t,"middle"));
    markup.push(`<path d="M${x(1000)} ${top}V${bottom}M${x(1000+duration)} ${top}V${bottom}" stroke="#6c748b" stroke-dasharray="4 3"/>`);
    if(writing)markup.push(`<path d="M${x(1500)} ${top}V${bottom}" stroke="#a9b2b1" stroke-dasharray="2 4"/>`);
    markup.push('<clipPath id="b4-sizing-bounds"><rect x="42" y="21" width="352" height="111"/></clipPath>');
    waves.forEach((wave,i)=>{
        const {color,dash}=series[i];
        const values=wave.values("q");
        const points=[];
        wave.time.forEach((t,j)=>{
            if(t>=start-1 && t<=end)points.push((points.length?"L":"M")+x(t).toFixed(2)+","+y(values[j]).toFixed(2));
        });
        const base=left+i*119;
        markup.push(`<path d="${points.join("")}" fill="none" stroke="${color}" stroke-width="2.7" stroke-dasharray="${dash}" clip-path="url(#b4-sizing-bounds)"/>`,
            `<path d="M${base} 169h19" stroke="${color}" stroke-width="2.7" stroke-dasharray="${dash}"/>`,
            label(base+24,174,Number(widths[i]).toFixed(2)+" µm"));
    });
    plot.setAttribute("viewBox","0 0 435 182");
    plot.setAttribute("aria-label",writing
        ?"三種存取管寬度的 Q 寫入波形，虛線標出 WL 開關及寫入驅動器釋放"
        :"三種存取管寬度的 Q 讀擾動波形，虛線標出 WL 開關");
    plot.innerHTML=markup.join("");
}
