export const rings={
    substrate:{region:"P-type substrate",ring:"P⁺",active:"N⁺",rail:"GND",isWell:false},
    well:{region:"N-well",ring:"N⁺",active:"P⁺",rail:"VDD",isWell:true},
};

export function ringFigure(key){
    const data=rings[key];
    const {region,ring,active,rail,isWell}=data;
    const p="#e5a9a2",n="#94cbbc",mat=isWell?"#d9e9f4":"#f4e4d1";
    const diff=isWell?n:p,inside=isWell?p:n,metal="#385f8c",ink="#213e3b";
    const topXs=[120,162,204,246,288],sides=[120,288];
    const contacts=topXs.flatMap(x=>[[x,43],[x,120]]).concat(sides.map(x=>[x,82]));
    const contact=(x,y)=>`<rect x="${x-3.5}" y="${y-3.5}" width="7" height="7" fill="#26394d" stroke="white" stroke-width=".6"/>`;
    const text=(x,y,value,anchor="start")=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="system-ui,sans-serif" font-size="15" fill="${ink}">${value}</text>`;
    const line=(path,stroke,width,dash="")=>`<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
    let top=text(12,20,"Top view")+text(319,48,rail);
    top+=`<rect x="94" y="28" width="220" height="107" fill="${mat}" stroke="#9aada9"/>`;
    top+=line("M120 43H288V120H120Z",diff,22)+line("M120 43H288V120H120Z",metal,4)+line("M288 43H314",metal,4);
    top+=`<rect x="182" y="66" width="44" height="32" fill="${inside}" stroke="#6d8b82"/>`;
    top+=line("M75 82H334","#596e78",1.3,"4 3");
    top+=line("M293 120H313","#596e78",1)+text(318,125,"Contact");
    top+=contacts.map(([x,y])=>contact(x,y)).join("");
    top+=text(70,88,"A","end")+text(340,88,"A′")+text(204,64,active,"middle")+text(204,154,ring+" guard ring","middle");

    let cross=text(12,165,"Section A–A′");
    cross+=`<rect x="65" y="209" width="278" height="48" fill="#f4e4d1" stroke="#967c66"/>`;
    if(isWell)cross+=`<path d="M94 209H314V230Q314 239 304 239H104Q94 239 94 230Z" fill="${mat}" stroke="#547c99"/>`;
    for(const x of sides){
        cross+=`<rect x="${x-11}" y="209" width="22" height="14" fill="${diff}" stroke="#6d8b82"/>`;
        cross+=line(`M${x} 187V209`,metal,4)+contact(x,209);
        cross+=text(x+(x===120?-7:7),202,ring,x===120?"end":"start");
    }
    cross+=`<rect x="182" y="209" width="44" height="14" fill="${inside}" stroke="#6d8b82"/>`;
    cross+=text(204,202,active,"middle")+line("M109 187H131M277 187H299",metal,3)+text(101,184,rail,"end")+text(307,184,rail);
    cross+=text(204,isWell?236:247,region,"middle");
    if(isWell)cross+=text(204,254,"P-type substrate","middle");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 409 265" role="img" aria-label="${region}. ${ring} guard ring to ${rail}; the A to A prime section crosses both ring contacts and the separate ${active} diffusion.">${top}${cross}</svg>`;
}
