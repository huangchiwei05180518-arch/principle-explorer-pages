export function ringSchematic(deck){
    const match=deck.match(/^Three-stage teaching ring FO(1|3)/);
    if(!match)return "";
    const f=Number(match[1]);
    const x=[58,183,308];
    const out=base=>base+36;
    const net=base=>base+55;
    const path=(d,color="#37564e")=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    const text=(x,y,s)=>`<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
    const inverter=(x,y)=>path(`M${x} ${y-12}v24l23-12Z`)+`<circle cx="${x+28}" cy="${y}" r="5" fill="none" stroke="#37564e" stroke-width="2"/>`+path(`M${x+33} ${y}h3`);
    let body=path("M363 72h30V22H36v50h22","#087869")+text(211,15,"Feedback: S3 → input 1");
    for(let i=0;i<x.length;i++){
        const base=x[i];
        body+=inverter(base,72)+text(base+12,102,"INV"+(i+1));
        body+=path(`M${out(base)} 72H${x[i+1]??363}`,"#087869")+text(net(base),62,"S"+(i+1));
        if(f===3){
            body+=`<circle cx="${net(base)}" cy="72" r="3.1" fill="#087869"/>`+path(`M${net(base)} 72v58H${base+6}v17H${base+29}m-23 0v37h23`,"#96532e");
            for(const y of [147,184])body+=inverter(base+29,y)+`<circle cx="${base+65}" cy="${y}" r="2.7" fill="#fffdf7" stroke="#96532e"/>`;
            body+=`<circle cx="${base+6}" cy="147" r="2.8" fill="#96532e"/>`;
        }
    }
    body+=text(205,f===3?219:128,f===3?"Two extra gate inputs per output · open-ended outputs":"One gate input per output");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 415 ${f===3?232:141}" role="img" aria-label="Three inverters in a closed ring with fan-out ${f}"><g font-family="system-ui, sans-serif" font-size="14" fill="#203940">${body}</g></svg>`;
}
