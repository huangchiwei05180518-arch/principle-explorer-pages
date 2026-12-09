export const choices=Object.freeze({phaseGap:[100,40],slowPath:[290,310],fastPath:[12,5]});

export function timingBudget({phaseGap,slowPath,fastPath}){
    const period=1000,setup=50,hold=80,clkToQMin=30,latchDq=40,firstPath=620;
    const d2=latchDq+firstPath;
    const d3=d2+latchDq+slowPath;
    const d2Close=period-phaseGap;
    const d2Deadline=d2Close-setup;
    const borrowed=d2-period/2;
    const maxBorrow=d2Deadline-period/2;
    const earliest=phaseGap+clkToQMin+fastPath;
    return {period,setup,hold,clkToQMin,latchDq,firstPath,phaseGap,slowPath,fastPath,d2,d3,d2Close,d2Deadline,
        borrowed,maxBorrow,setupSlack:d2Deadline-d2,cycleSlack:period-d3,earliest,holdSlack:earliest-hold};
}

export function budgetFigure(data){
    const x=t=>66+t*.30;
    const hx=t=>63+t*2.07;
    const text=(a,b,label,anchor="start")=>`<text x="${a}" y="${b}" text-anchor="${anchor}">${label}</text>`;
    const line=(xa,xb,y,color)=>`<path d="M${xa} ${y}H${xb}" stroke="${color}" stroke-width="2"/>`;
    const guide=(px,y0,y1)=>`<path d="M${px} ${y0}V${y1}" stroke="#829791" stroke-dasharray="3 3"/>`;
    const mark=(px,y,label,passed,offset=18)=>`<circle cx="${px}" cy="${y}" r="4.2" fill="${passed?"#087366":"#a8462b"}"/>`+text(px,y+offset,label,"middle");
    let top=text(14,20,"Ideal timing · late data");
    top+=text(16,47,"φ1")+text(16,68,"φ2");
    top+=`<path d="M${x(0)} 46v-10H${x(500-data.phaseGap)}v10H${x(1000)}v-10H399 M${x(0)} 65H${x(500)}v-10H${x(data.d2Close)}v10H399" fill="none" stroke="#654a89" stroke-width="2"/>`;
    for(const t of [0,500,1000])top+=guide(x(t),73,142)+text(x(t),157,t,"middle");
    top+=text(390,157,"ps")+text(14,98,"D2")+text(14,133,"D3");
    top+=line(x(0),x(data.d2Deadline),93,"#b1c5bf")+line(x(0),x(1000),128,"#b1c5bf");
    top+=guide(x(data.d2Deadline),74,101);
    top+=text(x(data.d2Deadline),86,"Setup deadline","middle");
    top+=mark(x(data.d2),93,data.d2,data.setupSlack>=0)+mark(x(data.d3),128,data.d3,data.cycleSlack>=0,-9);
    // A separate time origin makes the receiving close and the hold window visible at phone widths.
    const holdLabel=data.holdSlack>=0?"PASS":"FAIL";
    let bottom=text(14,181,"Early data · from receiver close");
    bottom+=line(hx(0),hx(145),205,"#b1c5bf");
    bottom+=`<rect x="${hx(0)}" y="196" width="${hx(data.hold)-hx(0)}" height="9" fill="#e6dcec"/>`;
    bottom+=guide(hx(data.hold),191,214)+text(hx(data.hold),232,"Hold "+data.hold,"middle");
    bottom+=`<circle cx="${hx(data.earliest)}" cy="205" r="4.2" fill="${data.holdSlack>=0?"#087366":"#a8462b"}"/>`;
    bottom+=text(hx(0),222,"0","middle")+text(381,209,"ps");
    bottom+=text(14,253,`Earliest: ${data.earliest} ps · ${holdLabel}`);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 416 267" role="img" aria-label="理想兩相時序。D2 在 ${data.d2} ps，setup 截止 ${data.d2Deadline} ps。D3 在 ${data.d3} ps，名目週期 1000 ps。保持視窗為 80 ps，下一筆最早在 ${data.earliest} ps。">
    <g fill="#213e3b" font-family="system-ui,sans-serif" font-size="14">${top}${bottom}</g></svg>`;
}
