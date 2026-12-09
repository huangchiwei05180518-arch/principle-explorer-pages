import {finGeometry} from "../a8/model.mjs";

export function cellGeometry(profile){
    if(profile!=="density"&&profile!=="performance")throw new RangeError("Unknown cell profile");
    const coreFins=profile==="density"?1:2;
    const accessFins=2;
    const referenceSize={width:164,height:64};
    return {profile,coreFins,accessFins,coreWidth:finGeometry(coreFins).effectiveWidth,
        accessWidth:finGeometry(accessFins).effectiveWidth,
        referenceSize,referenceArea:referenceSize.width*referenceSize.height/1e6};
}

const zones=[
    {name:"P1",x:117,y:62,group:"core"},{name:"P2",x:269,y:62,group:"core"},
    {name:"N1",x:117,y:124,group:"core"},{name:"N2",x:269,y:124,group:"core"},
    {name:"A1",x:56,y:93,group:"access"},{name:"A2",x:330,y:93,group:"access"},
];
const labels=[
    {name:"BL",x:25,y:93},{name:"BLB",x:388,y:93},
    {name:"VDD",x:206,y:37},{name:"VSS",x:206,y:153},{name:"WL",x:337,y:153}
];

export function cellLayout(data,focus){
    const style=`<style>
        text{fill:#213e3b;font:14px system-ui,sans-serif}
        .title{font-weight:650} .fin{stroke:#087366;stroke-width:3.3;stroke-linecap:round}
        .neighbor{fill:#edf4f0;stroke:#829791;stroke-dasharray:3 2} .stub{stroke:#3b7167;stroke-width:1.9}
        .gate{stroke:#654a89;stroke-width:5} .dim{fill:#3c5c55}
        .zone{fill:#eef4f0;stroke:#adbfba} .shared{fill:#eef4f0;stroke:#3b7167;stroke-width:1.6}
        .active .zone,.active .shared{fill:#fff0dc;stroke:#a8462b;stroke-width:2.4}
    </style>`;
    const parts=zones.map(({name,x,y,group})=>{
        const fins=group==="core"?data.coreFins:data.accessFins;
        const lines=Array.from({length:fins},(_,i)=>{
            const fy=8*(i-(fins-1)/2);
            return `<path class="fin" d="M-16 ${fy}H16"/>`;
        }).join("");
        return `<g transform="translate(${x} ${y})" data-device="${name}"${group===focus?' class="active"':""}>
            <rect class="zone" x="-23" y="-15" width="46" height="30" rx="3"/>${lines}
            <path class="gate" d="M0 -11V11" opacity=".76"/><text x="29" y="5">${name}</text>
        </g>`;
    }).join("");
    const contacts=labels.map(({name,x,y})=>{
        const ly=y===153?y-11:y+20;
        return `<g${focus==="shared"?' class="active"':""} data-contact="${name}">
            <rect class="shared" x="${x-5}" y="${y-5}" width="10" height="10"/>
            <text x="${x}" y="${ly}" text-anchor="middle">${name}</text>
        </g>`;
    }).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 413 186" role="img" aria-label="6T SRAM 的配置示意。四顆核心管各 ${data.coreFins} 鰭，兩顆存取管各 ${data.accessFins} 鰭。標示 WL、BL、BLB、VDD 和 VSS 接點。">${style}
        <text class="title" x="17" y="19">Fin and contact placement</text>
        <path class="neighbor" d="M152 37V26H256V37"/>
        <path class="stub" d="M206 26v22"/>
        <text x="271" y="35">Adjacent cell</text>
        <rect x="25" y="37" width="363" height="116" fill="none" stroke="#829791" stroke-dasharray="4 3"/>
        ${parts}${contacts}
        <path class="fin" d="M20 171h16"/><text x="44" y="176">Fin</text>
        <path class="gate" d="M94 171h16"/><text x="118" y="176">Gate</text>
        <rect class="shared" x="170" y="166" width="10" height="10"/><text x="187" y="176">Shared contacts</text>
    </svg>`;
}
