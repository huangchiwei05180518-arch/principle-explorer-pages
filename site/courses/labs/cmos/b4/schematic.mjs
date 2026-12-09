export function sramSchematic(deck){
    const width=deck.match(/^MA1 .*? W=(0\.55|1|1\.6)u /m)?.[1];
    if(!width)return "";
    const read=deck.match(/^8T SRAM read bit=(0|1) selected=(true|false)/);
    return drawSram({read, textAtAccess:Number(width).toFixed(2)+" µm",
        description:"交叉耦合反相器和兩顆由 WL 控制的存取管，存取寬度 "+width+" 微米"});
}

export function finfetCellSchematic({coreFins,accessFins}){
    return drawSram({read:null,textAtAccess:accessFins+" fins",
        coreLabel:coreFins+(coreFins===1?" fin":" fins")+" / core FET",
        description:"FinFET 6T SRAM。四顆核心元件各 "+coreFins+" 鰭，兩顆存取管各 "+accessFins+" 鰭，由 WL 控制。"});
}

function drawSram({read,textAtAccess,coreLabel,description}){
    const symbol=window.CmosSchematic.transistor;
    const pass=(x,id)=>`<g transform="translate(${x} 96) rotate(-90)">${symbol({type:"n",id,x:0,y:0})}</g>`;
    const mos=[symbol({type:"p",id:"MP1",x:130,y:55,mirror:true}),symbol({type:"n",id:"MN1",x:130,y:140,mirror:true}),
               symbol({type:"p",id:"MP2",x:290,y:55}),symbol({type:"n",id:"MN2",x:290,y:140}),pass(74,"MA1"),pass(346,"MA2")].join("");
    const wiring="M115 21h190 M130 21v18m0 32v53m0 32v12m-12 0h24m-20 6h16m-12 5h8 "+
      "M290 21v18m0 32v53m0 32v12m-12 0h24m-20 6h16m-12 5h8 "+
      "M23 96h35m32 0h89m12 0h17V72h27 M397 96h-35m-32 0h-89m-12 0h-17v42h-27 "+
      "M182 55h3v33m0 6v46h-17M238 55h-3v33m0 6v46h17 M179 96q6-10 12 0m38 0q6-10 12 0 "+
      "M74 134v53h272v-53";
    const selected=read?.[2]==="true";
    const qbHigh=read?.[1]==="0";
    const conducting=selected&&qbHigh;
    const branch=read?`<g class="sram-read-port${conducting?" conducting":""}"><path d="M503 25v11m0 32v39m0 32v27m-12 0h24m-20 6h16m-12 5h8" class="sram-wires"/>
    ${symbol({type:"n",id:"MR1",x:503,y:52,on:selected})}${symbol({type:"n",id:"MR2",x:503,y:123,on:qbHigh})}</g>
    <path class="sram-wires" d="M427 52h38 M313 96v27h152"/>
    <circle cx="313" cy="96" r="3.5" fill="#37564e"/>
    <g text-anchor="middle"><text x="503" y="20">RBL</text><text x="430" y="44">RWL</text></g>
    <text x="516" y="58">${selected?"ON":"OFF"}</text><text x="516" y="129">${qbHigh?"ON":"OFF"}</text>`:"";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${read?560:420} 214" role="img" aria-label="${read?"8T SRAM：QB 接讀埠下管的閘極，RBL 經兩顆 NMOS 到地。":description}">
    <style>.sram-wires,.sram-circuit .channel,.sram-circuit .gate-plate,.sram-circuit .gate-bubble{fill:none;stroke:#37564e;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.sram-circuit text{fill:#193a35;font:14px system-ui,sans-serif}${read?".sram-read-port.conducting .sram-wires,.sram-read-port.conducting .channel{stroke:#087869;stroke-width:4}":""}</style>
    <g class="sram-circuit"><path class="sram-wires" d="${wiring}"/>${mos}
    <g fill="#37564e"><circle cx="130" cy="96" r="3.5"/><circle cx="290" cy="96" r="3.5"/><circle cx="235" cy="72" r="3"/><circle cx="185" cy="138" r="3"/></g>
    <g text-anchor="middle"><text x="210" y="16">VDD</text><text x="19" y="87">${read?"WBL":"BL"}</text><text x="398" y="87">${read?"WBLB":"BLB"}</text><text x="118" y="85">Q</text><text x="303" y="85">QB</text>
    <text x="${coreLabel?57:72}" y="67">${coreLabel?"A1 · ":""}${textAtAccess}</text><text x="${coreLabel?363:349}" y="67">${coreLabel?"A2 · ":""}${textAtAccess}</text><text x="210" y="207">${read?"WWL":"WL"}</text>${coreLabel?`<text x="210" y="37">${coreLabel}</text><text x="105" y="60">P1</text><text x="315" y="60">P2</text><text x="105" y="145">N1</text><text x="315" y="145">N2</text>`:""}</g>${branch}</g></svg>`;
}
