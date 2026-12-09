export function senseSchematic(deck){
  const state=deck.match(/^SRAM sense 6T bit=(0|1) case=(early|normal|late|disabled)/);
  if(!state)return "";
  const mos=window.CmosSchematic.transistor;
  const on=state[2]!=="disabled";
  const colorA="#087869",colorB="#a8462b";
  const device=(id,type,x,y,mirror,on=false)=>mos({id,type,x,y,mirror,on});
  const wires=[
    'M70 27v19m0 32v99h40 M370 27v19m0 32v99h-40',
    'M18 62H8V12h424v50h-10 M8 62v205h174',
    'M110 119v-16h220v16 M110 151v53 M330 151v53',
    'M110 236v10h220v-10 M220 246v5 M220 283v14m-10 0h20m-16 5h12m-9 4h6',
    'M162 135h14v33m0 9v43h-28 M278 135h-14v33m0 9v43h28',
    'M110 177h60q6-10 12 0h8v-26h74',
    'M330 177h-60q-6-10-12 0h-12v26H176',
    'M70 177v22 M370 177v22',
  ];
  const devices=[
    device("MIL","p",70,62,false,!on),device("MIR","p",370,62,true,!on),
    device("MSPL","p",110,135,true),device("MSPR","p",330,135,false),
    device("MSNL","n",110,220,true),device("MSNR","n",330,220,false),
    device("MT","n",220,267,false,on),
  ];
  const nodes=[[70,177],[370,177],[110,177],[330,177],[176,203],[264,151],[220,246],[8,62]];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 319" role="img" aria-label="PMOS isolation, cross-coupled inverters and one NMOS evaluation switch">
   <style>.sense-links,.sense-circuit .channel,.sense-circuit .gate-plate,.sense-circuit .gate-bubble{fill:none;stroke:#37564e;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}.sense-circuit text{font:15px system-ui,sans-serif;fill:#193a35}</style>
   <g class="sense-circuit"><path class="sense-links" d="${wires.join(" ")}"/>${devices.join("")}
   <g fill="#37564e">${nodes.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5"/>`).join("")}</g>
   <g text-anchor="middle"><text x="70" y="24" style="fill:${colorA}">BL</text><text x="370" y="24" style="fill:${colorB}">BLB</text>
   <text x="220" y="94">VDD</text><text x="70" y="215" style="fill:${colorA}">S</text><text x="370" y="215" style="fill:${colorB}">SB</text>
   <text x="220" y="28">SAE</text><text x="273" y="275">${on?"Evaluation":"Disabled"}</text></g></g></svg>`;
}
